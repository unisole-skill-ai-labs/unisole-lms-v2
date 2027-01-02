import mockTeamTasksJson from "@/data/mockTeamTasks.json";
import type {
  AiBreakdownSuggestion,
  TeamMember,
  TeamTask,
  TeamTasksRepository,
  TeamTasksState,
} from "@/types/teamTasks";

const STORAGE_KEY = "unisole_team_tasks_state_v3";

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
}

function daysFromToday(d: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + d);
  return toLocalDateKey(dt);
}

function isoFromDayOffset(dayOffset: number, timeHHMM = "15:00"): string {
  const [hhStr, mmStr] = timeHHMM.split(":");
  const hh = Number.parseInt(hhStr || "15", 10);
  const mm = Number.parseInt(mmStr || "0", 10);
  const dt = new Date();
  dt.setDate(dt.getDate() + dayOffset);
  dt.setHours(Number.isFinite(hh) ? hh : 15, Number.isFinite(mm) ? mm : 0, 0, 0);
  // Prevent "Today" completed timestamps from landing in the future.
  if (dayOffset === 0 && dt.getTime() > Date.now()) {
    return new Date(Date.now() - 15 * 60 * 1000).toISOString();
  }
  return dt.toISOString();
}

export function toLocalDateKey(input: string | Date): string {
  const dt = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(dt.getTime())) return "";
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isCompletedToday(task: TeamTask): boolean {
  if (!task.isDone && task.bucket !== "done") return false;
  const stamp = task.completedAt || task.updatedAt;
  if (!stamp) return false;
  return toLocalDateKey(stamp) === toLocalDateKey(new Date());
}

export function formatHistoryDayLabel(dateKey: string): {
  primary: string;
  secondary: string;
  isToday: boolean;
  isYesterday: boolean;
} {
  const todayKey = toLocalDateKey(new Date());
  const yday = new Date();
  yday.setDate(yday.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yday);

  const parsed = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { primary: dateKey, secondary: "", isToday: false, isYesterday: false };
  }

  const fullDate = parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: parsed.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });

  if (dateKey === todayKey) {
    return { primary: "Today", secondary: fullDate, isToday: true, isYesterday: false };
  }
  if (dateKey === yesterdayKey) {
    return { primary: "Yesterday", secondary: fullDate, isToday: false, isYesterday: true };
  }
  return {
    primary: fullDate,
    secondary: "",
    isToday: false,
    isYesterday: false,
  };
}

export function formatTimeLabel(iso?: string): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Priority comparator:
 * "In Focus" tasks ALWAYS sort above non-"In Focus" tasks,
 * preserving manual drag sortOrder within each group.
 */
export function compareTaskPriority(a: TeamTask, b: TeamTask): number {
  const focusDiff = (b.isInFocus ? 1 : 0) - (a.isInFocus ? 1 : 0);
  if (focusDiff !== 0) return focusDiff;
  return a.sortOrder - b.sortOrder;
}

interface RawSeedTask {
  id: string;
  title: string;
  note?: string;
  assigneeId: string | null;
  createdById: string;
  bucket: "active" | "inbox" | "done";
  isDone: boolean;
  isInFocus?: boolean;
  sortOrder: number;
  dueDateDaysOffset?: number;
  createdHoursAgo: number;
  updatedHoursAgo?: number;
  updatedDaysOffset?: number;
  completedDaysOffset?: number;
  completedTime?: string;
  subtasks: Array<{
    id: string;
    title: string;
    isDone: boolean;
    sortOrder: number;
    createdHoursAgo: number;
    completedHoursAgo?: number;
  }>;
  updates: Array<{
    id: string;
    authorId: string;
    text: string;
    createdHoursAgo: number;
  }>;
}

interface RawSeedJson {
  schemaVersion: 1;
  lastCreatorId: string;
  members: Array<{ id: string; name: string; hoursAgo: number }>;
  tasks: RawSeedTask[];
}

export function createSeedState(): TeamTasksState {
  const raw = mockTeamTasksJson as RawSeedJson;

  const members: TeamMember[] = raw.members.map((m) => ({
    id: m.id,
    name: m.name,
    createdAt: hoursAgo(m.hoursAgo),
  }));

  const tasks: TeamTask[] = raw.tasks.map((t) => {
    const completedAt =
      typeof t.completedDaysOffset === "number"
        ? isoFromDayOffset(t.completedDaysOffset, t.completedTime || "15:00")
        : undefined;
    const updatedAt =
      completedAt && typeof t.updatedDaysOffset === "number"
        ? completedAt
        : typeof t.updatedHoursAgo === "number"
        ? hoursAgo(t.updatedHoursAgo)
        : hoursAgo(t.createdHoursAgo);

    return {
      id: t.id,
      title: t.title,
      note: t.note,
      assigneeId: t.assigneeId,
      createdById: t.createdById,
      bucket: t.bucket,
      isDone: t.isDone,
      isInFocus: Boolean(t.isInFocus),
      sortOrder: t.sortOrder,
      dueDate:
        typeof t.dueDateDaysOffset === "number"
          ? daysFromToday(t.dueDateDaysOffset)
          : undefined,
      subtasks: t.subtasks.map((st) => ({
        id: st.id,
        taskId: t.id,
        title: st.title,
        isDone: st.isDone,
        sortOrder: st.sortOrder,
        createdAt: hoursAgo(st.createdHoursAgo),
        completedAt:
          typeof st.completedHoursAgo === "number"
            ? hoursAgo(st.completedHoursAgo)
            : undefined,
      })),
      updates: t.updates.map((u) => ({
        id: u.id,
        taskId: t.id,
        authorId: u.authorId,
        text: u.text,
        createdAt: hoursAgo(u.createdHoursAgo),
      })),
      createdAt: hoursAgo(t.createdHoursAgo),
      updatedAt,
      completedAt,
    };
  });

  return {
    schemaVersion: 1,
    members,
    tasks,
    lastCreatorId: raw.lastCreatorId || members[0]?.id || "",
  };
}

export const localTeamTasksRepo: TeamTasksRepository = {
  load(): TeamTasksState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw) as Partial<TeamTasksState>;
      if (parsed.schemaVersion !== 1 || !Array.isArray(parsed.members) || !Array.isArray(parsed.tasks)) {
        const seed = createSeedState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      return {
        schemaVersion: 1,
        members: parsed.members,
        tasks: parsed.tasks,
        lastCreatorId: parsed.lastCreatorId || parsed.members[0]?.id || "",
      };
    } catch {
      return createSeedState();
    }
  },

  save(state: TeamTasksState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors in local preview
    }
  },

  reset(): TeamTasksState {
    const seed = createSeedState();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    } catch {
      // ignore
    }
    return seed;
  },
};

export function memberNameById(members: TeamMember[], id: string | null | undefined): string {
  if (!id) return "None";
  return members.find((m) => m.id === id)?.name || "Unknown";
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function formatDueDate(dateStr?: string): string {
  if (!dateStr) return "No due date";
  const todayStr = toLocalDateKey(new Date());
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = toLocalDateKey(tomorrow);
  if (dateStr === todayStr) return "Today";
  if (dateStr === tomorrowStr) return "Tomorrow";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function isOverdue(dateStr?: string): boolean {
  if (!dateStr) return false;
  const todayStr = toLocalDateKey(new Date());
  return dateStr < todayStr;
}

function currentTimestampLabel(): string {
  return new Date().toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

// ==================== WHATSAPP FORMATTERS (Plain, no emojis) ====================

export function formatWhatsAppForTask(task: TeamTask, members: TeamMember[]): string {
  const owner = memberNameById(members, task.assigneeId);
  const creator = memberNameById(members, task.createdById);
  const focusTag = !task.isDone && task.isInFocus ? " [IN FOCUS]" : "";
  const lines: string[] = [
    `*${task.title}*${focusTag}`,
    `Updated: ${currentTimestampLabel()}`,
  ];
  if (task.dueDate) {
    lines.push(`Due: ${formatDueDate(task.dueDate)}`);
  }
  if (task.audio) {
    lines.push(`Voice note attached (${formatDuration(task.audio.durationSec)})`);
    if (task.audio.transcript) lines.push(`Transcript: "${task.audio.transcript}"`);
  }
  if (task.note?.trim()) {
    lines.push(task.note.trim());
  }
  if (task.subtasks.length > 0) {
    lines.push("");
    for (const st of [...task.subtasks].sort((a, b) => a.sortOrder - b.sortOrder)) {
      lines.push(`[${st.isDone ? "x" : " "}] ${st.title}`);
    }
  }
  lines.push("");
  lines.push(`Assigned To: ${owner} | Created By: ${creator}`);
  return lines.join("\n");
}

export function formatWhatsAppForPerson(
  member: TeamMember,
  tasks: TeamTask[],
  members: TeamMember[]
): string {
  const mine = tasks
    .filter((t) => t.bucket === "active" && !t.isDone && t.assigneeId === member.id)
    .sort(compareTaskPriority);

  const lines: string[] = [
    `*${member.name} — Task List*`,
    `Updated: ${currentTimestampLabel()}`,
    "",
  ];

  if (mine.length === 0) {
    lines.push("No active tasks assigned (Free).");
    return lines.join("\n");
  }

  mine.forEach((t, idx) => {
    const focusTag = t.isInFocus ? "[FOCUS] " : "";
    const doneSub = t.subtasks.filter((s) => s.isDone).length;
    const subTag = t.subtasks.length > 0 ? ` (${doneSub}/${t.subtasks.length} done)` : "";
    const dueTag = t.dueDate ? ` | Due: ${formatDueDate(t.dueDate)}` : " | Due: Not set";
    const by = memberNameById(members, t.createdById);
    lines.push(`${idx + 1}. ${focusTag}*${t.title}*${subTag}`);
    lines.push(`   By: ${by}${dueTag}`);
    if (t.subtasks.length > 0) {
      t.subtasks
        .filter((s) => !s.isDone)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .slice(0, 3)
        .forEach((st) => lines.push(`   - ${st.title}`));
    }
  });
  return lines.join("\n");
}

export function formatWhatsAppFullSummary(members: TeamMember[], tasks: TeamTask[]): string {
  const active = tasks.filter((t) => t.bucket === "active" && !t.isDone);
  const unassigned = tasks.filter((t) => t.bucket === "inbox" && !t.isDone);
  const lines: string[] = [
    `*Team Tasks Summary*`,
    `Updated: ${currentTimestampLabel()}`,
    "",
  ];

  const freeNames: string[] = [];
  for (const m of members) {
    const mine = active
      .filter((t) => t.assigneeId === m.id)
      .sort(compareTaskPriority);
    if (mine.length === 0) {
      freeNames.push(m.name);
      continue;
    }
    lines.push(`*${m.name}* (${mine.length})`);
    mine.forEach((t, idx) => {
      const focusTag = t.isInFocus ? "[FOCUS] " : "";
      const doneSub = t.subtasks.filter((s) => s.isDone).length;
      const subTag = t.subtasks.length > 0 ? ` [${doneSub}/${t.subtasks.length}]` : "";
      const dueTag = t.dueDate ? ` (Due: ${formatDueDate(t.dueDate)})` : "";
      lines.push(`  ${idx + 1}. ${focusTag}${t.title}${subTag}${dueTag}`);
    });
    lines.push("");
  }

  if (freeNames.length > 0) {
    lines.push(`*Free (0 tasks):* ${freeNames.join(", ")}`);
  }
  if (unassigned.length > 0) {
    lines.push(`*Unassigned Tasks:* ${unassigned.length}`);
  }
  return lines.join("\n");
}

// ==================== MOCK AI HELPERS (Swap with Groq + Gemini later) ====================

export function mockAiTranscribe(durationSec: number): string {
  if (durationSec <= 6) {
    return "[Preview transcript] Short voice note. Connect Groq Whisper in backend for live transcription.";
  }
  return "[Preview transcript] Voice note recorded. Live transcription will run through Groq Whisper in unisole-engine.";
}

export function mockAiBreakdown(task: TeamTask): AiBreakdownSuggestion {
  const raw = (task.audio?.transcript || task.title || "").trim();
  const cleanTitle = raw.length > 0
    ? raw.charAt(0).toUpperCase() + raw.slice(1).replace(/\.$/, "")
    : "Action item from voice note";

  const lowered = `${cleanTitle} ${task.note || ""}`.toLowerCase();
  let subtasks: string[];

  if (lowered.includes("login") || lowered.includes("ui") || lowered.includes("page") || lowered.includes("screen") || lowered.includes("mobile") || lowered.includes("bug")) {
    subtasks = [
      "Reproduce the issue and note exact screens",
      "Implement fix and check desktop + mobile layouts",
      "Verify on staging and mark task done",
    ];
  } else if (lowered.includes("whatsapp") || lowered.includes("message") || lowered.includes("student") || lowered.includes("batch")) {
    subtasks = [
      "Confirm recipient list and phone numbers",
      "Draft message and send one test copy",
      "Send to all recipients and mark done",
    ];
  } else if (lowered.includes("reel") || lowered.includes("video") || lowered.includes("post") || lowered.includes("thumbnail") || lowered.includes("content")) {
    subtasks = [
      "Finalize hook and key points",
      "Create draft and thumbnail",
      "Publish or schedule final post",
    ];
  } else {
    subtasks = [
      "Collect required context and links",
      "Complete first working draft",
      "Final review and close task",
    ];
  }

  return {
    polishedTitle: cleanTitle,
    subtasks,
    source: "mock",
  };
}
