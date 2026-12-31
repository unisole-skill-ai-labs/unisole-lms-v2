import React, { useState } from "react";
import { CheckCircle2, ChevronRight, ClipboardCheck, Plus } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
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

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No assignments created yet.</div>
        ) : (
          list.map((asg) => {
            const subCount = submissions.filter((s) => s.assignmentId === asg.id).length;
            return (
              <Link
                key={asg.id}
                to={`/batches/${batch.id}/assignments/${asg.id}`}
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{asg.title}</p>
                    <p className="text-xs text-slate-500">
                      Due {asg.dueDate} · Max {asg.maxMarks} marks · {subCount} submission(s)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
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
  const { batches, createAssignment } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("2027-01-07");
  const [maxMarks, setMaxMarks] = useState(100);
  const [description, setDescription] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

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
        actions={
          <Link
            to={`/batches/${batch.id}/assignments/${assignment.id}/submissions`}
            className="rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-700"
          >
            View Submissions ({subCount})
          </Link>
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">Instructions</h3>
        <p className="text-sm text-slate-600">
          {assignment.description || "Follow the module guidelines and submit your repository link."}
        </p>
      </div>
    </div>
  );
};

export const AssignmentSubmissionsListScreen: React.FC = () => {
  const { batchId, assignmentId } = useParams<{ batchId: string; assignmentId: string }>();
  const { batches, assignments, submissions, students } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  const assignment = assignments.find((a) => a.id === assignmentId);

  if (!batch || !assignment) {
    return <BackLink to={`/batches/${batchId || ""}/assignments`} label="Back to Assignments" />;
  }

  const list = submissions.filter((s) => s.assignmentId === assignment.id);

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/assignments/${assignment.id}`} label="Back to Assignment Details" />
      <PageHeader
        title="Assignment Submissions List"
        subtitle={`${assignment.title} · ${list.length} submission(s)`}
      />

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
                <div className="flex items-center gap-2.5">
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

