import React, { useState } from "react";
import { BookOpen, ChevronRight, Download, ExternalLink, FileText, Star } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { VideoPlayer } from "@/components/lms/VideoPlayer";
import { ResourcePreviewer } from "@/components/lms/ResourcePreviewer";
import { useLmsStore } from "@/data/mockDb";
import { USE_MOCK_DATA, v2Api } from "@/lib/v2Api";
import { trackEvent } from "@/lib/analytics";

export const StudentLecturesListScreen: React.FC = () => {
  const { students, activeStudentId, lectures } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId);
  const hasBatch = Boolean(student?.batchId);
  const list = hasBatch ? lectures.filter((l) => l.batchId === student?.batchId) : [];

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Lectures"
        subtitle={
          hasBatch
            ? `${list.length} ${list.length === 1 ? "session" : "sessions"} in your batch`
            : "Batch assignment pending"
        }
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              {hasBatch ? "No lectures yet" : "You aren't assigned to a batch yet"}
            </p>
            <p className="text-xs text-slate-500">
              {hasBatch
                ? "Your batch lectures and recordings will appear here once published."
                : "Once you're added to a cohort, your lectures and recordings will show up here."}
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
                    <StatusBadge
                      label={lec.status}
                      tone={lec.status === "completed" ? "success" : "warning"}
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0">
                <div className="hidden sm:flex items-center gap-2">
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

  React.useEffect(() => {
    if (!lecture) return;
    trackEvent("lecture_opened", {
      category: "learning",
      entityType: "lecture",
      entityId: lecture.id,
      batchId: lecture.batchId || null,
      metadata: { title: lecture.title, hasVideo: Boolean(lecture.videoUrl) },
    });
  }, [lecture?.id]);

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
                data-track="lecture_join_class"
                onClick={() =>
                  trackEvent("lecture_join_clicked", {
                    category: "learning",
                    entityType: "lecture",
                    entityId: lecture.id,
                    batchId: lecture.batchId || null,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Join Class
              </a>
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

      {lecture.videoUrl && (
        <VideoPlayer url={lecture.videoUrl} title={lecture.title} />
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">Session Summary</h3>
        <p className="text-sm text-slate-600">
          {lecture.transcriptSummary ||
            lecture.description ||
            "Session notes and summary will appear once available."}
        </p>
      </div>
    </div>
  );
};

export const RateMentorSessionScreen: React.FC = () => {
  const { lectureId } = useParams<{ lectureId: string }>();
  const { lectures, batches, students, activeStudentId, masqueradeStudentId } = useLmsStore();
  const navigate = useNavigate();
  const lecture = lectures.find((l) => l.id === lectureId);
  const student = students.find((s) => s.id === activeStudentId);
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
  const student = students.find((s) => s.id === activeStudentId);
  const hasBatch = Boolean(student?.batchId);
  const list = hasBatch ? materials.filter((m) => m.batchId === student?.batchId) : [];

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Study Material"
        subtitle={
          hasBatch
            ? `${list.length} ${list.length === 1 ? "resource" : "resources"} available`
            : "Batch assignment pending"
        }
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileText className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              {hasBatch ? "No study material yet" : "You aren't assigned to a batch yet"}
            </p>
            <p className="text-xs text-slate-500">
              {hasBatch
                ? "PDFs, slides, and notes for your cohort will show up here when added."
                : "Once you're added to a cohort, your PDFs, slides, and notes will appear here."}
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
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [downloaded, setDownloaded] = useState(false);

  React.useEffect(() => {
    if (!mat) return;
    trackEvent("material_opened", {
      category: "learning",
      entityType: "material",
      entityId: mat.id,
      batchId: mat.batchId || null,
      metadata: { title: mat.title, type: mat.type },
    });
  }, [mat?.id]);

  if (!mat) return <BackLink to="/student/materials" label="Back to Study Material" />;

  const resources = mat.resources || [];
  const activeResource = resources[selectedIdx] || resources[0];

  return (
    <div className="max-w-4xl space-y-6">
      <BackLink to="/student/materials" label="Back to Study Material" />
      <PageHeader
        title={mat.title}
        subtitle={`${mat.type} · ${mat.sizeLabel} · ${mat.uploadedBy}`}
        actions={
          !activeResource?.url ? (
            <button
              type="button"
              onClick={() => {
                setDownloaded(true);
                trackEvent("material_downloaded", {
                  category: "learning",
                  entityType: "material",
                  entityId: mat.id,
                  batchId: mat.batchId || null,
                  metadata: { title: mat.title },
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Download className="h-3.5 w-3.5" />
              {downloaded ? "Downloaded" : "Download File"}
            </button>
          ) : undefined
        }
      />

      {activeResource?.url && (
        <ResourcePreviewer
          key={activeResource.url}
          url={activeResource.url}
          title={activeResource.title || mat.title}
          defaultOpen
        />
      )}

      {(mat.content || resources.length > 1) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          {mat.content && (
            <div className="rich-content whitespace-pre-wrap">{mat.content}</div>
          )}
          {resources.length > 1 && (
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Attached Resources
              </p>
              {resources.map((r, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedIdx(i)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${
                    i === selectedIdx
                      ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="truncate">{r.title || mat.title}</span>
                  <FileText className="h-4 w-4 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
