import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronRight,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Plus,
  Printer,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { AnimatedProgressBar } from "@/components/ui/Motion";
import { useLmsStore } from "@/data/mockDb";
import type { DailyLogEntry } from "@/types/lms";

const LOGBOOK_TARGET_HOURS = 120;
const ALLOWED_UPLOAD_EXT = /\.(pdf|png|jpg|jpeg|webp|txt|md|zip|py|js|ts|docx)$/i;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const StudentAssignmentsListScreen: React.FC = () => {
  const { students, activeStudentId, assignments, submissions } = useLmsStore();
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");
  const student = students.find((s) => s.id === activeStudentId);
  const hasBatch = Boolean(student?.batchId);
  const allBatchAssignments = hasBatch
    ? assignments.filter((a) => a.batchId === student?.batchId)
    : [];

  const counts = useMemo(() => {
    let completed = 0;
    let pending = 0;
    for (const asg of allBatchAssignments) {
      const sub = submissions.find(
        (s) => s.assignmentId === asg.id && s.studentId === student?.id
      );
      if (sub?.status === "approved") completed += 1;
      else pending += 1;
    }
    return { all: allBatchAssignments.length, pending, completed };
  }, [allBatchAssignments, submissions, student?.id]);

  const list = allBatchAssignments.filter((asg) => {
    if (filter === "all") return true;
    const sub = submissions.find(
      (s) => s.assignmentId === asg.id && s.studentId === student?.id
    );
    return filter === "completed" ? sub?.status === "approved" : sub?.status !== "approved";
  });

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Assignments"
        subtitle={
          hasBatch
            ? `${allBatchAssignments.length} ${allBatchAssignments.length === 1 ? "assignment" : "assignments"}`
            : "Batch assignment pending"
        }
      />

      {hasBatch && allBatchAssignments.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "pending", label: "Pending", count: counts.pending },
              { key: "completed", label: "Completed", count: counts.completed },
              { key: "all", label: "All", count: counts.all },
            ] as const
          ).map((chip) => {
            const active = filter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilter(chip.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {chip.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <ClipboardCheck className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              {!hasBatch
                ? "You aren't assigned to a batch yet"
                : allBatchAssignments.length === 0
                ? "No assignments yet"
                : filter === "pending"
                ? "You're all caught up!"
                : "No completed assignments yet"}
            </p>
            <p className="text-xs text-slate-500">
              {!hasBatch
                ? "Once you're added to a cohort, your labs and project assignments will show up here."
                : allBatchAssignments.length === 0
                ? "Your upcoming labs and project tasks will appear here."
                : filter === "pending"
                ? "All current batch assignments have been approved."
                : "Finish and get an assignment approved to see it here."}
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
                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 active:scale-[0.995] transition-all"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{asg.title}</p>
                    <p className="text-xs text-slate-500">
                      Due <span className="font-mono">{asg.dueDate}</span> · Max{" "}
                      <span className="font-mono">{asg.maxMarks}</span> marks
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
            className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-violet-700"
          >
            {sub ? "Update Submission" : "Submit Assignment"}
          </Link>
        }
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="rich-content">{assignment.description}</div>
        {sub && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-slate-900">Your Submission</strong>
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
            </div>
            <p className="break-all">
              <strong>Link:</strong>{" "}
              <a
                href={sub.artifactUrl}
                target="_blank"
                rel="noreferrer"
                className="text-indigo-600 hover:underline"
              >
                {sub.artifactUrl}
              </a>
            </p>
            {sub.text && <p className="text-slate-700 whitespace-pre-wrap">{sub.text}</p>}
            {sub.extraLinks && sub.extraLinks.length > 0 && (
              <div className="space-y-1">
                <strong>Additional Links:</strong>
                <ul className="list-disc pl-4 space-y-0.5">
                  {sub.extraLinks.map((lnk) => (
                    <li key={lnk} className="break-all">
                      <a
                        href={lnk}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 hover:underline"
                      >
                        {lnk}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {sub.attachments && sub.attachments.length > 0 && (
              <div className="space-y-1">
                <strong>Attachments:</strong>
                <ul className="space-y-0.5">
                  {sub.attachments.map((att, i) => (
                    <li key={`${att.name}-${i}`} className="flex items-center gap-1.5 text-slate-700">
                      <FileText className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                      <span>{att.name}</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        ({Math.max(1, Math.round(att.sizeBytes / 1024))} KB)
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {sub.marks !== undefined && (
              <p>
                <strong>Marks:</strong>{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {sub.marks} / {assignment.maxMarks}
                </span>
              </p>
            )}
            {sub.revisionNote && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-800">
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
  const { assignments, submissions, activeStudentId, submitAssignment, masqueradeStudentId } =
    useLmsStore();
  const navigate = useNavigate();
  const assignment = assignments.find((a) => a.id === assignmentId);
  const existingSub = submissions.find(
    (s) => s.assignmentId === assignmentId && s.studentId === activeStudentId
  );

  const [url, setUrl] = useState(existingSub?.artifactUrl || "");
  const [extraLinks, setExtraLinks] = useState<string[]>(existingSub?.extraLinks || []);
  const [newLink, setNewLink] = useState("");
  const [notes, setNotes] = useState(existingSub?.text || "");
  const [files, setFiles] = useState<File[]>([]);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (existingSub?.artifactUrl) setUrl(existingSub.artifactUrl);
    if (existingSub?.text) setNotes(existingSub.text);
  }, [existingSub?.artifactUrl, existingSub?.text]);

  if (!assignment) return <BackLink to="/student/assignments" label="Back to Assignments" />;

  const addExtraLink = () => {
    const trimmed = newLink.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/\S+$/i.test(trimmed)) {
      setFormError("Please enter a valid http(s):// URL.");
      return;
    }
    if (extraLinks.includes(trimmed) || trimmed === url.trim()) {
      setFormError("This link is already added.");
      return;
    }
    if (extraLinks.length >= 4) {
      setFormError("You can add up to 4 additional links.");
      return;
    }
    setFormError("");
    setExtraLinks((prev) => [...prev, trimmed]);
    setNewLink("");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;
    for (const f of selected) {
      if (!ALLOWED_UPLOAD_EXT.test(f.name)) {
        setFormError(`Unsupported file type: ${f.name}`);
        return;
      }
      if (f.size > MAX_UPLOAD_BYTES) {
        setFormError(`${f.name} exceeds the 10 MB limit.`);
        return;
      }
    }
    setFormError("");
    setFiles((prev) => [...prev, ...selected].slice(0, 5));
    e.target.value = "";
  };

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to={`/student/assignments/${assignment.id}`} label="Back to Assignment Details" />
      <PageHeader
        title={existingSub ? "Update Submission" : "Submit Assignment"}
        subtitle={assignment.title}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (masqueradeStudentId) return;
          const trimmedUrl = url.trim();
          if (!/^https?:\/\/\S+$/i.test(trimmedUrl)) {
            setFormError("Please enter a valid primary http(s):// project or repository URL.");
            return;
          }
          setFormError("");
          submitAssignment(assignment.id, activeStudentId, trimmedUrl, {
            text: notes,
            extraLinks,
            attachments: files.map((f) => ({
              name: f.name,
              sizeBytes: f.size,
              mimeType: f.type || "application/octet-stream",
            })),
          });
          navigate(`/student/assignments/${assignment.id}`);
        }}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {formError && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {formError}
          </p>
        )}

        <div>
          <label htmlFor="submit-url" className="block text-xs font-semibold text-slate-700">
            Primary GitHub / Project Link *
          </label>
          <input
            id="submit-url"
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://github.com/your-username/project"
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="submit-notes" className="block text-xs font-semibold text-slate-700">
            Explanation / Notes (Optional)
          </label>
          <textarea
            id="submit-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Briefly summarize what you built or any setup instructions..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="extra-link" className="block text-xs font-semibold text-slate-700">
            Additional Links (Optional)
          </label>
          <div className="flex gap-2">
            <input
              id="extra-link"
              type="url"
              value={newLink}
              onChange={(e) => setNewLink(e.target.value)}
              placeholder="https://demo-link.example.com"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
            />
            <button
              type="button"
              onClick={addExtraLink}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
          {extraLinks.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {extraLinks.map((lnk) => (
                <div
                  key={lnk}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                >
                  <span className="truncate text-indigo-700">{lnk}</span>
                  <button
                    type="button"
                    onClick={() => setExtraLinks((prev) => prev.filter((x) => x !== lnk))}
                    className="text-slate-400 hover:text-rose-600"
                    aria-label="Remove link"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="block text-xs font-semibold text-slate-700">
            Attach Supporting Files (Optional · max 10 MB each)
          </p>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-4 text-xs font-medium text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/40 transition-colors">
            <Upload className="h-4 w-4 text-slate-500" />
            <span>Select PDF, image, doc, zip, or code file</span>
            <input
              type="file"
              multiple
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
          {files.length > 0 && (
            <div className="space-y-1.5">
              {files.map((f, i) => (
                <div
                  key={`${f.name}-${i}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                    <span className="truncate text-slate-700">{f.name}</span>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">
                      {(f.size / 1024).toFixed(0)} KB
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-slate-400 hover:text-rose-600"
                    aria-label="Remove file"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={Boolean(masqueradeStudentId)}
          className="rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm disabled:opacity-50 hover:bg-violet-700 transition-colors"
        >
          {masqueradeStudentId
            ? "Disabled in Masquerade"
            : existingSub
            ? "Update Submission"
            : "Submit Work"}
        </button>
      </form>
    </div>
  );
};

export const StudentLogbookOverviewScreen: React.FC = () => {
  const { students, activeStudentId, logs, batches } = useLmsStore();
  const [modeFilter, setModeFilter] = useState<"All" | DailyLogEntry["mode"]>("All");
  const [previewOpen, setPreviewOpen] = useState(false);

  const student = students.find((s) => s.id === activeStudentId);
  const batch = student?.batchId ? batches.find((b) => b.id === student.batchId) : undefined;
  const myLogs = logs.filter((l) => l.studentId === student?.id);
  const filteredLogs =
    modeFilter === "All" ? myLogs : myLogs.filter((l) => l.mode === modeFilter);

  const totalHours = student?.logbookHours || 0;
  const targetHours = batch?.targetLogbookHours || LOGBOOK_TARGET_HOURS;
  const approvedHrs = myLogs
    .filter((l) => l.status === "approved")
    .reduce((acc, l) => acc + l.hours, 0);
  const pct = Math.min(100, Math.round((totalHours / targetHours) * 100));

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Daily Logbook"
        subtitle="Track Theory, Practical & Field internship hours."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {myLogs.length > 0 && (
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Preview Official A4
              </button>
            )}
            <Link
              to="/student/logbook/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-violet-700"
            >
              <Plus className="h-4 w-4" />
              Create Daily Log
            </Link>
          </div>
        }
      />

      {/* 120-hour internship progress target bar */}
      <div className="bento-surface rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-slate-900">
              {targetHours}-Hour Internship Logbook Progress
            </p>
            <p className="text-[11px] text-slate-500">
              <span className="font-mono font-semibold text-slate-700">{approvedHrs} hrs</span>{" "}
              verified ·{" "}
              <span className="font-mono">
                {Math.max(0, targetHours - totalHours)} hrs
              </span>{" "}
              remaining
            </p>
          </div>
          <span className="rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-violet-700">
            {totalHours} / {targetHours} hrs ({pct}%)
          </span>
        </div>
        <AnimatedProgressBar percent={pct} tone="violet" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Logged"
          value={`${totalHours} hrs`}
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

      {/* Category tabs */}
      {myLogs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {(["All", "Theory", "Practical", "Field"] as const).map((tab) => {
            const count =
              tab === "All" ? myLogs.length : myLogs.filter((l) => l.mode === tab).length;
            const active = modeFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setModeFilter(tab)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                  active
                    ? "border-violet-600 bg-violet-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                {tab}
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {filteredLogs.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <GraduationCap className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              {myLogs.length === 0
                ? "No daily log entries yet"
                : `No ${modeFilter} log entries yet`}
            </p>
            <p className="text-xs text-slate-500">
              {myLogs.length === 0
                ? "Start recording your internship hours using the Create Daily Log button above."
                : "Switch tabs or create a new log entry under this category."}
            </p>
          </div>
        ) : (
          filteredLogs.map((entry) => (
            <Link
              key={entry.id}
              to={`/student/logbook/${entry.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-sm font-semibold text-slate-900">{entry.date}</p>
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

      {/* Official A4 Logbook Preview Modal */}
      {previewOpen && student && (
        <div
          className="print-only-modal fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="print-sheet flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Official Internship Logbook Preview (A4)
                </h2>
                <p className="text-xs text-slate-500">
                  Print or save as PDF for college submission.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label="Close preview"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-6 sm:p-8 space-y-6 text-xs text-slate-800">
              <div className="border-b-2 border-slate-900 pb-4 flex flex-wrap justify-between gap-4">
                <div>
                  <p className="text-lg font-bold tracking-tight text-slate-900">
                    UNISOLE INTERNSHIP DAILY LOGBOOK
                  </p>
                  <p className="mt-1 text-slate-600">
                    {batch ? `${batch.name} (${batch.code})` : "Cohort Logbook"}
                  </p>
                </div>
                <div className="text-right font-mono">
                  <p>
                    <strong>Total:</strong> {totalHours} / {targetHours} hrs
                  </p>
                  <p>
                    <strong>Verified:</strong> {approvedHrs} hrs
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 border border-slate-200">
                <p>
                  <strong>Student:</strong> {student.name}
                </p>
                <p>
                  <strong>Roll Number:</strong> {student.rollNumber || "—"}
                </p>
                <p>
                  <strong>College:</strong> {student.collegeName || "—"}
                </p>
                <p>
                  <strong>Phone:</strong> {student.phone || "—"}
                </p>
              </div>

              <table className="w-full border-collapse border border-slate-300 text-left">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-3 py-2 font-semibold">Date</th>
                    <th className="border border-slate-300 px-3 py-2 font-semibold">Mode</th>
                    <th className="border border-slate-300 px-3 py-2 font-semibold">Hours</th>
                    <th className="border border-slate-300 px-3 py-2 font-semibold">Work Summary</th>
                    <th className="border border-slate-300 px-3 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myLogs.map((entry) => (
                    <tr key={entry.id}>
                      <td className="border border-slate-300 px-3 py-2 font-mono whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 whitespace-nowrap">
                        {entry.mode}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 font-mono whitespace-nowrap">
                        {entry.hours}h
                      </td>
                      <td className="border border-slate-300 px-3 py-2">{entry.summary}</td>
                      <td className="border border-slate-300 px-3 py-2 capitalize whitespace-nowrap">
                        {entry.status.replace("_", " ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const CreateEditDailyLogScreen: React.FC = () => {
  const { logId } = useParams<{ logId?: string }>();
  const { students, activeStudentId, logs, saveStudentLogEntry, masqueradeStudentId } = useLmsStore();
  const navigate = useNavigate();

  const student = students.find((s) => s.id === activeStudentId);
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
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {errorMsg && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="log-date" className="block text-xs font-semibold text-slate-700">Date</label>
            <input
              id="log-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="log-mode" className="block text-xs font-semibold text-slate-700">Mode</label>
            <select
              id="log-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as DailyLogEntry["mode"])}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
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
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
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
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={Boolean(masqueradeStudentId) || saving}
          className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-violet-700"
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
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Edit Entry
          </Link>
        }
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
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
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <strong>Mentor Note:</strong> {entry.revisionNote}
          </p>
        )}
      </div>
    </div>
  );
};
