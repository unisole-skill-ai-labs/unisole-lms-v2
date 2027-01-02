import React, { useEffect, useRef, useState } from "react";
import { Mic, Pause, Play, Square, Trash2, Volume2 } from "lucide-react";
import { getAudioBlob } from "@/lib/teamTasksAudioDb";
import { getTeamTaskAudioStreamUrl } from "@/lib/teamTasksApi";
import { TOKEN_STORAGE_KEY } from "@/lib/v2Api";
import { formatDuration } from "@/data/teamTasksStore";
import type { TeamTaskAudio } from "@/types/teamTasks";

export interface RecordedClip {
  blob: Blob;
  mimeType: string;
  durationSec: number;
  previewUrl: string;
}

interface VoiceRecorderButtonProps {
  onRecorded: (clip: RecordedClip) => void;
  disabled?: boolean;
  compact?: boolean;
  label?: string;
}

export const VoiceRecorderButton: React.FC<VoiceRecorderButtonProps> = ({
  onRecorded,
  disabled,
  compact = false,
  label = "Voice",
}) => {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const preferredType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";
      const recorder = preferredType
        ? new MediaRecorder(stream, { mimeType: preferredType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsed(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (blob.size > 0) {
          onRecorded({
            blob,
            mimeType,
            durationSec,
            previewUrl: URL.createObjectURL(blob),
          });
        }
      };

      recorder.start();
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setElapsed(Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000)));
      }, 250);
    } catch {
      setError("Microphone permission denied. Check browser settings.");
    }
  };

  if (recording) {
    return (
      <button
        type="button"
        onClick={stopRecording}
        className={`inline-flex items-center gap-1.5 rounded-lg bg-rose-600 text-white font-semibold shadow-sm hover:bg-rose-700 transition ${
          compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-xs"
        }`}
        title="Stop recording"
      >
        <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
        <Square className="h-3 w-3 fill-current" />
        <span className="tabular-nums">{formatDuration(elapsed)}</span>
      </button>
    );
  }

  return (
    <div className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={startRecording}
        disabled={disabled}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 transition disabled:opacity-50 ${
          compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-xs"
        }`}
        title="Record voice note"
      >
        <Mic className="h-3.5 w-3.5" />
        {!compact && <span>{label}</span>}
      </button>
      {error && <span className="mt-1 text-[10px] text-rose-600">{error}</span>}
    </div>
  );
};

interface RecordedClipPreviewProps {
  clip: RecordedClip;
  onDiscard: () => void;
}

export const RecordedClipPreview: React.FC<RecordedClipPreviewProps> = ({ clip, onDiscard }) => {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      void el.play();
      setPlaying(true);
    }
  };

  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 text-xs text-indigo-800">
      <audio
        ref={audioRef}
        src={clip.previewUrl}
        onEnded={() => setPlaying(false)}
        preload="metadata"
      />
      <button
        type="button"
        onClick={toggle}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-700"
        title={playing ? "Pause" : "Play"}
      >
        {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 ml-0.5" />}
      </button>
      <span className="font-medium tabular-nums">Voice · {formatDuration(clip.durationSec)}</span>
      <button
        type="button"
        onClick={onDiscard}
        className="ml-0.5 rounded p-0.5 text-indigo-500 hover:bg-indigo-100 hover:text-rose-600"
        title="Remove clip"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

interface AudioNotePlayerProps {
  audio: TeamTaskAudio;
  compact?: boolean;
  hideTranscriptToggle?: boolean;
}

export const AudioNotePlayer: React.FC<AudioNotePlayerProps> = ({
  audio,
  compact = false,
  hideTranscriptToggle = false,
}) => {
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let revoked = false;
    let objectUrl: string | null = null;

    const loadAudio = async () => {
      // 1. Try local IndexedDB first (instant in mock/local mode)
      try {
        const localBlob = await getAudioBlob(audio.storageKey);
        if (revoked) return;
        if (localBlob) {
          objectUrl = URL.createObjectURL(localBlob);
          setUrl(objectUrl);
          return;
        }
      } catch {
        // fall through to backend stream
      }

      // 2. Fallback to authenticated backend stream
      try {
        const token = localStorage.getItem(TOKEN_STORAGE_KEY);
        if (!token || token === "mock-token") {
          if (!revoked) setMissing(true);
          return;
        }
        const resp = await fetch(getTeamTaskAudioStreamUrl(audio.id), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!resp.ok) {
          if (!revoked) setMissing(true);
          return;
        }
        const blob = await resp.blob();
        if (revoked) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      } catch {
        if (!revoked) setMissing(true);
      }
    };

    void loadAudio();
    return () => {
      revoked = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [audio.id, audio.storageKey]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = audioRef.current;
    if (!el || !url) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      void el.play();
      setPlaying(true);
    }
  };

  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"} onClick={(e) => e.stopPropagation()}>
      <div className="inline-flex max-w-full items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50/60 px-2.5 py-1.5">
        {url && (
          <audio
            ref={audioRef}
            src={url}
            preload="metadata"
            onEnded={() => {
              setPlaying(false);
              setProgress(0);
            }}
            onTimeUpdate={(e) => {
              const el = e.currentTarget;
              if (el.duration > 0) setProgress((el.currentTime / el.duration) * 100);
            }}
          />
        )}
        <button
          type="button"
          onClick={togglePlay}
          disabled={!url}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-300"
          title={playing ? "Pause" : "Play voice note"}
        >
          {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 ml-0.5" />}
        </button>
        <div className="flex items-center gap-2 min-w-0">
          <Volume2 className="h-3 w-3 text-indigo-500 shrink-0" />
          <div className="h-1.5 w-20 sm:w-28 rounded-full bg-indigo-200/70 overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-[11px] font-medium text-indigo-800 tabular-nums shrink-0">
            {missing ? "Local blob cleared" : formatDuration(audio.durationSec)}
          </span>
        </div>
        {audio.transcript && !hideTranscriptToggle && (
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className="text-[10px] font-semibold text-indigo-700 hover:underline shrink-0"
          >
            {showTranscript ? "Hide text" : "Text"}
          </button>
        )}
      </div>
      {showTranscript && audio.transcript && !hideTranscriptToggle && (
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-600">
          {audio.transcript}
        </p>
      )}
    </div>
  );
};
