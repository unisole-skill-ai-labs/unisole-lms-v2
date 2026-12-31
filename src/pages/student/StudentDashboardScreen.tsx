import React from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileText,
  GraduationCap,
  MessageSquare,
  Radio,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  BentoGrid,
  BentoItem,
  CarbonProgressBar,
  CarbonSparkline,
  obsidianEase,
} from "@/components/ui/Motion";
import { EntityNavCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

const HOURS_GOAL = 120;
const DOTS_TOTAL = 24;

export const StudentDashboardScreen: React.FC = () => {
  const {
    students,
    activeStudentId,
    batches,
    mentors,
    lectures,
    materials,
    assignments,
    logs,
    broadcasts,
  } = useLmsStore();

  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const batch = student?.batchId ? batches.find((b) => b.id === student.batchId) : undefined;
  const mentorName =
    batch?.mentorName ||
    (batch?.mentorId ? mentors.find((m) => m.id === batch.mentorId)?.name : null) ||
    "Batch Mentor";

  if (!student) {
    return <div className="p-8 text-sm text-[#8E8E93]">Student context not available.</div>;
  }

  const myLectures = batch ? lectures.filter((l) => l.batchId === batch.id) : [];
  const nextLecture = myLectures.find((l) => l.status === "scheduled") || myLectures[0];
  const myMaterials = batch ? materials.filter((m) => m.batchId === batch.id) : [];
  const myAssignments = batch ? assignments.filter((a) => a.batchId === batch.id) : [];
  const myLogs = logs.filter((l) => l.studentId === student.id);
  const myAnnouncements = batch ? broadcasts.filter((b) => b.batchId === batch.id) : [];

  const hoursPercent = Math.round((student.logbookHours / HOURS_GOAL) * 100);
  const filledDots = Math.round((Math.min(student.logbookHours, HOURS_GOAL) / HOURS_GOAL) * DOTS_TOTAL);
  const firstName = student.name.split(" ")[0];

  const todayFlow = [
    {
      id: "flow_1",
      title: nextLecture?.title || "Live Studio Session",
      meta: `${nextLecture?.time || "6:00 PM"} · ${nextLecture?.durationMins || 75} min`,
      status: "live" as const,
      label: "Live Next",
      to: "/student/lectures",
    },
    ...myAssignments.slice(0, 1).map((a) => ({
      id: a.id,
      title: a.title,
      meta: `Due ${a.dueDate} · ${a.maxMarks} pts`,
      status: "pending" as const,
      label: "Pending",
      to: "/student/assignments",
    })),
    ...myLogs.slice(0, 1).map((l) => ({
      id: l.id,
      title: l.summary,
      meta: `${l.date} · ${l.hours} hrs · ${l.mode}`,
      status: l.status === "approved" ? ("done" as const) : ("pending" as const),
      label: l.status === "approved" ? "Verified" : "In Review",
      to: "/student/logbook",
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Minimal Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6E6E76]">
            {batch ? `${batch.code} · ${mentorName}` : "Learner Workspace"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#F5F5F7] sm:text-3xl">
            Welcome back, {firstName}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge
            label={student.telegramVerified ? "Telegram Linked" : "Link Telegram"}
            tone="neutral"
          />
        </div>
      </div>

      {/* Obsidian Carbon Bento Grid */}
      <BentoGrid className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Hero Live Studio Card */}
        <BentoItem
          interactive
          className="relative overflow-hidden p-6 sm:p-7 lg:col-span-7 flex flex-col justify-between min-h-[220px]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#D97757]/[0.08] blur-3xl"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--accent)]">
              Next Live Class
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#8E8E93]">
              <Clock className="h-3.5 w-3.5" />
              {nextLecture?.date || "Today"} · {nextLecture?.time || "6:00 PM"} IST
            </span>
          </div>

          <div className="relative mt-6">
            <h2 className="text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl">
              {nextLecture?.title || "Prompt Engineering & Applied AI"}
            </h2>
            <p className="mt-1.5 max-w-lg text-sm text-[#8E8E93]">
              {batch?.name || "Active Cohort"} · Hosted by {mentorName}. Join 5 minutes early for
              live attendance.
            </p>
          </div>

          <div className="relative mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/student/lectures"
              className="group inline-flex items-center gap-2 rounded-xl bg-[#F5F5F7] px-4 py-2.5 text-sm font-semibold text-[#0A0A0B] transition-all hover:bg-white active:scale-[0.98]"
            >
              Join Live Class
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link
              to="/student/logbook"
              className="inline-flex items-center gap-2 rounded-xl border border-[#28282F] bg-[#16161A] px-4 py-2.5 text-sm font-medium text-[#D4D4D8] transition-colors hover:border-[#3A3A44] hover:text-[#F5F5F7]"
            >
              Log Today&apos;s Hours
            </Link>
          </div>
        </BentoItem>

        {/* Tall 120-Hour Internship Progress Card */}
        <BentoItem className="p-6 lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E6E76]">
                120-Hour Internship
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-4xl font-semibold tracking-tight text-[#F5F5F7] tabular-nums">
                  {student.logbookHours}
                </span>
                <span className="font-mono text-sm text-[#6E6E76]">/ {HOURS_GOAL} hrs</span>
              </div>
            </div>
            <span className="rounded-full border border-[#2A2A32] bg-[#17171B] px-2.5 py-1 font-mono text-[11px] font-medium text-[#D4D4D8]">
              {hoursPercent}%
            </span>
          </div>

          {/* Minimalist Dot Matrix */}
          <div className="my-5 grid grid-cols-12 gap-1.5" aria-hidden="true">
            {Array.from({ length: DOTS_TOTAL }).map((_, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.08 + idx * 0.015, duration: 0.25, ease: obsidianEase }}
                className={`h-3 rounded-[4px] border ${
                  idx < filledDots
                    ? "border-[var(--accent-border)] bg-[var(--accent)]/85"
                    : "border-[#222226] bg-[#17171B]"
                }`}
              />
            ))}
          </div>

          <div className="space-y-2">
            <CarbonProgressBar percent={hoursPercent} tone="champagne" />
            <div className="flex items-center justify-between text-xs text-[#6E6E76]">
              <span>{myLogs.length} logbook entries</span>
              <span>{Math.max(0, HOURS_GOAL - student.logbookHours)} hrs remaining</span>
            </div>
          </div>
        </BentoItem>

        {/* Attendance Sparkline Card */}
        <BentoItem interactive className="p-6 lg:col-span-4 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E6E76]">
                Attendance Rate
              </p>
              <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#F5F5F7] tabular-nums">
                {student.attendanceRate !== null ? `${student.attendanceRate}%` : "—"}
              </p>
            </div>
            <StatusBadge label="On Track" tone="success" />
          </div>
          <CarbonSparkline
            values={[82, 86, 84, 90, 91, 93, student.attendanceRate ?? 92]}
            stroke="#D97757"
          />
        </BentoItem>

        {/* Assignment Score Card */}
        <BentoItem interactive className="p-6 lg:col-span-3 flex flex-col justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E6E76]">
              Assignment Avg
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#F5F5F7] tabular-nums">
              {student.assignmentScoreAvg !== null ? `${student.assignmentScoreAvg}%` : "—"}
            </p>
          </div>
          <div className="space-y-2">
            <CarbonProgressBar percent={student.assignmentScoreAvg ?? 0} tone="white" />
            <p className="text-xs text-[#6E6E76]">{myAssignments.length} active assignments</p>
          </div>
        </BentoItem>

        {/* Today's Flow Timeline */}
        <BentoItem className="p-6 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E6E76]">
              Today&apos;s Flow
            </p>
            <span className="font-mono text-[11px] text-[#5C5C63]">{todayFlow.length} items</span>
          </div>
          <div className="divide-y divide-[#1E1E23]">
            {todayFlow.map((item) => (
              <Link
                key={item.id}
                to={item.to}
                className="group flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      item.status === "live"
                        ? "bg-[var(--accent)]"
                        : item.status === "done"
                        ? "bg-[#A1A1AA]"
                        : "bg-[#52525B]"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#E4E4E7] group-hover:text-white">
                      {item.title}
                    </p>
                    <p className="truncate font-mono text-[11px] text-[#6E6E76]">{item.meta}</p>
                  </div>
                </div>
                <StatusBadge
                  label={item.label}
                  tone={item.status === "live" ? "lime" : item.status === "done" ? "neutral" : "warning"}
                />
              </Link>
            ))}
          </div>
        </BentoItem>
      </BentoGrid>

      {/* Quick Access Grid */}
      <div>
        <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6E6E76]">
          Workspace Modules
        </p>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <EntityNavCard
            to="/student/lectures"
            title="Lectures"
            description="Recordings, transcripts & live sessions."
            meta={`${myLectures.length} lectures`}
            icon={<BookOpen className="h-4 w-4" />}
            accent="green"
          />
          <EntityNavCard
            to="/student/materials"
            title="Study Material"
            description="Cheat sheets, slides & PDFs."
            meta={`${myMaterials.length} resources`}
            icon={<FileText className="h-4 w-4" />}
            accent="blue"
          />
          <EntityNavCard
            to="/student/assignments"
            title="Assignments"
            description="Lab tasks & GitHub submissions."
            meta={`${myAssignments.length} active`}
            icon={<ClipboardCheck className="h-4 w-4" />}
            accent="violet"
          />
          <EntityNavCard
            to="/student/logbook"
            title="Daily Logbook"
            description="Track verified internship hours."
            meta={`${student.logbookHours} hrs logged`}
            icon={<GraduationCap className="h-4 w-4" />}
            accent="green"
          />
          <EntityNavCard
            to="/student/performance"
            title="Performance"
            description="Attendance & score analytics."
            meta={student.attendanceRate !== null ? `${student.attendanceRate}% att.` : "Live stats"}
            icon={<TrendingUp className="h-4 w-4" />}
            accent="blue"
          />
          <EntityNavCard
            to="/student/chat"
            title="Mentor Chat"
            description="Direct 1-to-1 guidance."
            meta={mentorName}
            icon={<MessageSquare className="h-4 w-4" />}
            accent="violet"
          />
          <EntityNavCard
            to="/student/announcements"
            title="Announcements"
            description="Batch alerts & schedule updates."
            meta={`${myAnnouncements.length} updates`}
            icon={<Radio className="h-4 w-4" />}
            accent="orange"
          />
          <EntityNavCard
            to="/student/profile"
            title="Profile & Telegram"
            description="Roll number & bot verification."
            meta={student.rollNumber}
            icon={<ShieldCheck className="h-4 w-4" />}
            accent="blue"
          />
        </div>
      </div>
    </div>
  );
};
