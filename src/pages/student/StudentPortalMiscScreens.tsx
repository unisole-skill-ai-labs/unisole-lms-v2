import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarCheck,
  Check,
  CheckCheck,
  ChevronRight,
  ExternalLink,
  MessageSquare,
  Paperclip,
  Radio,
  Send,
  Users,
} from "lucide-react";
import { useParams, Link } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { BatchGroupChatPanel } from "@/components/chat/BatchGroupChatPanel";
import { v2Api } from "@/lib/v2Api";
import {
  TelegramConnectBanner,
  useTelegramBotStatus,
} from "@/components/common/TelegramConnectBanner";
import { useLmsStore } from "@/data/mockDb";

export const StudentAttendanceHistoryScreen: React.FC = () => {
  const { students, activeStudentId, attendanceRecords } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId);
  const history = student
    ? attendanceRecords
        .filter((r) => r.studentId === student.id)
        .sort((a, b) => b.date.localeCompare(a.date))
    : [];

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader title="Attendance History" subtitle="Session-by-session attendance log" />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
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
            <div key={h.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{h.topic}</p>
                <p className="font-mono text-xs text-slate-500">{h.date}</p>
              </div>
              <StatusBadge
                label={h.status.charAt(0).toUpperCase() + h.status.slice(1)}
                tone={
                  h.status === "present"
                    ? "success"
                    : h.status === "late"
                    ? "warning"
                    : "neutral"
                }
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

function formatMessageDate(sentAtIso?: string, sentAt?: string): string {
  if (sentAtIso) {
    const d = new Date(sentAtIso);
    if (!Number.isNaN(d.getTime())) {
      const today = new Date();
      if (d.toDateString() === today.toDateString()) return "Today";
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
      return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    }
  }
  const part = (sentAt || "").split(" ")[0];
  return part || "Today";
}

function formatMessageTime(sentAtIso?: string, sentAt?: string): string {
  if (sentAtIso) {
    const d = new Date(sentAtIso);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    }
  }
  const parts = (sentAt || "").split(" ");
  return parts.length >= 2 ? parts.slice(1).join(" ") : sentAt || "";
}

function formatLastSeen(iso?: string): string {
  if (!iso) return "Offline";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Offline";
  const today = new Date();
  const timeStr = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  if (d.toDateString() === today.toDateString()) return `Last seen today at ${timeStr}`;
  return `Last seen ${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} at ${timeStr}`;
}

export const StudentMentorChatScreen: React.FC = () => {
  const {
    students,
    activeStudentId,
    batches,
    mentors,
    messages,
    groupMessages,
    sendChatMessage,
    sendGroupMessage,
    markThreadRead,
    masqueradeStudentId,
    isMockMode,
  } = useLmsStore();
  const [chatTab, setChatTab] = useState<"mentor" | "group">("mentor");
  const [liveGrp, setLiveGrp] = useState<{
    loading: boolean;
    error: string | null;
    memberCount: number;
    messages: any[];
  }>({ loading: false, error: null, memberCount: 0, messages: [] });
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isMockMode || chatTab !== "group") return;
    let cancelled = false;
    const load = (showSpin: boolean) => {
      if (showSpin) setLiveGrp((p) => ({ ...p, loading: true, error: null }));
      v2Api
        .getStudentGroupChat()
        .then((res) => {
          if (cancelled) return;
          setLiveGrp({
            loading: false,
            error: null,
            memberCount: res.memberCount || 0,
            messages: Array.isArray(res.messages) ? res.messages : [],
          });
        })
        .catch((err: any) => {
          if (cancelled) return;
          setLiveGrp((p) => ({
            ...p,
            loading: false,
            error: err?.message || "Failed to load group chat.",
          }));
        });
    };
    load(true);
    const timer = window.setInterval(() => load(false), 10000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isMockMode, chatTab]);

  const student = students.find((s) => s.id === activeStudentId);
  const batch = batches.find((b) => b.id === student?.batchId);
  const mentor = batch?.mentorId ? mentors.find((m) => m.id === batch.mentorId) : undefined;
  const mentorName = batch?.mentorName || mentor?.name || "Batch Mentor";
  const isMentorOnline = Boolean(mentor?.isOnline);

  const mentorInitials =
    mentorName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "M";

  const thread = useMemo(
    () =>
      batch && student
        ? messages
            .filter(
              (m) =>
                m.batchId === batch.id &&
                m.studentId === student.id &&
                (m.channel || "mentor") === "mentor"
            )
            .sort((a, b) => {
              const ta = a.sentAtIso || "";
              const tb = b.sentAtIso || "";
              if (ta && tb && ta !== tb) return ta.localeCompare(tb);
              return a.id.localeCompare(b.id);
            })
        : [],
    [messages, batch, student]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread.length]);

  useEffect(() => {
    if (batch?.id && student?.id && !masqueradeStudentId) {
      markThreadRead(batch.id, student.id, "student");
    }
  }, [batch?.id, student?.id, thread.length, masqueradeStudentId, markThreadRead]);

  if (!student || !batch) {
    return (
      <div className="space-y-4">
        <BackLink to="/student" label="Back to Student Dashboard" />
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
          You aren&apos;t assigned to a batch yet, so Mentor Chat isn&apos;t available.
        </div>
      </div>
    );
  }

  const batchGrpMsgs = isMockMode
    ? groupMessages.filter((m) => m.batchId === batch.id)
    : liveGrp.messages;
  const grpMemberCount = isMockMode
    ? (batch.studentCount ?? students.filter((s) => s.batchId === batch.id).length) + 1
    : liveGrp.memberCount || (batch.studentCount ?? 0) + 1;

  const chatToggleBar = (
    <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100/90 p-1.5 shadow-sm">
      <button
        type="button"
        onClick={() => setChatTab("mentor")}
        className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
          chatTab === "mentor"
            ? "bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/80"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        <MessageSquare className="h-4 w-4" />
        Mentor Chat
      </button>
      <button
        type="button"
        onClick={() => setChatTab("group")}
        className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
          chatTab === "group"
            ? "bg-indigo-600 text-white shadow-sm"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        <Users className="h-4 w-4" />
        Group Chat
        {batchGrpMsgs.length > 0 && (
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
              chatTab === "group" ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-600"
            }`}
          >
            {batchGrpMsgs.length}
          </span>
        )}
      </button>
    </div>
  );

  if (chatTab === "group") {
    return (
      <div className="space-y-3">
        {chatToggleBar}
        <BatchGroupChatPanel
          isPreview={isMockMode}
          loading={!isMockMode && liveGrp.loading}
          error={!isMockMode ? liveGrp.error : null}
          batchName={batch.name}
          memberCount={grpMemberCount}
          messages={batchGrpMsgs}
          currentUserId={student.id}
          currentRole="student"
          onSend={async (txt, att) => {
            if (isMockMode) {
              sendGroupMessage(batch.id, "student", txt, att);
              return;
            }
            const res = await v2Api.sendStudentGroupChat({
              text: txt,
              attachmentLabel: att,
            });
            if (res.message) {
              setLiveGrp((p) => ({ ...p, messages: [...p.messages, res.message] }));
            }
          }}
          onDelete={
            !isMockMode && !masqueradeStudentId
              ? async (msgId) => {
                  await v2Api.deleteStudentGroupChat(msgId);
                  setLiveGrp((p) => ({
                    ...p,
                    messages: p.messages.filter((m) => m.id !== msgId),
                  }));
                }
              : undefined
          }
          readOnly={Boolean(masqueradeStudentId)}
          backTo="/student"
          backLabel="Back to Student Dashboard"
          heightClassName="h-[calc(100dvh-14rem)] md:h-[calc(100vh-12rem)]"
        />
      </div>
    );
  }

  let lastDateLabel = "";

  return (
    <div className="space-y-3">
      {chatToggleBar}
      <div className="mx-auto flex h-[calc(100dvh-14rem)] md:h-[calc(100vh-12rem)] max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Pinned Standard Chat Header */}
        <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 shrink-0">
          <Link
            to="/student"
            aria-label="Back to Student Dashboard"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white shadow-sm">
            {mentorInitials}
            <span
              title={isMentorOnline ? "Online" : formatLastSeen(mentor?.lastSeenAt)}
              aria-label={isMentorOnline ? "Online" : "Offline"}
              className={`absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ring-white ${
                isMentorOnline ? "bg-emerald-500" : "bg-slate-300"
              }`}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{mentorName}</p>
            <p className="truncate text-[11px] flex items-center gap-1.5">
              {isMentorOnline ? (
                <span className="font-medium text-emerald-600">Online</span>
              ) : (
                <span className="text-slate-500">{formatLastSeen(mentor?.lastSeenAt)}</span>
              )}
              <span className="text-slate-300">·</span>
              <span className="truncate text-slate-500">{batch.name}</span>
            </p>
          </div>
        </div>

      {/* Scrollable Message Feed */}
      <div className="flex-1 overflow-y-auto bg-slate-100/80 px-3 py-4 sm:px-5 space-y-2">
        {thread.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-6 py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-indigo-500 shadow-sm border border-slate-200 mb-3">
              <MessageSquare className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800">Start a conversation</p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Ask a subject doubt or message {mentorName} directly below.
            </p>
          </div>
        ) : (
          thread.map((msg) => {
            const isStudent = msg.senderRole === "student";
            const dateLabel = formatMessageDate(msg.sentAtIso, msg.sentAt);
            const showDate = dateLabel !== lastDateLabel;
            lastDateLabel = dateLabel;
            const timeLabel = formatMessageTime(msg.sentAtIso, msg.sentAt);

            return (
              <React.Fragment key={msg.id}>
                {showDate && (
                  <div className="flex justify-center py-2">
                    <span className="rounded-full border border-slate-200/80 bg-white/90 px-3 py-0.5 text-[10px] font-medium text-slate-500 shadow-sm">
                      {dateLabel}
                    </span>
                  </div>
                )}

                <div className={`flex ${isStudent ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[82%] sm:max-w-[70%] px-3.5 py-2 shadow-sm ${
                      isStudent
                        ? "rounded-2xl rounded-tr-sm bg-indigo-600 text-white"
                        : "rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white text-slate-900"
                    }`}
                  >
                    {!isStudent && (
                      <p className="mb-0.5 text-[10px] font-semibold text-indigo-600">
                        {msg.senderName}
                      </p>
                    )}
                    <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>
                    {msg.attachmentLabel && (
                      <p
                        className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] ${
                          isStudent
                            ? "bg-white/15 text-indigo-50"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <Paperclip className="h-3 w-3" />
                        {msg.attachmentLabel}
                      </p>
                    )}
                    <div
                      className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
                        isStudent ? "text-indigo-100/90" : "text-slate-400"
                      }`}
                    >
                      <span className="font-mono tabular-nums">{timeLabel}</span>
                      {isStudent &&
                        (msg.status === "read" ? (
                          <span title="Read" aria-label="Read" className="inline-flex">
                            <CheckCheck className="h-3.5 w-3.5 text-sky-300" strokeWidth={2.5} />
                          </span>
                        ) : msg.status === "delivered" ? (
                          <span title="Delivered" aria-label="Delivered" className="inline-flex">
                            <CheckCheck className="h-3.5 w-3.5 text-indigo-200" strokeWidth={2.25} />
                          </span>
                        ) : (
                          <span title="Sent" aria-label="Sent" className="inline-flex">
                            <Check className="h-3.5 w-3.5 text-indigo-200" strokeWidth={2.25} />
                          </span>
                        ))}
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Pinned Standard Bottom Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (masqueradeStudentId || !text.trim()) return;
          sendChatMessage(batch.id, student.id, "student", text.trim(), "", "mentor");
          setText("");
        }}
        className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5 sm:px-4 shrink-0"
      >
        <input
          id="student-chat-text"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={Boolean(masqueradeStudentId)}
          placeholder={
            masqueradeStudentId
              ? "Messaging disabled in masquerade"
              : "Type a message..."
          }
          aria-label="Message text"
          className="flex-1 rounded-full border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:bg-white disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={Boolean(masqueradeStudentId) || !text.trim()}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-95 disabled:opacity-40"
        >
          <Send className="h-4 w-4 -ml-0.5" />
        </button>
      </form>
      </div>
    </div>
  );
};

export const StudentAnnouncementsListScreen: React.FC = () => {
  const { students, activeStudentId, broadcasts } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId);
  const hasBatch = Boolean(student?.batchId);
  const list = hasBatch ? broadcasts.filter((b) => b.batchId === student?.batchId) : [];

  return (
    <div className="space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Announcements"
        subtitle={
          hasBatch
            ? `${list.length} ${list.length === 1 ? "announcement" : "announcements"}`
            : "Batch assignment pending"
        }
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Radio className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              {hasBatch ? "No announcements yet" : "You aren't assigned to a batch yet"}
            </p>
            <p className="text-xs text-slate-500">
              {hasBatch
                ? "Important cohort updates and notices from your mentor will appear here."
                : "Once you're added to a cohort, batch announcements and notices will appear here."}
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
  const { broadcasts, activeStudentId, markBroadcastRead, masqueradeStudentId } = useLmsStore();
  const bc = broadcasts.find((b) => b.id === broadcastId);

  useEffect(() => {
    if (bc?.id && activeStudentId && !masqueradeStudentId) {
      markBroadcastRead(bc.id, activeStudentId);
    }
  }, [bc?.id, activeStudentId, masqueradeStudentId, markBroadcastRead]);

  if (!bc) return <BackLink to="/student/announcements" label="Back to Announcements" />;

  return (
    <div className="max-w-2xl space-y-6">
      <BackLink to="/student/announcements" label="Back to Announcements" />
      <PageHeader title={bc.title} subtitle={`Sent by ${bc.sentBy} · ${bc.sentAt}`} />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{bc.message}</p>
      </div>
    </div>
  );
};

export const StudentProfileSettingsScreen: React.FC = () => {
  const { students, activeStudentId, batches, masqueradeStudentId, verifyStudentTelegram } =
    useLmsStore();
  const student = students.find((s) => s.id === activeStudentId);
  const batch = student?.batchId ? batches.find((b) => b.id === student.batchId) : undefined;
  const handleLinked = useCallback(
    (handle: string | null) => {
      if (student?.id && !masqueradeStudentId) {
        verifyStudentTelegram(student.id, handle || "");
      }
    },
    [student?.id, masqueradeStudentId, verifyStudentTelegram]
  );
  const tgStatus = useTelegramBotStatus({
    initialLinked: Boolean(student?.telegramVerified),
    initialHandle: student?.telegramHandle || null,
    masquerade: Boolean(masqueradeStudentId),
    onLinked: handleLinked,
  });

  if (!student) return <BackLink to="/student" label="Back to Student Dashboard" />;

  const hasRoll = Boolean(student.rollNumber && student.rollNumber !== "—");
  const hasCollege = Boolean(student.collegeName && student.collegeName !== "—");

  return (
    <div className="max-w-2xl space-y-6">
      <BackLink to="/student" label="Back to Student Dashboard" />
      <PageHeader
        title="Profile & Settings"
        subtitle={hasRoll ? `${student.name} · ${student.rollNumber}` : student.name}
      />

      {!tgStatus.linked && (
        <TelegramConnectBanner
          title="Telegram not linked — you are missing important updates"
          phone={student.phone}
          masquerade={Boolean(masqueradeStudentId)}
          status={tgStatus}
          showRefresh
        />
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 text-sm text-slate-600">
        <p>
          <strong className="text-slate-900">College:</strong>{" "}
          {hasCollege ? student.collegeName : "Not added yet"}
        </p>
        <p>
          <strong className="text-slate-900">Roll Number:</strong>{" "}
          {hasRoll ? student.rollNumber : "Not assigned yet"}
        </p>
        <p>
          <strong className="text-slate-900">Enrolled Course:</strong>{" "}
          {student.enrolledCourses && student.enrolledCourses.length > 0
            ? student.enrolledCourses.map((c) => c.title).join(", ")
            : student.enrolledCourseTitle || batch?.pathway || "Not enrolled yet"}
        </p>
        <p>
          <strong className="text-slate-900">Batch:</strong>{" "}
          {batch ? batch.name : "Not assigned yet"}
        </p>
        <p>
          <strong className="text-slate-900">Phone:</strong> {student.phone || "Not added yet"}
        </p>
        <p>
          <strong className="text-slate-900">Email:</strong> {student.email || "Not added yet"}
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <strong className="text-slate-900">Telegram:</strong>
          {tgStatus.linked ? (
            <StatusBadge
              label={`Linked${tgStatus.handle ? ` (${tgStatus.handle})` : ""}`}
              tone="success"
            />
          ) : (
            <>
              <StatusBadge label="Not Linked" tone="warning" />
              {tgStatus.telegramUrl && !masqueradeStudentId && (
                <a
                  href={tgStatus.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
                >
                  <ExternalLink className="h-3 w-3" />
                  Connect Telegram
                </a>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const TelegramVerificationScreen: React.FC = () => {
  const { students, activeStudentId, masqueradeStudentId, verifyStudentTelegram } = useLmsStore();
  const student = students.find((s) => s.id === activeStudentId);
  const handleLinked = useCallback(
    (handle: string | null) => {
      if (student?.id && !masqueradeStudentId) {
        verifyStudentTelegram(student.id, handle || "");
      }
    },
    [student?.id, masqueradeStudentId, verifyStudentTelegram]
  );
  const tgStatus = useTelegramBotStatus({
    initialLinked: Boolean(student?.telegramVerified),
    initialHandle: student?.telegramHandle || null,
    masquerade: Boolean(masqueradeStudentId),
    onLinked: handleLinked,
  });

  if (!student) return <BackLink to="/student/profile" label="Back to Profile" />;

  return (
    <div className="max-w-lg space-y-6">
      <BackLink to="/student/profile" label="Back to Profile & Settings" />
      <PageHeader
        title="Telegram Status"
        subtitle="Receive instant live class links, delays, and updates."
        actions={
          <StatusBadge
            label={tgStatus.linked ? "Linked" : "Not Linked"}
            tone={tgStatus.linked ? "success" : "warning"}
          />
        }
      />

      {tgStatus.linked ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-sm font-medium text-emerald-800 shadow-sm">
          Your Telegram account is linked{tgStatus.handle ? ` (${tgStatus.handle})` : ""}. You will receive batch alerts and important notifications
          {tgStatus.botUsername ? (
            <>
              {" "}from <strong>@{tgStatus.botUsername}</strong>
            </>
          ) : null}
          .
        </div>
      ) : (
        <TelegramConnectBanner
          title="Telegram not linked — you might be missing some important notifications"
          phone={student.phone}
          masquerade={Boolean(masqueradeStudentId)}
          status={tgStatus}
          showRefresh
        />
      )}
    </div>
  );
};
