import type {
  AiBreakdownSuggestion,
  TeamMember,
  TeamTask,
  TeamTasksRepository,
  TeamTasksState,
} from "@/types/teamTasks";

const STORAGE_KEY = "unisole_team_tasks_state_v2";

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
}

function daysFromToday(d: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + d);
  return dt.toISOString().slice(0, 10);
}

export function createSeedState(): TeamTasksState {
  const members: TeamMember[] = [
    { id: "m_girish", name: "Girish", createdAt: hoursAgo(240) },
    { id: "m_aryan", name: "Aryan", createdAt: hoursAgo(220) },
    { id: "m_priya", name: "Priya", createdAt: hoursAgo(210) },
    { id: "m_rohan", name: "Rohan", createdAt: hoursAgo(190) },
    { id: "m_sneha", name: "Sneha", createdAt: hoursAgo(180) },
    { id: "m_aman", name: "Aman", createdAt: hoursAgo(160) },
  ];

  const tasks: TeamTask[] = [
    {
      id: "t_1",
      title: "Fix student login layout on mobile",
      note: "Check button alignment on 360px screens.",
      assigneeId: "m_rohan",
      createdById: "m_girish",
      bucket: "active",
      isDone: false,
      sortOrder: 0,
      dueDate: daysFromToday(1),
      subtasks: [
        {
          id: "st_1",
          taskId: "t_1",
          title: "Adjust card padding for small screens",
          isDone: true,
          sortOrder: 0,
          createdAt: hoursAgo(18),
          completedAt: hoursAgo(12),
        },
        {
          id: "st_2",
          taskId: "t_1",
          title: "Verify OTP input width",
          isDone: false,
          sortOrder: 1,
          createdAt: hoursAgo(18),
        },
        {
          id: "st_3",
          taskId: "t_1",
          title: "Test on staging phone view",
          isDone: false,
          sortOrder: 2,
          createdAt: hoursAgo(18),
        },
      ],
      updates: [
        {
          id: "u_1",
          taskId: "t_1",
          authorId: "m_rohan",
          text: "Padding updated. Will finish OTP input tomorrow.",
          createdAt: hoursAgo(11),
        },
      ],
      createdAt: hoursAgo(20),
      updatedAt: hoursAgo(11),
    },
    {
      id: "t_2",
      title: "Send Batch 12 onboarding message",
      assigneeId: "m_priya",
      createdById: "m_aryan",
      bucket: "active",
      isDone: false,
      sortOrder: 0,
      dueDate: daysFromToday(0),
      subtasks: [
        {
          id: "st_4",
          taskId: "t_2",
          title: "Verify missing phone numbers",
          isDone: true,
          sortOrder: 0,
          createdAt: hoursAgo(15),
          completedAt: hoursAgo(9),
        },
        {
          id: "st_5",
          taskId: "t_2",
          title: "Share Telegram link and login steps",
          isDone: false,
          sortOrder: 1,
          createdAt: hoursAgo(15),
        },
      ],
      updates: [],
      createdAt: hoursAgo(16),
      updatedAt: hoursAgo(9),
    },
    {
      id: "t_3",
      title: "Confirm Google Workspace DWD scopes",
      assigneeId: "m_girish",
      createdById: "m_aryan",
      bucket: "active",
      isDone: false,
      sortOrder: 0,
      dueDate: daysFromToday(2),
      subtasks: [],
      updates: [],
      createdAt: hoursAgo(8),
      updatedAt: hoursAgo(8),
    },
    {
      id: "t_4",
      title: "Prepare AI batch reel caption and thumbnail",
      assigneeId: "m_rohan",
      createdById: "m_aryan",
      bucket: "active",
      isDone: false,
      sortOrder: 1,
      dueDate: daysFromToday(3),
      subtasks: [],
      updates: [],
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(6),
    },
    {
      id: "t_5",
      title: "Test mentor feedback form CSV export",
      assigneeId: "m_aman",
      createdById: "m_girish",
      bucket: "active",
      isDone: false,
      sortOrder: 0,
      dueDate: daysFromToday(2),
      subtasks: [
        {
          id: "st_6",
          taskId: "t_5",
          title: "Download CSV and verify columns",
          isDone: false,
          sortOrder: 0,
          createdAt: hoursAgo(5),
        },
        {
          id: "st_7",
          taskId: "t_5",
          title: "Check empty response case",
          isDone: false,
          sortOrder: 1,
          createdAt: hoursAgo(5),
        },
      ],
      updates: [],
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(5),
    },
    // Unassigned Tasks
    {
      id: "t_6",
      title: "Evaluate weekly 15-min doubt clearing slot",
      note: "Decide between Saturday evening or Sunday morning.",
      assigneeId: null,
      createdById: "m_girish",
      bucket: "inbox",
      isDone: false,
      sortOrder: 0,
      subtasks: [],
      updates: [],
      createdAt: hoursAgo(4),
      updatedAt: hoursAgo(4),
    },
    {
      id: "t_7",
      title: "Connect Groq Whisper and Gemini APIs for voice tasks",
      assigneeId: null,
      createdById: "m_girish",
      bucket: "inbox",
      isDone: false,
      sortOrder: 1,
      subtasks: [],
      updates: [],
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
    },
    // Done
    {
      id: "t_8",
      title: "Deploy Google Workspace diagnostics panel to production",
      assigneeId: "m_girish",
      createdById: "m_girish",
      bucket: "done",
      isDone: true,
      sortOrder: 0,
      subtasks: [
        {
          id: "st_8",
          taskId: "t_8",
          title: "Merge PR #57 and PR #58",
          isDone: true,
          sortOrder: 0,
          createdAt: hoursAgo(30),
          completedAt: hoursAgo(26),
        },
      ],
      updates: [],
      createdAt: hoursAgo(32),
      updatedAt: hoursAgo(26),
      completedAt: hoursAgo(26),
    },
  ];

  return {
    schemaVersion: 1,
    members,
    tasks,
    lastCreatorId: "m_girish",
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
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);
  if (dateStr === todayStr) return "Today";
  if (dateStr === tomorrowStr) return "Tomorrow";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function isOverdue(dateStr?: string): boolean {
  if (!dateStr) return false;
  const todayStr = new Date().toISOString().slice(0, 10);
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
  const lines: string[] = [
    `*${task.title}*`,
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
    .sort((a, b) => a.sortOrder - b.sortOrder);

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
    const doneSub = t.subtasks.filter((s) => s.isDone).length;
    const subTag = t.subtasks.length > 0 ? ` (${doneSub}/${t.subtasks.length} done)` : "";
    const dueTag = t.dueDate ? ` | Due: ${formatDueDate(t.dueDate)}` : " | Due: Not set";
    const by = memberNameById(members, t.createdById);
    lines.push(`${idx + 1}. *${t.title}*${subTag}`);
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
      .sort((a, b) => a.sortOrder - b.sortOrder);
    if (mine.length === 0) {
      freeNames.push(m.name);
      continue;
    }
    lines.push(`*${m.name}* (${mine.length})`);
    mine.forEach((t, idx) => {
      const doneSub = t.subtasks.filter((s) => s.isDone).length;
      const subTag = t.subtasks.length > 0 ? ` [${doneSub}/${t.subtasks.length}]` : "";
      const dueTag = t.dueDate ? ` (Due: ${formatDueDate(t.dueDate)})` : "";
      lines.push(`  ${idx + 1}. ${t.title}${subTag}${dueTag}`);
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
