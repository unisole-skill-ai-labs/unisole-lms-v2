import React, { useEffect, useMemo, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  GripVertical,
  History,
  Loader2,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import {
  compareTaskPriority,
  formatDueDate,
  formatDuration,
  formatHistoryDayLabel,
  formatRelativeTime,
  formatTimeLabel,
  formatWhatsAppForPerson,
  formatWhatsAppForTask,
  formatWhatsAppFullSummary,
  isCompletedToday,
  isOverdue,
  localTeamTasksRepo,
  makeId,
  memberNameById,
  mockAiBreakdown,
  mockAiTranscribe,
  toLocalDateKey,
} from "@/data/teamTasksStore";
import { deleteAudioBlob, saveAudioBlob } from "@/lib/teamTasksAudioDb";
import { blobToBase64, teamTasksApi } from "@/lib/teamTasksApi";
import { useLmsStore } from "@/data/mockDb";
import {
  AudioNotePlayer,
  RecordedClipPreview,
  VoiceRecorderButton,
  type RecordedClip,
} from "@/components/teamTasks/VoiceControls";
import type {
  AiBreakdownSuggestion,
  TeamMember,
  TeamTask,
  TeamTaskAudio,
  TeamTasksState,
} from "@/types/teamTasks";

type ActiveTab = "people" | "unassigned" | "history";
type HistoryRange = "all" | "today" | "week";

interface UndoToast {
  message: string;
  taskSnapshot: TeamTask;
}

interface WhatsAppModalState {
  title: string;
  text: string;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

interface TaskRowProps {
  task: TeamTask;
  canReorder: boolean;
  members: TeamMember[];
  onToggleDone: () => void;
  onToggleFocus?: () => void;
  onToggleSubtask: (subtaskId: string) => void;
  onOpenEdit: () => void;
}

const TaskRow: React.FC<TaskRowProps> = ({
  task,
  canReorder,
  members,
  onToggleDone,
  onToggleFocus,
  onToggleSubtask,
  onOpenEdit,
}) => {
  const dragControls = useDragControls();
  const doneSubtasks = task.subtasks.filter((s) => s.isDone).length;
  const totalSubtasks = task.subtasks.length;
  const creatorName = memberNameById(members, task.createdById);
  const overdue = !task.isDone && isOverdue(task.dueDate);
  const sortedSubtasks = [...task.subtasks].sort((a, b) => a.sortOrder - b.sortOrder);
  const isFocus = !task.isDone && Boolean(task.isInFocus);

  return (
    <Reorder.Item
      value={task}
      dragListener={false}
      dragControls={dragControls}
      onClick={onOpenEdit}
      className={`group cursor-pointer rounded-lg border transition-colors ${
        isFocus
          ? "border-amber-300/90 border-l-[3px] border-l-amber-500 bg-amber-50/40 hover:border-amber-400 hover:bg-amber-50/70"
          : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/50"
      }`}
    >
      {/* Main Task Row */}
      <div className="flex items-start gap-2 px-2.5 py-2">
        {canReorder && !task.isDone && (
          <button
            type="button"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => {
              e.stopPropagation();
              dragControls.start(e);
            }}
            className="mt-0.5 cursor-grab touch-none rounded p-0.5 text-slate-300 hover:bg-slate-100 hover:text-slate-500 active:cursor-grabbing shrink-0"
            title="Drag to reorder priority"
            aria-label="Drag to reorder priority"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleDone();
          }}
          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition ${
            task.isDone
              ? "border-emerald-500 bg-emerald-500 text-white"
              : isFocus
              ? "border-amber-400 bg-white hover:border-emerald-500 hover:bg-emerald-50"
              : "border-slate-300 bg-white hover:border-emerald-500 hover:bg-emerald-50"
          }`}
          title={task.isDone ? "Reopen task" : "Mark as done"}
          aria-label={task.isDone ? "Mark as not done" : "Mark as done"}
        >
          {task.isDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
        </button>

        <div className="min-w-0 flex-1">
          <p
            className={`text-[13px] font-medium leading-snug transition-colors ${
              task.isDone
                ? "text-slate-400 line-through"
                : isFocus
                ? "text-slate-900 group-hover:text-amber-900"
                : "text-slate-900 group-hover:text-indigo-700"
            }`}
          >
            {task.title}
          </p>

          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
            {isFocus && (
              <span className="inline-flex items-center gap-0.5 rounded border border-amber-200/90 bg-amber-100/80 px-1.5 py-0.5 font-semibold text-amber-800">
                <Target className="h-2.5 w-2.5" />
                In Focus
              </span>
            )}
            <span>By {creatorName}</span>
            {task.dueDate && (
              <span
                className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-medium ${
                  overdue ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
                }`}
              >
                <Calendar className="h-2.5 w-2.5" />
                {formatDueDate(task.dueDate)}
              </span>
            )}
            {totalSubtasks > 0 && (
              <span
                className={`rounded px-1.5 py-0.5 font-semibold tabular-nums ${
                  doneSubtasks === totalSubtasks
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {doneSubtasks}/{totalSubtasks}
              </span>
            )}
            {task.audio && (
              <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-semibold text-indigo-700">
                Voice {formatDuration(task.audio.durationSec)}
              </span>
            )}
            {(task.audio?.transcriptStatus === "processing" ||
              task.updates.some((u) => u.audio?.transcriptStatus === "processing")) && (
              <span className="inline-flex items-center gap-1 rounded bg-violet-50 border border-violet-200 px-1.5 py-0.5 font-semibold text-violet-700">
                <Loader2 className="h-2.5 w-2.5 animate-spin" />
                AI transcribing…
              </span>
            )}
            {task.updates.length > 0 && (
              <span className="rounded bg-blue-50 px-1.5 py-0.5 font-semibold text-blue-700">
                {task.updates.length} {task.updates.length === 1 ? "update" : "updates"}
              </span>
            )}
          </div>

          {task.audio && (
            <div className="mt-1.5" onClick={(e) => e.stopPropagation()}>
              <AudioNotePlayer audio={task.audio} compact />
            </div>
          )}

          {/* Indented Subtasks shown directly below the task */}
          {sortedSubtasks.length > 0 && (
            <div className="mt-2 ml-1.5 pl-3 border-l border-slate-200 space-y-1">
              {sortedSubtasks.map((st) => (
                <div key={st.id} className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSubtask(st.id);
                    }}
                    className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition ${
                      st.isDone
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-slate-300 bg-white hover:border-emerald-500"
                    }`}
                    title={st.isDone ? "Mark subtask incomplete" : "Mark subtask done"}
                    aria-label={st.isDone ? "Mark subtask incomplete" : "Mark subtask done"}
                  >
                    {st.isDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </button>
                  <span
                    className={`text-xs leading-snug ${
                      st.isDone ? "text-slate-400 line-through" : "text-slate-700"
                    }`}
                  >
                    {st.title}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Subtle 1-click In Focus toggle */}
        {!task.isDone && onToggleFocus && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFocus();
            }}
            title={isFocus ? "Remove from In Focus" : "Mark as In Focus (do today)"}
            aria-label={isFocus ? "Remove from In Focus" : "Mark as In Focus"}
            className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold transition ${
              isFocus
                ? "border border-amber-200 bg-amber-100/90 text-amber-800 hover:bg-amber-200/80"
                : "text-slate-300 hover:bg-amber-50 hover:text-amber-700 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            }`}
          >
            <Target className="h-3 w-3" />
            <span className="hidden sm:inline">{isFocus ? "Focus" : "Focus"}</span>
          </button>
        )}
      </div>
    </Reorder.Item>
  );
};

interface EditTaskModalProps {
  task: TeamTask;
  members: TeamMember[];
  creatorDefaultId: string;
  onClose: () => void;
  onUpdateTask: (patch: Partial<TeamTask>) => void;
  onDeleteTask: () => void;
  onAddSubtask: (title: string) => void;
  onToggleSubtask: (subtaskId: string) => void;
  onRenameSubtask: (subtaskId: string, title: string) => void;
  onDeleteSubtask: (subtaskId: string) => void;
  onAddUpdate: (text: string, authorId: string, clip?: RecordedClip | null) => Promise<void>;
  onRetranscribeTask: () => Promise<void>;
  onRetranscribeUpdate: (updateId: string) => Promise<void>;
  onOpenWhatsApp: (title: string, text: string) => void;
  onApplyAiSuggestion: (suggestion: AiBreakdownSuggestion) => void;
  useLiveApi: boolean;
}

const EditTaskModal: React.FC<EditTaskModalProps> = ({
  task,
  members,
  creatorDefaultId,
  onClose,
  onUpdateTask,
  onDeleteTask,
  onAddSubtask,
  onToggleSubtask,
  onRenameSubtask,
  onDeleteSubtask,
  onAddUpdate,
  onRetranscribeTask,
  onRetranscribeUpdate,
  onOpenWhatsApp,
  onApplyAiSuggestion,
  useLiveApi,
}) => {
  const [title, setTitle] = useState(task.title);
  const [note, setNote] = useState(task.note || "");
  const [assigneeId, setAssigneeId] = useState(task.assigneeId || "");
  const [dueDate, setDueDate] = useState(task.dueDate || "");
  const [isInFocus, setIsInFocus] = useState(Boolean(task.isInFocus));
  const [subtaskInput, setSubtaskInput] = useState("");
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null);
  const [editingSubtaskText, setEditingSubtaskText] = useState("");
  const [updateText, setUpdateText] = useState("");
  const [updateAuthorId, setUpdateAuthorId] = useState(creatorDefaultId);
  const [updateClip, setUpdateClip] = useState<RecordedClip | null>(null);
  const [updateSubmitting, setUpdateSubmitting] = useState(false);
  const [expandedUpdateTx, setExpandedUpdateTx] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [retranscribingTask, setRetranscribingTask] = useState(false);
  const [retranscribingUpdateId, setRetranscribingUpdateId] = useState<string | null>(null);
  const [aiPreview, setAiPreview] = useState<AiBreakdownSuggestion | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [fieldsDirty, setFieldsDirty] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  // Sync updated AI-generated title/note when background transcription completes while modal is open
  useEffect(() => {
    if (fieldsDirty) return;
    setTitle(task.title);
    setNote(task.note || "");
  }, [task.title, task.note, fieldsDirty]);

  const handleRunAiBreakdown = async () => {
    setAiError(null);
    if (!useLiveApi) {
      setAiPreview(mockAiBreakdown(task));
      return;
    }
    setAiLoading(true);
    try {
      const sug = await teamTasksApi.aiBreakdown(task.id);
      setAiPreview(sug);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "AI Break Down failed. Please try again."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const creatorName = memberNameById(members, task.createdById);
  const sortedSubtasks = [...task.subtasks].sort((a, b) => a.sortOrder - b.sortOrder);

  const handleSaveFields = () => {
    const trimmed = title.trim();
    const nextAssignee = assigneeId || null;
    onUpdateTask({
      title: trimmed || task.title,
      note: note.trim() || undefined,
      assigneeId: nextAssignee,
      bucket: task.isDone ? "done" : nextAssignee ? "active" : "inbox",
      dueDate: dueDate || undefined,
      isInFocus,
    });
    onClose();
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = subtaskInput.trim();
    if (!trimmed) return;
    onAddSubtask(trimmed);
    setSubtaskInput("");
  };

  const handleAddUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (updateSubmitting || (!updateText.trim() && !updateClip)) return;
    setUpdateSubmitting(true);
    try {
      await onAddUpdate(updateText.trim(), updateAuthorId || creatorDefaultId, updateClip);
      setUpdateText("");
      setUpdateClip(null);
    } finally {
      setUpdateSubmitting(false);
    }
  };

  const handleCopyTranscript = async (key: string, value: string) => {
    const ok = await copyText(value);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    }
  };

  const handleDraftFromTranscript = async () => {
    setDraftError(null);
    if (!useLiveApi) {
      setFieldsDirty(true);
      setNote(task.audio?.transcript || note);
      return;
    }
    setDraftLoading(true);
    try {
      const draft = await teamTasksApi.draftTaskFromTranscript(task.id);
      setFieldsDirty(true);
      if (draft.title) setTitle(draft.title);
      if (draft.note) setNote(draft.note);
    } catch (err) {
      setDraftError(err instanceof Error ? err.message : "Could not generate title & note.");
    } finally {
      setDraftLoading(false);
    }
  };

  const isStaleProcessing = (createdAt?: string) => {
    if (!createdAt) return false;
    return Date.now() - new Date(createdAt).getTime() > 2 * 60 * 1000;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 sm:p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Task details"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 shrink-0">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Edit Task</h2>
            <p className="text-[10px] text-slate-500">
              Created by {creatorName} · {formatRelativeTime(task.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task modal"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
          {task.audio && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Voice Note
                  </span>
                  {task.audio.transcriptStatus === "ready" && (
                    <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 text-[9px] font-semibold text-emerald-700">
                      Transcribed
                    </span>
                  )}
                  {task.audio.transcriptStatus === "failed" && (
                    <span className="rounded bg-rose-50 border border-rose-200 px-1.5 py-0.2 text-[9px] font-semibold text-rose-700">
                      Failed
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {task.audio.transcript && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleDraftFromTranscript()}
                        disabled={draftLoading}
                        className="inline-flex items-center gap-1 rounded border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
                      >
                        {draftLoading ? (
                          <Loader2 className="h-2.5 w-2.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-2.5 w-2.5" />
                        )}
                        AI Title &amp; Note
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowTranscript((v) => !v)}
                        className="text-[10px] font-semibold text-slate-600 hover:text-indigo-700"
                      >
                        {showTranscript ? "Hide transcript" : "Transcript"}
                      </button>
                    </>
                  )}
                  {(task.audio.transcriptStatus !== "processing" ||
                    isStaleProcessing(task.audio.createdAt)) && (
                    <button
                      type="button"
                      disabled={retranscribingTask}
                      onClick={() => {
                        setRetranscribingTask(true);
                        void onRetranscribeTask().finally(() =>
                          setRetranscribingTask(false)
                        );
                      }}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-indigo-700 disabled:opacity-50"
                    >
                      {retranscribingTask ? (
                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                      ) : (
                        <RotateCcw className="h-2.5 w-2.5" />
                      )}
                      {task.audio.transcriptStatus === "failed" ? "Retry" : "Re-transcribe"}
                    </button>
                  )}
                </div>
              </div>
              <AudioNotePlayer audio={task.audio} hideTranscriptToggle />
              {draftError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-medium text-rose-700">
                  {draftError}
                </p>
              )}
              {task.audio.transcriptStatus === "processing" && (
                <div className="flex items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-[11px] font-medium text-violet-800">
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0 text-violet-600" />
                  <span>
                    AI is transcribing this voice note and drafting the title &amp; note…
                  </span>
                </div>
              )}
              {task.audio.transcriptStatus === "failed" && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-800 space-y-0.5">
                  <p>Could not auto-transcribe this audio note. Tap Retry or edit manually.</p>
                  {task.audio.transcriptError && (
                    <p className="font-mono text-[10px] text-amber-700/90 break-words">
                      Reason: {task.audio.transcriptError}
                    </p>
                  )}
                </div>
              )}
              {showTranscript && task.audio.transcript && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase text-slate-400">
                      Raw Transcript
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyTranscript("task", task.audio?.transcript || "")
                      }
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-200"
                    >
                      {copiedKey === "task" ? (
                        <Check className="h-2.5 w-2.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-2.5 w-2.5" />
                      )}
                      {copiedKey === "task" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-700 whitespace-pre-wrap">
                    {task.audio.transcript}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Core Fields */}
          <div className="space-y-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setFieldsDirty(true);
                  setTitle(e.target.value);
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-indigo-400 focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">Note</span>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => {
                  setFieldsDirty(true);
                  setNote(e.target.value);
                }}
                placeholder="Context, instructions, or link"
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none resize-y"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Assigned To</span>
                <select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-400 focus:outline-none"
                >
                  <option value="">None</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Due Date</span>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                />
              </label>
            </div>

            {!task.isDone && (
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
                <div className="flex items-center gap-2">
                  <Target className={`h-3.5 w-3.5 ${isInFocus ? "text-amber-600" : "text-slate-400"}`} />
                  <div>
                    <p className="text-xs font-semibold text-slate-800">In Focus (Today)</p>
                    <p className="text-[10px] text-slate-500">
                      Always stays above non-focus tasks in priority order
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsInFocus((v) => !v)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition border ${
                    isInFocus
                      ? "border-amber-300 bg-amber-100 text-amber-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {isInFocus ? "On" : "Off"}
                </button>
              </div>
            )}

            {task.isDone && task.completedAt && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-1.5 text-[11px] text-emerald-800">
                <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>
                  Completed on{" "}
                  <strong>
                    {formatHistoryDayLabel(toLocalDateKey(task.completedAt)).primary}
                    {formatHistoryDayLabel(toLocalDateKey(task.completedAt)).secondary
                      ? ` (${formatHistoryDayLabel(toLocalDateKey(task.completedAt)).secondary})`
                      : ""}
                  </strong>{" "}
                  at {formatTimeLabel(task.completedAt)}
                </span>
              </div>
            )}
          </div>

          {/* Subtasks Manager */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Subtasks ({task.subtasks.filter((s) => s.isDone).length}/{task.subtasks.length})
              </h3>
              <button
                type="button"
                onClick={() => void handleRunAiBreakdown()}
                disabled={aiLoading}
                className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-100 disabled:opacity-60"
              >
                {aiLoading ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                {aiLoading ? "Analyzing task..." : "AI Break Down"}
              </button>
            </div>

            {aiError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
                {aiError}
              </div>
            )}

            {aiPreview && (
              <div className="rounded-lg border border-violet-200 bg-violet-50/70 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-violet-800">
                    AI Suggestion (Preview)
                  </span>
                  <button
                    type="button"
                    onClick={() => setAiPreview(null)}
                    className="text-violet-500 hover:text-violet-800"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <ul className="space-y-0.5 text-[11px] text-violet-900 list-disc pl-4">
                  {aiPreview.subtasks.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyAiSuggestion(aiPreview);
                      setAiPreview(null);
                    }}
                    className="rounded bg-violet-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-700"
                  >
                    Apply subtasks
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiPreview(null)}
                    className="rounded px-2 py-1 text-[11px] font-medium text-violet-700 hover:bg-violet-100"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {sortedSubtasks.length > 0 && (
              <div className="space-y-1">
                {sortedSubtasks.map((st) => {
                  const isEditingThis = editingSubtaskId === st.id;
                  const commitRename = () => {
                    const next = editingSubtaskText.trim();
                    if (next && next !== st.title) {
                      onRenameSubtask(st.id, next);
                    }
                    setEditingSubtaskId(null);
                    setEditingSubtaskText("");
                  };
                  return (
                    <div
                      key={st.id}
                      className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50/60 px-2.5 py-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSubtask(st.id)}
                        aria-label={st.isDone ? `Mark "${st.title}" incomplete` : `Mark "${st.title}" done`}
                        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition ${
                          st.isDone
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-slate-300 bg-white hover:border-emerald-500"
                        }`}
                      >
                        {st.isDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                      </button>

                      {isEditingThis ? (
                        <div className="flex flex-1 items-center gap-1.5 min-w-0">
                          <input
                            type="text"
                            autoFocus
                            value={editingSubtaskText}
                            onChange={(e) => setEditingSubtaskText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                commitRename();
                              } else if (e.key === "Escape") {
                                e.stopPropagation();
                                setEditingSubtaskId(null);
                                setEditingSubtaskText("");
                              }
                            }}
                            onBlur={commitRename}
                            className="flex-1 min-w-0 rounded border border-indigo-400 bg-white px-2 py-0.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-300"
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSubtaskId(st.id);
                            setEditingSubtaskText(st.title);
                          }}
                          title="Click to edit subtask"
                          className={`flex-1 min-w-0 text-left text-xs truncate hover:text-indigo-700 transition ${
                            st.isDone ? "text-slate-400 line-through" : "text-slate-800"
                          }`}
                        >
                          {st.title}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeleteSubtask(st.id)}
                        className="rounded p-0.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600 shrink-0"
                        title="Remove subtask"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleAddSubtask} className="flex items-center gap-1.5">
              <input
                type="text"
                value={subtaskInput}
                onChange={(e) => setSubtaskInput(e.target.value)}
                placeholder="Add subtask"
                className="flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!subtaskInput.trim()}
                className="rounded-md bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-40"
              >
                Add
              </button>
            </form>
          </div>

          {/* Updates */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Updates
            </h3>
            {task.updates.length > 0 && (
              <div className="space-y-1.5">
                {task.updates.map((u) => {
                  const txOpen = Boolean(expandedUpdateTx[u.id]);
                  return (
                    <div
                      key={u.id}
                      className="rounded-md border border-slate-200 bg-slate-50/60 px-2.5 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                        <span className="font-semibold text-slate-700">
                          {memberNameById(members, u.authorId)}
                        </span>
                        <div className="flex items-center gap-2">
                          {u.audio?.transcriptStatus === "processing" && (
                            <span className="inline-flex items-center gap-1 rounded bg-violet-50 border border-violet-200 px-1.5 py-0.2 font-semibold text-violet-700">
                              <Loader2 className="h-2.5 w-2.5 animate-spin" />
                              AI transcribing…
                            </span>
                          )}
                          <span>{formatRelativeTime(u.createdAt)}</span>
                        </div>
                      </div>
                      {u.text && (
                        <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {u.text}
                        </p>
                      )}
                      {u.audio && (
                        <div className="space-y-1.5">
                          <AudioNotePlayer audio={u.audio} compact hideTranscriptToggle />
                          {u.audio.transcriptStatus === "failed" && u.audio.transcriptError && (
                            <p className="font-mono text-[10px] text-amber-700 break-words">
                              Reason: {u.audio.transcriptError}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            {u.audio.transcript && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedUpdateTx((p) => ({
                                    ...p,
                                    [u.id]: !p[u.id],
                                  }))
                                }
                                className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800"
                              >
                                {txOpen ? "Hide transcript" : "View transcript"}
                              </button>
                            )}
                            {(u.audio.transcriptStatus !== "processing" ||
                              isStaleProcessing(u.audio.createdAt)) && (
                              <button
                                type="button"
                                disabled={retranscribingUpdateId === u.id}
                                onClick={() => {
                                  setRetranscribingUpdateId(u.id);
                                  void onRetranscribeUpdate(u.id).finally(() =>
                                    setRetranscribingUpdateId(null)
                                  );
                                }}
                                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                              >
                                {retranscribingUpdateId === u.id ? (
                                  <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                ) : (
                                  <RotateCcw className="h-2.5 w-2.5" />
                                )}
                                {u.audio.transcriptStatus === "failed"
                                  ? "Retry"
                                  : "Re-transcribe"}
                              </button>
                            )}
                          </div>
                          {txOpen && u.audio.transcript && (
                            <div className="rounded border border-slate-200 bg-white p-2 space-y-1">
                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyTranscript(u.id, u.audio?.transcript || "")
                                  }
                                  className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-800"
                                >
                                  {copiedKey === u.id ? (
                                    <Check className="h-2.5 w-2.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="h-2.5 w-2.5" />
                                  )}
                                  {copiedKey === u.id ? "Copied" : "Copy"}
                                </button>
                              </div>
                              <p className="text-[11px] leading-relaxed text-slate-700 whitespace-pre-wrap">
                                {u.audio.transcript}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleAddUpdate} className="space-y-1.5">
              {updateClip && (
                <RecordedClipPreview
                  clip={updateClip}
                  onDiscard={() => {
                    URL.revokeObjectURL(updateClip.previewUrl);
                    setUpdateClip(null);
                  }}
                />
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={updateAuthorId}
                  onChange={(e) => setUpdateAuthorId(e.target.value)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 focus:border-indigo-400 focus:outline-none"
                  aria-label="Update author"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={updateText}
                  onChange={(e) => setUpdateText(e.target.value)}
                  placeholder="Post a text or voice update"
                  className="min-w-[140px] flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                />
                <VoiceRecorderButton onRecorded={setUpdateClip} compact />
                <button
                  type="submit"
                  disabled={updateSubmitting || (!updateText.trim() && !updateClip)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
                >
                  {updateSubmitting && <Loader2 className="h-3 w-3 animate-spin" />}
                  {updateSubmitting ? "Posting..." : "Post"}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onOpenWhatsApp("WhatsApp Message", formatWhatsAppForTask(task, members))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Copy for WhatsApp
            </button>
            <button
              type="button"
              onClick={onDeleteTask}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveFields}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminTeamTasksScreen: React.FC = () => {
  const { isMockMode, authUser } = useLmsStore();
  const useLiveApi = !isMockMode && Boolean(authUser);

  const [state, setState] = useState<TeamTasksState>(() =>
    useLiveApi
      ? { schemaVersion: 1, members: [], tasks: [], lastCreatorId: "" }
      : localTeamTasksRepo.load()
  );
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("people");
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [focusOnly, setFocusOnly] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  // History view controls
  const [historyRange, setHistoryRange] = useState<HistoryRange>("all");
  const [historyDate, setHistoryDate] = useState("");
  const [historySearch, setHistorySearch] = useState("");
  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>({});
  const [expandedDoneToday, setExpandedDoneToday] = useState<Record<string, boolean>>({});

  // Create Task modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newNote, setNewNote] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [newInFocus, setNewInFocus] = useState(false);
  const [newAssigneeId, setNewAssigneeId] = useState<string>("");
  const [newCreatorId, setNewCreatorId] = useState<string>(
    () => state.lastCreatorId || state.members[0]?.id || ""
  );
  const [newClip, setNewClip] = useState<RecordedClip | null>(null);
  const [creatorError, setCreatorError] = useState(false);
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [infoToast, setInfoToast] = useState<string | null>(null);

  // Add person state
  const [addingPerson, setAddingPerson] = useState(false);
  const [newPersonName, setNewPersonName] = useState("");

  // Toast & modal
  const [undoToast, setUndoToast] = useState<UndoToast | null>(null);
  const [waModal, setWaModal] = useState<WhatsAppModalState | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!useLiveApi) {
      localTeamTasksRepo.save(state);
    }
  }, [state, useLiveApi]);

  useEffect(() => {
    if (!waModal && !editingTaskId && !createOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (waModal) {
        setWaModal(null);
      } else if (editingTaskId) {
        setEditingTaskId(null);
      } else if (createOpen) {
        setCreateOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [waModal, editingTaskId, createOpen]);

  useEffect(() => {
    if (!useLiveApi) return;
    let cancelled = false;
    setSyncLoading(true);
    setSyncError(null);
    teamTasksApi
      .fetchBoard()
      .then((remote) => {
        if (cancelled) return;
        setState((prev) => ({
          schemaVersion: 1,
          members: remote.members,
          tasks: remote.tasks,
          lastCreatorId:
            remote.members.find((m) => m.id === prev.lastCreatorId)?.id ||
            remote.members[0]?.id ||
            "",
        }));
        setNewCreatorId((prev) => prev || remote.members[0]?.id || "");
      })
      .catch((err) => {
        if (!cancelled) {
          setSyncError(err instanceof Error ? err.message : "Failed to load team tasks.");
        }
      })
      .finally(() => {
        if (!cancelled) setSyncLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [useLiveApi]);

  useEffect(() => {
    if (!undoToast) return;
    const t = window.setTimeout(() => setUndoToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [undoToast]);

  const activeTasks = useMemo(
    () => state.tasks.filter((t) => t.bucket === "active" && !t.isDone),
    [state.tasks]
  );
  const focusTasksCount = useMemo(
    () => activeTasks.filter((t) => Boolean(t.isInFocus)).length,
    [activeTasks]
  );
  const unassignedTasks = useMemo(
    () =>
      state.tasks
        .filter((t) => t.bucket === "inbox" && !t.isDone)
        .sort(compareTaskPriority),
    [state.tasks]
  );
  const doneTasks = useMemo(
    () =>
      state.tasks
        .filter((t) => t.isDone || t.bucket === "done")
        .sort((a, b) => (b.completedAt || b.updatedAt).localeCompare(a.completedAt || a.updatedAt)),
    [state.tasks]
  );

  const memberTaskMap = useMemo(() => {
    const map = new Map<string, TeamTask[]>();
    for (const m of state.members) map.set(m.id, []);
    for (const t of activeTasks) {
      if (t.assigneeId && map.has(t.assigneeId)) {
        map.get(t.assigneeId)!.push(t);
      }
    }
    for (const [k, list] of map) {
      map.set(k, list.sort(compareTaskPriority));
    }
    return map;
  }, [state.members, activeTasks]);

  const memberDoneTodayMap = useMemo(() => {
    const map = new Map<string, TeamTask[]>();
    for (const m of state.members) map.set(m.id, []);
    for (const t of doneTasks) {
      if (isCompletedToday(t) && t.assigneeId && map.has(t.assigneeId)) {
        map.get(t.assigneeId)!.push(t);
      }
    }
    return map;
  }, [state.members, doneTasks]);

  const filteredHistoryGroups = useMemo(() => {
    const todayKey = toLocalDateKey(new Date());
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 6);
    const weekAgoKey = toLocalDateKey(weekAgo);
    const q = historySearch.trim().toLowerCase();

    const filtered = doneTasks.filter((t) => {
      if (selectedPersonId && t.assigneeId !== selectedPersonId) return false;
      const dateKey = toLocalDateKey(t.completedAt || t.updatedAt);
      if (historyDate) {
        if (dateKey !== historyDate) return false;
      } else if (historyRange === "today") {
        if (dateKey !== todayKey) return false;
      } else if (historyRange === "week") {
        if (dateKey < weekAgoKey) return false;
      }
      if (q) {
        const owner = memberNameById(state.members, t.assigneeId).toLowerCase();
        const creator = memberNameById(state.members, t.createdById).toLowerCase();
        const hay = `${t.title} ${t.note || ""} ${owner} ${creator}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const grouped = new Map<string, TeamTask[]>();
    for (const t of filtered) {
      const key = toLocalDateKey(t.completedAt || t.updatedAt) || "unknown";
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(t);
    }

    return Array.from(grouped.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([dateKey, tasks]) => ({
        dateKey,
        label: formatHistoryDayLabel(dateKey),
        tasks: tasks.sort((a, b) =>
          (b.completedAt || b.updatedAt).localeCompare(a.completedAt || a.updatedAt)
        ),
      }));
  }, [doneTasks, selectedPersonId, historyDate, historyRange, historySearch, state.members]);

  const freeMembersCount = useMemo(
    () => state.members.filter((m) => (memberTaskMap.get(m.id)?.length || 0) === 0).length,
    [state.members, memberTaskMap]
  );

  const retranscribeTask = async (taskId: string) => {
    if (!useLiveApi) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId && t.audio
          ? { ...t, audio: { ...t.audio, transcriptStatus: "processing" } }
          : t
      ),
    }));
    try {
      await teamTasksApi.retranscribeTask(taskId, { applyDraft: true });
      setInfoToast("Re-transcribing voice note in the background…");
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Failed to re-transcribe audio.");
    }
  };

  const retranscribeUpdate = async (taskId: string, updateId: string) => {
    if (!useLiveApi) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              updates: t.updates.map((u) =>
                u.id === updateId && u.audio
                  ? { ...u, audio: { ...u.audio, transcriptStatus: "processing" } }
                  : u
              ),
            }
          : t
      ),
    }));
    try {
      await teamTasksApi.retranscribeUpdate(updateId);
      setInfoToast("Re-transcribing voice update in the background…");
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Failed to re-transcribe update.");
    }
  };

  const editingTask = useMemo(
    () => (editingTaskId ? state.tasks.find((t) => t.id === editingTaskId) || null : null),
    [editingTaskId, state.tasks]
  );

  const openCreateModal = (presetAssigneeId = "") => {
    setNewAssigneeId(presetAssigneeId);
    setCreatorError(false);
    setCreateOpen(true);
  };

  const resetCreateForm = () => {
    if (newClip) URL.revokeObjectURL(newClip.previewUrl);
    setNewTitle("");
    setNewNote("");
    setNewDueDate("");
    setNewInFocus(false);
    setNewAssigneeId("");
    setNewClip(null);
    setCreatorError(false);
  };

  useEffect(() => {
    if (!infoToast) return;
    const t = window.setTimeout(() => setInfoToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [infoToast]);

  // Auto-poll ONLY while at least one task or update voice note is actively being transcribed by AI
  const hasProcessingAudio = useMemo(
    () =>
      state.tasks.some(
        (t) =>
          t.audio?.transcriptStatus === "processing" ||
          t.updates.some((u) => u.audio?.transcriptStatus === "processing")
      ),
    [state.tasks]
  );

  useEffect(() => {
    if (!useLiveApi || !hasProcessingAudio) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void teamTasksApi
        .fetchBoard()
        .then((remote) => {
          setState((prev) => ({
            ...prev,
            members: remote.members,
            tasks: remote.tasks,
          }));
        })
        .catch(() => {});
    }, 3500);
    return () => window.clearInterval(interval);
  }, [useLiveApi, hasProcessingAudio]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createSubmitting) return;
    if (!newCreatorId) {
      setCreatorError(true);
      return;
    }
    const trimmed = newTitle.trim();
    if (!trimmed && !newClip) return;

    const assigneeId = newAssigneeId || null;
    const now = new Date().toISOString();
    const hadClip = Boolean(newClip);
    setCreateError(null);

    if (useLiveApi) {
      setCreateSubmitting(true);
      try {
        let audioBase64: string | undefined;
        if (newClip) audioBase64 = await blobToBase64(newClip.blob);
        const created = await teamTasksApi.createTask({
          title: trimmed,
          note: newNote.trim() || undefined,
          assigneeId,
          createdById: newCreatorId,
          dueDate: newDueDate || undefined,
          isInFocus: newInFocus,
          audioBase64,
          audioMimeType: newClip?.mimeType,
          audioDurationSec: newClip?.durationSec,
        });
        setState((prev) => ({
          ...prev,
          lastCreatorId: newCreatorId,
          tasks: [...prev.tasks, created],
        }));
      } catch (err) {
        setCreateError(err instanceof Error ? err.message : "Failed to create task. Please try again.");
        setCreateSubmitting(false);
        return;
      } finally {
        setCreateSubmitting(false);
      }
      resetCreateForm();
      setCreateOpen(false);
      if (hadClip) {
        setInfoToast("Task saved — AI is transcribing your voice note in the background.");
      }
      if (!assigneeId) setActiveTab("unassigned");
      else {
        setActiveTab("people");
        if (selectedPersonId && selectedPersonId !== assigneeId) {
          setSelectedPersonId(assigneeId);
        }
      }
      return;
    }

    let audio: TeamTaskAudio | undefined;

    if (newClip) {
      const audioId = makeId("aud");
      const storageKey = `task_${audioId}`;
      try {
        await saveAudioBlob(storageKey, newClip.blob);
      } catch {
        // continue saving task metadata
      }
      audio = {
        id: audioId,
        storageKey,
        mimeType: newClip.mimeType,
        durationSec: newClip.durationSec,
        transcript: mockAiTranscribe(newClip.durationSec),
        transcriptStatus: "ready",
        createdAt: now,
      };
    }

    const bucket = assigneeId ? "active" : "inbox";
    const siblings = state.tasks.filter(
      (t) => !t.isDone && t.bucket === bucket && (bucket === "inbox" || t.assigneeId === assigneeId)
    );
    const nextOrder = siblings.length > 0 ? Math.max(...siblings.map((s) => s.sortOrder)) + 1 : 0;

    const newTask: TeamTask = {
      id: makeId("t"),
      title: trimmed || `Voice task (${formatDuration(newClip?.durationSec || 0)})`,
      note: newNote.trim() || undefined,
      assigneeId,
      createdById: newCreatorId,
      bucket,
      isDone: false,
      isInFocus: newInFocus,
      sortOrder: nextOrder,
      dueDate: newDueDate || undefined,
      audio,
      subtasks: [],
      updates: [],
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      lastCreatorId: newCreatorId,
      tasks: [...prev.tasks, newTask],
    }));

    resetCreateForm();
    setCreateOpen(false);
    if (!assigneeId) setActiveTab("unassigned");
    else {
      setActiveTab("people");
      if (selectedPersonId && selectedPersonId !== assigneeId) {
        setSelectedPersonId(assigneeId);
      }
    }
  };

  const handleAddPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPersonName.trim();
    if (!name) return;
    if (state.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) {
      setNewPersonName("");
      setAddingPerson(false);
      return;
    }
    if (useLiveApi) {
      try {
        const member = await teamTasksApi.addMember(name);
        setState((prev) => ({
          ...prev,
          members: [...prev.members, member],
          lastCreatorId: prev.lastCreatorId || member.id,
        }));
        if (!newCreatorId) setNewCreatorId(member.id);
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : "Failed to add team member.");
      }
      setNewPersonName("");
      setAddingPerson(false);
      return;
    }
    const member: TeamMember = {
      id: makeId("m"),
      name,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      members: [...prev.members, member],
      lastCreatorId: prev.lastCreatorId || member.id,
    }));
    if (!newCreatorId) setNewCreatorId(member.id);
    setNewPersonName("");
    setAddingPerson(false);
  };

  const updateTask = (taskId: string, patch: Partial<TeamTask>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...patch, updatedAt: now } : t)),
    }));
    if (useLiveApi) {
      void teamTasksApi
        .updateTask(taskId, {
          title: patch.title,
          note: patch.note,
          assigneeId: patch.assigneeId,
          dueDate: patch.dueDate,
          isDone: patch.isDone,
          isInFocus: patch.isInFocus,
        })
        .catch((err) => {
          setSyncError(err instanceof Error ? err.message : "Failed to update task.");
        });
    }
  };

  const toggleTaskDone = (task: TeamTask) => {
    const now = new Date().toISOString();
    const nextDone = !task.isDone;
    if (nextDone) {
      setUndoToast({ message: `Completed: ${task.title}`, taskSnapshot: task });
    }
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              isDone: nextDone,
              bucket: nextDone ? "done" : t.assigneeId ? "active" : "inbox",
              completedAt: nextDone ? now : undefined,
              updatedAt: now,
            }
          : t
      ),
    }));
    if (useLiveApi) {
      void teamTasksApi.updateTask(task.id, { isDone: nextDone }).catch((err) => {
        setSyncError(err instanceof Error ? err.message : "Failed to update task status.");
      });
    }
  };

  const handleUndoDone = () => {
    if (!undoToast) return;
    const snap = undoToast.taskSnapshot;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === snap.id ? snap : t)),
    }));
    if (useLiveApi) {
      void teamTasksApi.updateTask(snap.id, { isDone: snap.isDone }).catch(() => {});
    }
    setUndoToast(null);
  };

  const deleteTask = (task: TeamTask) => {
    if (task.audio?.storageKey) void deleteAudioBlob(task.audio.storageKey);
    for (const u of task.updates) {
      if (u.audio?.storageKey) void deleteAudioBlob(u.audio.storageKey);
    }
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== task.id),
    }));
    if (editingTaskId === task.id) setEditingTaskId(null);
    if (useLiveApi) {
      void teamTasksApi.deleteTask(task.id).catch((err) => {
        setSyncError(err instanceof Error ? err.message : "Failed to delete task.");
      });
    }
  };

  const toggleTaskFocus = (task: TeamTask) => {
    const now = new Date().toISOString();
    const nextFocus = !task.isInFocus;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              isInFocus: nextFocus,
              updatedAt: now,
            }
          : t
      ),
    }));
    setInfoToast(
      nextFocus
        ? `Marked In Focus: ${task.title}`
        : `Moved to later: ${task.title}`
    );
    if (useLiveApi) {
      void teamTasksApi
        .updateTask(task.id, { isInFocus: nextFocus })
        .catch((err) => {
          setState((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === task.id
                ? { ...t, isInFocus: Boolean(task.isInFocus) }
                : t
            ),
          }));
          setSyncError(
            err instanceof Error ? err.message : "Failed to update In Focus status."
          );
        });
    }
  };

  const handleReorder = (reordered: TeamTask[]) => {
    // Always preserve priority invariant: In Focus tasks stay above non-focus tasks.
    const focused = reordered.filter((t) => Boolean(t.isInFocus));
    const regular = reordered.filter((t) => !t.isInFocus);
    const partitioned = [...focused, ...regular];
    const orderMap = new Map(partitioned.map((t, idx) => [t.id, idx]));
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        orderMap.has(t.id) ? { ...t, sortOrder: orderMap.get(t.id)! } : t
      ),
    }));
    if (useLiveApi && partitioned.length > 0) {
      void teamTasksApi.reorderTasks(partitioned.map((t) => t.id)).catch(() => {});
    }
  };

  const addSubtask = (taskId: string, title: string) => {
    if (useLiveApi) {
      void teamTasksApi
        .addSubtask(taskId, title)
        .then((created) => {
          setState((prev) => ({
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === taskId
                ? { ...t, subtasks: [...t.subtasks, created], updatedAt: created.createdAt }
                : t
            ),
          }));
        })
        .catch((err) => {
          setSyncError(err instanceof Error ? err.message : "Failed to add subtask.");
        });
      return;
    }
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextOrder =
          t.subtasks.length > 0 ? Math.max(...t.subtasks.map((s) => s.sortOrder)) + 1 : 0;
        return {
          ...t,
          subtasks: [
            ...t.subtasks,
            {
              id: makeId("st"),
              taskId,
              title,
              isDone: false,
              sortOrder: nextOrder,
              createdAt: now,
            },
          ],
          updatedAt: now,
        };
      }),
    }));
  };

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    const now = new Date().toISOString();
    const target = state.tasks.find((t) => t.id === taskId)?.subtasks.find((s) => s.id === subtaskId);
    const nextDone = target ? !target.isDone : true;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        return {
          ...t,
          subtasks: t.subtasks.map((s) =>
            s.id === subtaskId
              ? { ...s, isDone: !s.isDone, completedAt: !s.isDone ? now : undefined }
              : s
          ),
          updatedAt: now,
        };
      }),
    }));
    if (useLiveApi) {
      void teamTasksApi.updateSubtask(subtaskId, { isDone: nextDone }).catch(() => {});
    }
  };

  const renameSubtask = (taskId: string, subtaskId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, title: trimmed } : s
              ),
              updatedAt: now,
            }
          : t
      ),
    }));
    if (useLiveApi) {
      void teamTasksApi.updateSubtask(subtaskId, { title: trimmed }).catch((err) => {
        setSyncError(err instanceof Error ? err.message : "Failed to rename subtask.");
      });
    }
  };

  const deleteSubtask = (taskId: string, subtaskId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId), updatedAt: now }
          : t
      ),
    }));
    if (useLiveApi) {
      void teamTasksApi.deleteSubtask(subtaskId).catch(() => {});
    }
  };

  const addUpdate = async (
    taskId: string,
    text: string,
    authorId: string,
    clip?: RecordedClip | null
  ) => {
    if (useLiveApi) {
      try {
        let audioBase64: string | undefined;
        if (clip) audioBase64 = await blobToBase64(clip.blob);
        const created = await teamTasksApi.addUpdate(taskId, {
          authorId,
          text: text || undefined,
          audioBase64,
          audioMimeType: clip?.mimeType,
          audioDurationSec: clip?.durationSec,
        });
        if (clip) URL.revokeObjectURL(clip.previewUrl);
        setState((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === taskId
              ? { ...t, updates: [...t.updates, created], updatedAt: created.createdAt }
              : t
          ),
        }));
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : "Failed to post update.");
      }
      return;
    }
    const now = new Date().toISOString();
    let audio: TeamTaskAudio | undefined;
    if (clip) {
      const audioId = makeId("aud");
      const storageKey = `upd_${audioId}`;
      try {
        await saveAudioBlob(storageKey, clip.blob);
      } catch {
        // ignore
      }
      audio = {
        id: audioId,
        storageKey,
        mimeType: clip.mimeType,
        durationSec: clip.durationSec,
        transcript: mockAiTranscribe(clip.durationSec),
        transcriptStatus: "ready",
        createdAt: now,
      };
      URL.revokeObjectURL(clip.previewUrl);
    }

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              updates: [
                ...t.updates,
                {
                  id: makeId("u"),
                  taskId,
                  authorId,
                  text: text || undefined,
                  audio,
                  createdAt: now,
                },
              ],
              updatedAt: now,
            }
          : t
      ),
    }));
  };

  const applyAiSuggestion = (taskId: string, suggestion: AiBreakdownSuggestion) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const baseOrder =
          t.subtasks.length > 0 ? Math.max(...t.subtasks.map((s) => s.sortOrder)) + 1 : 0;
        const existingTitles = new Set(t.subtasks.map((s) => s.title.toLowerCase()));
        const added = suggestion.subtasks
          .filter((s) => !existingTitles.has(s.toLowerCase()))
          .map((title, i) => ({
            id: makeId("st"),
            taskId,
            title,
            isDone: false,
            sortOrder: baseOrder + i,
            createdAt: now,
          }));
        return {
          ...t,
          title: suggestion.polishedTitle || t.title,
          subtasks: [...t.subtasks, ...added],
          updatedAt: now,
        };
      }),
    }));
  };

  const openWhatsApp = (title: string, text: string) => {
    setCopied(false);
    setWaModal({ title, text });
  };

  const handleCopyModalText = async () => {
    if (!waModal) return;
    const ok = await copyText(waModal.text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const visibleMembers = selectedPersonId
    ? state.members.filter((m) => m.id === selectedPersonId)
    : state.members;

  return (
    <div className="mx-auto max-w-4xl space-y-3.5 pb-10">
      {/* Top Hinglish Banter Banner */}
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-center">
        <p className="text-xs sm:text-sm font-semibold text-amber-900">
          Jo kaam yahan nahi likha hai, wo kaam maana nahi jayega.
        </p>
      </div>

      {syncError && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <span>{syncError}</span>
          <button type="button" onClick={() => setSyncError(null)} className="text-rose-500 hover:text-rose-800">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">Team Tasks</h1>
          <p className="text-[11px] text-slate-500">
            {useLiveApi
              ? syncLoading
                ? "Syncing..."
                : syncError
                ? "Sync failed"
                : "Synced"
              : "Local JSON preview"}{" "}
            · {activeTasks.length} active ·{" "}
            <span className={focusTasksCount > 0 ? "font-semibold text-amber-700" : ""}>
              {focusTasksCount} in focus
            </span>{" "}
            · {unassignedTasks.length} unassigned ·{" "}
            <span className={freeMembersCount > 0 ? "font-semibold text-amber-700" : ""}>
              {freeMembersCount} free
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openCreateModal(selectedPersonId || "")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Task
          </button>
          <button
            type="button"
            onClick={() =>
              openWhatsApp(
                "Team Tasks Summary",
                formatWhatsAppFullSummary(state.members, state.tasks)
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Copy for WhatsApp
          </button>
          {!useLiveApi && (
            <button
              type="button"
              onClick={() => {
                const reset = localTeamTasksRepo.reset();
                setState(reset);
                setSelectedPersonId(null);
                setEditingTaskId(null);
                setNewCreatorId(reset.lastCreatorId);
              }}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
              title="Reset demo data"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Team Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setSelectedPersonId(null);
            if (activeTab === "unassigned") setActiveTab("people");
          }}
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition border ${
            selectedPersonId === null
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          All ({state.members.length})
        </button>

        {activeTab === "people" && (
          <button
            type="button"
            onClick={() => setFocusOnly((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition border ${
              focusOnly
                ? "border-amber-500 bg-amber-500 text-white shadow-sm"
                : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
            }`}
            title="Show only today's In Focus tasks"
          >
            <Target className="h-3 w-3" />
            <span>In Focus</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                focusOnly ? "bg-white/25 text-white" : "bg-amber-200/80 text-amber-900"
              }`}
            >
              {focusTasksCount}
            </span>
          </button>
        )}

        {state.members.map((m) => {
          const count = memberTaskMap.get(m.id)?.length || 0;
          const isFree = count === 0;
          const isSelected = selectedPersonId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setSelectedPersonId(isSelected ? null : m.id);
                if (activeTab === "unassigned") setActiveTab("people");
              }}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition border ${
                isSelected
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : isFree
                  ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span>{m.name}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                  isSelected
                    ? "bg-white/20 text-white"
                    : isFree
                    ? "bg-amber-200 text-amber-900"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {isFree ? "Free" : count}
              </span>
            </button>
          );
        })}

        {addingPerson ? (
          <form onSubmit={handleAddPerson} className="inline-flex items-center gap-1">
            <input
              type="text"
              autoFocus
              value={newPersonName}
              onChange={(e) => setNewPersonName(e.target.value)}
              placeholder="Name"
              className="w-24 rounded-full border border-indigo-300 bg-white px-2.5 py-1 text-[11px] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-indigo-600 px-2 py-1 text-[11px] font-semibold text-white"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setAddingPerson(false);
                setNewPersonName("");
              }}
              className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setAddingPerson(true)}
            className="inline-flex items-center gap-1 rounded-full border border-dashed border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-indigo-400 hover:text-indigo-700"
          >
            <UserPlus className="h-3 w-3" />
            Add Person
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200">
        {(
          [
            { id: "people", label: "People", count: activeTasks.length },
            { id: "unassigned", label: "Unassigned Tasks", count: unassignedTasks.length },
            { id: "history", label: "History", count: doneTasks.length, icon: History },
          ] as Array<{ id: ActiveTab; label: string; count: number; icon?: React.ComponentType<{ className?: string }> }>
        ).map((tab) => {
          const TabIcon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold transition ${
                activeTab === tab.id ? "text-indigo-700" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {TabIcon && <TabIcon className="h-3.5 w-3.5" />}
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                  activeTab === tab.id
                    ? "bg-indigo-100 text-indigo-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {tab.count}
              </span>
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-indigo-600" />
              )}
            </button>
          );
        })}
      </div>

      {/* People Tab */}
      {activeTab === "people" && (
        <div className="space-y-4">
          {visibleMembers.map((member) => {
            const fullList = memberTaskMap.get(member.id) || [];
            const list = focusOnly ? fullList.filter((t) => Boolean(t.isInFocus)) : fullList;
            const doneTodayList = memberDoneTodayMap.get(member.id) || [];
            const isFree = fullList.length === 0;
            const focusCount = fullList.filter((t) => Boolean(t.isInFocus)).length;
            const showDoneToday = Boolean(expandedDoneToday[member.id]);

            if (focusOnly && list.length === 0 && !selectedPersonId) {
              return null;
            }

            return (
              <section key={member.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                      {member.name}
                    </h2>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                        isFree ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isFree ? "Free" : fullList.length}
                    </span>
                    {focusCount > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        <Target className="h-2.5 w-2.5" />
                        {focusCount} focus
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {!isFree && (
                      <button
                        type="button"
                        onClick={() =>
                          openWhatsApp(
                            `${member.name} — Task List`,
                            formatWhatsAppForPerson(member, state.tasks, state.members)
                          )
                        }
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-50"
                      >
                        <MessageCircle className="h-3 w-3" />
                        Copy
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openCreateModal(member.id)}
                      className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50"
                    >
                      <Plus className="h-3 w-3" />
                      Add
                    </button>
                  </div>
                </div>

                {list.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50/40 px-3 py-2 text-xs text-amber-800">
                    {focusOnly ? "No In Focus tasks for today." : "No active tasks assigned."}
                  </div>
                ) : (
                  <Reorder.Group
                    axis="y"
                    values={list}
                    onReorder={handleReorder}
                    className="space-y-1.5"
                  >
                    {list.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        canReorder={!focusOnly}
                        members={state.members}
                        onToggleDone={() => toggleTaskDone(task)}
                        onToggleFocus={() => toggleTaskFocus(task)}
                        onToggleSubtask={(stId) => toggleSubtask(task.id, stId)}
                        onOpenEdit={() => setEditingTaskId(task.id)}
                      />
                    ))}
                  </Reorder.Group>
                )}

                {/* Only TODAY's completed tasks appear subtly here; older ones live in History */}
                {!focusOnly && doneTodayList.length > 0 && (
                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedDoneToday((prev) => ({
                          ...prev,
                          [member.id]: !prev[member.id],
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-emerald-700/80 hover:bg-emerald-50 hover:text-emerald-800 transition"
                    >
                      {showDoneToday ? (
                        <ChevronDown className="h-3 w-3" />
                      ) : (
                        <ChevronRight className="h-3 w-3" />
                      )}
                      <Check className="h-3 w-3" />
                      <span>
                        Completed today ({doneTodayList.length})
                      </span>
                    </button>

                    {showDoneToday && (
                      <div className="mt-1 space-y-1 pl-2 border-l-2 border-emerald-200/80">
                        {doneTodayList.map((task) => (
                          <div
                            key={task.id}
                            onClick={() => setEditingTaskId(task.id)}
                            className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-100 bg-slate-50/70 px-2.5 py-1.5 hover:border-slate-200 hover:bg-slate-50 transition"
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleTaskDone(task);
                              }}
                              title="Reopen task"
                              className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-600"
                            >
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </button>
                            <span className="flex-1 truncate text-xs text-slate-500 line-through">
                              {task.title}
                            </span>
                            <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                              {formatTimeLabel(task.completedAt || task.updatedAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}

          {focusOnly && focusTasksCount === 0 && (
            <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50/40 px-4 py-8 text-center space-y-1">
              <p className="text-xs font-semibold text-amber-900">No tasks marked In Focus yet.</p>
              <p className="text-[11px] text-amber-700/80">
                Hover or tap the target icon on any task to bring it In Focus for today.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Unassigned Tasks Tab */}
      {activeTab === "unassigned" && (
        <div className="space-y-2">
          {unassignedTasks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-xs text-slate-500">
              No unassigned tasks.
            </div>
          ) : (
            <Reorder.Group
              axis="y"
              values={unassignedTasks}
              onReorder={handleReorder}
              className="space-y-1.5"
            >
              {unassignedTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  canReorder
                  members={state.members}
                  onToggleDone={() => toggleTaskDone(task)}
                  onToggleFocus={() => toggleTaskFocus(task)}
                  onToggleSubtask={(stId) => toggleSubtask(task.id, stId)}
                  onOpenEdit={() => setEditingTaskId(task.id)}
                />
              ))}
            </Reorder.Group>
          )}
        </div>
      )}

      {/* Chronological Day-wise History Tab */}
      {activeTab === "history" && (
        <div className="space-y-3">
          {/* History Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: "all", label: "All Days" },
                  { id: "today", label: "Today" },
                  { id: "week", label: "Last 7 Days" },
                ] as Array<{ id: HistoryRange; label: string }>
              ).map((r) => {
                const active = !historyDate && historyRange === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setHistoryDate("");
                      setHistoryRange(r.id);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "bg-slate-900 text-white shadow-sm"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}

              <div className="relative flex items-center">
                <input
                  type="date"
                  value={historyDate}
                  onChange={(e) => setHistoryDate(e.target.value)}
                  aria-label="Jump to date"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 focus:border-indigo-400 focus:outline-none"
                />
                {historyDate && (
                  <button
                    type="button"
                    onClick={() => setHistoryDate("")}
                    className="ml-1 rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                    title="Clear date filter"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="relative min-w-[180px] flex-1 sm:max-w-[240px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search history..."
                className="w-full rounded-lg border border-slate-200 bg-white py-1 pl-8 pr-7 text-[11px] text-slate-800 focus:border-indigo-400 focus:outline-none"
              />
              {historySearch && (
                <button
                  type="button"
                  onClick={() => setHistorySearch("")}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {filteredHistoryGroups.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center space-y-1">
              <History className="mx-auto h-5 w-5 text-slate-300" />
              <p className="text-xs font-semibold text-slate-600">
                No completed tasks found for this filter.
              </p>
              <p className="text-[11px] text-slate-400">
                Completed tasks automatically move here day-wise so the main board stays clean.
              </p>
            </div>
          ) : (
            <div className="relative space-y-3 pl-4 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-slate-200">
              {filteredHistoryGroups.map((group) => {
                const isCollapsed = Boolean(collapsedDays[group.dateKey]);
                const { primary, secondary, isToday, isYesterday } = group.label;

                return (
                  <section key={group.dateKey} className="relative">
                    {/* Timeline dot */}
                    <span
                      className={`absolute -left-[13px] top-2.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                        isToday
                          ? "bg-emerald-500"
                          : isYesterday
                          ? "bg-indigo-400"
                          : "bg-slate-300"
                      }`}
                    />

                    {/* Day Header */}
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedDays((prev) => ({
                          ...prev,
                          [group.dateKey]: !prev[group.dateKey],
                        }))
                      }
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-slate-100/70 transition"
                    >
                      <div className="flex items-center gap-2">
                        {isCollapsed ? (
                          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                        )}
                        <span
                          className={`text-xs font-bold ${
                            isToday ? "text-emerald-800" : "text-slate-800"
                          }`}
                        >
                          {primary}
                        </span>
                        {secondary && (
                          <span className="text-[11px] font-medium text-slate-400">
                            {secondary}
                          </span>
                        )}
                      </div>

                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          isToday
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {group.tasks.length} done
                      </span>
                    </button>

                    {/* Day Tasks */}
                    {!isCollapsed && (
                      <div className="mt-1 space-y-1.5 pl-2">
                        {group.tasks.map((task) => {
                          const hasAssignee = Boolean(task.assigneeId);
                          const ownerName = hasAssignee
                            ? memberNameById(state.members, task.assigneeId)
                            : "Unassigned";
                          const creatorName = memberNameById(state.members, task.createdById);
                          const doneSubs = task.subtasks.filter((s) => s.isDone).length;
                          const totalSubs = task.subtasks.length;
                          const timeText = formatTimeLabel(task.completedAt || task.updatedAt);

                          return (
                            <div
                              key={task.id}
                              onClick={() => setEditingTaskId(task.id)}
                              className="group flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 hover:border-indigo-300 hover:bg-slate-50/60 transition"
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleTaskDone(task);
                                }}
                                title="Reopen task back to active"
                                aria-label="Reopen task"
                                className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-600 transition"
                              >
                                <Check className="h-2.5 w-2.5 stroke-[3]" />
                              </button>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-[13px] font-medium text-slate-700 leading-snug group-hover:text-indigo-700">
                                    {task.title}
                                  </p>
                                  <span
                                    title={hasAssignee ? `Assigned to ${ownerName}` : "Unassigned"}
                                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none ${
                                      hasAssignee
                                        ? "border-indigo-200/80 bg-indigo-50 text-indigo-700"
                                        : "border-slate-200 bg-slate-100 text-slate-500"
                                    }`}
                                  >
                                    {ownerName}
                                  </span>
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                                  <span>By {creatorName}</span>
                                  {task.isInFocus && (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 font-medium text-amber-700">
                                      <Target className="h-2.5 w-2.5" />
                                      Was In Focus
                                    </span>
                                  )}
                                  {totalSubs > 0 && (
                                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700 tabular-nums">
                                      {doneSubs}/{totalSubs} subtasks
                                    </span>
                                  )}
                                  {task.updates.length > 0 && (
                                    <span className="rounded bg-blue-50 px-1.5 py-0.5 font-semibold text-blue-700">
                                      {task.updates.length}{" "}
                                      {task.updates.length === 1 ? "update" : "updates"}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                                  {timeText}
                                </span>
                                <span className="text-[10px] font-semibold text-indigo-600 opacity-0 group-hover:opacity-100 transition">
                                  View
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <EditTaskModal
          task={editingTask}
          members={state.members}
          creatorDefaultId={newCreatorId || state.members[0]?.id || ""}
          onClose={() => setEditingTaskId(null)}
          onUpdateTask={(patch) => updateTask(editingTask.id, patch)}
          onDeleteTask={() => deleteTask(editingTask)}
          onAddSubtask={(title) => addSubtask(editingTask.id, title)}
          onToggleSubtask={(stId) => toggleSubtask(editingTask.id, stId)}
          onRenameSubtask={(stId, title) => renameSubtask(editingTask.id, stId, title)}
          onDeleteSubtask={(stId) => deleteSubtask(editingTask.id, stId)}
          onAddUpdate={(text, authorId, clip) =>
            addUpdate(editingTask.id, text, authorId, clip)
          }
          onRetranscribeTask={() => retranscribeTask(editingTask.id)}
          onRetranscribeUpdate={(uId) => retranscribeUpdate(editingTask.id, uId)}
          onOpenWhatsApp={openWhatsApp}
          onApplyAiSuggestion={(sug) => applyAiSuggestion(editingTask.id, sug)}
          useLiveApi={useLiveApi}
        />
      )}

      {/* Create Task Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreateTask}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h2 className="text-sm font-bold text-slate-900">Create Task</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">Title</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    autoFocus
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Write task title or record a voice note"
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                  <VoiceRecorderButton onRecorded={setNewClip} compact />
                </div>
              </div>

              {newClip && (
                <RecordedClipPreview
                  clip={newClip}
                  onDiscard={() => {
                    URL.revokeObjectURL(newClip.previewUrl);
                    setNewClip(null);
                  }}
                />
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600">Note (Optional)</label>
                <textarea
                  rows={2}
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Context, instructions, or link"
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Created By <span className="text-rose-500">*</span>
                  </span>
                  <select
                    value={newCreatorId}
                    onChange={(e) => {
                      setNewCreatorId(e.target.value);
                      setCreatorError(false);
                    }}
                    className={`w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none ${
                      creatorError
                        ? "border-rose-400 ring-2 ring-rose-100"
                        : "border-slate-200 focus:border-indigo-400"
                    }`}
                  >
                    <option value="">Select name</option>
                    {state.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">Assigned To</span>
                  <select
                    value={newAssigneeId}
                    onChange={(e) => setNewAssigneeId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-400 focus:outline-none"
                  >
                    <option value="">None</option>
                    {state.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5 items-end">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">Due Date (Optional)</span>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setNewInFocus((v) => !v)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    newInFocus
                      ? "border-amber-300 bg-amber-100 text-amber-900"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Target className={`h-3.5 w-3.5 ${newInFocus ? "text-amber-700" : "text-slate-400"}`} />
                  {newInFocus ? "In Focus: On" : "In Focus (Today)"}
                </button>
              </div>

              {creatorError && (
                <p className="text-[11px] font-medium text-rose-600">
                  Please select who created this task.
                </p>
              )}

              {createError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
                  {createError}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2.5">
              <button
                type="button"
                disabled={createSubmitting}
                onClick={() => {
                  setCreateError(null);
                  setCreateOpen(false);
                }}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70 disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createSubmitting || (!newTitle.trim() && !newClip)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {createSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {createSubmitting
                  ? newClip
                    ? "Uploading voice..."
                    : "Saving..."
                  : "Save Task"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Info Toast */}
      {infoToast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs text-white shadow-lg">
          <Sparkles className="h-3.5 w-3.5 text-violet-400 shrink-0" />
          <span>{infoToast}</span>
        </div>
      )}

      {/* Undo Toast */}
      {undoToast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 flex items-center gap-3 rounded-lg bg-slate-900 px-3.5 py-2 text-xs text-white shadow-lg">
          <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span className="max-w-[220px] truncate">{undoToast.message}</span>
          <button
            type="button"
            onClick={handleUndoDone}
            className="rounded bg-white/15 px-2 py-0.5 font-semibold text-white hover:bg-white/25"
          >
            Undo
          </button>
        </div>
      )}

      {/* WhatsApp Preview & Copy Modal */}
      {waModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-3 sm:p-4 backdrop-blur-[1px]"
          onClick={() => setWaModal(null)}
          role="dialog"
          aria-modal="true"
          aria-label={waModal.title}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-md flex-col rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header (pinned) */}
            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-emerald-50/70 px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                {waModal.title}
              </div>
              <button
                type="button"
                onClick={() => setWaModal(null)}
                aria-label="Close WhatsApp preview"
                className="rounded p-1 text-slate-500 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable message preview body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4">
              <div className="rounded-lg border border-emerald-100 bg-[#efeae2] p-3">
                <div className="rounded-md bg-[#d9fdd3] px-3 py-2 text-xs leading-relaxed text-slate-900 whitespace-pre-wrap break-words shadow-sm">
                  {waModal.text}
                </div>
              </div>
            </div>

            {/* Footer (always visible) */}
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2.5">
              <button
                type="button"
                onClick={() => setWaModal(null)}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleCopyModalText}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy Message"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
