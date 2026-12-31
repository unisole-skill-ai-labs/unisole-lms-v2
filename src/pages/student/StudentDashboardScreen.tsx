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
  const mentorName =
    batch?.mentorName || (batch?.mentorId ? mentors.find((m) => m.id === batch.mentorId)?.name : null) || "Unassigned";

  if (!student) {
    return <div className="p-8 text-sm text-slate-500">Student context not available.</div>;
  }

  const myLectures = batch ? lectures.filter((l) => l.batchId === batch.id) : [];
  const myMaterials = batch ? materials.filter((m) => m.batchId === batch.id) : [];
  const myAssignments = batch ? assignments.filter((a) => a.batchId === batch.id) : [];
  const myLogs = logs.filter((l) => l.studentId === student.id);
  const myAnnouncements = batch ? broadcasts.filter((b) => b.batchId === batch.id) : [];

  const subtitleParts = batch
    ? [`${batch.name}`, `Mentor: ${mentorName}`, student.collegeName !== "—" ? student.collegeName : null].filter(Boolean)
    : ["Not assigned to a batch yet", student.collegeName !== "—" ? student.collegeName : null].filter(Boolean);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${student.name}`}
        subtitle={subtitleParts.join(" · ")}
        actions={
          <StatusBadge
            label={student.telegramVerified ? "Telegram Linked" : "Telegram Pending"}
            tone={student.telegramVerified ? "success" : "warning"}
          />
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Attendance"
          value={student.attendanceRate !== null ? `${student.attendanceRate}%` : "—"}
          hint={student.attendanceRate === null ? "Tracking starts with live sessions" : undefined}
          icon={<CalendarCheck className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Assignment Avg"
          value={student.assignmentScoreAvg !== null ? `${student.assignmentScoreAvg}%` : "—"}
          hint={student.assignmentScoreAvg === null ? "No graded scores yet" : undefined}
          icon={<ClipboardCheck className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Logged Hours"
          value={`${student.logbookHours} hrs`}
          hint={`${myLogs.length} ${myLogs.length === 1 ? "entry" : "entries"}`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="green"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <EntityNavCard
          to="/student/lectures"
          title="Lectures"
          description="Session list, details, transcripts & mentor ratings."
          meta={`${myLectures.length} ${myLectures.length === 1 ? "lecture" : "lectures"}`}
          icon={<BookOpen className="h-5 w-5" />}
          accent="blue"
        />
        <EntityNavCard
          to="/student/materials"
          title="Study Material"
          description="PDFs, notes, slides & reference resources."
          meta={`${myMaterials.length} ${myMaterials.length === 1 ? "item" : "items"}`}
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
          meta={`${myLogs.length} ${myLogs.length === 1 ? "entry" : "entries"}`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="violet"
        />
        <EntityNavCard
          to="/student/performance"
          title="Performance & Attendance"
          description="Analytics & session-by-session attendance history."
          meta={student.attendanceRate !== null ? `${student.attendanceRate}% attendance` : `${student.logbookHours} hrs logged`}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="green"
        />
        <EntityNavCard
          to="/student/chat"
          title="Mentor Chat"
          description="Unified 1-to-1 chat with your batch mentor."
          meta={mentorName !== "Unassigned" ? mentorName : "Batch Mentor"}
          icon={<MessageSquare className="h-5 w-5" />}
          accent="orange"
        />
        <EntityNavCard
          to="/student/announcements"
          title="Announcements"
          description="Batch broadcasts & important updates."
          meta={`${myAnnouncements.length} ${myAnnouncements.length === 1 ? "announcement" : "announcements"}`}
          icon={<Radio className="h-5 w-5" />}
          accent="orange"
        />
        <EntityNavCard
          to="/student/profile"
          title="Profile & Settings"
          description="Roll number, college details & Telegram linking."
          meta={student.rollNumber}
          icon={<ShieldCheck className="h-5 w-5" />}
          accent="green"
        />
      </div>
    </div>
  );
};
