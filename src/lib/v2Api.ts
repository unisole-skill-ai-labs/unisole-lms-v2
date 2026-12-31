const isBrowser = typeof window !== "undefined";
const hostname = isBrowser ? window.location.hostname : "";
const isLocalHost = !hostname || hostname === "localhost" || hostname === "127.0.0.1";

export const API_BASE = (
  (import.meta as any).env?.VITE_API_BASE_URL ||
  (hostname.includes("stg")
    ? "https://stg.engine.unisole.org"
    : !isLocalHost
    ? "https://api.unisole.org"
    : "http://localhost:3000")
).replace(/\/+$/, "");

const envUseMock = (import.meta as any).env?.VITE_USE_MOCK;
export const USE_MOCK_DATA =
  envUseMock !== undefined && envUseMock !== ""
    ? String(envUseMock).toLowerCase() !== "false"
    : isLocalHost;

export const TOKEN_STORAGE_KEY = "unisole_token";
export const REFRESH_TOKEN_STORAGE_KEY = "unisole_refresh_token";
export const ADMIN_BACKUP_TOKEN_KEY = "unisole_admin_backup_token";
export const PORTAL_MODE_KEY = "unisole_portal_mode";

export interface AuthUser {
  id: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  role: string;
  roles?: string[];
  metadata?: { roles?: string[]; [key: string]: any };
  isImpersonation?: boolean;
  act?: { sub?: string; role?: string } | null;
}

export interface AuthResponse {
  token?: string;
  accessToken?: string;
  refreshToken?: string;
  user: AuthUser;
  mustChangePassword?: boolean;
}

export interface AuthMethodsResponse {
  passwordLoginEnabled?: boolean;
  otpEnabled?: boolean;
  [key: string]: any;
}

export interface CheckUserResponse {
  exists: boolean;
  user?: Partial<AuthUser> | null;
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
}

export function setStoredRefreshToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) {
    localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

function authHeaders(): Record<string, string> {
  const token = getStoredToken();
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
    const errMsg =
      (data as any)?.error || (data as any)?.message || `Request failed (${res.status})`;
    const err = new Error(errMsg) as Error & { status?: number; code?: string };
    err.status = res.status;
    err.code = (data as any)?.code;
    throw err;
  }
  return data as T;
}

export const v2Api = {
  // Health
  health: () => request<{ status: string; apiVersion: string }>("/api/v2/health"),

  // Auth
  getAuthMethods: () => request<AuthMethodsResponse>("/api/auth/methods"),
  checkUser: (body: { phone: string }) =>
    request<CheckUserResponse>("/api/auth/check-user", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  login: (body: {
    phone: string;
    name?: string;
    collegeName?: string;
    collegeId?: string;
    branch?: string;
  }) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  adminLogin: (body: { username: string; password: string }) =>
    request<AuthResponse>("/api/auth/admin-login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  passwordLogin: (body: { phone: string; password: string }) =>
    request<AuthResponse>("/api/auth/password-login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  changePassword: (body: { currentPassword?: string; newPassword: string }, token?: string) =>
    request<AuthResponse>("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify(body),
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    }),
  sendOtp: (body: { phone: string; channel?: string }) =>
    request<{ success: boolean; message?: string }>("/api/auth/send-otp", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  verifyOtp: (body: {
    phone: string;
    otp: string;
    name?: string;
    collegeName?: string;
    collegeId?: string;
    branch?: string;
  }) =>
    request<AuthResponse>("/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  me: () => request<AuthUser>("/api/auth/me"),

  // Public dropdown options
  getColleges: () => request<any[]>("/api/public/colleges"),
  getBranches: (collegeId?: string) =>
    request<any[]>(
      collegeId
        ? `/api/public/branches?collegeId=${encodeURIComponent(collegeId)}`
        : "/api/public/branches"
    ),

  // Masquerade / Impersonation (backend expects { userId })
  impersonateStudent: (userId: string) =>
    request<{ token: string; accessToken?: string; isImpersonation?: boolean }>(
      "/api/auth/impersonate",
      {
        method: "POST",
        body: JSON.stringify({ userId }),
      }
    ),
  stopImpersonation: () =>
    request<{ success?: boolean }>("/api/auth/impersonate/stop", { method: "POST" }),

  // Mentors (mentorId MUST be users.id)
  listMentors: () => request<{ mentors: any[] }>("/api/v2/mentors"),
  getMentor: (mentorId: string) => request<any>(`/api/v2/mentors/${mentorId}`),
  createMentor: (body: { name: string; email?: string; phone?: string; specialization?: string }) =>
    request<{ mentor: any }>("/api/v2/mentors", { method: "POST", body: JSON.stringify(body) }),
  deleteMentor: (mentorId: string) =>
    request<{ success: boolean }>(`/api/v2/mentors/${mentorId}`, { method: "DELETE" }),
  assignBatchToMentor: (mentorId: string, batchId: string) =>
    request<any>(`/api/v2/mentors/${mentorId}/assign-batch`, {
      method: "POST",
      body: JSON.stringify({ batchId }),
    }),
  unassignBatchFromMentor: (mentorId: string, batchId: string) =>
    request<any>(`/api/v2/mentors/${mentorId}/unassign-batch`, {
      method: "POST",
      body: JSON.stringify({ batchId }),
    }),
  transferBatchBetweenMentors: (mentorId: string, batchId: string, targetMentorId: string) =>
    request<any>(`/api/v2/mentors/${mentorId}/transfer-batch`, {
      method: "POST",
      body: JSON.stringify({ batchId, targetMentorId }),
    }),

  // Batches & Students
  listBatches: () => request<{ batches: any[] }>("/api/v2/batches"),
  createBatch: (body: Record<string, any>) =>
    request<{ batch: any }>("/api/v2/batches", { method: "POST", body: JSON.stringify(body) }),
  updateBatch: (batchId: string, body: Record<string, any>) =>
    request<{ batch: any }>(`/api/v2/batches/${batchId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deleteBatch: (batchId: string) =>
    request<any>(`/api/v2/batches/${batchId}`, { method: "DELETE" }),
  getBatchStudents: (batchId: string) =>
    request<{ students: any[] }>(`/api/v2/batches/${batchId}/students`),
  listInternshipTopics: () =>
    request<{ topics: string[] }>(`/api/v2/batches/topics`),
  listUnassignedStudents: (
    batchId: string,
    filters?: { college?: string; program?: string; field?: string; search?: string }
  ) => {
    const params = new URLSearchParams();
    if (filters?.college) params.set("college", filters.college);
    if (filters?.program) params.set("program", filters.program);
    if (filters?.field) params.set("field", filters.field);
    if (filters?.search) params.set("search", filters.search);
    const qs = params.toString();
    return request<{ students: any[] }>(
      `/api/v2/batches/${batchId}/unassigned-students${qs ? `?${qs}` : ""}`
    );
  },
  assignStudentsToBatch: (batchId: string, userIds: string[]) =>
    request<any>(`/api/v2/batches/${batchId}/students`, {
      method: "POST",
      body: JSON.stringify({ userIds }),
    }),
  removeStudentFromBatch: (batchId: string, studentUserId: string) =>
    request<any>(`/api/v2/batches/${batchId}/students/${studentUserId}`, {
      method: "DELETE",
    }),

  // Inbox & Broadcasts
  getBatchInbox: (batchId: string) =>
    request<{ threads: any[] }>(`/api/v2/batches/${batchId}/inbox`),
  getStudentMessages: (batchId: string, studentId: string) =>
    request<{ messages: any[] }>(`/api/v2/batches/${batchId}/inbox/students/${studentId}`),
  sendBatchMessage: (
    batchId: string,
    studentId: string,
    body: { text: string; attachmentLabel?: string }
  ) =>
    request<any>(`/api/v2/batches/${batchId}/inbox/students/${studentId}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getBatchBroadcasts: (batchId: string) =>
    request<{ broadcasts: any[] }>(`/api/v2/batches/${batchId}/broadcasts`),
  createBatchBroadcast: (batchId: string, body: Record<string, any>) =>
    request<any>(`/api/v2/batches/${batchId}/broadcasts`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getBatchTelegramList: (batchId: string) =>
    request<{ students: any[] }>(`/api/v2/batches/${batchId}/broadcasts/telegram`),

  // Student Portal
  getStudentDashboard: () => request<any>("/api/v2/student/dashboard"),
  getStudentLogbook: () => request<any>("/api/v2/student/logbook"),
  createStudentLogEntry: (body: Record<string, any>) =>
    request<any>("/api/v2/student/logbook", { method: "POST", body: JSON.stringify(body) }),
  rateLecture: (lectureId: string, body: { rating: number; comment?: string }) =>
    request<any>(`/api/v2/student/lectures/${lectureId}/rate`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getStudentChat: () => request<any>("/api/v2/student/chat"),
  sendStudentChat: (body: { batchId: string; text: string; attachmentLabel?: string }) =>
    request<any>("/api/v2/student/chat", { method: "POST", body: JSON.stringify(body) }),
  getStudentAnnouncements: () => request<any>("/api/v2/student/announcements"),
};
