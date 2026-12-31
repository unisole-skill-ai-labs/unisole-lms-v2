import React, { useState } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  FileText,
  GraduationCap,
  MessageSquare,
  Radio,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, EntityNavCard, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const BatchInfoScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, mentors, students, lectures, materials, assignments, logs, broadcasts, updateBatchInfo } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  const [editingCap, setEditingCap] = useState(false);
  const [capVal, setCapVal] = useState<string>(String(batch?.capacity ?? 45));
  const [savingCap, setSavingCap] = useState(false);
  const [capErr, setCapErr] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState<string>(batch?.name || "");
  const [savingName, setSavingName] = useState(false);
  const [nameErr, setNameErr] = useState("");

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

  const mentor = mentors.find((m) => m.id === batch.mentorId);
  const batchStudents = students.filter((s) => s.batchId === batch.id);
  const batchLectures = lectures.filter((l) => l.batchId === batch.id);
  const batchMaterials = materials.filter((m) => m.batchId === batch.id);
  const batchAssignments = assignments.filter((a) => a.batchId === batch.id);
  const batchLogs = logs.filter((l) => l.batchId === batch.id);
  const batchBroadcasts = broadcasts.filter((b) => b.batchId === batch.id);

  const handleSaveCap = async () => {
    const parsed = Number(capVal);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 200) {
      setCapErr("1–200 only");
      return;
    }
    setSavingCap(true);
    setCapErr("");
    try {
      await updateBatchInfo(batch.id, { capacity: parsed });
      setEditingCap(false);
    } catch (err: any) {
      setCapErr(err?.message || "Failed");
    } finally {
      setSavingCap(false);
    }
  };

  const handleSaveName = async () => {
    const trimmed = nameVal.trim();
    if (trimmed.length < 2) {
      setNameErr("Min 2 chars");
      return;
    }
    setSavingName(true);
    setNameErr("");
    try {
      await updateBatchInfo(batch.id, { name: trimmed });
      setEditingName(false);
    } catch (err: any) {
      setNameErr(err?.message || "Failed");
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="space-y-6">
      <BackLink to="/batches" label="Back to Batches" />
      <PageHeader
        title={batch.name}
        subtitle={`${batch.code} · ${batch.pathway} · ${batch.schedule} · Capacity: ${batchStudents.length}/${batch.capacity ?? 45} · Mentor: ${
          mentor?.name || "Unassigned"
        }`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {editingName ? (
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 shadow-sm">
                <span className="text-[11px] font-medium text-slate-600">Name:</span>
                <input
                  type="text"
                  value={nameVal}
                  onChange={(e) => setNameVal(e.target.value)}
                  className="w-40 rounded border border-slate-300 px-2 py-0.5 text-xs font-semibold text-slate-800"
                />
                <button
                  type="button"
                  disabled={savingName}
                  onClick={handleSaveName}
                  className="rounded bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingName ? "..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingName(false);
                    setNameErr("");
                  }}
                  className="text-[11px] text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                {nameErr && <span className="text-[11px] text-rose-600">{nameErr}</span>}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNameVal(batch.name);
                  setEditingName(true);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit Name
              </button>
            )}
            {editingCap ? (
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 shadow-sm">
                <span className="text-[11px] font-medium text-slate-600">Cap:</span>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={capVal}
                  onChange={(e) => setCapVal(e.target.value)}
                  className="w-14 rounded border border-slate-300 px-1.5 py-0.5 text-xs font-semibold text-slate-800"
                />
                <button
                  type="button"
                  disabled={savingCap}
                  onClick={handleSaveCap}
                  className="rounded bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingCap ? "..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCap(false);
                    setCapErr("");
                  }}
                  className="text-[11px] text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                {capErr && <span className="text-[11px] text-rose-600">{capErr}</span>}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCapVal(String(batch.capacity ?? 45));
                  setEditingCap(true);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit Capacity ({batch.capacity ?? 45})
              </button>
            )}
            <StatusBadge label={batch.status} tone="success" />
          </div>
        }
      />

      {/* Core Batch Operations */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Students &amp; Academics
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <EntityNavCard
            to={`/batches/${batch.id}/students`}
            title="Batch Students List"
            description="View learners, add/remove students, open Student Profile & Masquerade."
            meta={`${batchStudents.length} enrolled`}
            icon={<Users className="h-5 w-5" />}
            accent="green"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/attendance`}
            title="Batch Attendance Details"
            description="Session-by-session attendance percentages across learners."
            meta={`${batch.attendanceAvg}% average`}
            icon={<CalendarCheck className="h-5 w-5" />}
            accent="violet"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/student-performance`}
            title="Batch Student Performance"
            description="Attendance, assignment scores & logbook hours per student."
            meta={`${batch.completionAvg}% completion`}
            icon={<TrendingUp className="h-5 w-5" />}
            accent="blue"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/lectures`}
            title="Lectures & Transcripts"
            description="Schedule classes, lecture details & full transcripts."
            meta={`${batchLectures.length} lectures`}
            icon={<BookOpen className="h-5 w-5" />}
            accent="blue"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/materials`}
            title="Study Material"
            description="Browse and upload PDFs, slides & code references."
            meta={`${batchMaterials.length} resources`}
            icon={<FileText className="h-5 w-5" />}
            accent="blue"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/assignments`}
            title="Assignments"
            description="Create labs, inspect submissions & send revision notes."
            meta={`${batchAssignments.length} assignments`}
            icon={<ClipboardCheck className="h-5 w-5" />}
            accent="violet"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/logbooks`}
            title="Logbooks"
            description="Verify Theory / Practical / Field daily logs."
            meta={`${batchLogs.length} entries`}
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
            description="Send cohort broadcasts & check Telegram verification list."
            meta={`${batchBroadcasts.length} broadcasts`}
            icon={<Radio className="h-5 w-5" />}
            accent="orange"
          />
        </div>
      </div>

      {/* Bottom Row per systemPatterns.md */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Batch Controls
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <EntityNavCard
            to={`/batches/${batch.id}/performance`}
            title="Batch Performance"
            description="Overall cohort metrics & trends."
            meta={`${batch.attendanceAvg}% att. · ${batch.completionAvg}% comp.`}
            icon={<BarChart3 className="h-5 w-5" />}
            accent="blue"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/transfer`}
            title="Transfer Batch"
            description="Update schedule or transfer cohort status."
            meta="Cohort settings"
            icon={<ArrowLeftRight className="h-5 w-5" />}
            accent="orange"
          />
          <EntityNavCard
            to={`/batches/${batch.id}/remove`}
            title="Remove Batch"
            description="Archive or delete this batch."
            meta="Destructive action"
            icon={<Trash2 className="h-5 w-5" />}
            accent="orange"
          />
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
      <PageHeader title="Batch Performance" subtitle={`${batch.name} (${batch.code})`} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Avg Attendance"
          value={`${batch.attendanceAvg}%`}
          icon={<CalendarCheck className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Curriculum Completion"
          value={`${batch.completionAvg}%`}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Logged Internship Hours"
          value={`${totalHours} hrs`}
          hint={`Across ${count} students`}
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
  const [name, setName] = useState(batch?.name || "");
  const [schedule, setSchedule] = useState(batch?.schedule || "");
  const [capacity, setCapacity] = useState(batch?.capacity ?? 45);
  const [status, setStatus] = useState<"active" | "upcoming" | "completed">(
    batch?.status || "active"
  );

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Transfer Batch"
        subtitle="Update batch name, schedule, capacity, or lifecycle status."
      />

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const trimmedName = name.trim();
          await updateBatchInfo(batch.id, {
            ...(trimmedName.length >= 2 ? { name: trimmedName } : {}),
            schedule,
            status,
            capacity,
          });
          navigate(`/batches/${batch.id}`);
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700">Batch Name</label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">New Schedule</label>
          <input
            type="text"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Batch Capacity (1–200)</label>
          <input
            type="number"
            min={1}
            max={200}
            value={capacity}
            onChange={(e) => setCapacity(Math.min(200, Math.max(1, Number(e.target.value) || 45)))}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Cohort Status</label>
          <select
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
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Save Transfer
          </button>
        </div>
      </form>
    </div>
  );
};

export const RemoveBatchScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, removeBatch } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const affectedCount = students.filter((s) => s.batchId === batch.id).length;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader title="Remove Batch" subtitle="Confirm batch removal." />

      <div className="rounded-xl border border-rose-200 bg-white p-6 shadow-sm space-y-4">
        <p className="text-sm text-slate-700">
          Are you sure you want to remove <strong>{batch.name}</strong> ({batch.code})? This will
          remove {affectedCount} enrolled student record(s) from this local preview.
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
            onClick={() => {
              removeBatch(batch.id);
              navigate("/batches");
            }}
            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Confirm Remove
          </button>
        </div>
      </div>
    </div>
  );
};

