import { API_BASE, TOKEN_STORAGE_KEY } from "@/lib/v2Api";
import type {
  AiBreakdownSuggestion,
  TeamMember,
  TeamTask,
  TeamTaskSubtask,
  TeamTaskUpdate,
} from "@/types/teamTasks";

const BASE = `${API_BASE}/api/v2/admin/team-tasks`;

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token && token !== "mock-token") {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage errors
  }
  return headers;
}

async function reqJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers || {}) },
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string; message?: string };
      msg = body.error || body.message || msg;
    } catch {
      // ignore parse errors
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Failed to read audio blob."));
    };
    reader.onerror = () => reject(reader.error ?? new Error("FileReader error."));
    reader.readAsDataURL(blob);
  });
}

export function getTeamTaskAudioStreamUrl(audioId: string): string {
  return `${BASE}/audio/${encodeURIComponent(audioId)}`;
}

export const teamTasksApi = {
  fetchBoard(): Promise<{
    schemaVersion: number;
    serverTime: string;
    members: TeamMember[];
    tasks: TeamTask[];
  }> {
    return reqJson(BASE);
  },

  addMember(name: string): Promise<TeamMember> {
    return reqJson(`${BASE}/members`, {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  },

  createTask(payload: {
    title: string;
    note?: string;
    assigneeId: string | null;
    createdById: string;
    dueDate?: string;
    isInFocus?: boolean;
    audioBase64?: string;
    audioMimeType?: string;
    audioDurationSec?: number;
  }): Promise<TeamTask> {
    return reqJson(`${BASE}/tasks`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateTask(
    taskId: string,
    patch: Partial<Pick<TeamTask, "title" | "note" | "assigneeId" | "dueDate" | "isDone" | "isInFocus">>
  ): Promise<Partial<TeamTask> & { id: string }> {
    return reqJson(`${BASE}/tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      body: JSON.stringify({
        ...patch,
        dueDate: patch.dueDate === undefined ? undefined : patch.dueDate || null,
      }),
    });
  },

  deleteTask(taskId: string): Promise<{ ok: boolean }> {
    return reqJson(`${BASE}/tasks/${encodeURIComponent(taskId)}`, {
      method: "DELETE",
    });
  },

  reorderTasks(orderedIds: string[]): Promise<{ ok: boolean }> {
    return reqJson(`${BASE}/tasks/reorder`, {
      method: "POST",
      body: JSON.stringify({ orderedIds }),
    });
  },

  addSubtask(taskId: string, title: string): Promise<TeamTaskSubtask> {
    return reqJson(`${BASE}/tasks/${encodeURIComponent(taskId)}/subtasks`, {
      method: "POST",
      body: JSON.stringify({ title }),
    });
  },

  updateSubtask(
    subtaskId: string,
    patch: Partial<Pick<TeamTaskSubtask, "title" | "isDone">>
  ): Promise<TeamTaskSubtask> {
    return reqJson(`${BASE}/subtasks/${encodeURIComponent(subtaskId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  deleteSubtask(subtaskId: string): Promise<{ ok: boolean }> {
    return reqJson(`${BASE}/subtasks/${encodeURIComponent(subtaskId)}`, {
      method: "DELETE",
    });
  },

  addUpdate(
    taskId: string,
    payload: {
      authorId: string;
      text?: string;
      audioBase64?: string;
      audioMimeType?: string;
      audioDurationSec?: number;
    }
  ): Promise<TeamTaskUpdate> {
    return reqJson(`${BASE}/tasks/${encodeURIComponent(taskId)}/updates`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  aiBreakdown(taskId: string): Promise<AiBreakdownSuggestion> {
    return reqJson(`${BASE}/tasks/${encodeURIComponent(taskId)}/ai-breakdown`, {
      method: "POST",
    });
  },

  retranscribeTask(
    taskId: string,
    opts?: { applyDraft?: boolean }
  ): Promise<{ ok: boolean; transcriptStatus: "processing" }> {
    return reqJson(`${BASE}/tasks/${encodeURIComponent(taskId)}/retranscribe`, {
      method: "POST",
      body: JSON.stringify({ applyDraft: opts?.applyDraft !== false }),
    });
  },

  draftTaskFromTranscript(
    taskId: string
  ): Promise<{ title: string; note: string; provider: string }> {
    return reqJson(`${BASE}/tasks/${encodeURIComponent(taskId)}/ai-draft`, {
      method: "POST",
    });
  },

  retranscribeUpdate(
    updateId: string
  ): Promise<{ ok: boolean; transcriptStatus: "processing" }> {
    return reqJson(`${BASE}/updates/${encodeURIComponent(updateId)}/retranscribe`, {
      method: "POST",
    });
  },
};
