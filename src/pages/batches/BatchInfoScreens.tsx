import React, { useEffect, useState } from "react";
import {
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
import { AnimatedProgressBar, BentoGrid, BentoItem } from "@/components/ui/Motion";
import { useLmsStore } from "@/data/mockDb";
import { USE_MOCK_DATA } from "@/lib/v2Api";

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
    groupMessages,
    broadcasts,
    persona,
    updateBatchInfo,
    syncBatchRoster,
  } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);

  useEffect(() => {
    if (!USE_MOCK_DATA && batchId) {
      void syncBatchRoster(batchId);
    }
  }, [batchId, syncBatchRoster]);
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

  const isAdmin = persona === "admin";
  const mentorName =
    batch.mentorName || mentors.find((m) => m.id === batch.mentorId)?.name || "Unassigned";
  const batchStudents = students.filter((s) => s.batchId === batch.id);
  const enrolledCount = batch.studentCount ?? batchStudents.length;
  const batchLectures = lectures.filter((l) => l.batchId === batch.id);
  const batchMaterials = materials.filter((m) => m.batchId === batch.id);
  const batchAssignments = assignments.filter((a) => a.batchId === batch.id);
  const batchLogs = logs.filter((l) => l.batchId === batch.id);
  const batchGroupCount = groupMessages.filter((m) => m.batchId === batch.id).length;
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
        subtitle={`${batch.pathway} · Capacity: ${enrolledCount}/${batch.capacity ?? 45} · Mentor: ${mentorName}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin &&
              (editingName ? (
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
                    className="rounded bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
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
              ))}
            {isAdmin &&
              (editingCap ? (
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
                    className="rounded bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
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
              ))}
            <StatusBadge label={batch.status} tone={batch.status === "active" ? "success" : "neutral"} />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="bento-surface rounded-2xl p-5 transition-shadow duration-200 hover:shadow-bento-hover space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Avg Attendance
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                {batch.attendanceAvg !== null ? `${batch.attendanceAvg}%` : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-violet-100 bg-violet-50 p-2.5 text-violet-600">
              <CalendarCheck className="h-5 w-5" />
            </div>
          </div>
          {batch.attendanceAvg !== null && (
            <AnimatedProgressBar percent={batch.attendanceAvg} tone="violet" />
          )}
        </div>
        <div className="bento-surface rounded-2xl p-5 transition-shadow duration-200 hover:shadow-bento-hover space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Curriculum Completion
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                {batch.completionAvg !== null ? `${batch.completionAvg}%` : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-2.5 text-blue-600">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          {batch.completionAvg !== null && (
            <AnimatedProgressBar percent={batch.completionAvg} tone="indigo" />
          )}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Students &amp; Academics
        </h2>
        <BentoGrid className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <BentoItem className="!border-0 !bg-transparent !shadow-none">
            <EntityNavCard
              to={`/batches/${batch.id}/students`}
              title="Batch Students List"
              description={
                isAdmin
                  ? "View learners, attendance, scores, add/remove students & Masquerade."
                  : "View learners, attendance, assignment scores & logbook hours."
              }
              meta={`${enrolledCount} enrolled`}
              icon={<Users className="h-5 w-5" />}
              accent="green"
            />
          </BentoItem>
          <BentoItem className="!border-0 !bg-transparent !shadow-none">
            <EntityNavCard
              to={`/batches/${batch.id}/lectures`}
              title="Lectures & Transcripts"
              description="Browse sessions, lecture details & full transcripts."
              meta={`${batchLectures.length} ${batchLectures.length === 1 ? "lecture" : "lectures"}`}
              icon={<BookOpen className="h-5 w-5" />}
              accent="blue"
            />
          </BentoItem>
          <BentoItem className="!border-0 !bg-transparent !shadow-none">
            <EntityNavCard
              to={`/batches/${batch.id}/materials`}
              title="Study Material"
              description="Browse notes, PDFs, slides & code references."
              meta={`${batchMaterials.length} ${batchMaterials.length === 1 ? "resource" : "resources"}`}
              icon={<FileText className="h-5 w-5" />}
              accent="blue"
            />
          </BentoItem>
          <BentoItem className="!border-0 !bg-transparent !shadow-none">
            <EntityNavCard
              to={`/batches/${batch.id}/assignments`}
              title="Assignments"
              description="Inspect tasks, submissions & send revision notes."
              meta={`${batchAssignments.length} ${batchAssignments.length === 1 ? "assignment" : "assignments"}`}
              icon={<ClipboardCheck className="h-5 w-5" />}
              accent="violet"
            />
          </BentoItem>
          <BentoItem className="!border-0 !bg-transparent !shadow-none">
            <EntityNavCard
              to={`/batches/${batch.id}/logbooks`}
              title="Logbooks"
              description="Verify Theory / Practical / Field daily logs."
              meta={`${batchLogs.length} ${batchLogs.length === 1 ? "entry" : "entries"}`}
              icon={<GraduationCap className="h-5 w-5" />}
              accent="violet"
            />
          </BentoItem>
          <BentoItem className="!border-0 !bg-transparent !shadow-none">
            <EntityNavCard
              to={
                isAdmin
                  ? `/admin/telegram?batchId=${encodeURIComponent(batch.id)}&window=mentor`
                  : `/batches/${batch.id}/inbox`
              }
              title="Inbox"
              description={
                isAdmin
                  ? "View Mentor Chat read-only inside the Central Messaging System."
                  : "Unified 1-to-1 student chat with attachments & links."
              }
              meta={isAdmin ? "Central Messaging (Read-only)" : "Direct learner messages"}
              icon={<MessageSquare className="h-5 w-5" />}
              accent="orange"
            />
          </BentoItem>
          {isAdmin && (
            <BentoItem className="!border-0 !bg-transparent !shadow-none">
              <EntityNavCard
                to={`/batches/${batch.id}/inbox/group`}
                title="Group Chat"
                description="View the batch-wide group conversation between mentor & students."
                meta={`${batchGroupCount} ${batchGroupCount === 1 ? "msg" : "msgs"} · Read-only`}
                icon={<Users className="h-5 w-5" />}
                accent="green"
              />
            </BentoItem>
          )}
          <BentoItem className="!border-0 !bg-transparent !shadow-none">
            <EntityNavCard
              to={`/batches/${batch.id}/broadcasts`}
              title="Broadcasts & Telegram"
              description="Send cohort broadcasts & check Telegram link status."
              meta={`${batchBroadcasts.length} ${batchBroadcasts.length === 1 ? "broadcast" : "broadcasts"}`}
              icon={<Radio className="h-5 w-5" />}
              accent="orange"
            />
          </BentoItem>
        </BentoGrid>
      </div>

      {isAdmin && (
        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Batch Controls
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          </div>
        </div>
      )}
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
  const [name, setName] = useState(batch?.name || "");
  const [schedule, setSchedule] = useState(batch?.schedule || "");
  const [capacity, setCapacity] = useState(batch?.capacity ?? 45);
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
        subtitle="Update batch name, schedule, capacity, or lifecycle status (mentor handoff is under Mentor Management)."
      />

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const trimmedName = name.trim();
          setSaving(true);
          try {
            await updateBatchInfo(batch.id, {
              ...(trimmedName.length >= 2 ? { name: trimmedName } : {}),
              schedule,
              status,
              capacity,
            });
            navigate(`/batches/${batch.id}`);
          } finally {
            setSaving(false);
          }
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label htmlFor="batch-settings-name" className="block text-xs font-semibold text-slate-700">
            Batch Name
          </label>
          <input
            id="batch-settings-name"
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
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
          <label htmlFor="batch-settings-capacity" className="block text-xs font-semibold text-slate-700">
            Batch Capacity (1–200)
          </label>
          <input
            id="batch-settings-capacity"
            type="number"
            min={1}
            max={200}
            value={capacity}
            onChange={(e) => setCapacity(Math.min(200, Math.max(1, Number(e.target.value) || 45)))}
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
