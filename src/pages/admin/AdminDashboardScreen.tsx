import React from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Layers,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  BentoGrid,
  BentoItem,
  CarbonSparkline,
} from "@/components/ui/Motion";
import { EntityNavCard, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const AdminDashboardScreen: React.FC = () => {
  const { mentors, batches, students, logs, submissions } = useLmsStore();

  const pendingLogs = logs.filter((l) => l.status === "pending");
  const pendingSubs = submissions.filter((s) => s.status === "pending");
  const telegramVerified = students.filter((s) => s.telegramVerified).length;
  const totalPending = pendingLogs.length + pendingSubs.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Console"
        subtitle="Command center for mentors, cohorts, reviews, and learner telemetry."
        actions={
          <>
            <Link
              to="/mentors"
              className="rounded-xl border border-[#28282F] bg-[#141418] px-3.5 py-2 text-xs font-semibold text-[#D4D4D8] transition-colors hover:border-[#3A3A44] hover:text-[#F5F5F7]"
            >
              Manage Mentors
            </Link>
            <Link
              to="/batches"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5F5F7] px-3.5 py-2 text-xs font-semibold text-[#0A0A0B] transition-colors hover:bg-white"
            >
              Open Batches
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      {/* Obsidian Bento KPI Strip */}
      <BentoGrid className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <BentoItem interactive className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E6E76]">
              Active Mentors
            </span>
            <UserCheck className="h-4 w-4 text-[#8E8E93]" />
          </div>
          <p className="font-mono text-3xl font-semibold text-[#F5F5F7] tabular-nums">
            {mentors.filter((m) => m.status === "active").length}
          </p>
          <p className="text-xs text-[#6E6E76]">{mentors.length} total profiles</p>
        </BentoItem>

        <BentoItem interactive className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E6E76]">
              Active Batches
            </span>
            <Layers className="h-4 w-4 text-[#8E8E93]" />
          </div>
          <p className="font-mono text-3xl font-semibold text-[#F5F5F7] tabular-nums">
            {batches.filter((b) => b.status === "active").length}
          </p>
          <CarbonSparkline values={[1, 2, 2, 3, 3, batches.length]} height={28} stroke="#D97757" />
        </BentoItem>

        <BentoItem interactive className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E6E76]">
              Enrolled Students
            </span>
            <Users className="h-4 w-4 text-[#8E8E93]" />
          </div>
          <p className="font-mono text-3xl font-semibold text-[#F5F5F7] tabular-nums">
            {students.length}
          </p>
          <p className="text-xs text-[#6E6E76]">
            {telegramVerified}/{students.length} Telegram linked
          </p>
        </BentoItem>

        <BentoItem interactive className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E6E76]">
              Pending Reviews
            </span>
            <ClipboardList className="h-4 w-4 text-amber-300" />
          </div>
          <p className="font-mono text-3xl font-semibold text-[#F5F5F7] tabular-nums">
            {totalPending}
          </p>
          <p className="text-xs text-[#6E6E76]">
            {pendingLogs.length} logbooks · {pendingSubs.length} submissions
          </p>
        </BentoItem>
      </BentoGrid>

      {/* Primary Operations */}
      <div>
        <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E6E76]">
          Operations
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <EntityNavCard
            to="/mentors"
            title="Mentor Management"
            description="Ratings, assigned cohorts, and batch ownership."
            meta={`${mentors.length} mentors`}
            icon={<UserCheck className="h-5 w-5" />}
            accent="blue"
          />
          <EntityNavCard
            to="/batches"
            title="Batches"
            description="Students, lectures, logbooks, inbox & Telegram alerts."
            meta={`${batches.length} cohorts`}
            icon={<Layers className="h-5 w-5" />}
            accent="green"
          />
        </div>
      </div>

      {/* Live Snapshot Panels */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BentoItem className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#1E1E23] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[#F5F5F7]">Active Batches</h3>
            <Link to="/batches" className="text-xs font-medium text-[#8E8E93] hover:text-[#F5F5F7]">
              View all →
            </Link>
          </div>
          <div className="divide-y divide-[#1E1E23]">
            {batches.length === 0 ? (
              <div className="p-6 text-center text-sm text-[#6E6E76]">No batches created yet.</div>
            ) : (
              batches.map((b) => {
                const mentorName =
                  b.mentorName || mentors.find((m) => m.id === b.mentorId)?.name || "Unassigned";
                const stuCount = students.filter((s) => s.batchId === b.id).length;
                return (
                  <Link
                    key={b.id}
                    to={`/batches/${b.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#16161A]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#F5F5F7]">{b.name}</p>
                      <p className="truncate text-xs text-[#6E6E76]">
                        {b.pathway} · {mentorName}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#8E8E93] shrink-0">
                      {b.attendanceAvg !== null ? `${b.attendanceAvg}% att.` : `${stuCount} students`}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </BentoItem>

        <BentoItem className="overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-[#1E1E23] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[#F5F5F7]">Review Queue</h3>
          </div>
          <div className="flex-1 divide-y divide-[#1E1E23]">
            {totalPending === 0 ? (
              <div className="flex flex-col items-center gap-2 p-6 text-center text-sm text-[#8E8E93]">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <span>All logbooks and submissions are caught up.</span>
              </div>
            ) : (
              <>
                {pendingLogs.slice(0, 3).map((l) => (
                  <Link
                    key={l.id}
                    to={`/batches/${l.batchId}/logbooks/${l.studentId}/logs/${l.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#16161A]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#F5F5F7]">
                        {l.title || l.summary}
                      </p>
                      <p className="text-xs text-[#6E6E76]">
                        Logbook · {l.hours} hrs
                      </p>
                    </div>
                    <StatusBadge label="Logbook" tone="neutral" />
                  </Link>
                ))}
                {pendingSubs.slice(0, 3).map((s) => {
                  const batch = batches.find((b) =>
                    students.some((st) => st.id === s.studentId && st.batchId === b.id)
                  );
                  const to = batch
                    ? `/batches/${batch.id}/assignments/${s.assignmentId}/submissions/${s.id}`
                    : "/batches";
                  return (
                    <Link
                      key={s.id}
                      to={to}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#16161A]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#F5F5F7]">
                          Submission review
                        </p>
                        <p className="truncate font-mono text-[11px] text-[#6E6E76]">
                          {s.submittedAt}
                        </p>
                      </div>
                      <StatusBadge label="Task" tone="warning" />
                    </Link>
                  );
                })}
              </>
            )}
          </div>
          <div className="flex items-center gap-2 border-t border-[#1E1E23] bg-[#0E0E11] px-5 py-2.5 text-[11px] text-[#8E8E93]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
            <span>
              {telegramVerified} of {students.length} learners linked to Telegram alerts
            </span>
          </div>
        </BentoItem>
      </div>
    </div>
  );
};
