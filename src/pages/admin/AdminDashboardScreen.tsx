import React from "react";
import {
  CheckCircle2,
  ClipboardList,
  GraduationCap,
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

  const pendingLogs = logs.filter((l) => l.status === "pending").length;
  const pendingSubs = submissions.filter((s) => s.status === "pending").length;
  const telegramVerified = students.filter((s) => s.telegramVerified).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Operations command center — jump directly into Mentor Management or Batches."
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
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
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
          hint="Single source of truth for batch assignment"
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
          hint={`${telegramVerified}/${students.length} Telegram verified`}
          icon={<Users className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Pending Reviews"
          value={pendingLogs + pendingSubs}
          hint={`${pendingLogs} logbooks · ${pendingSubs} submissions`}
          icon={<ClipboardList className="h-5 w-5" />}
          accent="orange"
        />
      </div>

      {/* Primary Root Branches (Matches screens-map.md) */}
      <div>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Primary Branches
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <EntityNavCard
            to="/mentors"
            title="Mentor Management"
            description="View mentors, student & AI transcript ratings, attendance, and assign/transfer batches."
            meta={`${mentors.length} mentors · 13 screens in branch`}
            icon={<UserCheck className="h-6 w-6" />}
            accent="blue"
          />
          <EntityNavCard
            to="/batches"
            title="Batches"
            description="Manage cohorts, students, masquerade learner, lectures, transcripts, assignments, logbooks & comms."
            meta={`${batches.length} active batches · 38 screens in branch`}
            icon={<Layers className="h-6 w-6" />}
            accent="green"
          />
        </div>
      </div>

      {/* Quick Snapshot Tables (Clean, non-redundant) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-slate-900">Active Batches</h3>
            <Link to="/batches" className="text-xs font-medium text-blue-600 hover:text-blue-700">
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {batches.map((b) => {
              const mentor = mentors.find((m) => m.id === b.mentorId);
              return (
                <Link
                  key={b.id}
                  to={`/batches/${b.id}`}
                  className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{b.name}</p>
                    <p className="text-xs text-slate-500">
                      {b.code} · Mentor: {mentor?.name || "Unassigned"}
                    </p>
                  </div>
                  <StatusBadge label={`${b.attendanceAvg}% att.`} tone="success" />
                </Link>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-slate-900">v2 Build Progress</h3>
            <StatusBadge label="Task 1 Ready" tone="info" />
          </div>
          <div className="space-y-3 p-5 text-sm text-slate-600">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>App Shell, Role Switcher &amp; Admin Dashboard Screen live</span>
            </div>
            <div className="flex items-center gap-2.5">
              <GraduationCap className="h-4 w-4 text-blue-600 shrink-0" />
              <span>Next: Task 2 — Mentor Management Branch (13 screens)</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-violet-600 shrink-0" />
              <span>Masquerade Learner banner &amp; audit flow wired in AppShell</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

