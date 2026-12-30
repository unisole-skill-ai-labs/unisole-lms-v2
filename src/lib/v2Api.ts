const API_BASE =
  (import.meta as any).env?.VITE_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:3000";

export const USE_MOCK_DATA =
  String((import.meta as any).env?.VITE_USE_MOCK ?? "true").toLowerCase() !== "false";

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("unisole_token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as any)?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const v2Api = {
  health: () => request<{ status: string; apiVersion: string }>("/api/v2/health"),
  listMentors: () => request<{ mentors: any[] }>("/api/v2/mentors"),
  createMentor: (body: { name: string; email?: string; phone?: string; specialization?: string }) =>
    request<{ mentor: any }>("/api/v2/mentors", { method: "POST", body: JSON.stringify(body) }),
  assignBatchToMentor: (mentorId: string, batchId: string) =>
    request("/api/v2/mentors/" + mentorId + "/assign-batch", {
      method: "POST",
      body: JSON.stringify({ batchId }),
    }),
  transferBatchBetweenMentors: (mentorId: string, batchId: string, targetMentorId: string) =>
    request("/api/v2/mentors/" + mentorId + "/transfer-batch", {
      method: "POST",
      body: JSON.stringify({ batchId, targetMentorId }),
    }),
  listBatches: () => request<{ batches: any[] }>("/api/v2/batches"),
  getBatchStudents: (batchId: string) =>
    request<{ students: any[] }>(`/api/v2/batches/${batchId}/students`),
  getBatchInbox: (batchId: string) =>
    request<{ threads: any[] }>(`/api/v2/batches/${batchId}/inbox`),
  sendBatchMessage: (
    batchId: string,
    studentId: string,
    body: { text: string; attachmentLabel?: string }
  ) =>
    request(`/api/v2/batches/${batchId}/inbox/students/${studentId}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getStudentDashboard: () => request<any>("/api/v2/student/dashboard"),
  impersonateStudent: (targetUserId: string) =>
    request<any>("/api/auth/impersonate", {
      method: "POST",
      body: JSON.stringify({ targetUserId }),
    }),
  stopImpersonation: () => request<any>("/api/auth/impersonate/stop", { method: "POST" }),
};

