import React, { useMemo, useRef, useState } from "react";
import { CalendarCheck, ChevronRight, ClipboardCheck, Layers, Plus, RefreshCw, Search, TrendingUp, Users } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { AnimatedProgressBar } from "@/components/ui/Motion";
import { useLmsStore } from "@/data/mockDb";
import { isSupervisorUser } from "@/lib/v2Mappers";

export const BatchesScreen: React.FC = () => {
  const {
    batches,
    mentors,
    students,
    logs,
    assignments,
    submissions,
    messages,
    persona,
    authUser,
    isMockMode,
    dataLoading,
    refreshLiveData,
  } = useLmsStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "upcoming" | "completed">("all");
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const touchStartY = useRef<number | null>(null);
  const isSupervisor = !isMockMode && persona === "mentor" && isSupervisorUser(authUser);

  const triggerRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      if (!isMockMode) {
        await refreshLiveData();
      } else {
        await new Promise((r) => setTimeout(r, 450));
      }
    } finally {
      setRefreshing(false);
      setPullDistance(0);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY <= 4 && !refreshing) {
      touchStartY.current = e.touches[0]?.clientY ?? null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current === null || refreshing) return;
    const delta = (e.touches[0]?.clientY ?? 0) - touchStartY.current;
    if (delta > 0 && window.scrollY <= 4) {
      setPullDistance(Math.min(72, delta * 0.55));
    }
  };

  const handleTouchEnd = () => {
    if (touchStartY.current === null) return;
    touchStartY.current = null;
    if (pullDistance >= 52) {
      void triggerRefresh();
    } else {
      setPullDistance(0);
    }
  };

  const scopedBatches = useMemo(
    () =>
      batches.filter((b) =>
        isMockMode && persona === "mentor" && authUser?.id ? b.mentorId === authUser.id : true
      ),
    [batches, isMockMode, persona, authUser?.id]
  );

  const counts = useMemo(() => {
    let active = 0;
    let upcoming = 0;
    let completed = 0;
    for (const b of scopedBatches) {
      const st = (b.status || "").toLowerCase();
      if (st === "active") active += 1;
      else if (st === "upcoming") upcoming += 1;
      else if (st === "completed") completed += 1;
    }
    return { all: scopedBatches.length, active, upcoming, completed };
  }, [scopedBatches]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedBatches.filter((b) => {
      if (statusFilter !== "all" && (b.status || "").toLowerCase() !== statusFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.pathway.toLowerCase().includes(q)
      );
    });
  }, [scopedBatches, query, statusFilter]);

  const mentorStats = useMemo(() => {
    const batchIds = new Set(scopedBatches.map((b) => b.id));
    const totalStudents = scopedBatches.reduce(
      (sum, b) => sum + (b.studentCount ?? students.filter((s) => s.batchId === b.id).length),
      0
    );
    const attVals = scopedBatches
      .map((b) => b.attendanceAvg)
      .filter((v): v is number => v !== null && v !== undefined);
    const compVals = scopedBatches
      .map((b) => b.completionAvg)
      .filter((v): v is number => v !== null && v !== undefined);
    const avgAttendance = attVals.length
      ? Math.round(attVals.reduce((a, b) => a + b, 0) / attVals.length)
      : null;
    const avgCompletion = compVals.length
      ? Math.round(compVals.reduce((a, b) => a + b, 0) / compVals.length)
      : null;

    const pendingLogs = isMockMode
      ? logs.filter((l) => batchIds.has(l.batchId) && l.status === "pending").length
      : scopedBatches.reduce((sum, b) => sum + (b.pendingLogs ?? 0), 0);
    const asgIds = new Set(assignments.filter((a) => batchIds.has(a.batchId)).map((a) => a.id));
    const pendingSubs = isMockMode
      ? submissions.filter((s) => asgIds.has(s.assignmentId) && s.status === "pending").length
      : scopedBatches.reduce((sum, b) => sum + (b.pendingSubmissions ?? 0), 0);
    const unreadDoubts = isMockMode
      ? messages.filter(
          (m) =>
            batchIds.has(m.batchId) &&
            m.senderRole === "student" &&
            (m.channel || "mentor") === "mentor" &&
            m.status !== "read"
        ).length
      : scopedBatches.reduce((sum, b) => sum + (b.unreadMessages ?? 0), 0);

    return {
      totalStudents,
      avgAttendance,
      avgCompletion,
      pendingLogs,
      pendingSubs,
      unreadDoubts,
      totalPending: pendingLogs + pendingSubs + unreadDoubts,
    };
  }, [scopedBatches, students, logs, assignments, submissions, messages, isMockMode]);

  const emptyMessage = dataLoading
    ? "Loading cohorts..."
    : query.trim() || statusFilter !== "all"
    ? "No batches match your current filter."
    : persona === "mentor"
    ? isSupervisor
      ? "No cohorts are currently assigned to your supervision."
      : "No cohorts are currently assigned to you."
    : "No batches have been created yet.";

  return (
    <div
      className="space-y-6"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {(pullDistance > 8 || refreshing) && (
        <div className="flex justify-center transition-all">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-medium text-indigo-700 shadow-sm">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing
              ? "Refreshing cohorts..."
              : pullDistance >= 52
              ? "Release to refresh"
              : "Pull to refresh"}
          </div>
        </div>
      )}

      {persona === "admin" && <BackLink to="/" label="Back to Admin Dashboard" />}
      <PageHeader
        title={persona === "mentor" ? "My Batches" : "Batches"}
        subtitle={
          persona === "mentor"
            ? isSupervisor
              ? "Monitor cohorts assigned to your faculty supervision."
              : "View your assigned cohorts, lectures, assignments, and logbooks."
            : "Manage cohorts, schedules, and jump into batch operations."
        }
        actions={
          persona === "admin" ? (
            <Link
              to="/batches/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 active:scale-[0.98] transition-all"
            >
              <Plus className="h-4 w-4" />
              Add Batch
            </Link>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-6">
        {persona === "mentor" && scopedBatches.length > 0 && (
          <div className="order-2 md:order-1 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bento-surface rounded-2xl p-5 transition-shadow duration-200 hover:shadow-bento-hover">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Total Students
                </p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                  {mentorStats.totalStudents}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Across {scopedBatches.length} {scopedBatches.length === 1 ? "batch" : "batches"}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-2.5 text-emerald-600">
                <Users className="h-5 w-5" />
              </div>
            </div>
          </div>

          <div className="bento-surface rounded-2xl p-5 transition-shadow duration-200 hover:shadow-bento-hover space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Avg Attendance
                </p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                  {mentorStats.avgAttendance !== null ? `${mentorStats.avgAttendance}%` : "—"}
                </p>
              </div>
              <div className="rounded-xl border border-violet-100 bg-violet-50 p-2.5 text-violet-600">
                <CalendarCheck className="h-5 w-5" />
              </div>
            </div>
            {mentorStats.avgAttendance !== null && (
              <AnimatedProgressBar percent={mentorStats.avgAttendance} tone="violet" />
            )}
          </div>

          <div className="bento-surface rounded-2xl p-5 transition-shadow duration-200 hover:shadow-bento-hover space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Curriculum Completion
                </p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                  {mentorStats.avgCompletion !== null ? `${mentorStats.avgCompletion}%` : "—"}
                </p>
              </div>
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-2.5 text-blue-600">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
            {mentorStats.avgCompletion !== null && (
              <AnimatedProgressBar percent={mentorStats.avgCompletion} tone="indigo" />
            )}
          </div>

          <div className="bento-surface rounded-2xl p-5 transition-shadow duration-200 hover:shadow-bento-hover">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Pending Actions
                </p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                  {mentorStats.totalPending}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {mentorStats.pendingLogs} logbooks · {mentorStats.pendingSubs} submissions · {mentorStats.unreadDoubts} messages
                </p>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50 p-2.5 text-amber-600">
                <ClipboardCheck className="h-5 w-5" />
              </div>
            </div>
          </div>
        </div>
      )}

      {persona === "admin" && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="batches-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search batches by name, code, or pathway..."
              aria-label="Search batches"
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-indigo-400"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "all", label: "All", count: counts.all },
                { key: "active", label: "Active", count: counts.active },
                { key: "upcoming", label: "Upcoming", count: counts.upcoming },
                { key: "completed", label: "Completed", count: counts.completed },
              ] as const
            ).map((chip) => {
              const active = statusFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setStatusFilter(chip.key)}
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
        </div>
      )}

      <div className="order-1 md:order-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Layers className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">{emptyMessage}</p>
          </div>
        ) : (
          filtered.map((batch) => {
            const mentorName =
              batch.mentorName || mentors.find((m) => m.id === batch.mentorId)?.name || "Unassigned";
            const count =
              batch.studentCount ?? students.filter((s) => s.batchId === batch.id).length;
            return (
              <Link
                key={batch.id}
                to={`/batches/${batch.id}`}
                className="flex items-start sm:items-center justify-between gap-3 px-4 sm:px-5 py-4 transition-all hover:bg-slate-50 active:scale-[0.995]"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 leading-snug">{batch.name}</p>
                      <StatusBadge label={batch.status} tone={batch.status === "active" ? "success" : "neutral"} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {batch.pathway} · Mentor: {mentorName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {batch.schedule} · <span className="font-mono tabular-nums">{count}</span> {count === 1 ? "student" : "students"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 pt-2 sm:pt-0">
                  <span className="hidden sm:inline-flex font-mono text-xs font-medium tabular-nums text-slate-500">
                    {count} / {batch.capacity ?? 45}
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </Link>
            );
          })
        )}
      </div>
      </div>
    </div>
  );
};

export const AddBatchScreen: React.FC = () => {
  const { addBatch } = useLmsStore();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [pathway, setPathway] = useState("");
  const [schedule, setSchedule] = useState("");
  const [startDate, setStartDate] = useState("2027-01-05");
  const [capacity, setCapacity] = useState(45);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      const created = await addBatch({
        name,
        code: code || name.slice(0, 8),
        pathway: pathway || "Python & AI Agent Development",
        schedule: schedule || "Mon–Fri · 6:00 PM IST",
        startDate,
        capacity,
      });
      navigate(`/batches/${created.id}`);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to create batch.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to="/batches" label="Back to Batches" />
      <PageHeader
        title="Add Batch"
        subtitle="Create a new cohort. Assign mentors separately under Mentor Management."
      />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label htmlFor="batch-name" className="block text-xs font-semibold text-slate-700">
            Batch Name *
          </label>
          <input
            id="batch-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Shimla Winter Cohort — GenAI"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="batch-code" className="block text-xs font-semibold text-slate-700">
              Batch Code
            </label>
            <input
              id="batch-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. SML-AI-27"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="batch-start" className="block text-xs font-semibold text-slate-700">
              Start Date
            </label>
            <input
              id="batch-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label htmlFor="batch-pathway" className="block text-xs font-semibold text-slate-700">
            Pathway / Track
          </label>
          <input
            id="batch-pathway"
            type="text"
            value={pathway}
            onChange={(e) => setPathway(e.target.value)}
            placeholder="Python & AI Agent Development"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="batch-schedule" className="block text-xs font-semibold text-slate-700">
              Class Schedule
            </label>
            <input
              id="batch-schedule"
              type="text"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              placeholder="Mon–Fri · 6:00 PM IST"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="batch-capacity" className="block text-xs font-semibold text-slate-700">
              Capacity (1–200)
            </label>
            <input
              id="batch-capacity"
              type="number"
              min={1}
              max={200}
              value={capacity}
              onChange={(e) => setCapacity(Math.min(200, Math.max(1, Number(e.target.value) || 45)))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {errorMsg && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Link
            to="/batches"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50 hover:bg-indigo-700"
          >
            {submitting ? "Creating..." : "Create Batch"}
          </button>
        </div>
      </form>
    </div>
  );
};
