import React, { useMemo, useState } from "react";
import { ChevronRight, MessageSquare, Paperclip, Search, Send, Users } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { BackLink, EntityNavCard, PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";

export const InboxScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students, messages, persona, isMockMode } = useLmsStore();
  const isAdmin = isMockMode || persona === "admin";
  const [channelFilter, setChannelFilter] = useState<"all" | "mentor" | "admin">("all");
  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const visibleFilter = isAdmin ? channelFilter : "mentor";
  const batchStudents = students
    .filter((s) => s.batchId === batch.id)
    .sort((a, b) => {
      const aCount = messages.filter(
        (m) => m.batchId === batch.id && m.studentId === a.id && (visibleFilter === "all" || (m.channel || "mentor") === visibleFilter)
      ).length;
      const bCount = messages.filter(
        (m) => m.batchId === batch.id && m.studentId === b.id && (visibleFilter === "all" || (m.channel || "mentor") === visibleFilter)
      ).length;
      return bCount - aCount;
    });

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Inbox"
        subtitle={
          isAdmin
            ? `${batch.name} · Subject doubts (Mentor) & Other support (Admin)`
            : `${batch.name} · Subject doubts assigned to Mentor`
        }
      />

      {isAdmin && (
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ["all", "All Threads"],
            ["mentor", "Mentor Doubts"],
            ["admin", "Admin Support"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setChannelFilter(key)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                channelFilter === key
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <EntityNavCard
        to={`/batches/${batch.id}/inbox/students`}
        title="Students List"
        description="Pick any learner in this batch to open message threads."
        meta={`${batchStudents.length} learners available`}
        icon={<Users className="h-5 w-5" />}
        accent="orange"
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Recent Threads
          </p>
        </div>
        {batchStudents.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No learners in this batch yet.</div>
        ) : batchStudents.map((stu) => {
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
          return (
            <Link
              key={stu.id}
              to={`/batches/${batch.id}/inbox/students/${stu.id}`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">{stu.name}</p>
                  {isAdmin && last && (
                    <StatusBadge
                      label={(last.channel || "mentor") === "admin" ? "Admin Support" : "Mentor Doubt"}
                      tone={(last.channel || "mentor") === "admin" ? "violet" : "info"}
                    />
                  )}
                </div>
                <p className="truncate text-xs text-slate-500">
                  {last ? `${last.senderName}: ${last.text}` : "No messages in this view yet"}
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                {last && <StatusBadge label={last.sentAt} tone="neutral" />}
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export const InboxStudentsListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, students } = useLmsStore();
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

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/inbox`} label="Back to Inbox" />
      <PageHeader title="Students List" subtitle={`Select a student in ${batch.name} to message.`} />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search student..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.map((stu) => (
          <Link
            key={stu.id}
            to={`/batches/${batch.id}/inbox/students/${stu.id}`}
            className="flex items-center justify-between px-5 py-4 hover:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <MessageSquare className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{stu.name}</p>
                <p className="text-xs text-slate-500">{stu.rollNumber}</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </Link>
        ))}
      </div>
    </div>
  );
};

export const StudentMessageScreen: React.FC = () => {
  const { batchId, studentId } = useParams<{ batchId: string; studentId: string }>();
  const { batches, students, messages, sendChatMessage, persona, isMockMode } = useLmsStore();
  const isAdmin = isMockMode || persona === "admin";
  const [channelTab, setChannelTab] = useState<"all" | "mentor" | "admin">("all");
  const [replyChannel, setReplyChannel] = useState<"mentor" | "admin">("mentor");
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState("");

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

  if (!batch || !student) {
    return <BackLink to={`/batches/${batchId || ""}/inbox`} label="Back to Inbox" />;
  }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const ch: "mentor" | "admin" = isAdmin ? replyChannel : "mentor";
    sendChatMessage(batch.id, student.id, ch === "admin" ? "admin" : "mentor", text, attachment, ch);
    setText("");
    setAttachment("");
  };

  return (
    <div className="max-w-3xl space-y-5">
      <BackLink to={`/batches/${batch.id}/inbox/students`} label="Back to Students List" />
      <PageHeader
        title={`Student Message — ${student.name}`}
        subtitle={
          isAdmin
            ? `${student.rollNumber} · Viewing both Mentor doubts & Admin support`
            : `${student.rollNumber} · Subject Doubts (Mentor)`
        }
      />

      {isAdmin && (
        <div className="flex flex-wrap items-center gap-1.5">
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
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                channelTab === key
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col">
        <div className="p-5 space-y-3 min-h-[280px] max-h-[420px] overflow-y-auto">
          {thread.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-12">
              No messages in this channel yet.
            </p>
          ) : (
            thread.map((msg) => {
              const isStaff = msg.senderRole === "mentor" || msg.senderRole === "admin";
              const ch = msg.channel || "mentor";
              return (
                <div key={msg.id} className={`flex ${isStaff ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] sm:max-w-md rounded-2xl px-4 py-2.5 text-sm ${
                      isStaff
                        ? ch === "admin"
                          ? "bg-violet-600 text-white"
                          : "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-900"
                    }`}
                  >
                    <p className="text-[11px] font-semibold opacity-80">
                      {msg.senderName} · {ch === "admin" ? "Admin Support" : "Mentor Doubt"} · {msg.sentAt}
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

        <form onSubmit={handleSend} className="border-t border-slate-200 p-4 space-y-2.5 bg-slate-50 rounded-b-xl">
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-slate-600">Reply on:</span>
              {(["mentor", "admin"] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setReplyChannel(ch)}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    replyChannel === ch
                      ? ch === "admin"
                        ? "bg-violet-600 text-white"
                        : "bg-indigo-600 text-white"
                      : "bg-white border border-slate-200 text-slate-600"
                  }`}
                >
                  {ch === "admin" ? "Admin Support" : "Mentor Doubt"}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              id="mentor-chat-attachment"
              type="text"
              value={attachment}
              onChange={(e) => setAttachment(e.target.value)}
              placeholder="Optional attachment / reference link..."
              aria-label="Attachment or reference link"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              id="mentor-chat-text"
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your message..."
              aria-label="Message text"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

