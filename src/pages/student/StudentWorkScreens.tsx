import React, { useState } from "react";
import { ChevronRight, ClipboardCheck, GraduationCap, Plus } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import type { DailyLogEntry } from "@/types/lms";

export const StudentAssignmentsListScreen: React.FC = () => {
  const { students, activeStudentId, assignments, submissions } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const list = assignments.filter((a) => a.batchId === student?.batchId);

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Assignments"
        subtitle={`${list.length} ${list.length === 1 ? "assignment" : "assignments"}`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <ClipboardCheck className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No assignments yet</p>
            <p className="text-xs text-slate-500">
              Your upcoming labs and project tasks will appear here.
            </p>
          </div>
        ) : (
          list.map((asg) => {
            const sub = submissions.find(
              (s) => s.assignmentId === asg.id && s.studentId === student?.id
            );
            return (
              <Link
                key={asg.id}
                to={`/student/assignments/${asg.id}`}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{asg.title}</p>
                    <p className="text-xs text-slate-500">
                      Due {asg.dueDate} · Max {asg.maxMarks} marks
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge
                    label={sub ? sub.status.replace("_", " ") : "Not Submitted"}
                    tone={sub?.status === "approved" ? "success" : sub ? "info" : "warning"}
                  />
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
};

export const StudentAssignmentDetailsScreen: React.FC = () => {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const { assignments, submissions, activeStudentId } = useLmsStore();
  const assignment = assignments.find((a) => a.id === assignmentId);
  if (!assignment) return <BackLink to="/student/assignments" label="Back to Assignments" />;

  const sub = submissions.find(
    (s) => s.assignmentId === assignment.id && s.studentId === activeStudentId
  );

  return (
    <div className="space-y-6">
      <BackLink to="/student/assignments" label="Back to Assignments" />
      <PageHeader
        title={assignment.title}
        subtitle={`Due ${assignment.dueDate} · Max ${assignment.maxMarks} marks`}
        actions={
          <Link
            to={`/student/assignments/${assignment.id}/submit`}
            className="rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-700"
          >
            {sub ? "Update Submission" : "Submit Assignment"}
          </Link>
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <p className="text-sm text-slate-700">{assignment.description}</p>
        {sub && (
          <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
            <p className="break-all">
              <strong>Your Submission:</strong> {sub.artifactUrl} ({sub.status.replace("_", " ")})
            </p>
            {sub.marks !== undefined && (
              <p>
                <strong>Marks:</strong> {sub.marks} / {assignment.maxMarks}
              </p>
            )}
            {sub.revisionNote && (
              <p className="text-amber-700">
                <strong>Mentor Revision Note:</strong> {sub.revisionNote}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const SubmitAssignmentScreen: React.FC = () => {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const { assignments, activeStudentId, submitAssignment, masqueradeStudentId } = useLmsStore();
  const navigate = useNavigate();
  const assignment = assignments.find((a) => a.id === assignmentId);
  const [url, setUrl] = useState("");

  if (!assignment) return <BackLink to="/student/assignments" label="Back to Assignments" />;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/student/assignments/${assignment.id}`} label="Back to Assignment Details" />
      <PageHeader title="Submit Assignment" subtitle={assignment.title} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (masqueradeStudentId || !url.trim()) return;
          submitAssignment(assignment.id, activeStudentId, url);
          navigate(`/student/assignments/${assignment.id}`);
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label htmlFor="submit-url" className="block text-xs font-semibold text-slate-700">
            GitHub / Project Link *
          </label>
          <input
            id="submit-url"
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://github.com/your-username/project"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={Boolean(masqueradeStudentId)}
          className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-violet-700"
        >
          {masqueradeStudentId ? "Disabled in Masquerade" : "Submit Work"}
        </button>
      </form>
    </div>
  );
};

export const StudentLogbookOverviewScreen: React.FC = () => {
  const { students, activeStudentId, logs } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const myLogs = logs.filter((l) => l.studentId === student?.id);
  const approvedHrs = myLogs
    .filter((l) => l.status === "approved")
    .reduce((acc, l) => acc + l.hours, 0);

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Daily Logbook"
        subtitle="Track Theory, Practical & Field internship hours."
        actions={
          <Link
            to="/student/logbook/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-700"
          >
            <Plus className="h-4 w-4" />
            Create Daily Log
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Logged"
          value={`${student?.logbookHours || 0} hrs`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Verified"
          value={`${approvedHrs} hrs`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Entries"
          value={myLogs.length}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="blue"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {myLogs.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <GraduationCap className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No daily log entries yet</p>
            <p className="text-xs text-slate-500">
              Start recording your internship hours using the Create Daily Log button above.
            </p>
          </div>
        ) : (
          myLogs.map((entry) => (
            <Link
              key={entry.id}
              to={`/student/logbook/${entry.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">{entry.date}</p>
                  <StatusBadge label={entry.mode} tone="violet" />
                  <StatusBadge label={`${entry.hours}h`} tone="neutral" />
                </div>
                <p className="mt-1 truncate text-xs text-slate-600">{entry.summary}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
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

export const CreateEditDailyLogScreen: React.FC = () => {
  const { logId } = useParams<{ logId?: string }>();
  const { students, activeStudentId, logs, saveStudentLogEntry, masqueradeStudentId } = useLmsStore();
  const navigate = useNavigate();

  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const existing = logId ? logs.find((l) => l.id === logId) : undefined;

  const [date, setDate] = useState(existing?.date || new Date().toISOString().slice(0, 10));
  const [mode, setMode] = useState<DailyLogEntry["mode"]>(existing?.mode || "Practical");
  const [hours, setHours] = useState(existing?.hours || 4);
  const [summary, setSummary] = useState(existing?.summary || "");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to="/student/logbook" label="Back to Daily Logbook" />
      <PageHeader
        title={existing ? "Edit Daily Log" : "Create Daily Log"}
        subtitle="Record your daily internship activity."
      />

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (masqueradeStudentId || !summary.trim() || !student) return;
          setSaving(true);
          setErrorMsg("");
          try {
            const saved = await saveStudentLogEntry({
              id: existing?.id,
              studentId: student.id,
              batchId: student.batchId,
              date,
              mode,
              hours,
              summary,
            });
            navigate(`/student/logbook/${saved.id}`);
          } catch (err: any) {
            setErrorMsg(err?.message || "Failed to save log entry.");
          } finally {
            setSaving(false);
          }
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {errorMsg && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="log-date" className="block text-xs font-semibold text-slate-700">Date</label>
            <input
              id="log-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="log-mode" className="block text-xs font-semibold text-slate-700">Mode</label>
            <select
              id="log-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as DailyLogEntry["mode"])}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="Theory">Theory</option>
              <option value="Practical">Practical</option>
              <option value="Field">Field</option>
            </select>
          </div>
          <div>
            <label htmlFor="log-hours" className="block text-xs font-semibold text-slate-700">Hours</label>
            <input
              id="log-hours"
              type="number"
              min={0.5}
              max={12}
              step={0.5}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value) || 1)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label htmlFor="log-summary" className="block text-xs font-semibold text-slate-700">
            Work Summary *
          </label>
          <textarea
            id="log-summary"
            rows={4}
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Describe what you learned or built today..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={Boolean(masqueradeStudentId) || saving}
          className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-violet-700"
        >
          {masqueradeStudentId
            ? "Disabled in Masquerade"
            : saving
            ? "Saving..."
            : "Save Log Entry"}
        </button>
      </form>
    </div>
  );
};

export const StudentLogEntryDetailsScreen: React.FC = () => {
  const { logId } = useParams<{ logId: string }>();
  const { logs } = useLmsStore();
  const entry = logs.find((l) => l.id === logId);
  if (!entry) return <BackLink to="/student/logbook" label="Back to Daily Logbook" />;

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to="/student/logbook" label="Back to Daily Logbook" />
      <PageHeader
        title={entry.title || "Log Entry Details"}
        subtitle={`${entry.date} · ${entry.mode} · ${entry.hours} hrs`}
        actions={
          <Link
            to={`/student/logbook/${entry.id}/edit`}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Edit Entry
          </Link>
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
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
        <p className="text-sm text-slate-700 whitespace-pre-wrap">{entry.summary}</p>
        {entry.revisionNote && (
          <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            <strong>Mentor Note:</strong> {entry.revisionNote}
          </p>
        )}
      </div>
    </div>
  );
};
