import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  FileText,
  GraduationCap,
  MessageSquare,
  Radio,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { EntityNavCard, PageHeader, StatCard } from "@/components/ui/Primitives";
import { BentoGrid, BentoItem } from "@/components/ui/Motion";
import { useLmsStore } from "@/data/mockDb";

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
    isMockMode,
    refreshLiveData,
  } = useLmsStore();

  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const touchStartY = useRef<number | null>(null);

  const student = students.find((s) => s.id === activeStudentId);
  const batch = student?.batchId ? batches.find((b) => b.id === student.batchId) : undefined;
  const mentorName =
    batch?.mentorName || (batch?.mentorId ? mentors.find((m) => m.id === batch.mentorId)?.name : null) || "Unassigned";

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
    const currentY = e.touches[0]?.clientY ?? 0;
    const delta = currentY - touchStartY.current;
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

  if (!student) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2 shadow-sm">
        <p className="text-sm font-semibold text-slate-900">Setting up your learner profile</p>
        <p className="text-xs text-slate-500">
          Your dashboard will appear here as soon as your profile finishes loading.
        </p>
      </div>
    );
  }

  const myLectures = batch ? lectures.filter((l) => l.batchId === batch.id) : [];
  const myMaterials = batch ? materials.filter((m) => m.batchId === batch.id) : [];
  const myAssignments = batch ? assignments.filter((a) => a.batchId === batch.id) : [];
  const myLogs = logs.filter((l) => l.studentId === student.id);
  const myAnnouncements = batch ? broadcasts.filter((b) => b.batchId === batch.id) : [];

  const hasCollege = Boolean(student.collegeName && student.collegeName !== "—");
  const hasRoll = Boolean(student.rollNumber && student.rollNumber !== "—");

  const courseLabel =
    student.enrolledCourses && student.enrolledCourses.length > 0
      ? student.enrolledCourses.map((c) => c.title).join(", ")
      : student.enrolledCourseTitle || batch?.pathway || null;

  const subtitleParts = batch
    ? [
        batch.name,
        courseLabel ? `Course: ${courseLabel}` : null,
        `Mentor: ${mentorName}`,
        hasCollege ? student.collegeName : null,
      ].filter(Boolean)
    : [
        courseLabel ? `Course: ${courseLabel}` : "Not assigned to a batch yet",
        hasCollege ? student.collegeName : null,
      ].filter(Boolean);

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
              ? "Refreshing dashboard..."
              : pullDistance >= 52
              ? "Release to refresh"
              : "Pull to refresh"}
          </div>
        </div>
      )}

      <PageHeader
        title={`Welcome, ${student.name}`}
        subtitle={subtitleParts.join(" · ")}
      />

      {!student.telegramVerified && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-amber-950 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-amber-900">
                Telegram not linked — you might be missing some important notifications
              </p>
              <p className="text-xs leading-relaxed text-amber-800">
                Connect your Telegram account in 1 tap to receive live class links, announcements, and reminders.
              </p>
            </div>
          </div>
          <Link
            to="/student/telegram"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-amber-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800"
          >
            Connect Telegram →
          </Link>
        </div>
      )}

      {!batch && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 px-5 py-4 text-sm text-indigo-900">
          <p className="font-semibold">You&apos;re all set to begin</p>
          <p className="mt-1 text-xs text-indigo-800/90">
            You haven&apos;t been assigned to a batch yet. Once your cohort starts, your lectures, study material, assignments, and announcements will appear here automatically.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="bento-surface flex flex-col justify-between rounded-2xl p-5 transition-shadow duration-200 hover:shadow-bento-hover">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Attendance
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                {student.attendanceRate !== null ? `${student.attendanceRate}%` : "—"}
              </p>
              {student.attendanceRate === null && (
                <p className="mt-1 text-xs text-slate-500">
                  Tracking starts with live sessions
                </p>
              )}
            </div>
            <div className="rounded-xl border border-violet-100 bg-violet-50 p-2.5 text-violet-600">
              <CalendarCheck className="h-5 w-5" />
            </div>
          </div>
          <Link
            to="/student/attendance"
            className="group mt-3 inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-800"
          >
            View attendance history
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <StatCard
          label="Logged Hours"
          value={`${student.logbookHours} hrs`}
          hint={myLogs.length === 0 ? "No entries yet" : `${myLogs.length} ${myLogs.length === 1 ? "entry" : "entries"}`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="green"
        />
      </div>

      <BentoGrid className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <BentoItem className="!border-0 !bg-transparent !shadow-none">
          <EntityNavCard
            to="/student/lectures"
            title="Lectures"
            description="Session list, video recordings & mentor ratings."
            meta={myLectures.length > 0 ? `${myLectures.length} ${myLectures.length === 1 ? "lecture" : "lectures"}` : batch ? "None yet" : "Batch pending"}
            icon={<BookOpen className="h-5 w-5" />}
            accent="blue"
          />
        </BentoItem>
        <BentoItem className="!border-0 !bg-transparent !shadow-none">
          <EntityNavCard
            to="/student/materials"
            title="Study Material"
            description="PDFs, notes, slides & reference resources."
            meta={myMaterials.length > 0 ? `${myMaterials.length} ${myMaterials.length === 1 ? "item" : "items"}` : batch ? "None yet" : "Batch pending"}
            icon={<FileText className="h-5 w-5" />}
            accent="blue"
          />
        </BentoItem>
        <BentoItem className="!border-0 !bg-transparent !shadow-none">
          <EntityNavCard
            to="/student/assignments"
            title="Assignments"
            description="View tasks, instructions & submit repository links."
            meta={myAssignments.length > 0 ? `${myAssignments.length} active` : batch ? "None yet" : "Batch pending"}
            icon={<ClipboardCheck className="h-5 w-5" />}
            accent="violet"
          />
        </BentoItem>
        <BentoItem className="!border-0 !bg-transparent !shadow-none">
          <EntityNavCard
            to="/student/logbook"
            title="Daily Logbook"
            description="Log Theory / Practical / Field hours & track verification."
            meta={myLogs.length > 0 ? `${myLogs.length} ${myLogs.length === 1 ? "entry" : "entries"}` : "No entries yet"}
            icon={<GraduationCap className="h-5 w-5" />}
            accent="violet"
          />
        </BentoItem>
        <BentoItem className="!border-0 !bg-transparent !shadow-none">
          <EntityNavCard
            to="/student/chat"
            title="Mentor Chat"
            description="Unified 1-to-1 chat with your batch mentor."
            meta={!batch ? "Batch pending" : mentorName !== "Unassigned" ? mentorName : "Batch Mentor"}
            icon={<MessageSquare className="h-5 w-5" />}
            accent="orange"
          />
        </BentoItem>
        <BentoItem className="!border-0 !bg-transparent !shadow-none">
          <EntityNavCard
            to="/student/announcements"
            title="Announcements"
            description="Batch broadcasts & important updates."
            meta={myAnnouncements.length > 0 ? `${myAnnouncements.length} ${myAnnouncements.length === 1 ? "announcement" : "announcements"}` : batch ? "None yet" : "Batch pending"}
            icon={<Radio className="h-5 w-5" />}
            accent="orange"
          />
        </BentoItem>
        <BentoItem className="!border-0 !bg-transparent !shadow-none">
          <EntityNavCard
            to="/student/profile"
            title="Profile & Settings"
            description="Roll number, college details & Telegram status."
            meta={hasRoll ? student.rollNumber : "View profile"}
            icon={<ShieldCheck className="h-5 w-5" />}
            accent="green"
          />
        </BentoItem>
      </BentoGrid>
    </div>
  );
};
