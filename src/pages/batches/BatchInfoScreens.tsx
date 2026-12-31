import React, { useState } from "react";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  FileText,
  GraduationCap,
  MessageSquare,
  Radio,
  Settings,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, EntityNavCard, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const BatchInfoScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const {
    batches,
    mentors,
    students,
    lectures,
    materials,
    assignments,
    logs,
    broadcasts,
    persona,
    isMockMode,
  } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);

  if (!batch) {
    return (
      <div className="space-y-4">
        <BackLink to="/batches" label="Back to Batches" />
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Batch not found.
        </div>
      </div>
    );
  }

  const isAdmin = isMockMode || persona === "admin";
  const mentorName =
    batch.mentorName || mentors.find((m) => m.id === batch.mentorId)?.name || "Unassigned";
  const batchStudents = students.filter((s) => s.batchId === batch.id);
  const batchLectures = lectures.filter((l) => l.batchId === batch.id);
  const batchMaterials = materials.filter((m) => m.batchId === batch.id);
  const batchAssignments = assignments.filter((a) => a.batchId === batch.id);
  const batchLogs = logs.filter((l) => l.batchId === batch.id);
  const batchBroadcasts = broadcasts.filter((b) => b.batchId === batch.id);

  return (
    <div className="space-y-6">
      <BackLink to="/batches" label="Back to Batches" />
      <PageHeader
        title={batch.name}
        subtitle={`${batch.pathway} · ${batch.schedule} · Mentor: ${mentorName}`}
        actions={<StatusBadge label={batch.status} tone={batch.status === "active" ? "success" : "neutral"} />}
      />

      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Students &amp; Academics
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <EntityNavCard
            to={`/batches/${batch.id}/students`}
            title="Batch Students List"
            description={
              isAdmin
                ? "View learners, add/remove students, open Student Profile & Masquerade."
                : "View enrolled learners and open student profiles."
            }
            meta={`${batchStudents.length} enrolled`}
            icon={<Users className="h-5 w-5" />}
            accent="green"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/attendance`}
            title="Batch Attendance Details"
            description="Attendance percentages across enrolled learners."
            meta={batch.attendanceAvg !== null ? `${batch.attendanceAvg}% average` : "Tracking pending"}
            icon={<CalendarCheck className="h-5 w-5" />}
            accent="violet"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/student-performance`}
            title="Batch Student Performance"
            description="Attendance, assignment scores & logbook hours per student."
            meta={batch.completionAvg !== null ? `${batch.completionAvg}% completion` : `${batchLogs.length} log entries`}
            icon={<TrendingUp className="h-5 w-5" />}
            accent="blue"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/lectures`}
            title="Lectures & Transcripts"
            description="Browse sessions, lecture details & full transcripts."
            meta={`${batchLectures.length} ${batchLectures.length === 1 ? "lecture" : "lectures"}`}
            icon={<BookOpen className="h-5 w-5" />}
            accent="blue"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/materials`}
            title="Study Material"
            description="Browse notes, PDFs, slides & code references."
            meta={`${batchMaterials.length} ${batchMaterials.length === 1 ? "resource" : "resources"}`}
            icon={<FileText className="h-5 w-5" />}
            accent="blue"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/assignments`}
            title="Assignments"
            description="Inspect tasks, submissions & send revision notes."
            meta={`${batchAssignments.length} ${batchAssignments.length === 1 ? "assignment" : "assignments"}`}
            icon={<ClipboardCheck className="h-5 w-5" />}
            accent="violet"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/logbooks`}
            title="Logbooks"
            description="Verify Theory / Practical / Field daily logs."
            meta={`${batchLogs.length} ${batchLogs.length === 1 ? "entry" : "entries"}`}
            icon={<GraduationCap className="h-5 w-5" />}
            accent="violet"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/inbox`}
            title="Inbox"
            description="Unified 1-to-1 student chat with attachments & links."
            meta="Direct learner messages"
            icon={<MessageSquare className="h-5 w-5" />}
            accent="orange"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/broadcasts`}
            title="Broadcasts & Telegram"
            description="Send cohort broadcasts & check Telegram link status."
            meta={`${batchBroadcasts.length} ${batchBroadcasts.length === 1 ? "broadcast" : "broadcasts"}`}
            icon={<Radio className="h-5 w-5" />}
            accent="orange"
          />
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          {isAdmin ? "Batch Controls" : "Insights"}
        </h2>
        <div className={`grid grid-cols-1 gap-4 ${isAdmin ? "sm:grid-cols-3" : "sm:grid-cols-1 max-w-md"}`}>
          <EntityNavCard
            to={`/batches/${batch.id}/performance`}
            title="Batch Performance"
            description="Overall cohort metrics & logged hours."
            meta={
              batch.attendanceAvg !== null
                ? `${batch.attendanceAvg}% att.`
                : `${batchStudents.length} enrolled · ${batchLogs.reduce((a, l) => a + l.hours, 0)} hrs`
            }
            icon={<BarChart3 className="h-5 w-5" />}
            accent="blue"
          />
          {isAdmin && (
            <>
              <EntityNavCard
                to={`/batches/${batch.id}/transfer`}
                title="Batch Settings"
                description="Update cohort schedule or lifecycle status."
                meta="Schedule & status"
                icon={<Settings className="h-5 w-5" />}
                accent="orange"
              />
              <EntityNavCard
                to={`/batches/${batch.id}/remove`}
                title="Remove Batch"
                description="Permanently remove this cohort."
                meta="Destructive action"
                icon={<Trash2 className="h-5 w-5" />}
                accent="orange"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const BatchPerformanceScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, logs } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const count = students.filter((s) => s.batchId === batch.id).length;
  const totalHours = logs
    .filter((l) => l.batchId === batch.id)
    .reduce((acc, l) => acc + l.hours, 0);

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader title="Batch Performance" subtitle={`${batch.name}`} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Avg Attendance"
          value={batch.attendanceAvg !== null ? `${batch.attendanceAvg}%` : "—"}
          hint={batch.attendanceAvg === null ? "Attendance tracking not recorded yet" : undefined}
          icon={<CalendarCheck className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Curriculum Completion"
          value={batch.completionAvg !== null ? `${batch.completionAvg}%` : "—"}
          hint={batch.completionAvg === null ? "Completion tracking pending" : undefined}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Logged Internship Hours"
          value={`${totalHours} hrs`}
          hint={`Across ${count} ${count === 1 ? "student" : "students"}`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="green"
        />
      </div>
    </div>
  );
};

export const TransferBatchScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, updateBatchInfo } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);
  const [schedule, setSchedule] = useState(batch?.schedule || "");
  const [status, setStatus] = useState<"active" | "upcoming" | "completed">(
    batch?.status || "active"
  );
  const [saving, setSaving] = useState(false);

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Batch Settings"
        subtitle="Update cohort schedule or lifecycle status (mentor handoff is under Mentor Management)."
      />

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            await updateBatchInfo(batch.id, { schedule, status });
            navigate(`/batches/${batch.id}`);
          } finally {
            setSaving(false);
          }
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label htmlFor="batch-settings-schedule" className="block text-xs font-semibold text-slate-700">
            Class Schedule
          </label>
          <input
            id="batch-settings-schedule"
            type="text"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="batch-settings-status" className="block text-xs font-semibold text-slate-700">
            Cohort Status
          </label>
          <select
            id="batch-settings-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as "active" | "upcoming" | "completed")}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
          >
            <option value="active">Active</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <Link
            to={`/batches/${batch.id}`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
};

export const RemoveBatchScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, removeBatch, isMockMode } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);
  const [removing, setRemoving] = useState(false);

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const affectedCount = students.filter((s) => s.batchId === batch.id).length;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader title="Remove Batch" subtitle="Confirm permanent batch removal." />

      <div className="rounded-xl border border-rose-200 bg-white p-6 shadow-sm space-y-4">
        <p className="text-sm text-slate-700">
          Are you sure you want to remove <strong>{batch.name}</strong>? This will unenroll{" "}
          {affectedCount} {affectedCount === 1 ? "student" : "students"} from this cohort
          {isMockMode ? " in this local preview." : "."}
        </p>
        <div className="flex items-center justify-end gap-2.5">
          <Link
            to={`/batches/${batch.id}`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="button"
            disabled={removing}
            onClick={async () => {
              setRemoving(true);
              try {
                await removeBatch(batch.id);
                navigate("/batches");
              } finally {
                setRemoving(false);
              }
            }}
            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {removing ? "Removing..." : "Confirm Remove"}
          </button>
        </div>
      </div>
    </div>
  );
};
