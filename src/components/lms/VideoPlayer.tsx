import React, { useEffect, useRef, useState } from "react";
import {
  ExternalLink,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
} from "lucide-react";

const SPEED_KEY = "unisole_video_speed_v2";
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

function getYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.slice(1).split("/")[0] || null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      if (parsed.pathname.startsWith("/embed/")) {
        return parsed.pathname.split("/embed/")[1]?.split("/")[0] || null;
      }
      if (parsed.pathname.startsWith("/live/")) {
        return parsed.pathname.split("/live/")[1]?.split("/")[0] || null;
      }
      return parsed.searchParams.get("v");
    }
  } catch {
    return null;
  }
  return null;
}

function getVimeoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("vimeo.com")) {
      const m = parsed.pathname.match(/\/(\d+)/);
      return m?.[1] || null;
    }
  } catch {
    return null;
  }
  return null;
}

function getGoogleDriveFileId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes("drive.google.com")) return null;
    const m = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (m?.[1]) return m[1];
    return parsed.searchParams.get("id");
  } catch {
    return null;
  }
}

function isDirectVideo(url: string): boolean {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

export const VideoPlayer: React.FC<{ url: string; title: string }> = ({ url, title }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [speed, setSpeed] = useState<number>(() => {
    if (typeof window === "undefined") return 1;
    const saved = Number(localStorage.getItem(SPEED_KEY));
    return SPEEDS.includes(saved) ? saved : 1;
  });

  const ytId = getYouTubeId(url);
  const vimeoId = getVimeoId(url);
  const driveId = getGoogleDriveFileId(url);
  const direct = isDirectVideo(url);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(
        document.fullscreenElement || (document as any).webkitFullscreenElement
      );
      setIsFullscreen(active);
      if (!active) setPseudoFullscreen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pseudoFullscreen) {
        setPseudoFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
      document.removeEventListener("keydown", onKey);
    };
  }, [pseudoFullscreen]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed]);

  const handleSpeedChange = (next: number) => {
    setSpeed(next);
    if (typeof window !== "undefined") {
      localStorage.setItem(SPEED_KEY, String(next));
    }
  };

  const skip = (seconds: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime + seconds);
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (isFullscreen || pseudoFullscreen) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      setPseudoFullscreen(false);
      return;
    }
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if ((el as any).webkitRequestFullscreen) {
        await (el as any).webkitRequestFullscreen();
      } else {
        setPseudoFullscreen(true);
      }
    } catch {
      setPseudoFullscreen(true);
    }
  };

  if (!ytId && !vimeoId && !driveId && !direct) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">Session Recording</p>
          <p className="mt-0.5 text-xs text-slate-500">
            This video opens on an external platform.
          </p>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 shrink-0"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open Video
        </a>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm ${
        pseudoFullscreen ? "fixed inset-0 z-50 rounded-none flex flex-col justify-center" : ""
      }`}
    >
      <div className="relative aspect-video w-full bg-black">
        {ytId ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            className="h-full w-full"
          />
        ) : vimeoId ? (
          <iframe
            src={`https://player.vimeo.com/video/${vimeoId}`}
            title={title}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        ) : driveId ? (
          <iframe
            src={`https://drive.google.com/file/d/${driveId}/preview`}
            title={title}
            allow="autoplay; fullscreen"
            allowFullScreen
            className="h-full w-full"
          />
        ) : (
          <video
            ref={videoRef}
            src={url}
            controls
            playsInline
            className="h-full w-full object-contain"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-2.5 text-xs text-slate-200">
        <div className="flex items-center gap-1.5">
          {direct && (
            <>
              <button
                type="button"
                onClick={() => skip(-10)}
                aria-label="Rewind 10 seconds"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 font-medium hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                10s
              </button>
              <button
                type="button"
                onClick={() => skip(10)}
                aria-label="Forward 10 seconds"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 font-medium hover:bg-slate-700"
              >
                <RotateCw className="h-3.5 w-3.5" />
                10s
              </button>
              <div className="ml-1 flex items-center gap-1 rounded-lg bg-slate-800 p-0.5">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSpeedChange(s)}
                    className={`rounded-md px-2 py-1 font-mono text-[11px] font-medium transition-colors ${
                      speed === s
                        ? "bg-indigo-600 text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </>
          )}
          {!direct && (
            <span className="text-[11px] text-slate-400 truncate max-w-[200px] sm:max-w-none">
              {title}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {driveId && (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open in Drive
            </a>
          )}
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen || pseudoFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
          >
            {isFullscreen || pseudoFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
