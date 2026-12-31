import React, { useState } from "react";
import { Bell, CheckCircle2, ChevronRight, ClipboardCheck, Loader2, Plus } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const AssignmentsListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, assignments, submissions } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const list = assignments.filter((a) => a.batchId === batch.id);

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Assignments List"
        subtitle={`${batch.name} · ${list.length} ${list.length === 1 ? "assignment" : "assignments"}`}
        actions={
          <Link
            to={`/batches/${batch.id}/assignments/new`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create New Assignment
          </Link>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <ClipboardCheck className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No assignments created yet</p>
            <p className="text-xs text-slate-500">Create your first task or lab for this cohort.</p>
          </div>
        ) : (
          list.map((asg) => {
            const subCount = submissions.filter((s) => s.assignmentId === asg.id).length;
            const pendingCount = submissions.filter(
              (s) => s.assignmentId === asg.id && s.status === "pending"
            ).length;
            return (
              <Link
                key={asg.id}
                to={`/batches/${batch.id}/assignments/${asg.id}`}
                className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5 transition-all hover:bg-slate-50 active:scale-[0.995]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 border border-violet-100">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{asg.title}</p>
                    <p className="text-xs text-slate-500">
                      Due <span className="font-mono">{asg.dueDate}</span> · Max{" "}
                      <span className="font-mono">{asg.maxMarks}</span> ·{" "}
                      <span className="font-mono">{subCount}</span>{" "}
                      {subCount === 1 ? "submission" : "submissions"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {pendingCount > 0 && (
                    <StatusBadge label={`${pendingCount} to review`} tone="warning" />
                  )}
                  <StatusBadge label={asg.status} tone="success" />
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

export const CreateNewAssignmentScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, createAssignment, createBroadcast } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("2027-01-07");
  const [maxMarks, setMaxMarks] = useState(100);
  const [description, setDescription] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [notifyStudents, setNotifyStudents] = useState(true);
  const [customMessage, setCustomMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const defaultNotificationTitle = `New Assignment: ${title.trim() || "Assignment"}`;
  const defaultNotificationBody = [
    `📝 New Assignment Posted — ${batch.name}`,
    ``,
    `Title: ${title.trim() || "[Assignment Title]"}`,
    `Due Date: ${dueDate || "[Due Date]"}`,
    `Max Marks: ${maxMarks}`,
    ...(attachmentUrl.trim() ? [`Brief / Link: ${attachmentUrl.trim()}`] : []),
    ...(description.trim() ? [``, description.trim()] : []),
    ``,
    `Please submit before the deadline!`,
  ].join("\n");
  const notificationBody = customMessage ?? defaultNotificationBody;

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to={`/batches/${batch.id}/assignments`} label="Back to Assignments List" />
      <PageHeader title="Create New Assignment" subtitle={`Publish an assignment for ${batch.name}.`} />

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim()) return;
          setSubmitting(true);
          setErrorMsg("");
          try {
            const created = await createAssignment(batch.id, {
              title,
              dueDate,
              maxMarks,
              description,
              attachmentUrl: attachmentUrl.trim() || undefined,
            });
            if (notifyStudents && notificationBody.trim()) {
              try {
                await createBroadcast(batch.id, {
                  title: defaultNotificationTitle,
                  message: notificationBody.trim(),
                  channel: "In-App + Telegram",
                });
              } catch {
                // Assignment is already created; do not block navigation if broadcast fails
              }
            }
            navigate(`/batches/${batch.id}/assignments/${created.id}`);
          } catch (err: any) {
            setErrorMsg(err?.message || "Failed to create assignment.");
          } finally {
            setSubmitting(false);
          }
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {errorMsg && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>
        )}
        <div>
          <label htmlFor="asg-title" className="block text-xs font-semibold text-slate-700">Title *</label>
          <input
            id="asg-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Lab 04: FastAPI CRUD Endpoint"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="asg-due" className="block text-xs font-semibold text-slate-700">Due Date</label>
            <input
              id="asg-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="asg-marks" className="block text-xs font-semibold text-slate-700">Max Marks</label>
            <input
              id="asg-marks"
              type="number"
              min={10}
              max={500}
              value={maxMarks}
              onChange={(e) => setMaxMarks(Number(e.target.value) || 100)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label htmlFor="asg-url" className="block text-xs font-semibold text-slate-700">
            Attachment / Brief URL (optional)
          </label>
          <input
            id="asg-url"
            type="url"
            value={attachmentUrl}
            onChange={(e) => setAttachmentUrl(e.target.value)}
            placeholder="https://github.com/... or https://docs.google.com/..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="asg-desc" className="block text-xs font-semibold text-slate-700">Instructions</label>
          <textarea
            id="asg-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Clear acceptance criteria..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyStudents}
                onChange={(e) => setNotifyStudents(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 shrink-0"
              />
              <span>
                <strong className="text-slate-900">Notify students (In-App + Telegram)</strong>
                <br />
                Sends a broadcast alert with assignment details and due date to this batch.
              </span>
            </label>
            {notifyStudents && customMessage !== null && (
              <button
                type="button"
                onClick={() => setCustomMessage(null)}
                className="shrink-0 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Reset template
              </button>
            )}
          </div>
          {notifyStudents && (
            <div>
              <label htmlFor="asg-notify-template" className="sr-only">
                Notification template
              </label>
              <textarea
                id="asg-notify-template"
                rows={7}
                value={notificationBody}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Link
            to={`/batches/${batch.id}/assignments`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? "Publishing..." : "Publish Assignment"}
          </button>
        </div>
      </form>
    </div>
  );
};

export const AssignmentDetailsScreen: React.FC = () => {
  const { batchId, assignmentId } = useParams<{ batchId: string; assignmentId: string }>();
  const { batches, assignments, submissions } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  const assignment = assignments.find((a) => a.id === assignmentId);

  if (!batch || !assignment) {
    return <BackLink to={`/batches/${batchId || ""}/assignments`} label="Back to Assignments" />;
  }

  const subCount = submissions.filter((s) => s.assignmentId === assignment.id).length;

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/assignments`} label="Back to Assignments List" />
      <PageHeader
        title={assignment.title}
        subtitle={`Due ${assignment.dueDate} · Max ${assignment.maxMarks} marks`}
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">Instructions</h3>
        <p className="text-sm text-slate-600">
          {assignment.description || "Follow the module guidelines and submit your repository link."}
        </p>
      </div>

      <div>
        <Link
          to={`/batches/${batch.id}/assignments/${assignment.id}/submissions`}
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition-colors"
        >
          <ClipboardCheck className="h-4 w-4" />
          View Submissions ({subCount})
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
};

export const AssignmentSubmissionsListScreen: React.FC = () => {
  const { batchId, assignmentId } = useParams<{ batchId: string; assignmentId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { batches, assignments, submissions, students, createBroadcast, persona } = useLmsStore();
  const initialTab = searchParams.get("tab") === "not_submitted" ? "not_submitted" : "submitted";
  const [tab, setTab] = useState<"submitted" | "not_submitted">(initialTab);
  const [notifying, setNotifying] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const batch = batches.find((b) => b.id === batchId);
  const assignment = assignments.find((a) => a.id === assignmentId);

  if (!batch || !assignment) {
    return <BackLink to={`/batches/${batchId || ""}/assignments`} label="Back to Assignments" />;
  }

  const list = submissions.filter((s) => s.assignmentId === assignment.id);
  const submittedIds = new Set(list.map((s) => s.studentId));
  const notSubmitted = students.filter(
    (st) => st.batchId === batch.id && !submittedIds.has(st.id)
  );

  const switchTab = (next: "submitted" | "not_submitted") => {
    setTab(next);
    setNotifyMsg(null);
    setSearchParams(next === "not_submitted" ? { tab: "not_submitted" } : {}, { replace: true });
  };

  const handleNotifyAll = async () => {
    if (notSubmitted.length === 0 || notifying) return;
    setNotifying(true);
    setNotifyMsg(null);
    try {
      await createBroadcast(batch.id, {
        title: `Reminder: Submit ${assignment.title}`,
        message: `Hi everyone, this is a friendly reminder to submit "${assignment.title}" (due ${assignment.dueDate}). ${notSubmitted.length} learner(s) still have a pending submission.`,
        channel: "In-App + Telegram",
      });
      setNotifyMsg({
        tone: "success",
        text: `Broadcast reminder sent to notify ${notSubmitted.length} pending student(s).`,
      });
    } catch (err: any) {
      setNotifyMsg({
        tone: "error",
        text: err?.message || "Failed to send reminder broadcast.",
      });
    } finally {
      setNotifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/assignments/${assignment.id}`} label="Back to Assignment Details" />
      <PageHeader
        title="Assignment Submissions List"
        subtitle={`${assignment.title} · ${list.length} submitted · ${notSubmitted.length} left`}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => switchTab("submitted")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
              tab === "submitted"
                ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
            }`}
          >
            Submitted
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                tab === "submitted" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              {list.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => switchTab("not_submitted")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
              tab === "not_submitted"
                ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
            }`}
          >
            Not Submitted
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                tab === "not_submitted" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              {notSubmitted.length}
            </span>
          </button>
        </div>

        {tab === "not_submitted" && notSubmitted.length > 0 && (
          <button
            type="button"
            disabled={notifying}
            onClick={() => void handleNotifyAll()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {notifying ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Bell className="h-3.5 w-3.5" />
            )}
            {notifying ? "Sending..." : `Notify All (${notSubmitted.length})`}
          </button>
        )}
      </div>

      {notifyMsg && (
        <p
          className={`rounded-lg border px-4 py-2.5 text-xs font-medium ${
            notifyMsg.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {notifyMsg.text}
        </p>
      )}

      {tab === "submitted" ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
          {list.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No submissions yet.</div>
          ) : (
            list.map((sub) => {
              const student = students.find((st) => st.id === sub.studentId);
              const displayName = sub.studentName || student?.name || "Student";
              const displayRoll = sub.rollNumber || student?.rollNumber || "";
              return (
                <Link
                  key={sub.id}
                  to={`/batches/${batch.id}/assignments/${assignment.id}/submissions/${sub.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {displayName} {displayRoll ? `(${displayRoll})` : ""}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      Submitted {sub.submittedAt} · {sub.artifactUrl}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <StatusBadge
                      label={sub.status.replace("_", " ")}
                      tone={
                        sub.status === "approved"
                          ? "success"
                          : sub.status === "revision_requested"
                          ? "warning"
                          : "info"
                      }
                    />
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                </Link>
              );
            })
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
          {notSubmitted.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              All students in this batch have submitted.
            </div>
          ) : (
            notSubmitted.map((st) => (
              <Link
                key={st.id}
                to={`/batches/${batch.id}/students/${st.id}`}
                state={{
                  backTo: `/batches/${batch.id}/assignments/${assignment.id}/submissions?tab=not_submitted`,
                  backLabel: "Back to Not Submitted List",
                }}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {st.name} {st.rollNumber ? `(${st.rollNumber})` : ""}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {[st.collegeName, st.email || (persona === "admin" ? st.phone : "")].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <StatusBadge label="not submitted" tone="neutral" />
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export const StudentAssignmentReviewScreen: React.FC = () => {
  const { batchId, assignmentId, submissionId } = useParams<{
    batchId: string;
    assignmentId: string;
    submissionId: string;
  }>();
  const { batches, assignments, submissions, students, reviewSubmission } = useLmsStore();
  const navigate = useNavigate();

  const batch = batches.find((b) => b.id === batchId);
  const assignment = assignments.find((a) => a.id === assignmentId);
  const submission = submissions.find((s) => s.id === submissionId);
  const student = students.find((st) => st.id === submission?.studentId);
  const [marks, setMarks] = useState(submission?.marks ?? 90);

  if (!batch || !assignment || !submission) {
    return (
      <BackLink
        to={`/batches/${batchId || ""}/assignments/${assignmentId || ""}/submissions`}
        label="Back to Submissions"
      />
    );
  }

  return (
    <div className="max-w-xl space-y-6">
      <BackLink
        to={`/batches/${batch.id}/assignments/${assignment.id}/submissions`}
        label="Back to Submissions List"
      />
      <PageHeader
        title="Student Assignment Review"
        subtitle={`${student?.name || "Student"} · ${assignment.title}`}
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="text-sm text-slate-600 space-y-1">
          <p>
            <span className="font-semibold text-slate-900">Artifact Link:</span>{" "}
            <span className="font-mono text-xs text-blue-600">{submission.artifactUrl}</span>
          </p>
          <p>
            <span className="font-semibold text-slate-900">Submitted At:</span>{" "}
            {submission.submittedAt}
          </p>
          {submission.revisionNote && (
            <p className="text-amber-700">
              <span className="font-semibold">Last Revision Note:</span> {submission.revisionNote}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Marks (out of {assignment.maxMarks})
          </label>
          <input
            type="number"
            min={0}
            max={assignment.maxMarks}
            value={marks}
            onChange={(e) => setMarks(Number(e.target.value) || 0)}
            className="mt-1.5 w-36 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <Link
            to={`/batches/${batch.id}/assignments/${assignment.id}/submissions/${submission.id}/revision`}
            className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            Request Revision
          </Link>
          <button
            type="button"
            onClick={() => {
              reviewSubmission(submission.id, "approved", marks);
              navigate(`/batches/${batch.id}/assignments/${assignment.id}/submissions`);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4" />
            Approve &amp; Save Marks
          </button>
        </div>
      </div>
    </div>
  );
};

export const AssignmentRevisionNoteScreen: React.FC = () => {
  const { batchId, assignmentId, submissionId } = useParams<{
    batchId: string;
    assignmentId: string;
    submissionId: string;
  }>();
  const { batches, assignments, submissions, reviewSubmission } = useLmsStore();
  const navigate = useNavigate();

  const batch = batches.find((b) => b.id === batchId);
  const assignment = assignments.find((a) => a.id === assignmentId);
  const submission = submissions.find((s) => s.id === submissionId);
  const [note, setNote] = useState(submission?.revisionNote || "");

  if (!batch || !assignment || !submission) {
    return <BackLink to={`/batches/${batchId || ""}/assignments`} label="Back to Assignments" />;
  }

  return (
    <div className="max-w-lg space-y-6">
      <BackLink
        to={`/batches/${batch.id}/assignments/${assignment.id}/submissions/${submission.id}`}
        label="Back to Assignment Review"
      />
      <PageHeader title="Assignment Revision Note" subtitle="Explain what the learner needs to fix." />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!note.trim()) return;
          reviewSubmission(submission.id, "revision_requested", undefined, note.trim());
          navigate(`/batches/${batch.id}/assignments/${assignment.id}/submissions`);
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
            placeholder="e.g. Add input validation for negative numbers and resubmit."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>
        <div className="flex items-center justify-end gap-2.5">
          <Link
            to={`/batches/${batch.id}/assignments/${assignment.id}/submissions/${submission.id}`}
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

