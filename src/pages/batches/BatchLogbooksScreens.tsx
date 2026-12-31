import React, { useState } from "react";
import { CheckCircle2, ChevronRight, GraduationCap } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const LogbooksListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, logs } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const batchStudents = students
    .filter((s) => s.batchId === batch.id)
    .sort((a, b) => {
      const aPending = logs.filter((l) => l.studentId === a.id && l.status === "pending").length;
      const bPending = logs.filter((l) => l.studentId === b.id && l.status === "pending").length;
      if (aPending !== bPending) return bPending - aPending;
      const aTotal = logs.filter((l) => l.studentId === a.id).length;
      const bTotal = logs.filter((l) => l.studentId === b.id).length;
      return bTotal - aTotal;
    });

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Logbooks List"
        subtitle={`${batch.name} · Select a student to inspect daily logs`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {batchStudents.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No students enrolled in this batch yet.</div>
        ) : batchStudents.map((stu) => {
          const stuLogs = logs.filter((l) => l.studentId === stu.id);
          const pending = stuLogs.filter((l) => l.status === "pending").length;
          return (
            <Link
              key={stu.id}
              to={`/batches/${batch.id}/logbooks/${stu.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-50 text-violet-600">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{stu.name}</p>
                  <p className="text-xs text-slate-500">
                    {stu.rollNumber} · {stu.logbookHours} total hrs
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <StatusBadge
                  label={pending > 0 ? `${pending} pending` : "Up to date"}
                  tone={pending > 0 ? "warning" : "success"}
                />
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export const StudentLogbookMentorViewScreen: React.FC = () => {
  const { batchId, studentId } = useParams<{ batchId: string; studentId: string }>();
  const { batches, students, logs } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  const student = students.find((s) => s.id === studentId);

  if (!batch || !student) {
    return <BackLink to={`/batches/${batchId || ""}/logbooks`} label="Back to Logbooks List" />;
  }

  const stuLogs = logs.filter((l) => l.studentId === student.id);
  const approvedHrs = stuLogs
    .filter((l) => l.status === "approved")
    .reduce((acc, l) => acc + l.hours, 0);

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/logbooks`} label="Back to Logbooks List" />
      <PageHeader
        title={`Student Logbook (Mentor View) — ${student.name}`}
        subtitle={`${student.rollNumber} · ${student.collegeName}`}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Logged"
          value={`${student.logbookHours} hrs`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Verified Hours"
          value={`${approvedHrs} hrs`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Entries"
          value={stuLogs.length}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="blue"
        />
      </div>

      <div>
        <Link
          to={`/batches/${batch.id}/logbooks/${student.id}/logs`}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition-colors"
        >
          <GraduationCap className="h-4 w-4" />
          Open Daily Logs ({stuLogs.length})
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
};

export const DailyLogsListScreen: React.FC = () => {
  const { batchId, studentId } = useParams<{ batchId: string; studentId: string }>();
  const { batches, students, logs } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  const student = students.find((s) => s.id === studentId);

  if (!batch || !student) {
    return <BackLink to={`/batches/${batchId || ""}/logbooks`} label="Back to Logbooks" />;
  }

  const stuLogs = logs.filter((l) => l.studentId === student.id);

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/logbooks/${student.id}`} label="Back to Student Logbook" />
      <PageHeader
        title="Daily Logs List"
        subtitle={`${student.name} · Theory / Practical / Field entries`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {stuLogs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No daily log entries yet.</div>
        ) : (
          stuLogs.map((entry) => (
            <Link
              key={entry.id}
              to={`/batches/${batch.id}/logbooks/${student.id}/logs/${entry.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">{entry.date}</p>
                  <StatusBadge label={entry.mode} tone="violet" />
                  <StatusBadge label={`${entry.hours}h`} tone="neutral" />
                </div>
                <p className="mt-1 text-xs text-slate-600">{entry.summary}</p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <StatusBadge
                  label={entry.status.replace("_", " ")}
                  tone={
                    entry.status === "approved"
                      ? "success"
                      : entry.status === "revision_requested"
                      ? "warning"
                      : "info"
                  }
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

export const DailyLogEntryReviewScreen: React.FC = () => {
  const { batchId, studentId, logId } = useParams<{
    batchId: string;
    studentId: string;
    logId: string;
  }>();
  const { batches, students, logs, reviewLogEntry } = useLmsStore();
  const navigate = useNavigate();

  const batch = batches.find((b) => b.id === batchId);
  const student = students.find((s) => s.id === studentId);
  const entry = logs.find((l) => l.id === logId);

  if (!batch || !student || !entry) {
    return (
      <BackLink
        to={`/batches/${batchId || ""}/logbooks/${studentId || ""}/logs`}
        label="Back to Daily Logs"
      />
    );
  }

  return (
    <div className="max-w-xl space-y-6">
      <BackLink
        to={`/batches/${batch.id}/logbooks/${student.id}/logs`}
        label="Back to Daily Logs List"
      />
      <PageHeader
        title="Daily Log Entry Review"
        subtitle={`${student.name} · ${entry.date} (${entry.mode} · ${entry.hours} hrs)`}
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <p className="text-sm text-slate-700">{entry.summary}</p>
        {entry.revisionNote && (
          <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            <strong>Revision Note:</strong> {entry.revisionNote}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <Link
            to={`/batches/${batch.id}/logbooks/${student.id}/logs/${entry.id}/revision`}
            className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            Request Revision
          </Link>
          <button
            type="button"
            onClick={() => {
              reviewLogEntry(entry.id, "approved");
              navigate(`/batches/${batch.id}/logbooks/${student.id}/logs`);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4" />
            Approve Entry
          </button>
        </div>
      </div>
    </div>
  );
};

export const LogEntryRevisionNoteScreen: React.FC = () => {
  const { batchId, studentId, logId } = useParams<{
    batchId: string;
    studentId: string;
    logId: string;
  }>();
  const { batches, students, logs, reviewLogEntry } = useLmsStore();
  const navigate = useNavigate();

  const batch = batches.find((b) => b.id === batchId);
  const student = students.find((s) => s.id === studentId);
  const entry = logs.find((l) => l.id === logId);
  const [note, setNote] = useState(entry?.revisionNote || "");

  if (!batch || !student || !entry) {
    return <BackLink to={`/batches/${batchId || ""}/logbooks`} label="Back to Logbooks" />;
  }

  return (
    <div className="max-w-lg space-y-6">
      <BackLink
        to={`/batches/${batch.id}/logbooks/${student.id}/logs/${entry.id}`}
        label="Back to Log Entry Review"
      />
      <PageHeader title="Log Entry Revision Note" subtitle="Ask the student to clarify or update this log." />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!note.trim()) return;
          reviewLogEntry(entry.id, "revision_requested", note.trim());
          navigate(`/batches/${batch.id}/logbooks/${student.id}/logs`);
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700">Revision Note *</label>
          <textarea
            rows={4}
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Mention exact modules tested during your 4-hour practical."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>
        <div className="flex items-center justify-end gap-2.5">
          <Link
            to={`/batches/${batch.id}/logbooks/${student.id}/logs/${entry.id}`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Send Revision Note
          </button>
        </div>
      </form>
    </div>
  );
};

