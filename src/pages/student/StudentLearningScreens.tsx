import React, { useEffect, useState } from "react";
import { BookOpen, ChevronRight, Download, ExternalLink, FileText, Star } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import { USE_MOCK_DATA, v2Api } from "@/lib/v2Api";

export const StudentLecturesListScreen: React.FC = () => {
  const { students, activeStudentId, lectures } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const list = lectures.filter((l) => l.batchId === student?.batchId);

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Lectures"
        subtitle={`${list.length} ${list.length === 1 ? "session" : "sessions"} in your batch`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No lectures yet</p>
            <p className="text-xs text-slate-500">
              Your batch lectures and class transcripts will appear here once published.
            </p>
          </div>
        ) : (
          list.map((lec) => (
            <Link
              key={lec.id}
              to={`/student/lectures/${lec.id}`}
              className="flex items-start sm:items-center justify-between gap-3 px-4 sm:px-5 py-4 hover:bg-slate-50"
            >
              <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 leading-snug">{lec.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {lec.date} · {lec.time} · {lec.durationMins} mins
                  </p>
                  <div className="mt-2 flex sm:hidden flex-wrap items-center gap-1.5">
                    {lec.hasTranscript && <StatusBadge label="Transcript" tone="info" />}
                    <StatusBadge
                      label={lec.status}
                      tone={lec.status === "completed" ? "success" : "warning"}
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0">
                <div className="hidden sm:flex items-center gap-2">
                  {lec.hasTranscript && <StatusBadge label="Transcript" tone="info" />}
                  <StatusBadge
                    label={lec.status}
                    tone={lec.status === "completed" ? "success" : "warning"}
                  />
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export const StudentLectureDetailsScreen: React.FC = () => {
  const { lectureId } = useParams<{ lectureId: string }>();
  const { lectures } = useLmsStore();
  const lecture = lectures.find((l) => l.id === lectureId);
  if (!lecture) return <BackLink to="/student/lectures" label="Back to Lectures" />;

  return (
    <div className="space-y-6">
      <BackLink to="/student/lectures" label="Back to Lectures" />
      <PageHeader
        title={lecture.title}
        subtitle={`${lecture.date} · ${lecture.time} · ${lecture.durationMins} mins`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {lecture.classLink && (
              <a
                href={lecture.classLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Join Class
              </a>
            )}
            {lecture.videoUrl && (
              <a
                href={lecture.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Watch Video
              </a>
            )}
            {lecture.hasTranscript && (
              <Link
                to={`/student/lectures/${lecture.id}/transcript`}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                View Transcript
              </Link>
            )}
            <Link
              to={`/student/lectures/${lecture.id}/rate`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Star className="h-3.5 w-3.5" />
              Rate Mentor / Session
            </Link>
          </div>
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">Session Summary</h3>
        <p className="text-sm text-slate-600">
          {lecture.transcriptSummary ||
            lecture.description ||
            "Summary & transcript will appear once processed."}
        </p>
      </div>
    </div>
  );
};

function formatSegmentTime(seconds: number | undefined): string {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const StudentClassTranscriptScreen: React.FC = () => {
  const { lectureId } = useParams<{ lectureId: string }>();
  const { lectures } = useLmsStore();
  const lecture = lectures.find((l) => l.id === lectureId);
  const [transcript, setTranscript] = useState<{
    version?: number;
    language?: string;
    wordCount?: number;
    processingStatus?: string;
    normalizedText?: string;
    segments?: Array<{ start?: number; end?: number; text?: string }>;
  } | null>(null);
  const [loading, setLoading] = useState(!USE_MOCK_DATA);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!lectureId || USE_MOCK_DATA) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setErrorMsg("");
    v2Api
      .getStudentLectureTranscript(lectureId)
      .then((res) => {
        if (!cancelled) setTranscript(res.transcript || null);
      })
      .catch((err) => {
        if (!cancelled) setErrorMsg(err?.message || "Transcript unavailable.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lectureId]);

  if (!lecture) return <BackLink to="/student/lectures" label="Back to Lectures" />;

  const text = USE_MOCK_DATA ? lecture.transcriptFull || "" : transcript?.normalizedText || "";
  const segments = USE_MOCK_DATA ? [] : Array.isArray(transcript?.segments) ? transcript.segments : [];

  return (
    <div className="space-y-6">
      <BackLink to={`/student/lectures/${lecture.id}`} label="Back to Lecture Details" />
      <PageHeader title="Class Transcript" subtitle={lecture.title} />

      {transcript && (
        <div className="flex flex-wrap items-center gap-2">
          {transcript.version !== undefined && (
            <StatusBadge label={`v${transcript.version}`} tone="info" />
          )}
          {transcript.language && (
            <StatusBadge label={transcript.language.toUpperCase()} tone="neutral" />
          )}
          {transcript.wordCount !== undefined && (
            <StatusBadge label={`${transcript.wordCount} words`} tone="neutral" />
          )}
          {transcript.processingStatus && (
            <StatusBadge
              label={transcript.processingStatus}
              tone={transcript.processingStatus === "COMPLETED" ? "success" : "warning"}
            />
          )}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        {loading ? (
          <p className="text-sm text-slate-500">Loading transcript...</p>
        ) : errorMsg ? (
          <p className="text-sm text-rose-600">{errorMsg}</p>
        ) : !text ? (
          <p className="text-sm text-slate-500">Transcript unavailable.</p>
        ) : segments.length > 0 ? (
          segments.map((seg, i) => (
            <div key={i} className="flex items-start gap-3 text-xs leading-relaxed">
              <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                {formatSegmentTime(seg.start)}
              </span>
              <p className="text-slate-700 whitespace-pre-wrap">{seg.text}</p>
            </div>
          ))
        ) : (
          text.split("\n").map((line, i) => (
            <p key={i} className="font-mono text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
              {line}
            </p>
          ))
        )}
      </div>
    </div>
  );
};

export const RateMentorSessionScreen: React.FC = () => {
  const { lectureId } = useParams<{ lectureId: string }>();
  const { lectures, batches, students, activeStudentId, masqueradeStudentId } = useLmsStore();
  const navigate = useNavigate();
  const lecture = lectures.find((l) => l.id === lectureId);
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const batch = batches.find((b) => b.id === (lecture?.batchId || student?.batchId));

  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState("");
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!lecture) return <BackLink to="/student/lectures" label="Back to Lectures" />;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/student/lectures/${lecture.id}`} label="Back to Lecture Details" />
      <PageHeader title="Rate Mentor / Session" subtitle={lecture.title} />

      {saved ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-800 space-y-3">
          <p className="font-semibold">Thanks! Your {rating}★ session rating has been recorded.</p>
          <button
            type="button"
            onClick={() => navigate(`/student/lectures/${lecture.id}`)}
            className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            Back to Lecture
          </button>
        </div>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (masqueradeStudentId) return;
            setErrorMsg("");
            if (!USE_MOCK_DATA) {
              if (!batch?.mentorId) {
                setErrorMsg("No mentor is assigned to this batch yet.");
                return;
              }
              setSubmitting(true);
              try {
                await v2Api.rateLecture(lecture.id, {
                  mentorUserId: batch.mentorId,
                  batchId: batch.id,
                  rating,
                  feedback: feedback.trim() || undefined,
                });
                setSaved(true);
              } catch (err: any) {
                setErrorMsg(err?.message || "Failed to submit rating.");
              } finally {
                setSubmitting(false);
              }
              return;
            }
            setSaved(true);
          }}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          {errorMsg && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>
          )}
          <div>
            <p className="block text-xs font-semibold text-slate-700">Rating (1–5)</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                    rating === n
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {n} ★
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="rate-feedback" className="block text-xs font-semibold text-slate-700">
              Feedback (Optional)
            </label>
            <textarea
              id="rate-feedback"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="What worked well in this session?"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={Boolean(masqueradeStudentId) || submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-indigo-700"
          >
            {masqueradeStudentId
              ? "Disabled in Masquerade"
              : submitting
              ? "Submitting..."
              : "Submit Rating"}
          </button>
        </form>
      )}
    </div>
  );
};

export const StudentStudyMaterialListScreen: React.FC = () => {
  const { students, activeStudentId, materials } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const list = materials.filter((m) => m.batchId === student?.batchId);

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Study Material"
        subtitle={`${list.length} ${list.length === 1 ? "resource" : "resources"} available`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileText className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No study material yet</p>
            <p className="text-xs text-slate-500">
              PDFs, slides, and notes for your cohort will show up here when added.
            </p>
          </div>
        ) : (
          list.map((mat) => (
            <Link
              key={mat.id}
              to={`/student/materials/${mat.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{mat.title}</p>
                  <p className="text-xs text-slate-500">
                    {mat.uploadedAt} · {mat.sizeLabel}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <StatusBadge label={mat.type} tone="info" />
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export const MaterialViewerDownloadScreen: React.FC = () => {
  const { materialId } = useParams<{ materialId: string }>();
  const { materials } = useLmsStore();
  const mat = materials.find((m) => m.id === materialId);
  const [downloaded, setDownloaded] = useState(false);

  if (!mat) return <BackLink to="/student/materials" label="Back to Study Material" />;

  const firstResource = mat.resources?.[0];

  return (
    <div className="max-w-2xl space-y-6">
      <BackLink to="/student/materials" label="Back to Study Material" />
      <PageHeader
        title={mat.title}
        subtitle={`${mat.type} · ${mat.sizeLabel} · ${mat.uploadedBy}`}
        actions={
          firstResource?.url ? (
            firstResource.url.startsWith("/api/v2/materials/") ? (
              <button
                type="button"
                onClick={() => void v2Api.openAuthorizedFile(firstResource.url, firstResource.title || mat.title)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Download className="h-3.5 w-3.5" />
                Open / Download File
              </button>
            ) : (
              <a
                href={firstResource.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Resource
              </a>
            )
          ) : (
            <button
              type="button"
              onClick={() => setDownloaded(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Download className="h-3.5 w-3.5" />
              {downloaded ? "Downloaded" : "Download File"}
            </button>
          )
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        {mat.content && <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{mat.content}</p>}
        {mat.resources && mat.resources.length > 0 && (
          <div className="space-y-2 border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Attached Resources
            </p>
            {mat.resources.map((r, i) =>
              r.url?.startsWith("/api/v2/materials/") ? (
                <button
                  key={i}
                  type="button"
                  onClick={() => void v2Api.openAuthorizedFile(r.url, r.title || mat.title)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                >
                  <span className="truncate">{r.title || mat.title}</span>
                  <Download className="h-4 w-4 shrink-0" />
                </button>
              ) : (
                <a
                  key={i}
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                >
                  <span className="truncate">{r.title || r.url}</span>
                  <ExternalLink className="h-4 w-4 shrink-0" />
                </a>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
};
