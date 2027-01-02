/**
 * Team Tasks — Backend-ready data schema (v1).
 *
 * Designed to map 1:1 to Postgres/Drizzle tables in `unisole-engine`:
 * - `team_task_members`  -> TeamMember
 * - `team_tasks`         -> TeamTask
 * - `team_task_subtasks` -> TeamTaskSubtask
 * - `team_task_updates`  -> TeamTaskUpdate
 * - `team_task_audio`    -> TeamTaskAudio
 *
 * Deliberately lightweight: no roles, no task types, no DoD/proof gates.
 */

export type TaskBucket = "active" | "inbox" | "done";

export type TranscriptStatus = "none" | "processing" | "ready" | "failed";

export interface TeamMember {
  id: string;
  name: string;
  createdAt: string; // ISO-8601
  updatedAt?: string; // ISO-8601
}

export interface TeamTaskAudio {
  id: string;
  /** IndexedDB key locally; Azure Blob / GCS / local file key in production. */
  storageKey: string;
  mimeType: string;
  durationSec: number;
  sizeBytes?: number;
  /** Populated by Groq Whisper in production (mocked in local prototype). */
  transcript?: string;
  transcriptStatus: TranscriptStatus;
  transcriptError?: string;
  transcribedAt?: string;
  createdAt: string;
}

export interface TeamTaskSubtask {
  id: string;
  taskId: string;
  title: string;
  isDone: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt?: string;
  completedAt?: string;
}

export interface TeamTaskUpdate {
  id: string;
  taskId: string;
  authorId: string;
  text?: string;
  audio?: TeamTaskAudio;
  createdAt: string;
  updatedAt?: string;
}

export interface TeamTask {
  id: string;
  title: string;
  note?: string;
  /** null means unassigned (lives in Ideas / Inbox). */
  assigneeId: string | null;
  /** Mandatory creator reference ("kisne daala"). */
  createdById: string;
  bucket: TaskBucket;
  isDone: boolean;
  /** True when the task is prioritized for today ("In Focus"). Always sorts above non-focus tasks. */
  isInFocus?: boolean;
  /** Lower number = higher priority (updated by drag-to-reorder). */
  sortOrder: number;
  /** Optional deadline (ISO date YYYY-MM-DD). */
  dueDate?: string;
  audio?: TeamTaskAudio;
  subtasks: TeamTaskSubtask[];
  updates: TeamTaskUpdate[];
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
  completedAt?: string;
}

export interface TeamTasksState {
  schemaVersion: 1;
  members: TeamMember[];
  tasks: TeamTask[];
  /** Remembers who was last selected in "Created by" for fast capture. */
  lastCreatorId: string;
}

export interface AiBreakdownSuggestion {
  polishedTitle: string;
  subtasks: string[];
  source: string;
}

/**
 * Storage contract so swapping localStorage/IndexedDB for real
 * `/api/v2/admin/team-tasks` calls later requires zero UI rewrites.
 */
export interface TeamTasksRepository {
  load(): TeamTasksState;
  save(state: TeamTasksState): void;
  reset(): TeamTasksState;
}
