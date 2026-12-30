import React, { useState } from "react";
import { CalendarCheck, ChevronRight, Paperclip, Radio, Send, ShieldCheck, TrendingUp } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const StudentPerformanceAttendanceScreen: React.FC = () => {
  const { students, activeStudentId } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  if (!student) return <BackLink to="/student" label="Back to Student Dashboard" />;

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Student Performance & Attendance"
        subtitle={`${student.name} (${student.rollNumber})`}
        actions={
          <Link
            to="/student/performance/attendance"
            className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Attendance History
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Attendance Rate"
          value={`${student.attendanceRate}%`}
          icon={<CalendarCheck className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Assignment Avg"
          value={`${student.assignmentScoreAvg}%`}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Logbook Hours"
          value={`${student.logbookHours} hrs`}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="green"
        />
      </div>
    </div>
  );
};

export const StudentAttendanceHistoryScreen: React.FC = () => {
  const history = [
    { id: "a1", date: "2026-12-28", topic: "Python Functions, Scope & Clean Modules", status: "Present" },
    { id: "a2", date: "2026-12-26", topic: "Data Structures & Comprehensions", status: "Present" },
    { id: "a3", date: "2026-12-24", topic: "Control Flow & Error Handling", status: "Present" },
  ];

  return (
    <div className="space-y-6">
      <BackLink to="/student/performance" label="Back to Performance & Attendance" />
      <PageHeader title="Student Attendance History" subtitle="Session-by-session attendance log" />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {history.map((h) => (
          <div key={h.id} className="flex items-center justify-between px-5 py-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">{h.topic}</p>
              <p className="text-xs text-slate-500">{h.date}</p>
            </div>
            <StatusBadge label={h.status} tone="success" />
          </div>
        ))}
      </div>
    </div>
  );
};

export const StudentMentorChatScreen: React.FC = () => {
  const {
    students,
    activeStudentId,
    batches,
    mentors,
    messages,
    sendChatMessage,
    masqueradeStudentId,
  } = useLmsStore();
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState("");

  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const batch = batches.find((b) => b.id === student?.batchId);
  const mentor = mentors.find((m) => m.id === batch?.mentorId);
  if (!student || !batch) return <BackLink to="/student" label="Back to Student Dashboard" />;

  const thread = messages.filter((m) => m.batchId === batch.id && m.studentId === student.id);

  return (
    <div className="max-w-3xl space-y-5">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title={`Student Mentor Chat — ${mentor?.name || "Batch Mentor"}`}
        subtitle="Unified chat with attachments & links"
      />

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col">
        <div className="p-5 space-y-3 min-h-[260px] max-h-[400px] overflow-y-auto">
          {thread.map((msg) => {
            const isStudent = msg.senderRole === "student";
            return (
              <div key={msg.id} className={`flex ${isStudent ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-md rounded-2xl px-4 py-2.5 text-sm ${
                    isStudent ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-900"
                  }`}
                >
                  <p className="text-[11px] font-semibold opacity-75">
                    {msg.senderName} · {msg.sentAt}
                  </p>
                  <p className="mt-1">{msg.text}</p>
                  {msg.attachmentLabel && (
                    <p className="mt-1.5 inline-flex items-center gap-1 rounded bg-black/10 px-2 py-0.5 text-xs">
                      <Paperclip className="h-3 w-3" />
                      {msg.attachmentLabel}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (masqueradeStudentId || !text.trim()) return;
            sendChatMessage(batch.id, student.id, "student", text, attachment);
            setText("");
            setAttachment("");
          }}
          className="border-t border-slate-200 p-4 space-y-2.5 bg-slate-50 rounded-b-xl"
        >
          <div className="flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={attachment}
              onChange={(e) => setAttachment(e.target.value)}
              placeholder="Optional attachment / link..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ask your mentor..."
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={Boolean(masqueradeStudentId)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-blue-700"
            >
              <Send className="h-3.5 w-3.5" />
              {masqueradeStudentId ? "Disabled" : "Send"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const StudentAnnouncementsListScreen: React.FC = () => {
  const { students, activeStudentId, broadcasts } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const list = broadcasts.filter((b) => b.batchId === student?.batchId);

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader title="Student Announcements List" subtitle={`${list.length} announcements`} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.map((bc) => (
          <Link
            key={bc.id}
            to={`/student/announcements/${bc.id}`}
            className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <Radio className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{bc.title}</p>
                <p className="text-xs text-slate-500">
                  {bc.sentAt} · {bc.sentBy}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </Link>
        ))}
      </div>
    </div>
  );
};

export const AnnouncementDetailsScreen: React.FC = () => {
  const { broadcastId } = useParams<{ broadcastId: string }>();
  const { broadcasts } = useLmsStore();
  const bc = broadcasts.find((b) => b.id === broadcastId);
  if (!bc) return <BackLink to="/student/announcements" label="Back to Announcements" />;

  return (
    <div className="max-w-2xl space-y-6">
      <BackLink to="/student/announcements" label="Back to Announcements List" />
      <PageHeader title={bc.title} subtitle={`Sent by ${bc.sentBy} on ${bc.sentAt}`} />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm leading-relaxed text-slate-700">{bc.message}</p>
      </div>
    </div>
  );
};

export const StudentProfileSettingsScreen: React.FC = () => {
  const { students, activeStudentId, batches } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const batch = batches.find((b) => b.id === student?.batchId);
  if (!student) return <BackLink to="/student" label="Back to Student Dashboard" />;

  return (
    <div className="max-w-2xl space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Student Profile & Settings"
        subtitle={`${student.name} · ${student.rollNumber}`}
        actions={
          <Link
            to="/student/profile/telegram"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <ShieldCheck className="h-4 w-4" />
            Telegram Verification
          </Link>
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 text-sm text-slate-600">
        <p>
          <strong className="text-slate-900">College:</strong> {student.collegeName}
        </p>
        <p>
          <strong className="text-slate-900">Batch:</strong> {batch?.name} ({batch?.code})
        </p>
        <p>
          <strong className="text-slate-900">Phone:</strong> {student.phone}
        </p>
        <p>
          <strong className="text-slate-900">Email:</strong> {student.email}
        </p>
        <p>
          <strong className="text-slate-900">Telegram:</strong>{" "}
          {student.telegramVerified ? `Verified (${student.telegramHandle})` : "Not verified"}
        </p>
      </div>
    </div>
  );
};

export const TelegramVerificationScreen: React.FC = () => {
  const { students, activeStudentId, verifyStudentTelegram, masqueradeStudentId } = useLmsStore();
  const navigate = useNavigate();
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const [handle, setHandle] = useState(student?.telegramHandle || "@student_tg");

  if (!student) return <BackLink to="/student/profile" label="Back to Profile" />;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to="/student/profile" label="Back to Profile & Settings" />
      <PageHeader
        title="Telegram Verification"
        subtitle="Link your Telegram handle to receive batch alerts & reminders."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (masqueradeStudentId || !handle.trim()) return;
          verifyStudentTelegram(student.id, handle);
          navigate("/student/profile");
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700">Telegram Username *</label>
          <input
            type="text"
            required
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="@username"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={Boolean(masqueradeStudentId)}
          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-blue-700"
        >
          {masqueradeStudentId ? "Disabled in Masquerade" : "Verify Telegram"}
        </button>
      </form>
    </div>
  );
};

