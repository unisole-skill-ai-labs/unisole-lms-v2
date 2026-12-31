import React from "react";
import {
  CheckCircle2,
  ClipboardList,
  Layers,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { EntityNavCard, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const AdminDashboardScreen: React.FC = () => {
  const { mentors, batches, students, logs, submissions } = useLmsStore();

  const pendingLogs = logs.filter((l) => l.status === "pending");
  const pendingSubs = submissions.filter((s) => s.status === "pending");
  const telegramVerified = students.filter((s) => s.telegramVerified).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Operations command center for mentors, cohorts, reviews, and learner progress."
        actions={
          <div className="flex items-center gap-2">
            <Link
              to="/mentors"
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Manage Mentors
            </Link>
            <Link
              to="/batches"
              className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Open Batches
            </Link>
          </div>
        }
      />

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Mentors"
          value={mentors.filter((m) => m.status === "active").length}
          hint={`${mentors.length} total mentor profiles`}
          icon={<UserCheck className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Active Batches"
          value={batches.filter((b) => b.status === "active").length}
          hint={`${batches.length} total cohorts`}
          icon={<Layers className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Enrolled Students"
          value={students.length}
          hint={`${telegramVerified}/${students.length} Telegram linked`}
          icon={<Users className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Pending Reviews"
          value={pendingLogs.length + pendingSubs.length}
          hint={`${pendingLogs.length} ${pendingLogs.length === 1 ? "logbook" : "logbooks"} · ${pendingSubs.length} ${pendingSubs.length === 1 ? "submission" : "submissions"}`}
          icon={<ClipboardList className="h-5 w-5" />}
          accent="orange"
        />
      </div>

      {/* Primary Root Branches */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Operations
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <EntityNavCard
            to="/mentors"
            title="Mentor Management"
            description="View mentors, student ratings, assigned cohorts, and manage batch ownership."
            meta={`${mentors.length} ${mentors.length === 1 ? "mentor" : "mentors"}`}
            icon={<UserCheck className="h-6 w-6" />}
            accent="blue"
          />
          <EntityNavCard
            to="/batches"
            title="Batches"
            description="Manage cohorts, students, lectures, assignments, logbooks, inbox & broadcasts."
            meta={`${batches.length} ${batches.length === 1 ? "cohort" : "cohorts"}`}
            icon={<Layers className="h-6 w-6" />}
            accent="green"
          />
        </div>
      </div>

      {/* Live Snapshot Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-slate-900">Active Batches</h3>
            <Link to="/batches" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {batches.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">No batches created yet.</div>
            ) : (
              batches.map((b) => {
                const mentorName =
                  b.mentorName || mentors.find((m) => m.id === b.mentorId)?.name || "Unassigned";
                const stuCount = students.filter((s) => s.batchId === b.id).length;
                return (
                  <Link
                    key={b.id}
                    to={`/batches/${b.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{b.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {b.pathway} · Mentor: {mentorName}
                      </p>
                    </div>
                    <StatusBadge
                      label={
                        b.attendanceAvg !== null
                          ? `${b.attendanceAvg}% att.`
                          : `${stuCount} ${stuCount === 1 ? "student" : "students"}`
                      }
                      tone={b.attendanceAvg !== null ? "success" : "info"}
                    />
                  </Link>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-slate-900">Review Queue</h3>
            <StatusBadge
              label={`${pendingLogs.length + pendingSubs.length} pending`}
              tone={pendingLogs.length + pendingSubs.length > 0 ? "warning" : "success"}
            />
          </div>
          <div className="divide-y divide-slate-100">
            {pendingLogs.length === 0 && pendingSubs.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-6 text-center text-sm text-slate-500">
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                <span>All logbooks and assignment submissions are caught up.</span>
              </div>
            ) : (
              <>
                {pendingLogs.slice(0, 3).map((l) => (
                  <Link
                    key={l.id}
                    to={`/batches/${l.batchId}/logbooks/${l.studentId}/logs/${l.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {l.title || l.summary}
                      </p>
                      <p className="text-xs text-slate-500">
                        Logbook · {l.studentName || "Learner"} · {l.hours} hrs
                      </p>
                    </div>
                    <StatusBadge label="Logbook" tone="violet" />
                  </Link>
                ))}
                {pendingSubs.slice(0, 3).map((s) => {
                  const batch = batches.find((b) =>
                    b.id && students.some((st) => st.id === s.studentId && st.batchId === b.id)
                  );
                  const to = batch
                    ? `/batches/${batch.id}/assignments/${s.assignmentId}/submissions/${s.id}`
                    : "/batches";
                  return (
                    <Link
                      key={s.id}
                      to={to}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {s.studentName || "Student"} submission
                        </p>
                        <p className="truncate text-xs text-slate-500">{s.submittedAt}</p>
                      </div>
                      <StatusBadge label="Submission" tone="info" />
                    </Link>
                  );
                })}
              </>
            )}
          </div>
          <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50 px-5 py-2.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
            <span>
              {telegramVerified} of {students.length} learners linked to Telegram alerts
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
