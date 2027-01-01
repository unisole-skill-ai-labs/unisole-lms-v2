import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  Check,
  CheckCheck,
  ExternalLink,
  Info,
  Link2,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  User,
  UserCheck,
  X,
} from "lucide-react";
import { PageHeader, StatCard } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import { v2Api } from "@/lib/v2Api";
import mockTelegramRaw from "@/data/mockTelegramInbox.json";
import type {
  TelegramDeliveryStatus,
  TelegramInboxDataset,
  TelegramLearnerThread,
  TelegramMessageItem,
  TelegramVerificationMethod,
} from "@/types/telegramInbox";

const INITIAL_DATASET = mockTelegramRaw as TelegramInboxDataset;

type ThreadFilterTab = "all" | "unread" | "failed";
type LinkFilter = "all" | "linked" | "unlinked";

const VERIFY_REASONS = [
  "Different phone on Telegram",
  "Shared / family Telegram account",
  "Verified via call / WhatsApp",
  "Other",
] as const;

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date("2027-01-01T10:10:00+05:30");
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (isToday) return formatTime(iso);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatFullDateTime(iso: string | null): string {
  if (!iso) return "Not linked yet";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function hasFailedMessage(thread: TelegramLearnerThread): boolean {
  return thread.messages.some((m) => m.status === "failed");
}

function verificationMethodLabel(method: TelegramVerificationMethod): string {
  switch (method) {
    case "deep_link":
      return "One-Time Deep Link";
    case "manual_admin_override":
      return "Manual Admin Bypass";
    case "telegram_widget":
      return "Telegram Login Widget";
    case "auto_phone_match":
      return "Auto Phone Match";
    default:
      return "Unverified";
  }
}

const DeliveryTick: React.FC<{ status: TelegramDeliveryStatus }> = ({ status }) => {
  if (status === "read") {
    return <CheckCheck className="h-3.5 w-3.5 text-sky-300" />;
  }
  if (status === "delivered") {
    return <CheckCheck className="h-3.5 w-3.5 text-indigo-200" />;
  }
  if (status === "failed") {
    return <AlertCircle className="h-3.5 w-3.5 text-rose-300" />;
  }
  return <Check className="h-3.5 w-3.5 text-indigo-200/80" />;
};

export const AdminTelegramInboxScreen: React.FC = () => {
  const { isMockMode } = useLmsStore();
  const [searchParams] = useSearchParams();
  const initialBatchId = searchParams.get("batchId") || "";
  const initialStudentId = searchParams.get("studentId") || "";
  const initialWindow = searchParams.get("window") === "mentor" ? "mentor" : "telegram";
  const appliedStudentParamRef = useRef<string>("");

  const [threads, setThreads] = useState<TelegramLearnerThread[]>(
    isMockMode ? INITIAL_DATASET.threads : []
  );
  const [botUsername, setBotUsername] = useState<string>(INITIAL_DATASET.botUsername);
  const [loading, setLoading] = useState<boolean>(!isMockMode);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    isMockMode ? INITIAL_DATASET.threads[0]?.id || "" : ""
  );
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(initialStudentId));
  const [activeWindow, setActiveWindow] = useState<"telegram" | "mentor">(initialWindow);

  const loadLiveThreads = useCallback(async () => {
    if (isMockMode) {
      setThreads(INITIAL_DATASET.threads);
      setBotUsername(INITIAL_DATASET.botUsername);
      setSelectedThreadId((cur) => cur || INITIAL_DATASET.threads[0]?.id || "");
      setLoading(false);
      setLoadError(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const res = await v2Api.getAdminTelegramThreads();
      const liveThreads = (res.threads || []) as TelegramLearnerThread[];
      setThreads(liveThreads);
      if (res.botUsername) setBotUsername(res.botUsername);
      setSelectedThreadId((cur) =>
        cur && liveThreads.some((t) => t.id === cur) ? cur : liveThreads[0]?.id || ""
      );
    } catch (err: any) {
      setLoadError(err?.message || "Failed to load Telegram messages from backend.");
      setThreads([]);
    } finally {
      setLoading(false);
    }
  }, [isMockMode]);

  useEffect(() => {
    void loadLiveThreads();
  }, [loadLiveThreads]);

  // Sync URL query params once when redirected from /batches/:batchId/inbox*
  useEffect(() => {
    if (initialStudentId && threads.length > 0 && appliedStudentParamRef.current !== initialStudentId) {
      const match = threads.find((t) => t.studentId === initialStudentId);
      if (match) {
        setSelectedThreadId(match.id);
        setMobileShowChat(true);
        appliedStudentParamRef.current = initialStudentId;
      }
    }
  }, [initialStudentId, threads]);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [batchFilter, setBatchFilter] = useState<string>(initialBatchId || "all");
  const [collegeFilter, setCollegeFilter] = useState<string>("all");
  const [mentorFilter, setMentorFilter] = useState<string>("all");
  const [linkFilter, setLinkFilter] = useState<LinkFilter>("all");
  const [tabFilter, setTabFilter] = useState<ThreadFilterTab>("all");

  // Composer & side info
  const [draft, setDraft] = useState("");
  const [showInfoPane, setShowInfoPane] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Manual Verification Modal state
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyTelegramPhone, setVerifyTelegramPhone] = useState("");
  const [verifyTelegramUserId, setVerifyTelegramUserId] = useState("");
  const [verifyTelegramHandle, setVerifyTelegramHandle] = useState("");
  const [verifyReason, setVerifyReason] = useState<string>(VERIFY_REASONS[0]);
  const [verifyNotes, setVerifyNotes] = useState("");
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [tgLinkModalOpen, setTgLinkModalOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const batchOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; code: string }>();
    for (const t of threads) {
      if (!map.has(t.batchId)) {
        map.set(t.batchId, { id: t.batchId, name: t.batchName, code: t.batchCode });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [threads]);

  const collegeOptions = useMemo(() => {
    const set = new Set<string>();
    for (const t of threads) {
      const c = (t.collegeName || "").trim();
      if (c) set.add(c);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [threads]);

  const mentorOptions = useMemo(() => {
    const set = new Set<string>();
    for (const t of threads) {
      const m = (t.mentorName || "").trim();
      if (m) set.add(m);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [threads]);

  // Only Telegram Linked & Failed Deliveries KPIs
  const stats = useMemo(() => {
    const total = threads.length;
    const linked = threads.filter((t) => t.telegramVerified).length;
    const unlinked = total - linked;
    const failed = threads.filter((t) => hasFailedMessage(t)).length;
    return { total, linked, unlinked, failed };
  }, [threads]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");

    return [...threads]
      .filter((t) => {
        if (batchFilter !== "all" && t.batchId !== batchFilter) return false;
        if (collegeFilter !== "all" && (t.collegeName || "").trim() !== collegeFilter) return false;
        if (mentorFilter !== "all" && (t.mentorName || "").trim() !== mentorFilter) return false;
        if (linkFilter === "linked" && !t.telegramVerified) return false;
        if (linkFilter === "unlinked" && t.telegramVerified) return false;
        if (tabFilter === "unread" && t.unreadCount === 0) return false;
        if (tabFilter === "failed" && !hasFailedMessage(t)) return false;

        if (!q) return true;
        const phoneDigits = t.phone.replace(/\D/g, "");
        const tgPhoneDigits = (t.verification.telegramPhone || "").replace(/\D/g, "");
        const haystack = [
          t.studentName,
          t.phone,
          t.verification.telegramPhone || "",
          t.rollNumber,
          t.batchName,
          t.batchCode,
          t.collegeName,
          t.telegramHandle || "",
          t.mentorName,
          ...t.messages.map((m) => m.text),
        ]
          .join(" ")
          .toLowerCase();

        return (
          haystack.includes(q) ||
          (digits.length >= 3 &&
            (phoneDigits.includes(digits) || tgPhoneDigits.includes(digits)))
        );
      })
      .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
  }, [threads, searchQuery, batchFilter, collegeFilter, mentorFilter, linkFilter, tabFilter]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) || filteredThreads[0] || null,
    [threads, selectedThreadId, filteredThreads]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.id, activeThread?.messages.length]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const telegramMessages = useMemo(
    () =>
      activeThread
        ? activeThread.messages.filter(
            (m) => String(m.channel || "").toUpperCase() !== "MENTOR"
          )
        : [],
    [activeThread]
  );

  const mentorMessages = useMemo(
    () =>
      activeThread
        ? activeThread.messages.filter(
            (m) => String(m.channel || "").toUpperCase() === "MENTOR"
          )
        : [],
    [activeThread]
  );

  const visibleMessages = activeWindow === "telegram" ? telegramMessages : mentorMessages;

  const markTelegramRead = useCallback(
    (thread: TelegramLearnerThread) => {
      if (thread.unreadCount <= 0) return;
      if (!isMockMode) {
        void v2Api.markAdminTelegramThreadRead(thread.studentId).catch(() => {});
      }
      setThreads((prev) =>
        prev.map((t) =>
          t.id === thread.id
            ? {
                ...t,
                unreadCount: 0,
                messages: t.messages.map((m) =>
                  m.senderRole === "STUDENT" &&
                  String(m.channel || "").toUpperCase() !== "MENTOR" &&
                  m.status !== "read"
                    ? { ...m, status: "read", readAt: new Date().toISOString() }
                    : m
                ),
              }
            : t
        )
      );
    },
    [isMockMode]
  );

  const selectThread = (thread: TelegramLearnerThread) => {
    setSelectedThreadId(thread.id);
    setMobileShowChat(true);
    // NEVER mark Mentor DM messages as read from Admin! Only mark Telegram window read.
    if (activeWindow === "telegram" && thread.unreadCount > 0) {
      markTelegramRead(thread);
    }
  };

  const openVerifyModal = (thread: TelegramLearnerThread) => {
    setVerifyTelegramPhone(thread.verification.telegramPhone || "");
    setVerifyTelegramUserId(thread.telegramUserId || "");
    setVerifyTelegramHandle(thread.telegramHandle || "");
    setVerifyReason(thread.verification.reason && VERIFY_REASONS.includes(thread.verification.reason as any)
      ? thread.verification.reason
      : VERIFY_REASONS[0]);
    setVerifyNotes(thread.verification.notes || "");
    setVerifyError(null);
    setVerifyModalOpen(true);
  };

  const handleConfirmManualVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || submitting) return;

    const cleanId = verifyTelegramUserId.trim();
    const rawHandle = verifyTelegramHandle.trim().replace(/^@+/, "");
    const cleanHandle = rawHandle ? `@${rawHandle}` : null;
    const cleanTgPhone = verifyTelegramPhone.trim() || null;

    if (!cleanId || !/^\d{5,20}$/.test(cleanId)) {
      setVerifyError("Valid numeric Telegram User / Chat ID daalein (e.g. 7412890341).");
      return;
    }

    // Mirror backend uniqueness check from modules/telegram-bot/src/index.ts
    const duplicate = threads.find(
      (t) =>
        t.id !== activeThread.id &&
        t.telegramUserId === cleanId
    );
    if (duplicate) {
      setVerifyError(
        `Yeh Telegram ID already ${duplicate.studentName} (${duplicate.batchCode}) se linked hai.`
      );
      return;
    }

    if (!isMockMode) {
      setSubmitting(true);
      setVerifyError(null);
      try {
        const res = await v2Api.manualVerifyStudentTelegram(activeThread.studentId, {
          telegramUserId: cleanId,
          telegramPhone: cleanTgPhone,
          telegramHandle: cleanHandle,
          reason: verifyReason,
          notes: verifyNotes.trim() || null,
        });
        setThreads((prev) =>
          prev.map((t) =>
            t.id === activeThread.id
              ? {
                  ...t,
                  telegramVerified: res.telegramVerified,
                  telegramUserId: res.telegramUserId,
                  telegramChatId: res.telegramChatId,
                  telegramHandle: res.telegramHandle,
                  verification: res.verification,
                  lastMessageAt: res.message?.sentAt || new Date().toISOString(),
                  messages: res.message ? [...t.messages, res.message] : t.messages,
                }
              : t
          )
        );
        setVerifyModalOpen(false);
        setToast(`${activeThread.studentName} manually verified!`);
      } catch (err: any) {
        setVerifyError(err?.message || "Failed to manually verify learner.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const nowIso = new Date().toISOString();
    const regDigits = activeThread.phone.replace(/\D/g, "");
    const tgDigits = (cleanTgPhone || "").replace(/\D/g, "");
    const phoneMismatchBypassed = Boolean(tgDigits && tgDigits !== regDigits);

    const confirmMsg: TelegramMessageItem = {
      id: `tgm_verify_${Date.now()}`,
      batchId: activeThread.batchId,
      studentId: activeThread.studentId,
      senderUserId: null,
      senderRole: "BOT",
      senderName: "Unisole Bot",
      channel: "TELEGRAM",
      text: `Manually verified by Admin Support (${verifyReason}). Linked Telegram ID: ${cleanId}${
        cleanHandle ? ` (${cleanHandle})` : ""
      }${phoneMismatchBypassed && cleanTgPhone ? ` · Telegram Phone: ${cleanTgPhone}` : ""}.`,
      sentAt: nowIso,
      deliveredAt: nowIso,
      readAt: null,
      status: "delivered",
      telegramMessageId: null,
      deliveryError: null,
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              telegramVerified: true,
              telegramUserId: cleanId,
              telegramChatId: cleanId,
              telegramHandle: cleanHandle,
              lastMessageAt: nowIso,
              verification: {
                method: "manual_admin_override",
                registeredPhone: t.phone,
                telegramPhone: cleanTgPhone,
                verifiedAt: nowIso,
                verifiedBy: "Admin Support",
                reason: verifyReason,
                notes: verifyNotes.trim() || null,
                phoneMismatchBypassed,
              },
              messages: [...t.messages, confirmMsg],
            }
          : t
      )
    );

    setVerifyModalOpen(false);
    setToast(`${activeThread.studentName} manually verified!`);
  };

  const previewDeepLink = activeThread
    ? `https://t.me/${botUsername}?start=tg_${activeThread.studentId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).padEnd(8, "0")}preview`
    : "";
  const previewLinkMsg = activeThread
    ? `Hi ${activeThread.studentName}, to link your Telegram and get class alerts, click on this link:\n${previewDeepLink}\n(Valid for 15 minutes — works even if your Telegram number is different.)`
    : "";

  const handleConfirmSendTgLinkOnMentorBehalf = async () => {
    if (!activeThread || submitting) return;
    if (!isMockMode) {
      setSubmitting(true);
      try {
        const res = await v2Api.sendAdminTelegramLinkAsMentor(activeThread.studentId);
        const savedMsg = res.message as TelegramMessageItem;
        setThreads((prev) =>
          prev.map((t) =>
            t.id === activeThread.id
              ? {
                  ...t,
                  lastMessageAt: savedMsg.sentAt,
                  messages: [...t.messages, savedMsg],
                }
              : t
          )
        );
        setTgLinkModalOpen(false);
        setToast(`Verification link sent in Mentor Chat on behalf of ${activeThread.mentorName}`);
      } catch (err: any) {
        setToast(err?.message || "Failed to send Telegram verification link.");
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const nowIso = new Date().toISOString();
    const msg: TelegramMessageItem = {
      id: `tgm_link_${Date.now()}`,
      batchId: activeThread.batchId,
      studentId: activeThread.studentId,
      senderUserId: null,
      senderRole: "MENTOR",
      senderName: `${activeThread.mentorName} (via Admin)`,
      channel: "MENTOR",
      text: previewLinkMsg,
      sentAt: nowIso,
      deliveredAt: nowIso,
      readAt: null,
      status: "delivered",
      telegramMessageId: null,
      deliveryError: null,
    };
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              lastMessageAt: nowIso,
              messages: [...t.messages, msg],
            }
          : t
      )
    );
    setTgLinkModalOpen(false);
    setToast(`Verification link sent in Mentor Chat on behalf of ${activeThread.mentorName} (preview)`);
  };

  const handleSend = async () => {
    if (!activeThread || !activeThread.telegramVerified || submitting) return;
    const text = draft.trim();
    if (!text) return;

    if (!isMockMode) {
      setSubmitting(true);
      try {
        const res = await v2Api.sendAdminTelegramMessage(activeThread.studentId, {
          text,
          batchId: activeThread.batchId,
        });
        const savedMsg = res.message as TelegramMessageItem;
        setThreads((prev) =>
          prev.map((t) =>
            t.id === activeThread.id
              ? {
                  ...t,
                  unreadCount: 0,
                  lastMessageAt: savedMsg.sentAt,
                  messages: [...t.messages, savedMsg],
                }
              : t
          )
        );
        setDraft("");
      } catch (err: any) {
        setToast(err?.message || "Failed to send message.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const nowIso = new Date().toISOString();
    const newMsgId = `tgm_${Date.now()}`;
    const newMessage: TelegramMessageItem = {
      id: newMsgId,
      batchId: activeThread.batchId,
      studentId: activeThread.studentId,
      senderUserId: "adm_001",
      senderRole: "ADMIN",
      senderName: "Admin Support",
      channel: "ADMIN",
      text,
      sentAt: nowIso,
      deliveredAt: null,
      readAt: null,
      status: "sent",
      telegramMessageId: Math.floor(4400 + Math.random() * 500),
      deliveryError: null,
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              unreadCount: 0,
              lastMessageAt: nowIso,
              messages: [...t.messages, newMessage],
            }
          : t
      )
    );

    setDraft("");

    // Simulate Telegram delivery receipt in mock mode
    window.setTimeout(() => {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? {
                ...t,
                messages: t.messages.map((m) =>
                  m.id === newMsgId
                    ? {
                        ...m,
                        status: "delivered",
                        deliveredAt: new Date().toISOString(),
                      }
                    : m
                ),
              }
            : t
        )
      );
    }, 650);
  };

  const handleRetryFailed = async (threadId: string, msgId: string) => {
    if (!isMockMode) {
      try {
        const res = await v2Api.retryAdminTelegramMessage(msgId);
        setThreads((prev) =>
          prev.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  messages: t.messages.map((m) =>
                    m.id === msgId ? { ...m, ...res.message } : m
                  ),
                }
              : t
          )
        );
        setToast("Message retried successfully.");
      } catch (err: any) {
        setToast(err?.message || "Retry failed.");
      }
      return;
    }

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === msgId
                  ? {
                      ...m,
                      status: "delivered",
                      deliveryError: null,
                      deliveredAt: new Date().toISOString(),
                    }
                  : m
              ),
            }
          : t
      )
    );
    setToast("Message retried successfully (simulated)");
  };

  const handleDeleteMentorMessage = async (threadId: string, msgId: string) => {
    if (!window.confirm("Delete this mentor message? This cannot be undone.")) return;
    if (!isMockMode) {
      try {
        await v2Api.deleteAdminMentorMessage(msgId);
      } catch (err: any) {
        setToast(err?.message || "Failed to delete mentor message.");
        return;
      }
    }
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.filter((m) => m.id !== msgId),
            }
          : t
      )
    );
    setToast("Mentor message deleted.");
  };

  const resetFilters = () => {
    setSearchQuery("");
    setBatchFilter("all");
    setCollegeFilter("all");
    setMentorFilter("all");
    setLinkFilter("all");
    setTabFilter("all");
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    batchFilter !== "all" ||
    collegeFilter !== "all" ||
    mentorFilter !== "all" ||
    linkFilter !== "all" ||
    tabFilter !== "all";

  return (
    <div className="space-y-4">
      <PageHeader
        title="Central Messaging System"
        subtitle={`Direct learner Telegram conversations synced with @${botUsername}.`}
        actions={
          <button
            type="button"
            onClick={() => void loadLiveThreads()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {isMockMode ? "Mock JSON" : "Refresh"}
          </button>
        }
      />

      {loadError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadLiveThreads()}
            className="font-semibold underline hover:text-rose-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* Only Telegram Linked & Failed Deliveries KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatCard
          label="Telegram Linked"
          value={`${stats.linked} / ${stats.total}`}
          hint={`${stats.unlinked} not linked yet`}
          icon={<ShieldCheck className="h-4 w-4" />}
          accent="green"
        />
        <StatCard
          label="Failed Deliveries"
          value={stats.failed}
          hint="Needs retry or follow-up"
          icon={<AlertCircle className="h-4 w-4" />}
          accent="orange"
        />
      </div>

      {/* Main Centralized Split Console */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid h-[calc(100vh-280px)] min-h-[560px] grid-cols-1 lg:grid-cols-[360px_1fr]">
          {/* LEFT PANE — Search, Filters & Thread List */}
          <aside
            className={`flex min-h-0 flex-col border-r border-slate-200 bg-slate-50/50 ${
              mobileShowChat ? "hidden lg:flex" : "flex"
            }`}
          >
            <div className="space-y-2.5 border-b border-slate-200 bg-white p-3.5">
              {/* Search Bar */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, phone, college, mentor, batch, @handle..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Batch, College, Mentor & Telegram Status Dropdowns */}
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={batchFilter}
                  onChange={(e) => setBatchFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  aria-label="Filter by batch"
                >
                  <option value="all">All Batches ({batchOptions.length})</option>
                  {batchOptions.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>

                <select
                  value={linkFilter}
                  onChange={(e) => setLinkFilter(e.target.value as LinkFilter)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  aria-label="Filter by Telegram status"
                >
                  <option value="all">All TG Status</option>
                  <option value="linked">Linked Only</option>
                  <option value="unlinked">Not Linked</option>
                </select>

                <select
                  value={collegeFilter}
                  onChange={(e) => setCollegeFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  aria-label="Filter by college"
                >
                  <option value="all">All Colleges ({collegeOptions.length})</option>
                  {collegeOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  value={mentorFilter}
                  onChange={(e) => setMentorFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  aria-label="Filter by mentor"
                >
                  <option value="all">All Mentors ({mentorOptions.length})</option>
                  {mentorOptions.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Tabs: All, Unread, Failed (no Resolved) */}
              <div className="flex items-center justify-between gap-1">
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "unread", label: "Unread" },
                      { id: "failed", label: "Failed" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTabFilter(tab.id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        tabFilter === tab.id
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Thread List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {loading ? (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-slate-500">
                  <RefreshCw className="mb-2 h-5 w-5 animate-spin text-indigo-500" />
                  Loading learner conversations...
                </div>
              ) : filteredThreads.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                  <Search className="mb-2 h-8 w-8 text-slate-300" />
                  <p className="text-sm font-semibold text-slate-700">No conversations found</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Try searching another name, phone number, batch, or reset filters.
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-3 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              ) : (
                filteredThreads.map((thread) => {
                  const lastMsg = thread.messages[thread.messages.length - 1];
                  const isActive = activeThread?.id === thread.id;
                  const threadFailed = hasFailedMessage(thread);

                  return (
                    <button
                      key={thread.id}
                      type="button"
                      onClick={() => selectThread(thread)}
                      className={`flex w-full items-start gap-3 px-3.5 py-3 text-left transition ${
                        isActive
                          ? "bg-indigo-50/90 border-l-[3px] border-l-indigo-600"
                          : "hover:bg-white border-l-[3px] border-l-transparent"
                      }`}
                    >
                      {/* Avatar */}
                      <div className="relative shrink-0">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold ${
                            thread.telegramVerified
                              ? "bg-indigo-100 text-indigo-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {getInitials(thread.studentName)}
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${
                            thread.telegramVerified ? "bg-emerald-500" : "bg-amber-400"
                          }`}
                          title={thread.telegramVerified ? "Telegram Linked" : "Not Linked"}
                        />
                      </div>

                      {/* Preview */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {thread.studentName}
                            </p>
                            {thread.isTestLearner && (
                              <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">
                                TEST
                              </span>
                            )}
                          </div>
                          <span className="shrink-0 text-[10px] font-medium text-slate-400">
                            {formatShortDate(thread.lastMessageAt)}
                          </span>
                        </div>

                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                          <span className="truncate">{thread.batchName}</span>
                        </div>

                        <div className="mt-1 flex items-center justify-between gap-2">
                          <p className="truncate text-xs text-slate-600">
                            {lastMsg && lastMsg.senderRole !== "STUDENT" ? (
                              <span className="font-medium text-slate-500">
                                {lastMsg.senderRole === "BOT" ? "Bot: " : "You: "}
                              </span>
                            ) : null}
                            {lastMsg?.text || "No messages yet"}
                          </p>
                          <div className="flex shrink-0 items-center gap-1">
                            {threadFailed && (
                              <span
                                className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700"
                                title="Delivery failed"
                              >
                                !
                              </span>
                            )}
                            {thread.unreadCount > 0 && (
                              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[10px] font-bold text-white">
                                {thread.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                          <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 font-medium">
                            <Phone className="h-2.5 w-2.5" />
                            {thread.phone}
                          </span>
                          {thread.telegramVerified ? (
                            <span className="rounded bg-sky-50 px-1.5 py-0.5 font-medium text-sky-700">
                              {thread.telegramHandle || "Linked"}
                            </span>
                          ) : (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700">
                              Not Linked
                            </span>
                          )}
                          {thread.verification.method === "manual_admin_override" && (
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
                              Manual
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT PANE — Conversation Timeline + Clean Composer */}
          <section
            className={`relative flex min-h-0 flex-col bg-slate-50 ${
              mobileShowChat ? "flex" : "hidden lg:flex"
            }`}
          >
            {!activeThread ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <MessageSquare className="mb-3 h-10 w-10 text-slate-300" />
                <p className="text-sm font-semibold text-slate-700">
                  Select a learner conversation
                </p>
              </div>
            ) : (
              <>
                {/* Thread Header */}
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setMobileShowChat(false)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
                      aria-label="Back to thread list"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        activeThread.telegramVerified
                          ? "bg-indigo-100 text-indigo-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {getInitials(activeThread.studentName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-sm font-bold text-slate-900">
                          {activeThread.studentName}
                        </h2>
                        {activeThread.isTestLearner && (
                          <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                            TEST
                          </span>
                        )}
                        {activeThread.telegramVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            <ShieldCheck className="h-3 w-3" />
                            {activeThread.telegramHandle || "Telegram Linked"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                            <ShieldAlert className="h-3 w-3" />
                            Not Linked
                          </span>
                        )}
                        {activeThread.verification.method === "manual_admin_override" && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                            Manually Verified
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11px] text-slate-500">
                        {activeThread.phone} · Roll: {activeThread.rollNumber} ·{" "}
                        <Link
                          to={`/batches/${activeThread.batchId}/students/${activeThread.studentId}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          {activeThread.batchName}
                        </Link>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openVerifyModal(activeThread)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                        activeThread.telegramVerified
                          ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          : "border-indigo-200 bg-indigo-600 text-white hover:bg-indigo-700"
                      }`}
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      {activeThread.telegramVerified ? "Update Verification" : "Manually Verify"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowInfoPane((v) => !v)}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                        showInfoPane
                          ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                      title="Learner & verification details"
                    >
                      <Info className="h-4 w-4" />
                    </button>
                  </div>
                </header>

                {/* 2 Separate Windows: Telegram vs Mentor Chat (Read-Only, zero read receipts) */}
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-4 py-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveWindow("telegram");
                        if (activeThread.unreadCount > 0) {
                          markTelegramRead(activeThread);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        activeWindow === "telegram"
                          ? "bg-sky-600 text-white shadow-sm"
                          : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Telegram
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          activeWindow === "telegram"
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {telegramMessages.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveWindow("mentor")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        activeWindow === "mentor"
                          ? "bg-violet-600 text-white shadow-sm"
                          : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Mentor Chat
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          activeWindow === "mentor"
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {mentorMessages.length}
                      </span>
                    </button>
                  </div>

                  {activeWindow === "mentor" && (
                    <span className="hidden rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[10px] font-semibold text-violet-700 sm:inline-flex">
                      Read-only · No read receipts
                    </span>
                  )}
                </div>

                {/* Chat Timeline + Optional Info Sidebar */}
                <div className="flex min-h-0 flex-1 overflow-hidden">
                  <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                    {visibleMessages.length === 0 ? (
                      <div className="flex h-full flex-col items-center justify-center py-12 text-center text-xs text-slate-500">
                        <MessageSquare className="mb-2 h-7 w-7 text-slate-300" />
                        {activeWindow === "telegram"
                          ? `No Telegram messages with ${activeThread.studentName} yet.`
                          : `No Mentor Chat messages with ${activeThread.studentName} yet.`}
                      </div>
                    ) : (
                      visibleMessages.map((msg) => {
                        const isOutbound = msg.senderRole !== "STUDENT";
                        const senderBadge =
                          activeWindow === "telegram"
                            ? msg.senderRole === "BOT"
                              ? { label: "Sent by Bot", cls: "bg-sky-100 text-sky-800 border-sky-200" }
                              : msg.senderRole === "ADMIN"
                              ? { label: "Sent by Admin", cls: "bg-indigo-100 text-indigo-800 border-indigo-200" }
                              : msg.senderRole === "MENTOR"
                              ? { label: "Sent by Mentor", cls: "bg-violet-100 text-violet-800 border-violet-200" }
                              : { label: "From Learner", cls: "bg-slate-100 text-slate-700 border-slate-200" }
                            : msg.senderRole === "MENTOR"
                            ? { label: "Mentor", cls: "bg-violet-100 text-violet-800 border-violet-200" }
                            : { label: msg.readAt ? "Learner (Seen by Mentor)" : "Learner (Unread by Mentor)", cls: msg.readAt ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200" };

                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${
                              isOutbound ? "items-end" : "items-start"
                            }`}
                          >
                            <span
                              className={`mb-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${senderBadge.cls}`}
                            >
                              {senderBadge.label}
                            </span>
                            <div
                              className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 shadow-sm sm:max-w-[70%] ${
                                isOutbound
                                  ? msg.status === "failed"
                                    ? "rounded-tr-sm border border-rose-200 bg-rose-50 text-rose-900"
                                    : activeWindow === "mentor"
                                    ? "rounded-tr-sm border border-violet-200 bg-violet-50 text-slate-800"
                                    : msg.senderRole === "BOT"
                                    ? "rounded-tr-sm border border-sky-200 bg-sky-50 text-slate-800"
                                    : "rounded-tr-sm bg-indigo-600 text-white"
                                  : activeWindow === "mentor"
                                  ? "rounded-tl-sm border border-violet-200 bg-white text-slate-800"
                                  : "rounded-tl-sm border border-sky-200 bg-white text-slate-800"
                              }`}
                            >
                              <div className="mb-0.5 flex items-center gap-1.5 text-[10px] opacity-80">
                                {msg.senderRole === "BOT" ? (
                                  <Bot className="h-3 w-3" />
                                ) : (
                                  <User className="h-3 w-3" />
                                )}
                                <span className="font-semibold">{msg.senderName}</span>
                              </div>
                              <p className="whitespace-pre-wrap text-[13px] leading-relaxed">
                                {msg.text}
                              </p>
                              <div
                                className={`mt-1.5 flex items-center justify-end gap-1.5 text-[10px] ${
                                  isOutbound && activeWindow === "telegram" && msg.senderRole === "ADMIN" && msg.status !== "failed"
                                    ? "text-indigo-100"
                                    : "text-slate-400"
                                }`}
                              >
                                {msg.senderRole === "MENTOR" && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteMentorMessage(activeThread.id, msg.id)}
                                    className="mr-auto inline-flex items-center gap-0.5 text-[10px] font-medium text-rose-500 hover:text-rose-700"
                                    title="Delete mentor message"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    Delete
                                  </button>
                                )}
                                <span>{formatTime(msg.sentAt)}</span>
                                {isOutbound && activeWindow === "telegram" && msg.status !== "failed" && msg.senderRole === "ADMIN" && (
                                  <DeliveryTick status={msg.status} />
                                )}
                                {isOutbound && msg.senderRole === "BOT" && msg.status !== "failed" && (
                                  <span className="capitalize">{msg.status}</span>
                                )}
                              </div>
                            </div>

                            {msg.status === "failed" && (
                              <div className="mt-1 flex items-center gap-2 text-[11px] text-rose-600">
                                <span>{msg.deliveryError || "Telegram delivery failed"}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRetryFailed(activeThread.id, msg.id)}
                                  className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 font-semibold text-rose-700 hover:bg-rose-200"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  Retry
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Toggleable Learner & Verification Metadata Drawer */}
                  {showInfoPane && (
                    <aside className="hidden w-64 shrink-0 space-y-4 overflow-y-auto border-l border-slate-200 bg-white p-4 md:block">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Verification Details
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowInfoPane(false)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <dl className="space-y-3 text-xs">
                        <div>
                          <dt className="text-[10px] font-semibold uppercase text-slate-400">
                            Method
                          </dt>
                          <dd className="mt-0.5 font-semibold text-slate-800">
                            {verificationMethodLabel(activeThread.verification.method)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase text-slate-400">
                            Registered Phone
                          </dt>
                          <dd className="mt-0.5 font-mono text-slate-800">
                            {activeThread.verification.registeredPhone}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase text-slate-400">
                            Telegram Phone
                          </dt>
                          <dd className="mt-0.5 font-mono text-slate-800">
                            {activeThread.verification.telegramPhone || "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase text-slate-400">
                            Telegram User / Chat ID
                          </dt>
                          <dd className="mt-0.5 font-mono text-slate-800">
                            {activeThread.telegramUserId || "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase text-slate-400">
                            Telegram Handle
                          </dt>
                          <dd className="mt-0.5 font-medium text-sky-700">
                            {activeThread.telegramHandle || "Not linked"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-semibold uppercase text-slate-400">
                            Verified At
                          </dt>
                          <dd className="mt-0.5 text-slate-700">
                            {formatFullDateTime(activeThread.verification.verifiedAt)}
                          </dd>
                        </div>
                        {activeThread.verification.verifiedBy && (
                          <div>
                            <dt className="text-[10px] font-semibold uppercase text-slate-400">
                              Verified By
                            </dt>
                            <dd className="mt-0.5 text-slate-700">
                              {activeThread.verification.verifiedBy}
                            </dd>
                          </div>
                        )}
                        {activeThread.verification.reason && (
                          <div>
                            <dt className="text-[10px] font-semibold uppercase text-slate-400">
                              Reason
                            </dt>
                            <dd className="mt-0.5 text-slate-700">
                              {activeThread.verification.reason}
                            </dd>
                          </div>
                        )}
                        {activeThread.verification.notes && (
                          <div>
                            <dt className="text-[10px] font-semibold uppercase text-slate-400">
                              Notes
                            </dt>
                            <dd className="mt-0.5 text-slate-600">
                              {activeThread.verification.notes}
                            </dd>
                          </div>
                        )}
                        <div>
                          <dt className="text-[10px] font-semibold uppercase text-slate-400">
                            College / Mentor
                          </dt>
                          <dd className="mt-0.5 text-slate-700">
                            {activeThread.collegeName}
                            <div className="text-[11px] text-slate-500">
                              Mentor: {activeThread.mentorName}
                            </div>
                          </dd>
                        </div>
                      </dl>
                      <Link
                        to={`/batches/${activeThread.batchId}/students/${activeThread.studentId}`}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                      >
                        Open Student Profile
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </aside>
                  )}
                </div>

                {/* Toast */}
                {toast && (
                  <div className="absolute bottom-20 left-1/2 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-1.5 text-xs font-medium text-white shadow-lg">
                    {toast}
                  </div>
                )}

                {/* Minimal Composer (Telegram only; Mentor Chat is strictly read-only) */}
                <footer className="border-t border-slate-200 bg-white p-3">
                  {activeWindow === "mentor" ? (
                    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2.5 text-xs font-medium text-violet-800">
                      <div className="flex items-center gap-2">
                        <Info className="h-4 w-4 shrink-0 text-violet-600" />
                        <span>
                          Read-only view — only the assigned mentor ({activeThread.mentorName}) can reply or mark Mentor Chat messages as read.
                        </span>
                      </div>
                      {!activeThread.telegramVerified && (
                        <button
                          type="button"
                          onClick={() => setTgLinkModalOpen(true)}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-sky-700"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          Send Telegram Link (as Mentor)
                        </button>
                      )}
                    </div>
                  ) : !activeThread.telegramVerified ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>
                          Is learner ka Telegram verify nahi hua hai (number mismatch ya pending).
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openVerifyModal(activeThread)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Manually Verify Now
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-end gap-2">
                      <textarea
                        rows={1}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                          }
                        }}
                        placeholder={`Reply to ${activeThread.studentName} on Telegram...`}
                        className="max-h-28 min-h-[40px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                      />
                      <button
                        type="button"
                        onClick={handleSend}
                        disabled={!draft.trim()}
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Send</span>
                      </button>
                    </div>
                  )}
                </footer>
              </>
            )}
          </section>
        </div>
      </div>

      {/* Send Telegram Verification Link Modal (on Mentor's behalf) */}
      {tgLinkModalOpen && activeThread && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="send-tg-link-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="send-tg-link-title" className="text-base font-bold text-slate-900">
                  Send Telegram Link on Mentor&apos;s Behalf
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Posts inside <strong>Mentor Chat</strong> as <strong>{activeThread.mentorName}</strong> for {activeThread.studentName}.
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
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Sent From</span>
                  <span className="font-semibold text-violet-700">
                    {activeThread.mentorName} (via Admin)
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-slate-500">Channel</span>
                  <span className="font-medium text-slate-700">Mentor Chat (Zero Read Receipts)</span>
                </div>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                {previewLinkMsg}
              </div>

              <p className="text-[11px] text-slate-500">
                Frontend design preview — live backend deep-link generation &amp; mentor-behalf send API will be wired after approval.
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
                  onClick={handleConfirmSendTgLinkOnMentorBehalf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Send Link as Mentor
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Telegram Verification Modal (Phone Mismatch Bypass) */}
      {verifyModalOpen && activeThread && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-verify-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="manual-verify-title" className="text-base font-bold text-slate-900">
                  Manual Telegram Verification
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Bypass phone mismatch and link {activeThread.studentName}'s Telegram account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVerifyModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmManualVerify} className="space-y-3.5 p-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Registered Phone</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {activeThread.phone}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-slate-500">Batch</span>
                  <span className="font-medium text-slate-700">{activeThread.batchName}</span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Telegram User / Chat ID <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={verifyTelegramUserId}
                  onChange={(e) => {
                    setVerifyTelegramUserId(e.target.value);
                    setVerifyError(null);
                  }}
                  placeholder="e.g. 7412890341"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
                <p className="mt-1 text-[10px] text-slate-400">
                  Backend maps this to <code>users.telegram_user_id</code> &amp;{" "}
                  <code>users.telegram_chat_id</code>.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Telegram Phone (if different)
                  </label>
                  <input
                    type="text"
                    value={verifyTelegramPhone}
                    onChange={(e) => setVerifyTelegramPhone(e.target.value)}
                    placeholder="+91 98xxxxxxxx"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Telegram Handle
                  </label>
                  <input
                    type="text"
                    value={verifyTelegramHandle}
                    onChange={(e) => setVerifyTelegramHandle(e.target.value)}
                    placeholder="@username"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Verification Reason
                </label>
                <select
                  value={verifyReason}
                  onChange={(e) => setVerifyReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                >
                  {VERIFY_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Notes (optional)
                </label>
                <textarea
                  rows={2}
                  value={verifyNotes}
                  onChange={(e) => setVerifyNotes(e.target.value)}
                  placeholder="e.g. Confirmed via WhatsApp call"
                  className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              {verifyError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {verifyError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVerifyModalOpen(false)}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Verify &amp; Link Telegram
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
