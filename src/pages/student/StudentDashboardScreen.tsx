import React from "react";
import {
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  FileText,
  GraduationCap,
  MessageSquare,
  Radio,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { EntityNavCard, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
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
  } = useLmsStore();

  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const batch = student?.batchId ? batches.find((b) => b.id === student.batchId) : undefined;
  const mentor = batch ? mentors.find((m) => m.id === batch.mentorId) : undefined;

  if (!student) {
    return <div className="p-8 text-sm text-slate-500">Student context not available.</div>;
  }

  const myLectures = batch ? lectures.filter((l) => l.batchId === batch.id) : [];
  const myMaterials = batch ? materials.filter((m) => m.batchId === batch.id) : [];
  const myAssignments = batch ? assignments.filter((a) => a.batchId === batch.id) : [];
  const myLogs = logs.filter((l) => l.studentId === student.id);
  const myAnnouncements = batch ? broadcasts.filter((b) => b.batchId === batch.id) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${student.name}`}
        subtitle={
          batch
            ? `${batch.name} (${batch.code}) · Mentor: ${mentor?.name || "Unassigned"} · ${student.collegeName}`
            : `Not assigned to a batch yet · ${student.collegeName}`
        }
        actions={
          <StatusBadge
            label={student.telegramVerified ? "Telegram Verified" : "Telegram Pending"}
            tone={student.telegramVerified ? "success" : "warning"}
          />
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Attendance"
          value={`${student.attendanceRate}%`}
          icon={<CalendarCheck className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Assignment Avg"
          value={`${student.assignmentScoreAvg}%`}
          icon={<ClipboardCheck className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Logged Hours"
          value={`${student.logbookHours} hrs`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="green"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <EntityNavCard
          to="/student/lectures"
          title="Lectures"
          description="Live schedule, session details, transcripts & mentor ratings."
          meta={`${myLectures.length} lectures`}
          icon={<BookOpen className="h-5 w-5" />}
          accent="blue"
        />
        <EntityNavCard
          to="/student/materials"
          title="Study Material"
          description="PDFs, slides, code & video resources."
          meta={`${myMaterials.length} items`}
          icon={<FileText className="h-5 w-5" />}
          accent="blue"
        />
        <EntityNavCard
          to="/student/assignments"
          title="Assignments"
          description="View tasks, instructions & submit repository links."
          meta={`${myAssignments.length} active`}
          icon={<ClipboardCheck className="h-5 w-5" />}
          accent="violet"
        />
        <EntityNavCard
          to="/student/logbook"
          title="Daily Logbook"
          description="Log Theory / Practical / Field hours & track verification."
          meta={`${myLogs.length} entries`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="violet"
        />
        <EntityNavCard
          to="/student/performance"
          title="Performance & Attendance"
          description="Analytics & full session-by-session attendance history."
          meta={`${student.attendanceRate}% attendance`}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="green"
        />
        <EntityNavCard
          to="/student/chat"
          title="Mentor Chat"
          description="Unified 1-to-1 chat with your batch mentor."
          meta={mentor?.name || "Batch Mentor"}
          icon={<MessageSquare className="h-5 w-5" />}
          accent="orange"
        />
        <EntityNavCard
          to="/student/announcements"
          title="Announcements"
          description="Batch broadcasts & important updates."
          meta={`${myAnnouncements.length} announcements`}
          icon={<Radio className="h-5 w-5" />}
          accent="orange"
        />
        <EntityNavCard
          to="/student/profile"
          title="Profile & Settings"
          description="Roll number, college details & Telegram verification."
          meta={student.rollNumber}
          icon={<ShieldCheck className="h-5 w-5" />}
          accent="green"
        />
      </div>
    </div>
  );
};

