import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  ChevronRight,
  Link2,
  MessageSquare,
  Paperclip,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { BackLink, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import { v2Api } from "@/lib/v2Api";

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "S"
  );
}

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

function formatThreadTime(sentAtIso?: string, sentAt?: string): string {
  if (sentAtIso) {
    const d = new Date(sentAtIso);
    if (!Number.isNaN(d.getTime())) {
      const today = new Date();
      if (d.toDateString() === today.toDateString()) {
        return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      }
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
      return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    }
  }
  return sentAt || "";
}

export const InboxScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, messages, persona, masqueradeMentorId } = useLmsStore();
  const isAdmin = persona === "admin";
  const isReadOnlyMasquerade = Boolean(masqueradeMentorId);
  const [channelFilter, setChannelFilter] = useState<"all" | "mentor" | "admin">("all");
  const [readFilter, setReadFilter] = useState<"all" | "unread">("all");
  const [query, setQuery] = useState("");
  const batch = batches.find((b) => b.id === batchId);

  const visibleFilter = isAdmin ? channelFilter : "mentor";

  const rows = useMemo(() => {
    if (!batch) return [];
    const q = query.trim().toLowerCase();
    return students
      .filter((s) => s.batchId === batch.id)
      .map((stu) => {
        const thread = messages
          .filter((m) => {
            if (m.batchId !== batch.id || m.studentId !== stu.id) return false;
            const ch = m.channel || "mentor";
            if (visibleFilter !== "all" && ch !== visibleFilter) return false;
            return true;
          })
          .sort((a, b) => {
            const ta = a.sentAtIso || "";
            const tb = b.sentAtIso || "";
            if (ta && tb && ta !== tb) return ta.localeCompare(tb);
            return a.id.localeCompare(b.id);
          });
        const last = thread[thread.length - 1];
        const unreadCount = thread.filter(
          (m) => m.senderRole === "student" && m.status !== "read"
        ).length;
        return { stu, last, unreadCount, msgCount: thread.length };
      })
      .filter(({ stu, last, unreadCount }) => {
        if (readFilter === "unread" && unreadCount === 0) return false;
        if (!q) return true;
        return (
          stu.name.toLowerCase().includes(q) ||
          (stu.rollNumber || "").toLowerCase().includes(q) ||
          (last?.text || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.unreadCount > 0 && b.unreadCount === 0) return -1;
        if (b.unreadCount > 0 && a.unreadCount === 0) return 1;
        const ta = a.last?.sentAtIso || "";
        const tb = b.last?.sentAtIso || "";
        if (ta !== tb) return tb.localeCompare(ta);
        if (a.msgCount !== b.msgCount) return b.msgCount - a.msgCount;
        return a.stu.name.localeCompare(b.stu.name);
      });
  }, [batch, students, messages, visibleFilter, readFilter, query]);

  const counts = useMemo(() => {
    if (!batch) return { all: 0, unread: 0, mentor: 0, admin: 0 };
    const batchStu = students.filter((s) => s.batchId === batch.id);
    const unread = batchStu.filter((stu) =>
      messages.some(
        (m) =>
          m.batchId === batch.id &&
          m.studentId === stu.id &&
          m.senderRole === "student" &&
          m.status !== "read" &&
          (visibleFilter === "all" || (m.channel || "mentor") === visibleFilter)
      )
    ).length;
    const mentor = batchStu.filter((stu) =>
      messages.some(
        (m) => m.batchId === batch.id && m.studentId === stu.id && (m.channel || "mentor") === "mentor"
      )
    ).length;
    const admin = batchStu.filter((stu) =>
      messages.some(
        (m) => m.batchId === batch.id && m.studentId === stu.id && (m.channel || "mentor") === "admin"
      )
    ).length;
    return { all: batchStu.length, unread, mentor, admin };
  }, [batch, students, messages, visibleFilter]);

  if (isAdmin) {
    const params = new URLSearchParams();
    if (batchId) params.set("batchId", batchId);
    params.set("window", "mentor");
    return <Navigate to={`/admin/telegram?${params.toString()}`} replace />;
  }

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="space-y-5">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      {isReadOnlyMasquerade && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
          Read-only view — Mentor Masquerade active. You cannot reply or mark Mentor Chat messages as seen on behalf of the mentor.
        </div>
      )}
      <PageHeader
        title="Inbox"
        subtitle={
          isAdmin
            ? `${batch.name} · Subject doubts (Mentor) & Admin support`
            : `${batch.name} · 1-to-1 learner doubts`
        }
        actions={
          <Link
            to={`/batches/${batch.id}/inbox/students`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 active:scale-[0.98] transition-all"
          >
            <Users className="h-3.5 w-3.5 text-slate-500" />
            New Chat ({counts.all})
          </Link>
        }
      />

      {/* Search + Pill Filter Chips (matching Student Portal) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search learners or messages..."
            aria-label="Search inbox"
            className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-indigo-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: "All", count: counts.all },
              { key: "unread", label: "Unread", count: counts.unread },
            ] as const
          ).map((chip) => {
            const active = readFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setReadFilter(chip.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {chip.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}

          {isAdmin &&
            ([
              { key: "mentor", label: "Mentor", count: counts.mentor },
              { key: "admin", label: "Admin", count: counts.admin },
            ] as const).map((chip) => {
              const active = channelFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setChannelFilter(active ? "all" : chip.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                    active
                      ? chip.key === "admin"
                        ? "border-violet-600 bg-violet-600 text-white shadow-sm"
                        : "border-slate-900 bg-slate-900 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  {chip.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {chip.count}
                  </span>
                </button>
              );
            })}
        </div>
      </div>

      {/* Messenger-style Thread List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {rows.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <MessageSquare className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">
              {readFilter === "unread" ? "All caught up!" : "No conversations found"}
            </p>
            <p className="text-xs text-slate-500">
              {readFilter === "unread"
                ? "You have no unread messages in this batch."
                : "Try another search or start a chat from the Students List."}
            </p>
          </div>
        ) : (
          rows.map(({ stu, last, unreadCount }) => {
            const isStaffLast = last && (last.senderRole === "mentor" || last.senderRole === "admin");
            const timeLabel = last ? formatThreadTime(last.sentAtIso, last.sentAt) : "";
            return (
              <Link
                key={stu.id}
                to={`/batches/${batch.id}/inbox/students/${stu.id}`}
                className={`flex items-center gap-3.5 px-4 py-3.5 sm:px-5 transition-all hover:bg-slate-50 active:scale-[0.995] ${
                  unreadCount > 0 ? "bg-indigo-50/30" : ""
                }`}
              >
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700 border border-indigo-100">
                  {getInitials(stu.name)}
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-indigo-600 ring-2 ring-white" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <p
                        className={`truncate text-sm ${
                          unreadCount > 0
                            ? "font-semibold text-slate-950"
                            : "font-semibold text-slate-900"
                        }`}
                      >
                        {stu.name}
                      </p>
                      {isAdmin && last && (
                        <StatusBadge
                          label={(last.channel || "mentor") === "admin" ? "Admin" : "Mentor"}
                          tone={(last.channel || "mentor") === "admin" ? "violet" : "info"}
                        />
                      )}
                    </div>
                    {timeLabel && (
                      <span
                        className={`shrink-0 font-mono text-[10px] tabular-nums ${
                          unreadCount > 0 ? "font-semibold text-indigo-600" : "text-slate-400"
                        }`}
                      >
                        {timeLabel}
                      </span>
                    )}
                  </div>

                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p
                      className={`flex items-center gap-1 truncate text-xs ${
                        unreadCount > 0 ? "font-medium text-slate-800" : "text-slate-500"
                      }`}
                    >
                      {isStaffLast &&
                        (last.status === "read" ? (
                          <CheckCheck className="h-3.5 w-3.5 shrink-0 text-sky-500" strokeWidth={2.5} />
                        ) : last.status === "delivered" ? (
                          <CheckCheck className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={2.25} />
                        ) : (
                          <Check className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={2.25} />
                        ))}
                      <span className="truncate">
                        {last ? last.text : `${stu.rollNumber} · Tap to start chat`}
                      </span>
                    </p>
                    {unreadCount > 0 ? (
                      <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-indigo-600 px-1.5 font-mono text-[10px] font-semibold text-white">
                        {unreadCount}
                      </span>
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                    )}
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
};

export const InboxStudentsListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, messages, persona } = useLmsStore();
  const [query, setQuery] = useState("");
  const batch = batches.find((b) => b.id === batchId);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (s.batchId !== batchId) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.rollNumber.toLowerCase().includes(q);
    });
  }, [students, batchId, query]);

  if (persona === "admin") {
    const params = new URLSearchParams();
    if (batchId) params.set("batchId", batchId);
    params.set("window", "mentor");
    return <Navigate to={`/admin/telegram?${params.toString()}`} replace />;
  }

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="space-y-5">
      <BackLink to={`/batches/${batch.id}/inbox`} label="Back to Inbox" />
      <PageHeader title="Students List" subtitle={`Select a learner in ${batch.name} to message.`} />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search student by name or roll number..."
          className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm shadow-sm focus:border-indigo-400"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No students found</p>
            <p className="text-xs text-slate-500">Try a different search term.</p>
          </div>
        ) : (
          list.map((stu) => {
            const msgCount = messages.filter(
              (m) => m.batchId === batch.id && m.studentId === stu.id
            ).length;
            return (
              <Link
                key={stu.id}
                to={`/batches/${batch.id}/inbox/students/${stu.id}`}
                className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 transition-all hover:bg-slate-50 active:scale-[0.995]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700 border border-indigo-100">
                    {getInitials(stu.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{stu.name}</p>
                    <p className="truncate font-mono text-xs text-slate-500">{stu.rollNumber}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {msgCount > 0 && (
                    <StatusBadge label={`${msgCount} msg`} tone="neutral" />
                  )}
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
};

export const StudentMessageScreen: React.FC = () => {
  const { batchId, studentId } = useParams<{ batchId: string; studentId: string }>();
  const { batches, students, messages, sendChatMessage, markThreadRead, persona, masqueradeMentorId, isMockMode } = useLmsStore();
  const isAdmin = persona === "admin";
  const isReadOnlyMasquerade = Boolean(masqueradeMentorId);
  const [channelTab, setChannelTab] = useState<"all" | "mentor" | "admin">("all");
  const [replyChannel, setReplyChannel] = useState<"mentor" | "admin">("mentor");
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState("");
  const [showAttachment, setShowAttachment] = useState(false);
  const [tgLinkModalOpen, setTgLinkModalOpen] = useState(false);
  const [tgLinkToast, setTgLinkToast] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tgLinkToast) return;
    const t = window.setTimeout(() => setTgLinkToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [tgLinkToast]);

  const batch = batches.find((b) => b.id === batchId);
  const student = students.find((s) => s.id === studentId);
  const effectiveTab = isAdmin ? channelTab : "mentor";

  const thread = useMemo(
    () =>
      batch && student
        ? messages
            .filter((m) => {
              if (m.batchId !== batch.id || m.studentId !== student.id) return false;
              const ch = m.channel || "mentor";
              if (effectiveTab !== "all" && ch !== effectiveTab) return false;
              return true;
            })
            .sort((a, b) => {
              const ta = a.sentAtIso || "";
              const tb = b.sentAtIso || "";
              if (ta && tb && ta !== tb) return ta.localeCompare(tb);
              return a.id.localeCompare(b.id);
            })
        : [],
    [messages, batch, student, effectiveTab]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread.length]);

  useEffect(() => {
    // NEVER mark Mentor Chat messages as read when Admin or masquerading as Mentor.
    if (isAdmin || isReadOnlyMasquerade) return;
    if (batch?.id && student?.id) {
      markThreadRead(batch.id, student.id, "mentor");
    }
  }, [batch?.id, student?.id, thread.length, isAdmin, isReadOnlyMasquerade, markThreadRead]);

  if (isAdmin) {
    const params = new URLSearchParams();
    if (batchId) params.set("batchId", batchId);
    if (studentId) params.set("studentId", studentId);
    params.set("window", "mentor");
    return <Navigate to={`/admin/telegram?${params.toString()}`} replace />;
  }

  if (!batch || !student) {
    return <BackLink to={`/batches/${batchId || ""}/inbox`} label="Back to Inbox" />;
  }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnlyMasquerade || !text.trim()) return;
    const ch: "mentor" | "admin" = "mentor";
    sendChatMessage(batch.id, student.id, "mentor", text.trim(), attachment.trim(), ch);
    setText("");
    setAttachment("");
    setShowAttachment(false);
  };

  const previewDeepLink = `https://t.me/UnisoleCampusBot?start=tg_${student.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).padEnd(8, "0")}preview`;
  const previewLinkMsg = `Hi ${student.name}, to link your Telegram and get class alerts, click on this link:\n${previewDeepLink}\n(Valid for 15 minutes — works even if your Telegram number is different.)`;

  const handleConfirmSendTgLink = async () => {
    if (!isMockMode) {
      try {
        await v2Api.sendMentorTelegramLink(batch.id, student.id);
        setTgLinkModalOpen(false);
        setTgLinkToast(`Telegram verification link sent to ${student.name}.`);
      } catch (err: any) {
        setTgLinkToast(err?.message || "Failed to send Telegram link.");
      }
      return;
    }
    sendChatMessage(batch.id, student.id, "mentor", previewLinkMsg, "", "mentor");
    setTgLinkModalOpen(false);
    setTgLinkToast(`Telegram verification link sent to ${student.name} (preview).`);
  };

  let lastDateLabel = "";

  return (
    <div className="mx-auto flex h-[calc(100dvh-7.5rem)] md:h-[calc(100vh-8rem)] max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Pinned Messenger Header (exact parity with Student Chat) */}
      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 shrink-0">
        <Link
          to={`/batches/${batch.id}/inbox`}
          aria-label="Back to Inbox"
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        <Link
          to={`/batches/${batch.id}/students/${student.id}`}
          state={{
            backTo: `/batches/${batch.id}/inbox/students/${student.id}`,
            backLabel: `Back to ${student.name} Chat`,
          }}
          className="flex items-center gap-3 min-w-0 flex-1 group"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white shadow-sm">
            {getInitials(student.name)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
              {student.name}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              <span className="font-mono">{student.rollNumber}</span> · {batch.name}
            </p>
          </div>
        </Link>

        {!student.telegramVerified && !isReadOnlyMasquerade && (
          <button
            type="button"
            onClick={() => setTgLinkModalOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-semibold text-sky-700 transition hover:bg-sky-100"
            title="Send Telegram verification link in Mentor Chat"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Send Telegram Link</span>
            <span className="sm:hidden">TG Link</span>
          </button>
        )}

        {isAdmin && (
          <div className="hidden sm:flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-0.5 shrink-0">
            {([
              ["all", "All"],
              ["mentor", "Mentor"],
              ["admin", "Admin"],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setChannelTab(key);
                  if (key === "mentor" || key === "admin") setReplyChannel(key);
                }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  channelTab === key
                    ? key === "admin"
                      ? "bg-violet-600 text-white"
                      : "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mobile Admin Channel Bar */}
      {isAdmin && (
        <div className="flex sm:hidden items-center gap-1.5 border-b border-slate-100 bg-slate-50/70 px-3 py-2 shrink-0">
          {([
            ["all", "All Messages"],
            ["mentor", "Mentor Doubts"],
            ["admin", "Admin Support"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setChannelTab(key);
                if (key === "mentor" || key === "admin") setReplyChannel(key);
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                channelTab === key
                  ? key === "admin"
                    ? "bg-violet-600 text-white"
                    : "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Scrollable Message Feed */}
      <div className="flex-1 overflow-y-auto bg-slate-100/80 px-3 py-4 sm:px-5 space-y-2">
        {thread.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-6 py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-indigo-500 shadow-sm border border-slate-200 mb-3">
              <MessageSquare className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800">No messages yet</p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Send a message below to reach {student.name}.
            </p>
          </div>
        ) : (
          thread.map((msg) => {
            const isStaff = msg.senderRole === "mentor" || msg.senderRole === "admin";
            const ch = msg.channel || "mentor";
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

                <div className={`flex ${isStaff ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[82%] sm:max-w-[70%] px-3.5 py-2 shadow-sm ${
                      isStaff
                        ? ch === "admin"
                          ? "rounded-2xl rounded-tr-sm bg-violet-600 text-white"
                          : "rounded-2xl rounded-tr-sm bg-indigo-600 text-white"
                        : "rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white text-slate-900"
                    }`}
                  >
                    {!isStaff ? (
                      <p className="mb-0.5 text-[10px] font-semibold text-indigo-600">
                        {msg.senderName}
                        {isAdmin && (
                          <span className="ml-1 font-normal text-slate-400">
                            · {ch === "admin" ? "Admin" : "Mentor"}
                          </span>
                        )}
                      </p>
                    ) : isAdmin ? (
                      <p className="mb-0.5 text-[10px] font-semibold text-white/80">
                        {ch === "admin" ? "Admin Support" : "Mentor Reply"}
                      </p>
                    ) : null}

                    <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>

                    {msg.attachmentLabel && (
                      <p
                        className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] ${
                          isStaff ? "bg-white/15 text-indigo-50" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <Paperclip className="h-3 w-3" />
                        {msg.attachmentLabel}
                      </p>
                    )}

                    <div
                      className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
                        isStaff ? "text-indigo-100/90" : "text-slate-400"
                      }`}
                    >
                      <span className="font-mono tabular-nums">{timeLabel}</span>
                      {isStaff &&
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
      {isReadOnlyMasquerade ? (
        <div className="border-t border-amber-200 bg-amber-50 px-4 py-3 text-center text-xs font-medium text-amber-800 shrink-0">
          Read-only view — only the assigned mentor can reply or mark Mentor Chat messages as seen.
        </div>
      ) : (
      <form
        onSubmit={handleSend}
        className="border-t border-slate-200 bg-white px-3 py-2.5 sm:px-4 space-y-2 shrink-0"
      >
        {isAdmin && (
          <div className="flex items-center gap-2 text-[11px]">
            <span className="font-medium text-slate-500">Reply as:</span>
            {(["mentor", "admin"] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setReplyChannel(ch)}
                className={`rounded-full px-2.5 py-0.5 font-semibold transition-colors ${
                  replyChannel === ch
                    ? ch === "admin"
                      ? "bg-violet-600 text-white"
                      : "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {ch === "admin" ? "Admin Support" : "Mentor Doubt"}
              </button>
            ))}
          </div>
        )}

        {showAttachment && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
            <Paperclip className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <input
              id="mentor-chat-attachment"
              type="text"
              value={attachment}
              onChange={(e) => setAttachment(e.target.value)}
              placeholder="Paste reference link or file label..."
              aria-label="Attachment or reference link"
              className="flex-1 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setAttachment("");
                setShowAttachment(false);
              }}
              className="rounded p-0.5 text-slate-400 hover:text-slate-600"
              aria-label="Remove attachment"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAttachment((v) => !v)}
            aria-label="Attach link"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
              showAttachment || attachment
                ? "border-indigo-200 bg-indigo-50 text-indigo-600"
                : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            }`}
          >
            <Paperclip className="h-4 w-4" />
          </button>
          <input
            id="mentor-chat-text"
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a message..."
            aria-label="Message text"
            className="flex-1 rounded-full border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:bg-white"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Send message"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-sm transition-all active:scale-95 disabled:opacity-40 ${
              isAdmin && replyChannel === "admin"
                ? "bg-violet-600 hover:bg-violet-700"
                : "bg-indigo-600 hover:bg-indigo-700"
            }`}
          >
            <Send className="h-4 w-4 -ml-0.5" />
          </button>
        </div>
      </form>
      )}

      {tgLinkToast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {tgLinkToast}
        </div>
      )}

      {tgLinkModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Send Telegram Verification Link
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sends a one-time link to <strong>{student.name}</strong> inside Mentor Chat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTgLinkModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-5">
              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                {previewLinkMsg}
              </div>
              <p className="text-[11px] text-slate-500">
                Frontend design preview — live one-time deep-link token generation will be wired after approval.
              </p>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTgLinkModalOpen(false)}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSendTgLink}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Send in Mentor Chat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
