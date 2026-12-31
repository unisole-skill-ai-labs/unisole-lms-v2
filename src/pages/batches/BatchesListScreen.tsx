import React, { useMemo, useState } from "react";
import { ChevronRight, Layers, Plus, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import { isSupervisorUser } from "@/lib/v2Mappers";

export const BatchesScreen: React.FC = () => {
  const { batches, mentors, students, persona, authUser, isMockMode, dataLoading } = useLmsStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "upcoming" | "completed">("all");
  const isSupervisor = !isMockMode && persona === "mentor" && isSupervisorUser(authUser);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return batches.filter((b) => {
      if (isMockMode && persona === "mentor" && authUser?.id && b.mentorId !== authUser.id) {
        return false;
      }
      if (statusFilter !== "all" && (b.status || "").toLowerCase() !== statusFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.pathway.toLowerCase().includes(q)
      );
    });
  }, [batches, query, statusFilter, isMockMode, persona, authUser?.id]);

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
    <div className="space-y-6">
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Batch
            </Link>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            id="batches-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search batches by name, code, or pathway..."
            aria-label="Search batches"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 self-start sm:self-auto">
          {(["all", "active", "upcoming", "completed"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize ${
                statusFilter === st
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">{emptyMessage}</div>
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
                className="flex items-start sm:items-center justify-between gap-3 px-4 sm:px-5 py-4 transition-colors hover:bg-slate-50"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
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
                      {batch.schedule} · {count} {count === 1 ? "student" : "students"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 pt-2 sm:pt-0">
                  <span className="hidden sm:inline-flex text-xs font-medium text-slate-500">
                    {count} / {batch.capacity ?? 45} students
                  </span>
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
