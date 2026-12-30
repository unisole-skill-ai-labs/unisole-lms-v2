import React, { useMemo, useState } from "react";
import { BookOpen, ChevronRight, FileText, Plus, Search } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const BatchLecturesListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, lectures } = useLmsStore();
  const [filter, setFilter] = useState<"all" | "scheduled" | "completed">("all");
  const [query, setQuery] = useState("");
  const batch = batches.find((b) => b.id === batchId);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lectures.filter((l) => {
      if (l.batchId !== batchId) return false;
      if (filter !== "all" && l.status !== filter) return false;
      if (q && !l.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [lectures, batchId, filter, query]);

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Batch Lectures List"
        subtitle={`${batch.name} · ${list.length} sessions`}
        actions={
          <div className="flex items-center gap-2">
            <Link
              to={`/batches/${batch.id}/lectures/transcripts`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileText className="h-3.5 w-3.5" />
              Class Transcripts
            </Link>
            <Link
              to={`/batches/${batch.id}/lectures/new`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Schedule New Lecture
            </Link>
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lectures..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
          {(["all", "scheduled", "completed"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize ${
                filter === st ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No lectures found.</div>
        ) : (
          list.map((lec) => (
            <Link
              key={lec.id}
              to={`/batches/${batch.id}/lectures/${lec.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{lec.title}</p>
                  <p className="text-xs text-slate-500">
                    {lec.date} · {lec.time} · {lec.durationMins} mins
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                {lec.hasTranscript && <StatusBadge label="Transcript" tone="info" />}
                <StatusBadge
                  label={lec.status}
                  tone={lec.status === "completed" ? "success" : "warning"}
                />
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export const ScheduleNewLectureScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, scheduleLecture } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("2027-01-02");
  const [time, setTime] = useState("6:00 PM");
  const [durationMins, setDurationMins] = useState(75);

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to={`/batches/${batch.id}/lectures`} label="Back to Batch Lectures" />
      <PageHeader title="Schedule New Lecture" subtitle={`Add a live session to ${batch.name}.`} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          const created = scheduleLecture(batch.id, { title, date, time, durationMins });
          navigate(`/batches/${batch.id}/lectures/${created.id}`);
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700">Lecture Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Async Python & FastAPI Fundamentals"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Time</label>
            <input
              type="text"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Duration (mins)</label>
            <input
              type="number"
              min={15}
              max={240}
              value={durationMins}
              onChange={(e) => setDurationMins(Number(e.target.value) || 60)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Link
            to={`/batches/${batch.id}/lectures`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Schedule Lecture
          </button>
        </div>
      </form>
    </div>
  );
};

export const LectureDetailsScreen: React.FC = () => {
  const { batchId, lectureId } = useParams<{ batchId: string; lectureId: string }>();
  const { batches, lectures } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  const lecture = lectures.find((l) => l.id === lectureId);

  if (!batch || !lecture) {
    return <BackLink to={`/batches/${batchId || ""}/lectures`} label="Back to Batch Lectures" />;
  }

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/lectures`} label={`Back to ${batch.name} Lectures`} />
      <PageHeader
        title={lecture.title}
        subtitle={`${lecture.date} · ${lecture.time} · ${lecture.durationMins} mins`}
        actions={
          <StatusBadge
            label={lecture.status}
            tone={lecture.status === "completed" ? "success" : "warning"}
          />
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Students Attended"
          value={lecture.attendanceCount}
          hint={lecture.status === "scheduled" ? "Session not started yet" : "Verified join logs"}
          icon={<BookOpen className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Transcript Status"
          value={lecture.hasTranscript ? "Available" : "Pending"}
          hint={lecture.hasTranscript ? "Ready for AI rating & student review" : "Generated post-class"}
          icon={<FileText className="h-5 w-5" />}
          accent="violet"
        />
      </div>

      {/* Nested Transcript per systemPatterns.md */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Class Transcript</h3>
          {lecture.hasTranscript && (
            <Link
              to={`/batches/${batch.id}/lectures/${lecture.id}/transcript`}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Open Full Transcript Viewer →
            </Link>
          )}
        </div>
        <p className="text-sm text-slate-600">
          {lecture.transcriptSummary || "Transcript will appear automatically after the live session finishes."}
        </p>
      </div>
    </div>
  );
};

export const BatchClassTranscriptsScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, lectures } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const withTranscript = lectures.filter((l) => l.batchId === batch.id && l.hasTranscript);

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/lectures`} label="Back to Batch Lectures" />
      <PageHeader
        title="Batch Class Transcripts"
        subtitle={`${batch.name} · ${withTranscript.length} recorded transcripts`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {withTranscript.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No transcripts generated yet.</div>
        ) : (
          withTranscript.map((lec) => (
            <Link
              key={lec.id}
              to={`/batches/${batch.id}/lectures/${lec.id}/transcript`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">{lec.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">{lec.transcriptSummary}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export const FullTranscriptViewerScreen: React.FC = () => {
  const { batchId, lectureId } = useParams<{ batchId: string; lectureId: string }>();
  const { batches, lectures } = useLmsStore();
  const [searchTerm, setSearchTerm] = useState("");
  const batch = batches.find((b) => b.id === batchId);
  const lecture = lectures.find((l) => l.id === lectureId);

  if (!batch || !lecture) {
    return <BackLink to={`/batches/${batchId || ""}/lectures/transcripts`} label="Back to Transcripts" />;
  }

  const lines = (lecture.transcriptFull || "No transcript lines available.").split("\n");
  const filteredLines = searchTerm.trim()
    ? lines.filter((ln) => ln.toLowerCase().includes(searchTerm.toLowerCase()))
    : lines;

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/lectures/${lecture.id}`} label="Back to Lecture Details" />
      <PageHeader
        title="Full Transcript Viewer"
        subtitle={`${lecture.title} · ${lecture.date}`}
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search inside transcript..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        {filteredLines.map((line, i) => (
          <p key={i} className="font-mono text-xs leading-relaxed text-slate-700">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
};

