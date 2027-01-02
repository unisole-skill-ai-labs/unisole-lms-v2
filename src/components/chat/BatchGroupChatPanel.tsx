import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2, MessageSquare, Paperclip, Send, ShieldCheck, Trash2, Users, X } from "lucide-react";
import { Link } from "react-router-dom";
import type { GroupChatMessage } from "@/types/lms";

interface BatchGroupChatPanelProps {
  batchName: string;
  memberCount: number;
  messages: GroupChatMessage[];
  currentUserId: string;
  currentRole: "mentor" | "student";
  onSend: (text: string, attachmentLabel?: string) => void | Promise<void>;
  onDelete?: (messageId: string) => void | Promise<void>;
  canDeleteAll?: boolean;
  readOnly?: boolean;
  isPreview?: boolean;
  fullWidth?: boolean;
  loading?: boolean;
  error?: string | null;
  backTo?: string;
  backLabel?: string;
  headerRight?: React.ReactNode;
  heightClassName?: string;
}

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "U"
  );
}

function formatDateLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Today";
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return "Today";
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function formatTimeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

export const BatchGroupChatPanel: React.FC<BatchGroupChatPanelProps> = ({
  batchName,
  memberCount,
  messages,
  currentUserId,
  currentRole,
  onSend,
  onDelete,
  canDeleteAll = false,
  readOnly = false,
  isPreview = false,
  fullWidth = false,
  loading = false,
  error = null,
  backTo,
  backLabel = "Back",
  headerRight,
  heightClassName = "h-[calc(100dvh-7.5rem)] md:h-[calc(100vh-8rem)]",
}) => {
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState("");
  const [showAttachment, setShowAttachment] = useState(false);
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const endRef = useRef<HTMLDivElement>(null);

  // Re-evaluate the 5-minute student delete window every 15s
  useEffect(() => {
    if (canDeleteAll || currentRole !== "student") return;
    const t = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(t);
  }, [canDeleteAll, currentRole]);

  const sortedMessages = useMemo(
    () =>
      [...messages].sort((a, b) => {
        const cmp = a.sentAtIso.localeCompare(b.sentAtIso);
        return cmp !== 0 ? cmp : a.id.localeCompare(b.id);
      }),
    [messages]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [sortedMessages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || sending || !text.trim()) return;
    setSending(true);
    setActionError(null);
    try {
      await onSend(text.trim(), attachment.trim() || undefined);
      setText("");
      setAttachment("");
      setShowAttachment(false);
    } catch (err: any) {
      setActionError(err?.message || "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  let lastDateLabel = "";

  return (
    <div
      className={`flex ${heightClassName} ${
        fullWidth ? "w-full" : "mx-auto max-w-3xl"
      } flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm`}
    >
      {/* Pinned Header */}
      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 shrink-0">
        {backTo && (
          <Link
            to={backTo}
            aria-label={backLabel}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        )}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
          <Users className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">Batch Group Chat</p>
            {isPreview && (
              <span className="hidden sm:inline-flex shrink-0 items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                JSON Preview
              </span>
            )}
          </div>
          <p className="truncate text-[11px] text-slate-500">
            {batchName} · {memberCount} {memberCount === 1 ? "member" : "members"}
          </p>
        </div>
        {headerRight}
      </div>

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto bg-slate-100/80 px-3 py-4 sm:px-5 space-y-2.5">
        {loading && sortedMessages.length === 0 ? (
          <div className="flex h-full items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
            Loading group chat...
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-6 py-12">
            <AlertCircle className="h-6 w-6 text-rose-500 mb-2" />
            <p className="text-sm font-semibold text-slate-800">Could not load group chat</p>
            <p className="mt-1 max-w-xs text-xs text-rose-600">{error}</p>
          </div>
        ) : sortedMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-6 py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-indigo-500 shadow-sm border border-slate-200 mb-3">
              <MessageSquare className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800">Start the group conversation</p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              {currentRole === "mentor"
                ? "Post a note, question, or reminder for all learners in this batch."
                : "Ask a doubt or share progress with your mentor and batchmates."}
            </p>
          </div>
        ) : (
          sortedMessages.map((msg) => {
            const isMine = msg.senderUserId === currentUserId;
            const isMentorMsg = msg.senderRole === "mentor";
            const dateLabel = formatDateLabel(msg.sentAtIso);
            const showDate = dateLabel !== lastDateLabel;
            lastDateLabel = dateLabel;
            const timeLabel = formatTimeLabel(msg.sentAtIso);

            return (
              <React.Fragment key={msg.id}>
                {showDate && (
                  <div className="flex justify-center py-1.5">
                    <span className="rounded-full border border-slate-200/80 bg-white/90 px-3 py-0.5 text-[10px] font-medium text-slate-500 shadow-sm">
                      {dateLabel}
                    </span>
                  </div>
                )}

                <div className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}>
                  {!isMine && (
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold border ${
                        isMentorMsg
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-700 border-slate-200"
                      }`}
                      title={msg.senderName}
                    >
                      {getInitials(msg.senderName)}
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] sm:max-w-[70%] px-3.5 py-2 shadow-sm ${
                      isMine
                        ? "rounded-2xl rounded-br-sm bg-indigo-600 text-white"
                        : isMentorMsg
                        ? "rounded-2xl rounded-bl-sm border border-indigo-200 bg-white text-slate-900"
                        : "rounded-2xl rounded-bl-sm border border-slate-200/80 bg-white text-slate-900"
                    }`}
                  >
                    {!isMine && (
                      <div className="mb-0.5 flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-semibold ${
                            isMentorMsg ? "text-indigo-700" : "text-slate-600"
                          }`}
                        >
                          {msg.senderName}
                        </span>
                        {isMentorMsg && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-50 px-1.5 py-0.2 text-[9px] font-semibold text-indigo-700 border border-indigo-100">
                            <ShieldCheck className="h-2.5 w-2.5" />
                            Mentor
                          </span>
                        )}
                      </div>
                    )}

                    <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>

                    {msg.attachmentLabel && (
                      <p
                        className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] ${
                          isMine
                            ? "bg-white/15 text-indigo-50"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <Paperclip className="h-3 w-3 shrink-0" />
                        <span className="break-all">{msg.attachmentLabel}</span>
                      </p>
                    )}

                    <div
                      className={`mt-1 flex items-center justify-end gap-2 text-[10px] ${
                        isMine ? "text-indigo-100/90" : "text-slate-400"
                      }`}
                    >
                      {onDelete &&
                        (canDeleteAll ||
                          (isMine &&
                            (currentRole !== "student" ||
                              (() => {
                                const sentMs = new Date(msg.sentAtIso).getTime();
                                return !Number.isNaN(sentMs) && nowMs - sentMs <= 5 * 60 * 1000;
                              })()))) && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm("Delete this message?")) return;
                            setActionError(null);
                            try {
                              await onDelete(msg.id);
                            } catch (err: any) {
                              setActionError(err?.message || "Failed to delete message.");
                            }
                          }}
                          title={
                            canDeleteAll
                              ? "Delete message"
                              : "Delete message (within 5 mins)"
                          }
                          aria-label="Delete message"
                          className={`opacity-60 hover:opacity-100 transition-opacity ${
                            isMine ? "text-indigo-100 hover:text-white" : "text-slate-400 hover:text-rose-600"
                          }`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                      <span className="font-mono tabular-nums">{timeLabel}</span>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Inline Error Banner */}
      {actionError && (
        <div className="flex items-center justify-between gap-2 border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700 shrink-0">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Dismiss error"
            className="text-rose-500 hover:text-rose-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Bottom Composer */}
      {readOnly ? (
        <div className="border-t border-amber-200 bg-amber-50 px-4 py-3 text-center text-xs font-medium text-amber-800 shrink-0">
          Read-only view — masquerade mode active.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200 bg-white px-3 py-2.5 sm:px-4 space-y-2 shrink-0"
        >
          {showAttachment && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <Paperclip className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={attachment}
                onChange={(e) => setAttachment(e.target.value)}
                placeholder="Paste link or file label..."
                aria-label="Attachment or reference link"
                className="flex-1 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setAttachment("");
                  setShowAttachment(false);
                }}
                aria-label="Remove attachment"
                className="rounded p-0.5 text-slate-400 hover:text-slate-600"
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
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Message ${batchName} group...`}
              aria-label="Group message text"
              className="flex-1 rounded-full border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:bg-white"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              aria-label="Send group message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm transition-all hover:bg-indigo-700 active:scale-95 disabled:opacity-40"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4 -ml-0.5" />
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
