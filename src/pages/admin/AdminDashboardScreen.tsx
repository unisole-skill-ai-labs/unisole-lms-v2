import React from "react";
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  Layers,
  MessageSquare,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { EntityNavCard, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const AdminDashboardScreen: React.FC = () => {
  const { mentors, batches, students, logs, submissions, adminOverview } = useLmsStore();

  const localPendingLogs = logs.filter((l) => l.status === "pending");
  const localPendingSubs = submissions.filter((s) => s.status === "pending");
  const localTelegramVerified = students.filter((s) => s.telegramVerified).length;

  const activeMentorsCount =
    adminOverview?.stats.activeMentors ?? mentors.filter((m) => m.status === "active").length;
  const totalMentorsCount = adminOverview?.stats.totalMentors ?? mentors.length;
  const activeBatchesCount =
    adminOverview?.stats.activeBatches ?? batches.filter((b) => b.status === "active").length;
  const totalBatchesCount = adminOverview?.stats.totalBatches ?? batches.length;
  const totalStudentsCount = adminOverview?.stats.totalStudents ?? students.length;
  const telegramVerified = adminOverview?.stats.telegramVerified ?? localTelegramVerified;
  const pendingLogsCount = adminOverview?.stats.pendingLogsCount ?? localPendingLogs.length;
  const pendingSubsCount = adminOverview?.stats.pendingSubsCount ?? localPendingSubs.length;
  const totalPendingCount = pendingLogsCount + pendingSubsCount;

  const pendingLogs = adminOverview
    ? adminOverview.pendingLogs.map((l) => ({
        id: l.id,
        batchId: l.batchId,
        studentId: l.studentId,
        studentName: l.studentName,
        title: l.title,
        summary: l.title || "Logbook entry",
        hours: l.hours,
      }))
    : localPendingLogs;

  const pendingSubs = adminOverview
    ? adminOverview.pendingSubmissions.map((s) => ({
        id: s.id,
        assignmentId: s.assignmentId,
        studentId: s.studentId,
        studentName: s.studentName,
        batchId: s.batchId || null,
        submittedAt: s.submittedAt,
      }))
    : localPendingSubs.map((s) => ({ ...s, batchId: null as string | null }));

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
          value={activeMentorsCount}
          hint={`${totalMentorsCount} total mentor profiles`}
          icon={<UserCheck className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Active Batches"
          value={activeBatchesCount}
          hint={`${totalBatchesCount} total cohorts`}
          icon={<Layers className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Enrolled Students"
          value={totalStudentsCount}
          hint={`${telegramVerified}/${totalStudentsCount} Telegram linked`}
          icon={<Users className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Pending Reviews"
          value={totalPendingCount}
          hint={`${pendingLogsCount} ${pendingLogsCount === 1 ? "logbook" : "logbooks"} · ${pendingSubsCount} ${pendingSubsCount === 1 ? "submission" : "submissions"}`}
          icon={<ClipboardList className="h-5 w-5" />}
          accent="orange"
        />
      </div>

      {/* Primary Root Branches */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Operations
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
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
          <EntityNavCard
            to="/admin/telegram"
            title="Central Messaging System"
            description="Centralized learner Telegram chats, delivery status & manual verification."
            meta="Live & read-only Mentor view"
            icon={<MessageSquare className="h-6 w-6" />}
            accent="violet"
          />
          <EntityNavCard
            to="/admin/forms"
            title="Forms"
            description="Create forms, conditional logic, graded quizzes & Excel-like response sheets."
            meta="Public links & prefill"
            icon={<FileSpreadsheet className="h-6 w-6" />}
            accent="blue"
          />
          <EntityNavCard
            to="/admin/analytics"
            title="Analytics"
            description="Student & mentor logins, clicks, activities & devices."
            meta="Auto-updates every 5m"
            icon={<BarChart3 className="h-6 w-6" />}
            accent="orange"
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
                const stuCount =
                  b.studentCount ?? students.filter((s) => s.batchId === b.id).length;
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
              label={`${totalPendingCount} pending`}
              tone={totalPendingCount > 0 ? "warning" : "success"}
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
                  const batchId =
                    s.batchId ||
                    batches.find((b) =>
                      b.id && students.some((st) => st.id === s.studentId && st.batchId === b.id)
                    )?.id;
                  const to = batchId
                    ? `/batches/${batchId}/assignments/${s.assignmentId}/submissions/${s.id}`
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
              {telegramVerified} of {totalStudentsCount} learners linked to Telegram alerts
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
