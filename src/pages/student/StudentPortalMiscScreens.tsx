import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  ChevronRight,
  ExternalLink,
  Paperclip,
  Radio,
  Send,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import { USE_MOCK_DATA, v2Api } from "@/lib/v2Api";

export const StudentPerformanceAttendanceScreen: React.FC = () => {
  const { students, activeStudentId } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  if (!student) return <BackLink to="/student" label="Back to Student Dashboard" />;

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Performance & Attendance"
        subtitle={`${student.name} (${student.rollNumber})`}
        actions={
          <Link
            to="/student/performance/attendance"
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Attendance History
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Attendance Rate"
          value={student.attendanceRate !== null ? `${student.attendanceRate}%` : "—"}
          hint={student.attendanceRate === null ? "Tracking pending" : undefined}
          icon={<CalendarCheck className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Assignment Avg"
          value={student.assignmentScoreAvg !== null ? `${student.assignmentScoreAvg}%` : "—"}
          hint={student.assignmentScoreAvg === null ? "No graded scores yet" : undefined}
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
  const history = USE_MOCK_DATA
    ? [
        { id: "a1", date: "2026-12-28", topic: "Python Functions, Scope & Clean Modules", status: "Present" },
        { id: "a2", date: "2026-12-26", topic: "Data Structures & Comprehensions", status: "Present" },
        { id: "a3", date: "2026-12-24", topic: "Control Flow & Error Handling", status: "Present" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <BackLink to="/student/performance" label="Back to Performance & Attendance" />
      <PageHeader title="Attendance History" subtitle="Session-by-session attendance log" />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {history.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CalendarCheck className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No attendance logs yet</p>
            <p className="text-xs text-slate-500">
              Live session attendance records will appear here once classes are tracked.
            </p>
          </div>
        ) : (
          history.map((h) => (
            <div key={h.id} className="flex items-center justify-between px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">{h.topic}</p>
                <p className="text-xs text-slate-500">{h.date}</p>
              </div>
              <StatusBadge label={h.status} tone="success" />
            </div>
          ))
        )}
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
  const [channel, setChannel] = useState<"mentor" | "admin">("mentor");
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState("");

  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const batch = batches.find((b) => b.id === student?.batchId);
  const mentorName =
    batch?.mentorName ||
    (batch?.mentorId ? mentors.find((m) => m.id === batch.mentorId)?.name : null) ||
    "Batch Mentor";

  const thread = useMemo(
    () =>
      batch && student
        ? messages
            .filter(
              (m) =>
                m.batchId === batch.id &&
                m.studentId === student.id &&
                (m.channel || "mentor") === channel
            )
            .sort((a, b) => {
              const ta = a.sentAtIso || "";
              const tb = b.sentAtIso || "";
              if (ta && tb && ta !== tb) return ta.localeCompare(tb);
              return a.id.localeCompare(b.id);
            })
        : [],
    [messages, batch, student, channel]
  );

  if (!student || !batch) {
    return (
      <div className="space-y-4">
        <BackLink to="/student" label="Back to Student Dashboard" />
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          You aren&apos;t assigned to a batch yet, so Messages aren&apos;t available.
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-5">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title={channel === "mentor" ? `Mentor Doubt — ${mentorName}` : "Other / Support — Admin"}
        subtitle={
          channel === "mentor"
            ? "Subject-related doubts sent to your mentor (admins can also view)."
            : "Account, batch, or general issues sent privately to admins only."
        }
      />

      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 gap-1">
        <button
          type="button"
          onClick={() => setChannel("mentor")}
          className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            channel === "mentor"
              ? "bg-indigo-600 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Subject Doubt (Mentor)
        </button>
        <button
          type="button"
          onClick={() => setChannel("admin")}
          className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            channel === "admin"
              ? "bg-violet-600 text-white"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Other / Support (Admin)
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col">
        <div className="p-5 space-y-3 min-h-[260px] max-h-[420px] overflow-y-auto">
          {thread.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-12">
              {channel === "mentor"
                ? "No subject doubts yet. Ask your mentor below."
                : "No support messages yet. Reach out to admins below."}
            </p>
          ) : (
            thread.map((msg) => {
              const isStudent = msg.senderRole === "student";
              return (
                <div key={msg.id} className={`flex ${isStudent ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] sm:max-w-md rounded-2xl px-4 py-2.5 text-sm ${
                      isStudent
                        ? channel === "admin"
                          ? "bg-violet-600 text-white"
                          : "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-900"
                    }`}
                  >
                    <p className="text-[11px] font-semibold opacity-75">
                      {msg.senderName} · {msg.sentAt}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap break-words">{msg.text}</p>
                    {msg.attachmentLabel && (
                      <p className="mt-1.5 inline-flex items-center gap-1 rounded bg-black/10 px-2 py-0.5 text-xs">
                        <Paperclip className="h-3 w-3" />
                        {msg.attachmentLabel}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (masqueradeStudentId || !text.trim()) return;
            sendChatMessage(batch.id, student.id, "student", text, attachment, channel);
            setText("");
            setAttachment("");
          }}
          className="border-t border-slate-200 p-4 space-y-2.5 bg-slate-50 rounded-b-xl"
        >
          <div className="flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              id="student-chat-attachment"
              type="text"
              value={attachment}
              onChange={(e) => setAttachment(e.target.value)}
              disabled={Boolean(masqueradeStudentId)}
              placeholder="Optional attachment / link..."
              aria-label="Attachment or link"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs disabled:opacity-60"
            />
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              id="student-chat-text"
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={Boolean(masqueradeStudentId)}
              placeholder={
                channel === "mentor"
                  ? "Ask a subject doubt to your mentor..."
                  : "Describe your issue for the admin team..."
              }
              aria-label="Message text"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={Boolean(masqueradeStudentId)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 whitespace-nowrap ${
                channel === "admin"
                  ? "bg-violet-600 hover:bg-violet-700"
                  : "bg-indigo-600 hover:bg-indigo-700"
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              {masqueradeStudentId
                ? "Disabled in Masquerade"
                : channel === "admin"
                ? "Send to Admin"
                : "Send to Mentor"}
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
      <PageHeader
        title="Announcements"
        subtitle={`${list.length} ${list.length === 1 ? "announcement" : "announcements"}`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Radio className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No announcements yet</p>
            <p className="text-xs text-slate-500">
              Important cohort updates and notices from your mentor will appear here.
            </p>
          </div>
        ) : (
          list.map((bc) => (
            <Link
              key={bc.id}
              to={`/student/announcements/${bc.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                  <Radio className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{bc.title}</p>
                  <p className="text-xs text-slate-500">
                    {bc.sentAt} · {bc.sentBy}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {bc.isGlobal && <StatusBadge label="Global" tone="violet" />}
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
          ))
        )}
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
      <BackLink to="/student/announcements" label="Back to Announcements" />
      <PageHeader title={bc.title} subtitle={`Sent by ${bc.sentBy} · ${bc.sentAt}`} />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{bc.message}</p>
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
        title="Profile & Settings"
        subtitle={`${student.name} · ${student.rollNumber}`}
        actions={
          <Link
            to="/student/profile/telegram"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <ShieldCheck className="h-4 w-4" />
            Telegram Alerts
          </Link>
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 text-sm text-slate-600">
        <p>
          <strong className="text-slate-900">College:</strong> {student.collegeName}
        </p>
        <p>
          <strong className="text-slate-900">Batch:</strong>{" "}
          {batch ? batch.name : "Not assigned yet"}
        </p>
        <p>
          <strong className="text-slate-900">Phone:</strong> {student.phone || "—"}
        </p>
        <p>
          <strong className="text-slate-900">Email:</strong> {student.email || "—"}
        </p>
        <p>
          <strong className="text-slate-900">Telegram:</strong>{" "}
          {student.telegramVerified
            ? `Linked${student.telegramHandle ? ` (${student.telegramHandle})` : ""}`
            : "Not linked"}
        </p>
      </div>
    </div>
  );
};

export const TelegramVerificationScreen: React.FC = () => {
  const { students, activeStudentId, verifyStudentTelegram, masqueradeStudentId } = useLmsStore();
  const navigate = useNavigate();
  const student = students.find((s) => s.id === activeStudentId) || students[0];
  const [handle, setHandle] = useState(student?.telegramHandle || "");
  const [botUsername, setBotUsername] = useState("unisole_nep_test_bot");
  const [linked, setLinked] = useState(Boolean(student?.telegramVerified));
  const [tgHandle, setTgHandle] = useState<string | null>(student?.telegramHandle || null);

  useEffect(() => {
    if (USE_MOCK_DATA) return;
    let cancelled = false;
    v2Api
      .getTelegramMe()
      .then((res) => {
        if (cancelled) return;
        setLinked(Boolean(res.telegramLinked));
        setTgHandle(res.telegramUsername ? `@${res.telegramUsername.replace(/^@/, "")}` : null);
        if (res.botUsername) setBotUsername(res.botUsername);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!student) return <BackLink to="/student/profile" label="Back to Profile" />;

  if (!USE_MOCK_DATA) {
    return (
      <div className="max-w-lg space-y-6">
        <BackLink to="/student/profile" label="Back to Profile & Settings" />
        <PageHeader
          title="Telegram Verification"
          subtitle="Receive instant live class links, delays, and updates via personal DM."
          actions={
            <StatusBadge
              label={linked ? "Linked" : "Not Linked"}
              tone={linked ? "success" : "warning"}
            />
          }
        />

        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {linked ? (
            <p className="text-sm text-emerald-700 font-medium">
              Your Telegram account is connected{tgHandle ? ` (${tgHandle})` : ""}. You will receive direct class alerts from <strong>@{botUsername}</strong>.
            </p>
          ) : (
            <>
              <p className="text-sm text-slate-600">
                Open <strong>@{botUsername}</strong> in Telegram, tap <strong>Start</strong>, and share your registered phone number (<strong>{student.phone || "your mobile number"}</strong>) to link automatically.
              </p>
              <a
                href={masqueradeStudentId ? undefined : `https://t.me/${botUsername}?start=link`}
                target="_blank"
                rel="noreferrer"
                aria-disabled={Boolean(masqueradeStudentId)}
                className={`inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 ${
                  masqueradeStudentId ? "pointer-events-none opacity-50" : ""
                }`}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {masqueradeStudentId ? "Disabled in Masquerade" : `Connect @${botUsername}`}
              </a>
            </>
          )}
        </div>
      </div>
    );
  }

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
          <label htmlFor="tg-handle" className="block text-xs font-semibold text-slate-700">
            Telegram Username *
          </label>
          <input
            id="tg-handle"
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
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 hover:bg-indigo-700"
        >
          {masqueradeStudentId ? "Disabled in Masquerade" : "Verify Telegram"}
        </button>
      </form>
    </div>
  );
};
