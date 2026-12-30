import React, { useState } from "react";
import { BookOpen, ChevronRight, Download, FileText, Star } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const StudentLecturesListScreen: React.FC = () => {
  const { students, activeStudentId, lectures } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const list = lectures.filter((l) => l.batchId === student?.batchId);

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader title="Student Lectures List" subtitle={`${list.length} sessions in your batch`} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.map((lec) => (
          <Link
            key={lec.id}
            to={`/student/lectures/${lec.id}`}
            className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{lec.title}</p>
                <p className="text-xs text-slate-500">
                  {lec.date} · {lec.time} · {lec.durationMins} mins
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <StatusBadge
                label={lec.status}
                tone={lec.status === "completed" ? "success" : "warning"}
              />
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </div>
          </Link>
        ))}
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
      <BackLink to="/student/lectures" label="Back to Student Lectures" />
      <PageHeader
        title={lecture.title}
        subtitle={`${lecture.date} · ${lecture.time} · ${lecture.durationMins} mins`}
        actions={
          <div className="flex items-center gap-2">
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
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
          {lecture.transcriptSummary || "Live session is upcoming. Summary & transcript will appear after class."}
        </p>
      </div>
    </div>
  );
};

export const StudentClassTranscriptScreen: React.FC = () => {
  const { lectureId } = useParams<{ lectureId: string }>();
  const { lectures } = useLmsStore();
  const lecture = lectures.find((l) => l.id === lectureId);
  if (!lecture) return <BackLink to="/student/lectures" label="Back to Lectures" />;

  return (
    <div className="space-y-6">
      <BackLink to={`/student/lectures/${lecture.id}`} label="Back to Lecture Details" />
      <PageHeader title="Student Class Transcript" subtitle={lecture.title} />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-2.5">
        {(lecture.transcriptFull || "Transcript unavailable.").split("\n").map((line, i) => (
          <p key={i} className="font-mono text-xs leading-relaxed text-slate-700">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
};

export const RateMentorSessionScreen: React.FC = () => {
  const { lectureId } = useParams<{ lectureId: string }>();
  const { lectures, masqueradeStudentId } = useLmsStore();
  const navigate = useNavigate();
  const lecture = lectures.find((l) => l.id === lectureId);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState("");
  const [saved, setSaved] = useState(false);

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
          onSubmit={(e) => {
            e.preventDefault();
            if (masqueradeStudentId) return;
            setSaved(true);
          }}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700">Rating (1–5)</label>
            <div className="mt-2 flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                    rating === n
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  {n} ★
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Feedback (Optional)</label>
            <textarea
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="What worked well in this session?"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={Boolean(masqueradeStudentId)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-blue-700"
          >
            {masqueradeStudentId ? "Disabled in Masquerade" : "Submit Rating"}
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
      <PageHeader title="Student Study Material List" subtitle={`${list.length} resources available`} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.map((mat) => (
          <Link
            key={mat.id}
            to={`/student/materials/${mat.id}`}
            className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{mat.title}</p>
                <p className="text-xs text-slate-500">
                  {mat.uploadedAt} · {mat.sizeLabel}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <StatusBadge label={mat.type} tone="info" />
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </div>
          </Link>
        ))}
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

  return (
    <div className="max-w-2xl space-y-6">
      <BackLink to="/student/materials" label="Back to Study Material List" />
      <PageHeader
        title={mat.title}
        subtitle={`${mat.type} · ${mat.sizeLabel} · Uploaded by ${mat.uploadedBy}`}
        actions={
          <button
            type="button"
            onClick={() => setDownloaded(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            {downloaded ? "Downloaded" : "Download File"}
          </button>
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <FileText className="mx-auto h-10 w-10 text-blue-600" />
        <p className="mt-3 text-sm font-medium text-slate-900">{mat.title}</p>
        <p className="mt-1 text-xs text-slate-500">
          Preview container ready for PDF / Slides / Code / Video rendering.
        </p>
      </div>
    </div>
  );
};

