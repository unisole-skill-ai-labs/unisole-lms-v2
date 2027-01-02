import { getDevEnvConfig } from "@/lib/devEnv";
import { configureTelemetry, recordApiCall } from "@/lib/telemetry";
import mockAuth from "@/data/mockAuth.json";

const isBrowser = typeof window !== "undefined";
const hostname = isBrowser ? window.location.hostname : "";
const isLocalHost = !hostname || hostname === "localhost" || hostname === "127.0.0.1";
const devConfig = import.meta.env.DEV ? getDevEnvConfig() : null;

export const API_BASE = (
  devConfig
    ? devConfig.apiBaseUrl
    : (import.meta as any).env?.VITE_API_BASE_URL ||
      (hostname.includes("stg")
        ? "https://stg.engine.unisole.org"
        : !isLocalHost
        ? "https://api.unisole.org"
        : "http://localhost:3000")
).replace(/\/+$/, "");

const envUseMock = (import.meta as any).env?.VITE_USE_MOCK;
export const USE_MOCK_DATA = devConfig
  ? devConfig.useMock
  : envUseMock !== undefined && envUseMock !== ""
  ? String(envUseMock).toLowerCase() !== "false"
  : isLocalHost;

configureTelemetry({ apiBase: API_BASE, useMock: USE_MOCK_DATA });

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

let refreshInFlight: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) return null;
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json().catch(() => ({}));
        const nextToken = data?.token || data?.accessToken || null;
        if (nextToken) setStoredToken(nextToken);
        if (data?.refreshToken) setStoredRefreshToken(data.refreshToken);
        return nextToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

async function request<T>(path: string, init?: RequestInit, allowRetry = true): Promise<T> {
  const startedAt = typeof performance !== "undefined" ? performance.now() : Date.now();
  const method = (init?.method || "GET").toUpperCase();
  const reqBody = typeof init?.body === "string" ? init.body : undefined;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
        ...(init?.headers || {}),
      },
    });
  } catch (netErr: any) {
    const durationMs =
      (typeof performance !== "undefined" ? performance.now() : Date.now()) - startedAt;
    recordApiCall({
      method,
      rawPath: path,
      statusCode: 0,
      durationMs,
      requestBody: reqBody,
      errorMessage: netErr?.message || "Network request failed",
    });
    throw netErr;
  }

  if (
    res.status === 401 &&
    allowRetry &&
    !path.startsWith("/api/auth/login") &&
    !path.startsWith("/api/auth/admin-login") &&
    !path.startsWith("/api/auth/password-login") &&
    !path.startsWith("/api/auth/verify-otp") &&
    !path.startsWith("/api/auth/refresh") &&
    getStoredRefreshToken()
  ) {
    const renewed = await tryRefreshToken();
    if (renewed) {
      return request<T>(path, init, false);
    }
    setStoredToken(null);
    setStoredRefreshToken(null);
  }
  const data = await res.json().catch(() => ({}));
  const durationMs =
    (typeof performance !== "undefined" ? performance.now() : Date.now()) - startedAt;
  recordApiCall({
    method,
    rawPath: path,
    statusCode: res.status,
    durationMs,
    requestBody: reqBody,
    responseBody: data,
    errorMessage: !res.ok
      ? (data as any)?.error || (data as any)?.message || `Request failed (${res.status})`
      : null,
  });
  if (!res.ok) {
    const errMsg =
      (data as any)?.error || (data as any)?.message || `Request failed (${res.status})`;
    const err = new Error(errMsg) as Error & {
      status?: number;
      code?: string;
      __telemetryLogged?: boolean;
    };
    err.status = res.status;
    err.code = (data as any)?.code;
    err.__telemetryLogged = true;
    throw err;
  }
  return data as T;
}

export const v2Api = {
  // Health
  health: () => request<{ status: string; apiVersion: string }>("/api/v2/health"),

  // Admin Overview (single aggregated call — replaces N+1 batch hydration on boot)
  getAdminOverview: () =>
    request<{
      stats: {
        activeMentors: number;
        totalMentors: number;
        activeBatches: number;
        totalBatches: number;
        totalStudents: number;
        telegramVerified: number;
        pendingLogsCount: number;
        pendingSubsCount: number;
      };
      pendingLogs: Array<{
        id: string;
        batchId: string;
        studentId: string;
        studentName?: string;
        title?: string;
        hours: number;
        date: string;
      }>;
      pendingSubmissions: Array<{
        id: string;
        assignmentId: string;
        studentId: string;
        studentName?: string;
        batchId?: string | null;
        submittedAt: string;
      }>;
    }>("/api/v2/admin/overview"),

  // Auth
  getAuthMethods: () =>
    USE_MOCK_DATA
      ? Promise.resolve<AuthMethodsResponse>({ passwordLoginEnabled: false, otpEnabled: true })
      : request<AuthMethodsResponse>("/api/auth/methods"),
  checkUser: (body: { phone: string }) => {
    if (USE_MOCK_DATA) {
      const clean = body.phone.replace(/\D/g, "");
      const found = mockAuth.students.find((s) => s.phone === clean);
      return Promise.resolve<CheckUserResponse>({
        exists: Boolean(found),
        user: found || null,
      });
    }
    return request<CheckUserResponse>("/api/auth/check-user", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  login: (body: {
    phone: string;
    name?: string;
    collegeName?: string;
    collegeId?: string;
    branch?: string;
  }) => {
    if (USE_MOCK_DATA) {
      const clean = body.phone.replace(/\D/g, "");
      const found = mockAuth.students.find((s) => s.phone === clean);
      const user: AuthUser = found
        ? { ...found }
        : {
            id: `stu-mock-${clean}`,
            name: body.name || "Student",
            phone: clean,
            role: "STUDENT",
            roles: ["STUDENT"],
          };
      return Promise.resolve<AuthResponse>({
        token: `mock-token-${user.id}`,
        accessToken: `mock-token-${user.id}`,
        user,
      });
    }
    return request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  adminLogin: (body: { username: string; password: string }) => {
    if (USE_MOCK_DATA) {
      const id = body.username.trim().toLowerCase();
      const found = mockAuth.staff.find(
        (u) =>
          u.username.toLowerCase() === id ||
          u.email.toLowerCase() === id ||
          u.phone === id
      );
      if (!found || found.password !== body.password) {
        return Promise.reject(new Error("Invalid username or password."));
      }
      const { password: _pw, ...user } = found;
      return Promise.resolve<AuthResponse>({
        token: `mock-token-${user.id}`,
        accessToken: `mock-token-${user.id}`,
        user,
      });
    }
    return request<AuthResponse>("/api/auth/admin-login", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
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
    USE_MOCK_DATA
      ? Promise.resolve({ success: true, message: `Mock OTP sent: ${mockAuth.otpCode}` })
      : request<{ success: boolean; message?: string }>("/api/auth/send-otp", {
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
  }) => {
    if (USE_MOCK_DATA) {
      if (body.otp.trim() !== mockAuth.otpCode) {
        return Promise.reject(
          new Error(`Invalid OTP. Local mock OTP is ${mockAuth.otpCode}.`)
        );
      }
      const clean = body.phone.replace(/\D/g, "");
      const found = mockAuth.students.find((s) => s.phone === clean);
      const user: AuthUser = found
        ? { ...found }
        : {
            id: `stu-mock-${clean}`,
            name: body.name || "Student",
            phone: clean,
            role: "STUDENT",
            roles: ["STUDENT"],
          };
      return Promise.resolve<AuthResponse>({
        token: `mock-token-${user.id}`,
        accessToken: `mock-token-${user.id}`,
        user,
      });
    }
    return request<AuthResponse>("/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  exchangeSsoCode: (code: string) =>
    request<AuthResponse>(
      "/api/auth/sso/exchange",
      {
        method: "POST",
        body: JSON.stringify({ code }),
      },
      false
    ),
  me: () => request<AuthUser>("/api/auth/me"),

  // Public dropdown options
  getColleges: () => request<any[]>("/api/public/colleges"),
  getBranches: (collegeId?: string, signal?: AbortSignal) =>
    request<any[]>(
      collegeId
        ? `/api/public/branches?collegeId=${encodeURIComponent(collegeId)}`
        : "/api/public/branches",
      signal ? { signal } : undefined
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
    request<{ success?: boolean }>("/api/auth/impersonate/stop", {
      method: "POST",
      keepalive: true,
    }),

  // Mentors (mentorId MUST be users.id)
  listMentors: () => request<{ mentors: any[] }>("/api/v2/mentors"),
  getMentor: (mentorId: string) =>
    request<{ mentor: any; batches: any[]; ratings: any[] }>(`/api/v2/mentors/${mentorId}`),
  createMentor: (body: {
    name: string;
    email?: string;
    phone?: string;
    specialization?: string;
    generateCredentials?: boolean;
  }) =>
    request<{ mentor: any; credentials?: any }>("/api/v2/mentors", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  generateMentorCredentials: (mentorId: string) =>
    request<{ credentials: any; mentor: any }>(`/api/v2/mentors/${mentorId}/credentials`, {
      method: "POST",
    }),
  updateMentor: (
    mentorId: string,
    body: {
      name?: string;
      email?: string;
      phone?: string;
      specialization?: string;
      status?: "active" | "inactive";
    }
  ) =>
    request<{ mentor: any }>(`/api/v2/mentors/${mentorId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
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
    request<{ topics: string[]; colleges?: string[] }>(`/api/v2/batches/topics`),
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
  createAndAssignStudent: (
    batchId: string,
    body: {
      name: string;
      phone: string;
      email?: string;
      rollNumber?: string;
      collegeName?: string;
    }
  ) =>
    request<{ student: any; reusedExisting?: boolean }>(
      `/api/v2/batches/${batchId}/students/create`,
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),
  removeStudentFromBatch: (batchId: string, studentUserId: string) =>
    request<any>(`/api/v2/batches/${batchId}/students/${studentUserId}`, {
      method: "DELETE",
    }),

  // Batch Operations (Lectures, Transcripts, Materials, Assignments, Submissions, Logbooks)
  getBatchLectures: (batchId: string) =>
    request<{ lectures: any[] }>(`/api/v2/batches/${batchId}/lectures`),
  getSchedule: () =>
    request<{ series: any[]; conflicts: Record<string, any>; source: string }>("/api/v2/schedule"),
  updateScheduleSeries: (
    batchId: string,
    body: {
      days?: number[];
      startTime?: string;
      endTime?: string;
      status?: string;
      previousTimeLabel?: string | null;
      note?: string | null;
      historySummary?: string;
    }
  ) =>
    request<{ series: any[]; conflicts: Record<string, any>; source: string }>(
      `/api/v2/schedule/${batchId}/series`,
      { method: "PATCH", body: JSON.stringify(body) }
    ),
  upsertScheduleException: (
    batchId: string,
    body: {
      date: string;
      dayIndex: number;
      status: "rescheduled" | "cancelled";
      newStartTime?: string;
      newEndTime?: string;
      reason?: string;
    }
  ) =>
    request<{ series: any[]; conflicts: Record<string, any>; source: string }>(
      `/api/v2/schedule/${batchId}/exceptions`,
      { method: "POST", body: JSON.stringify(body) }
    ),
  deleteScheduleException: (batchId: string, exceptionId: string) =>
    request<{ series: any[]; conflicts: Record<string, any>; source: string }>(
      `/api/v2/schedule/${batchId}/exceptions/${exceptionId}`,
      { method: "DELETE" }
    ),
  linkScheduleMeet: (batchId: string) =>
    request<{ series: any[]; conflicts: Record<string, any>; meetMeta: any }>(
      `/api/v2/schedule/${batchId}/link-meet`,
      { method: "POST", body: JSON.stringify({}) }
    ),
  generateLectureMeet: (batchId: string) =>
    request<{ meetMeta: any }>(`/api/v2/batches/${batchId}/lectures/generate-meet`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  createLecture: (
    batchId: string,
    body: {
      title: string;
      classLink?: string;
      videoUrl?: string;
      durationMinutes?: number;
      date?: string;
      time?: string;
      scheduledAt?: string;
      description?: string;
      status?: string;
      autoCreateMeet?: boolean;
      hostEmail?: string;
      meetMeta?: any;
    }
  ) =>
    request<{ lecture: any }>(`/api/v2/batches/${batchId}/lectures`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  triggerLectureBot: (
    batchId: string,
    lectureId: string,
    body?: { staySec?: number; headless?: boolean }
  ) =>
    request<{ triggered: boolean; pid: number | null; meetUrl: string; message: string }>(
      `/api/v2/batches/${batchId}/lectures/${lectureId}/trigger-bot`,
      {
        method: "POST",
        body: JSON.stringify(body || {}),
      }
    ),
  syncLectureMeet: (batchId: string, lectureId: string, body?: { hostEmail?: string }) =>
    request<{ synced: boolean; lecture: any; meetSync: any }>(
      `/api/v2/batches/${batchId}/lectures/${lectureId}/sync-meet`,
      {
        method: "POST",
        body: JSON.stringify(body || {}),
      }
    ),
  updateLecture: (
    batchId: string,
    lectureId: string,
    body: {
      title?: string;
      description?: string | null;
      classLink?: string | null;
      videoUrl?: string | null;
      durationMinutes?: number;
      scheduledAt?: string | null;
    }
  ) =>
    request<{ lecture: any }>(`/api/v2/batches/${batchId}/lectures/${lectureId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  updateLectureVideoUrl: (batchId: string, lectureId: string, videoUrl: string | null) =>
    request<{ lecture: any }>(`/api/v2/batches/${batchId}/lectures/${lectureId}`, {
      method: "PATCH",
      body: JSON.stringify({ videoUrl }),
    }),
  deleteLecture: (batchId: string, lectureId: string) =>
    request<{ success: boolean }>(`/api/v2/batches/${batchId}/lectures/${lectureId}`, {
      method: "DELETE",
    }),
  getLectureTranscript: (batchId: string, lectureId: string) =>
    request<{ transcript: any }>(`/api/v2/batches/${batchId}/lectures/${lectureId}/transcript`),
  uploadTranscript: (
    batchId: string,
    lectureId: string,
    body: { text: string; language?: string }
  ) =>
    request<{ transcript: any }>(
      `/api/v2/batches/${batchId}/lectures/${lectureId}/transcript`,
      { method: "POST", body: JSON.stringify(body) }
    ),
  deleteTranscript: (batchId: string, lectureId: string) =>
    request<{ success: boolean }>(
      `/api/v2/batches/${batchId}/lectures/${lectureId}/transcript`,
      { method: "DELETE" }
    ),
  uploadTranscriptFile: async (
    batchId: string,
    lectureId: string,
    file: File,
    language = "en"
  ): Promise<{ transcript: any }> => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("language", language);
    const token = getStoredToken();
    const res = await fetch(
      `${API_BASE}/api/v2/batches/${batchId}/lectures/${lectureId}/transcript/upload`,
      {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || data?.error || `Upload failed (${res.status})`);
    return data;
  },
  getBatchMaterials: (batchId: string) =>
    request<{ materials: any[] }>(`/api/v2/batches/${batchId}/materials`),
  createMaterial: (
    batchId: string,
    body: { title: string; type?: string; url?: string; content?: string; description?: string }
  ) =>
    request<{ material: any }>(`/api/v2/batches/${batchId}/materials`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  uploadMaterialFile: async (
    batchId: string,
    file: File,
    meta: { title?: string; type?: string; content?: string }
  ): Promise<{ material: any }> => {
    const fd = new FormData();
    fd.append("file", file);
    if (meta.title) fd.append("title", meta.title);
    if (meta.type) fd.append("type", meta.type);
    if (meta.content) fd.append("content", meta.content);
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/v2/batches/${batchId}/materials/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || data?.error || `Upload failed (${res.status})`);
    return data;
  },
  openAuthorizedFile: async (url: string, fallbackName = "material"): Promise<void> => {
    const fullUrl = url.startsWith("http") ? url : `${API_BASE}${url}`;
    const token = getStoredToken();
    const res = await fetch(fullUrl, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.message || errData?.error || `Download failed (${res.status})`);
    }
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const opened = window.open(objUrl, "_blank", "noopener,noreferrer");
    if (!opened) {
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = fallbackName;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
    setTimeout(() => URL.revokeObjectURL(objUrl), 60_000);
  },
  deleteMaterial: (batchId: string, materialId: string) =>
    request<{ success: boolean }>(`/api/v2/batches/${batchId}/materials/${materialId}`, {
      method: "DELETE",
    }),
  getBatchAssignments: (batchId: string) =>
    request<{ assignments: any[] }>(`/api/v2/batches/${batchId}/assignments`),
  createAssignment: (
    batchId: string,
    body: {
      title: string;
      description?: string;
      dueDate?: string;
      maxMarks?: number;
      attachmentUrl?: string;
    }
  ) =>
    request<{ assignment: any }>(`/api/v2/batches/${batchId}/assignments`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getBatchSubmissions: (batchId: string) =>
    request<{ submissions: any[] }>(`/api/v2/batches/${batchId}/submissions`),
  getAssignmentSubmissions: (batchId: string, assignmentId: string) =>
    request<{ submissions: any[] }>(
      `/api/v2/batches/${batchId}/assignments/${assignmentId}/submissions`
    ),
  reviewSubmission: (
    batchId: string,
    submissionId: string,
    body: { reviewStatus: string; adminComment?: string; marks?: number | null }
  ) =>
    request<{ submission: any }>(
      `/api/v2/batches/${batchId}/submissions/${submissionId}/review`,
      { method: "PATCH", body: JSON.stringify(body) }
    ),
  getBatchLogbooks: (batchId: string, studentId?: string) => {
    const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : "";
    return request<{ entries: any[] }>(`/api/v2/batches/${batchId}/logbooks${qs}`);
  },
  verifyLogbookEntry: (
    batchId: string,
    entryId: string,
    body: { status: "VERIFIED" | "NEEDS_REVISION"; reviewerNote?: string }
  ) =>
    request<{ entry: any }>(`/api/v2/batches/${batchId}/logbooks/${entryId}/verify`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  // Batch Group Chat
  getBatchGroupChat: (batchId: string) =>
    request<{
      batchId: string;
      memberCount: number;
      readOnly: boolean;
      messages: any[];
    }>(`/api/v2/batches/${batchId}/group-chat`),
  sendBatchGroupChat: (batchId: string, body: { text: string; attachmentLabel?: string }) =>
    request<{ message: any }>(`/api/v2/batches/${batchId}/group-chat`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteBatchGroupChat: (batchId: string, messageId: string) =>
    request<{ success: boolean; deleted: boolean; id: string }>(
      `/api/v2/batches/${batchId}/group-chat/${messageId}`,
      { method: "DELETE" }
    ),

  // Student Portal Group Chat
  getStudentGroupChat: () =>
    request<{
      batchId: string | null;
      memberCount: number;
      messages: any[];
    }>("/api/v2/student/group-chat"),
  sendStudentGroupChat: (body: { text: string; attachmentLabel?: string }) =>
    request<{ message: any }>("/api/v2/student/group-chat", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteStudentGroupChat: (messageId: string) =>
    request<{ success: boolean; deleted: boolean; id: string }>(
      `/api/v2/student/group-chat/${messageId}`,
      { method: "DELETE" }
    ),

  // Inbox & Broadcasts
  getBatchInbox: (batchId: string) =>
    request<{ threads: any[] }>(`/api/v2/batches/${batchId}/inbox`),
  getBatchMessages: (batchId: string) =>
    request<{ messages: any[] }>(`/api/v2/batches/${batchId}/inbox/messages`),
  getStudentMessages: (batchId: string, studentId: string) =>
    request<{ messages: any[] }>(`/api/v2/batches/${batchId}/inbox/students/${studentId}`),
  getStudentTelegramMessages: (batchId: string, studentId: string) =>
    request<{
      studentId: string;
      batchId: string;
      telegramVerified: boolean;
      telegramHandle: string | null;
      readOnly: boolean;
      messages: any[];
    }>(`/api/v2/batches/${batchId}/inbox/students/${studentId}/telegram`),
  sendBatchMessage: (
    batchId: string,
    studentId: string,
    body: { text: string; attachmentLabel?: string; channel?: "MENTOR" | "ADMIN" }
  ) =>
    request<any>(`/api/v2/batches/${batchId}/inbox/students/${studentId}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  markBatchThreadRead: (batchId: string, studentId: string, channel?: "MENTOR" | "ADMIN") =>
    request<{ success: boolean; updatedCount: number }>(
      `/api/v2/batches/${batchId}/inbox/students/${studentId}/read`,
      {
        method: "POST",
        body: JSON.stringify(channel ? { channel } : {}),
      }
    ),
  getBatchBroadcasts: (batchId: string) =>
    request<{ broadcasts: any[] }>(`/api/v2/batches/${batchId}/broadcasts`),
  createBatchBroadcast: (batchId: string, body: Record<string, any>) =>
    request<{ broadcast: any; telegramDelivery?: any }>(`/api/v2/batches/${batchId}/broadcasts`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getBatchTelegramList: (batchId: string) =>
    request<{ students: any[] }>(`/api/v2/batches/${batchId}/broadcasts/telegram`),

  // Student Portal
  getStudentDashboard: () => request<any>("/api/v2/student/dashboard"),
  getStudentLectures: () => request<{ lectures: any[] }>("/api/v2/student/lectures"),
  getStudentLectureTranscript: (lectureId: string) =>
    request<{ transcript: any }>(`/api/v2/student/lectures/${lectureId}/transcript`),
  getStudentMaterials: () => request<{ materials: any[] }>("/api/v2/student/materials"),
  getStudentAssignments: () =>
    request<{ assignments: any[]; submissions: any[] }>("/api/v2/student/assignments"),
  getStudentLogbook: () => request<{ entries: any[]; summary?: any }>("/api/v2/student/logbook"),
  createStudentLogEntry: (body: Record<string, any>) =>
    request<any>("/api/v2/student/logbook", { method: "POST", body: JSON.stringify(body) }),
  rateLecture: (
    lectureId: string,
    body: { mentorUserId: string; batchId?: string; rating: number; feedback?: string }
  ) =>
    request<any>(`/api/v2/student/lectures/${lectureId}/rate`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getStudentChat: () => request<{ messages: any[] }>("/api/v2/student/chat"),
  sendStudentChat: (body: {
    batchId: string;
    text: string;
    attachmentLabel?: string;
    channel?: "MENTOR" | "ADMIN";
  }) =>
    request<any>("/api/v2/student/chat", { method: "POST", body: JSON.stringify(body) }),
  markStudentChatRead: (batchId?: string) =>
    request<{ success: boolean; updatedCount: number }>("/api/v2/student/chat/read", {
      method: "POST",
      body: JSON.stringify(batchId ? { batchId } : {}),
    }),
  getStudentAnnouncements: () =>
    request<{ announcements: any[] }>("/api/v2/student/announcements"),
  markStudentAnnouncementRead: (noticeId: string) =>
    request<{ success: boolean }>(`/api/v2/student/announcements/${noticeId}/read`, {
      method: "POST",
    }),

  // Telegram Bot module
  getTelegramMe: () =>
    request<{
      id: string;
      name: string;
      phone: string;
      telegramLinked: boolean;
      telegramUsername: string | null;
      botUsername: string;
    }>("/api/telegram-bot/me"),
  createTelegramDeepLink: () =>
    request<{
      ok: boolean;
      botUsername: string;
      token: string;
      expiresAt: string;
      telegramUrl: string;
    }>("/api/telegram-bot/me/deep-link", {
      method: "POST",
    }),
  getTelegramBatchStats: () =>
    request<{ stats: Record<string, { total: number; linked: number }>; botUsername: string }>(
      "/api/telegram-bot/batches/stats"
    ),

  // Admin Central Messaging System (/api/v2/admin/telegram)
  getAdminTelegramThreads: (params?: {
    q?: string;
    batchId?: string;
    linkStatus?: "all" | "linked" | "unlinked";
    tab?: "all" | "unread" | "failed";
  }) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set("q", params.q);
    if (params?.batchId && params.batchId !== "all") sp.set("batchId", params.batchId);
    if (params?.linkStatus && params.linkStatus !== "all") sp.set("linkStatus", params.linkStatus);
    if (params?.tab && params.tab !== "all") sp.set("tab", params.tab);
    const qs = sp.toString();
    return request<{
      schemaVersion: string;
      botUsername: string;
      lastSyncedAt: string;
      stats: { total: number; linked: number; unlinked: number; failed: number };
      threads: any[];
    }>(`/api/v2/admin/telegram/threads${qs ? `?${qs}` : ""}`);
  },
  manualVerifyStudentTelegram: (
    studentId: string,
    body: {
      telegramUserId: string;
      telegramPhone?: string | null;
      telegramHandle?: string | null;
      reason?: string;
      notes?: string | null;
    }
  ) =>
    request<{
      ok: boolean;
      studentId: string;
      telegramVerified: boolean;
      telegramUserId: string;
      telegramChatId: string;
      telegramHandle: string | null;
      verification: any;
      message: any;
    }>(`/api/v2/admin/telegram/students/${encodeURIComponent(studentId)}/verify`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  sendAdminTelegramMessage: (
    studentId: string,
    body: { text: string; batchId?: string }
  ) =>
    request<{ message: any }>(
      `/api/v2/admin/telegram/students/${encodeURIComponent(studentId)}/messages`,
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),
  retryAdminTelegramMessage: (messageId: string) =>
    request<{ ok: boolean; message: any }>(
      `/api/v2/admin/telegram/messages/${encodeURIComponent(messageId)}/retry`,
      {
        method: "POST",
      }
    ),
  markAdminTelegramThreadRead: (studentId: string) =>
    request<{ ok: boolean; updatedCount: number }>(
      `/api/v2/admin/telegram/students/${encodeURIComponent(studentId)}/read`,
      {
        method: "POST",
      }
    ),
  sendAdminTelegramLinkAsMentor: (studentId: string) =>
    request<{ ok: boolean; telegramUrl: string; expiresAt: string; message: any }>(
      `/api/v2/admin/telegram/students/${encodeURIComponent(studentId)}/send-link`,
      {
        method: "POST",
      }
    ),
  sendMentorTelegramLink: (batchId: string, studentId: string) =>
    request<{ ok: boolean; telegramUrl: string; expiresAt: string; message: any }>(
      `/api/v2/batches/${encodeURIComponent(batchId)}/inbox/students/${encodeURIComponent(studentId)}/send-telegram-link`,
      {
        method: "POST",
      }
    ),
  addTestLearnerToBatch: (
    batchId: string,
    body: { name?: string; phone: string; email?: string | null }
  ) =>
    request<{
      ok: boolean;
      isReused: boolean;
      student: {
        id: string;
        name: string;
        phone: string;
        email: string;
        rollNumber: string;
        collegeName: string;
        batchId: string;
        isTestLearner: boolean;
      };
      loginHint: string;
    }>(`/api/v2/batches/${encodeURIComponent(batchId)}/test-learner`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteAdminMentorMessage: (messageId: string) =>
    request<{ ok: boolean; deletedId: string }>(
      `/api/v2/admin/telegram/messages/${encodeURIComponent(messageId)}`,
      {
        method: "DELETE",
      }
    ),
  getAdminAnalyticsOverview: (params?: { days?: number; role?: string; batchId?: string }) => {
    const qs = new URLSearchParams();
    if (params?.days) qs.set("days", String(params.days));
    if (params?.role) qs.set("role", params.role);
    if (params?.batchId) qs.set("batchId", params.batchId);
    return request<AnalyticsOverviewResponse>(`/api/v2/analytics/admin/overview?${qs.toString()}`);
  },
  getAdminAnalyticsUsers: (params?: {
    days?: number;
    role?: string;
    batchId?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.days) qs.set("days", String(params.days));
    if (params?.role) qs.set("role", params.role);
    if (params?.batchId) qs.set("batchId", params.batchId);
    if (params?.q) qs.set("q", params.q);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.offset) qs.set("offset", String(params.offset));
    return request<{ users: AnalyticsUserRow[]; limit: number; offset: number }>(
      `/api/v2/analytics/admin/users?${qs.toString()}`
    );
  },
  getAdminAnalyticsUserTimeline: (userId: string, params?: { days?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.days) qs.set("days", String(params.days));
    if (params?.limit) qs.set("limit", String(params.limit));
    return request<AnalyticsUserTimelineResponse>(
      `/api/v2/analytics/admin/users/${encodeURIComponent(userId)}/timeline?${qs.toString()}`
    );
  },
  triggerAdminAnalyticsRollup: (date?: string) =>
    request<{ ok: boolean; today: any; yesterday: any }>(`/api/v2/analytics/admin/rollup`, {
      method: "POST",
      body: JSON.stringify(date ? { date } : {}),
    }),

  // Observability / Rollbar-style Telemetry APIs
  getTelemetryOverview: (params?: { days?: number; userId?: string }) => {
    const qs = new URLSearchParams();
    if (params?.days) qs.set("days", String(params.days));
    if (params?.userId) qs.set("userId", params.userId);
    return request<TelemetryOverviewResponse>(
      `/api/v2/analytics/admin/telemetry/overview?${qs.toString()}`
    );
  },
  getTelemetryApiLogs: (params?: {
    days?: number;
    userId?: string;
    sessionId?: string;
    method?: string;
    statusGroup?: string;
    endpoint?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.days) qs.set("days", String(params.days));
    if (params?.userId) qs.set("userId", params.userId);
    if (params?.sessionId) qs.set("sessionId", params.sessionId);
    if (params?.method) qs.set("method", params.method);
    if (params?.statusGroup) qs.set("statusGroup", params.statusGroup);
    if (params?.endpoint) qs.set("endpoint", params.endpoint);
    if (params?.search) qs.set("search", params.search);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.offset) qs.set("offset", String(params.offset));
    return request<{
      logs: TelemetryApiLogRow[];
      total: number;
      limit: number;
      offset: number;
    }>(`/api/v2/analytics/admin/telemetry/api-logs?${qs.toString()}`);
  },
  getTelemetryErrors: (params?: {
    days?: number;
    userId?: string;
    sessionId?: string;
    source?: string;
    status?: string;
    grouped?: boolean;
    search?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.days) qs.set("days", String(params.days));
    if (params?.userId) qs.set("userId", params.userId);
    if (params?.sessionId) qs.set("sessionId", params.sessionId);
    if (params?.source) qs.set("source", params.source);
    if (params?.status) qs.set("status", params.status);
    if (params?.grouped !== undefined) qs.set("grouped", String(params.grouped));
    if (params?.search) qs.set("search", params.search);
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.offset) qs.set("offset", String(params.offset));
    return request<{
      grouped: boolean;
      errors: TelemetryErrorRow[];
      limit: number;
      offset: number;
    }>(`/api/v2/analytics/admin/telemetry/errors?${qs.toString()}`);
  },
  updateTelemetryErrorStatus: (payload: {
    id?: string;
    fingerprint?: string;
    status: "unresolved" | "resolved" | "ignored";
  }) =>
    request<{ ok: boolean; updated: number }>(
      `/api/v2/analytics/admin/telemetry/errors/status`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    ),
  getTelemetryUsers: (params?: { days?: number; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.days) qs.set("days", String(params.days));
    if (params?.q) qs.set("q", params.q);
    return request<{ users: TelemetryUserSummary[] }>(
      `/api/v2/analytics/admin/telemetry/users?${qs.toString()}`
    );
  },
  getTelemetryActivity: (params?: {
    userId?: string;
    sessionId?: string;
    days?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.userId) qs.set("userId", params.userId);
    if (params?.sessionId) qs.set("sessionId", params.sessionId);
    if (params?.days) qs.set("days", String(params.days));
    if (params?.limit) qs.set("limit", String(params.limit));
    return request<TelemetryActivityResponse>(
      `/api/v2/analytics/admin/telemetry/activity?${qs.toString()}`
    );
  },
};

export interface TelemetryOverviewResponse {
  rangeDays: number;
  retentionDays: number;
  kpis: {
    totalApiCalls: number;
    errorApiCalls: number;
    errorRatePct: number;
    avgLatencyMs: number;
    p95LatencyMs: number;
    totalErrors: number;
    uniqueErrorGroups: number;
    unresolvedErrorGroups: number;
    errorScreens: number;
    affectedUsers: number;
  };
  statusDistribution: Array<{ bucket: string; count: number }>;
  topFailingEndpoints: Array<{
    method: string;
    endpoint: string;
    totalCalls: number;
    errorCalls: number;
    avgLatencyMs: number;
    lastStatusCode: number;
    lastSeenAt: string;
  }>;
  slowestEndpoints: Array<{
    method: string;
    endpoint: string;
    totalCalls: number;
    avgLatencyMs: number;
    p95LatencyMs: number;
  }>;
  errorsBySource: Array<{ source: string; count: number }>;
  fetchedAt?: string;
}

export interface TelemetryApiLogRow {
  id: string;
  sessionId: string | null;
  userId: string | null;
  userName: string;
  userEmail: string;
  userRole: string;
  isImpersonation?: boolean;
  batchId: string | null;
  method: string;
  endpoint: string;
  queryParams: string | null;
  routePath: string | null;
  statusCode: number;
  durationMs: number;
  isError: boolean;
  errorMessage: string | null;
  requestBody: unknown;
  responseBody: unknown;
  occurredAt: string;
}

export interface TelemetryErrorRow {
  id: string;
  fingerprint: string;
  sessionId: string | null;
  userId: string | null;
  userName: string;
  userEmail: string;
  userRole: string;
  source: string;
  severity: string;
  errorName: string;
  message: string;
  stack: string | null;
  componentStack: string | null;
  routePath: string | null;
  browser: string | null;
  os: string | null;
  deviceType: string | null;
  screenSize: string | null;
  metadata: Record<string, unknown>;
  status: "unresolved" | "resolved" | "ignored";
  occurredAt: string;
  occurrenceCount: number;
  affectedUsers: number;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface TelemetryUserSummary {
  userId: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  lastSeenAt: string;
  apiCallCount: number;
  errorCount: number;
}

export interface TelemetryActivityItem {
  id: string;
  kind: "page_view" | "click" | "event" | "api_call" | "error";
  occurredAt: string;
  sessionId: string | null;
  userId: string | null;
  userName: string;
  userRole: string;
  routePath: string | null;
  summary: string;
  detail: Record<string, unknown>;
}

export interface TelemetryActivityResponse {
  user: { id: string; name: string; email: string; phone: string; role: string } | null;
  sessions: Array<{
    id: string;
    deviceType: string | null;
    os: string | null;
    browser: string | null;
    screenSize: string | null;
    ip: string | null;
    entryPath: string | null;
    exitPath: string | null;
    eventCount: number;
    startedAt: string;
    lastSeenAt: string;
  }>;
  items: TelemetryActivityItem[];
  counts: {
    pageViews: number;
    clicks: number;
    apiCalls: number;
    errors: number;
  };
}

export interface AnalyticsOverviewResponse {
  rangeDays: number;
  role: string;
  batchId: string | null;
  retentionDays: number;
  lastRollupAt?: string | null;
  fetchedAt?: string;
  kpis: {
    activeUsers: number;
    activeStudents: number;
    activeMentors: number;
    totalLogins: number;
    totalSessions: number;
    totalPageViews: number;
    totalClicks: number;
    totalActivities: number;
    totalEvents: number;
    avgEventsPerActiveUser: number;
    avgSessionDurationSec?: number;
    totalEngagementMinutes?: number;
    dau?: number;
    wau?: number;
    mau?: number;
    stickinessPct?: number;
  };
  funnel?: Array<{
    key: string;
    label: string;
    users: number;
  }>;
  durationBuckets?: Array<{
    label: string;
    sessions: number;
  }>;
  hourlyActivity?: Array<{
    hour: number;
    events: number;
    users: number;
  }>;
  topPages?: Array<{
    path: string;
    views: number;
    users: number;
  }>;
  dailySeries: Array<{
    date: string;
    activeUsers: number;
    logins: number;
    pageViews: number;
    clicks: number;
    activities: number;
  }>;
  topEvents: Array<{
    eventName: string;
    eventCategory: string;
    totalCount: number;
    uniqueUsers: number;
  }>;
  devices: {
    byType: Array<{ name: string; sessions: number; users: number }>;
    byOs: Array<{ name: string; sessions: number }>;
    byBrowser: Array<{ name: string; sessions: number }>;
  };
  batches: Array<{ id: string; name: string }>;
}

export interface AnalyticsUserRow {
  userId: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  sessionCount: number;
  loginCount: number;
  pageViewCount: number;
  clickCount: number;
  activityCount: number;
  apiCallCount?: number;
  apiErrorCount?: number;
  errorCount?: number;
  lastSeenAt: string | null;
  lastDeviceType: string | null;
  lastOs: string | null;
  lastBrowser: string | null;
  lastScreenSize: string | null;
  lastIp: string | null;
}

export interface AnalyticsUserTimelineResponse {
  user: { id: string; name: string; email: string; phone: string; role: string } | null;
  sessions: Array<{
    id: string;
    deviceType: string | null;
    os: string | null;
    browser: string | null;
    screenSize: string | null;
    language: string | null;
    timezone: string | null;
    ip: string | null;
    entryPath: string | null;
    exitPath: string | null;
    eventCount: number;
    isImpersonation: boolean;
    actorUserId: string | null;
    startedAt: string;
    lastSeenAt: string;
  }>;
  events: Array<{
    id: string;
    sessionId: string;
    batchId: string | null;
    eventName: string;
    eventCategory: string;
    routePath: string | null;
    targetLabel: string | null;
    entityType: string | null;
    entityId: string | null;
    metadata: Record<string, unknown>;
    isImpersonation: boolean;
    actorUserId: string | null;
    occurredAt: string;
  }>;
}
