import type { Batch, Broadcast, ChatMessage, Mentor, PersonaRole, Student } from "@/types/lms";

export function roleToPersona(role?: string | null): PersonaRole {
  const normalized = String(role || "").toUpperCase();
  if (normalized === "STUDENT") return "student";
  if (normalized === "MENTOR" || normalized === "SUPERVISOR") return "mentor";
  return "admin";
}

export function resolveUserPersona(user?: {
  role?: string | null;
  roles?: string[];
  metadata?: { roles?: string[] };
  isImpersonation?: boolean;
} | null): PersonaRole {
  if (!user) return "student";
  if (user.isImpersonation) return "student";
  const allRoles = [
    user.role,
    ...(Array.isArray(user.roles) ? user.roles : []),
    ...(Array.isArray(user.metadata?.roles) ? user.metadata.roles : []),
  ]
    .filter(Boolean)
    .map((r) => String(r).toUpperCase());

  if (
    allRoles.some((r) =>
      ["ADMIN", "SUPER_ADMIN", "COURSE_MANAGER", "PROGRAM_MANAGER"].includes(r)
    )
  ) {
    return "admin";
  }
  if (
    allRoles.some((r) =>
      ["MENTOR", "SUPERVISOR", "FACULTY_SUPERVISOR", "COLLEGE_COORDINATOR"].includes(r)
    )
  ) {
    return "mentor";
  }
  return "student";
}

export function homePathForPersona(role: PersonaRole): string {
  if (role === "student") return "/student";
  if (role === "mentor") return "/batches";
  return "/";
}

export function mapApiMentor(raw: any): Mentor {
  return {
    id: String(raw.id),
    name: String(raw.name || "Mentor"),
    email: String(raw.email || ""),
    phone: String(raw.phone || ""),
    specialization: String(raw.specialization || "General Mentorship"),
    status: raw.status === "inactive" ? "inactive" : "active",
    studentRating: Number(raw.studentRating ?? 4.8),
    aiRating: Number(raw.aiRating ?? 4.7),
    attendanceRate: Number(raw.attendanceRate ?? 96),
    joinedAt: String(raw.joinedAt || new Date().toISOString()).slice(0, 10),
  };
}

export function mapApiBatch(raw: any): Batch {
  const rawStatus = String(raw.status || "active").toLowerCase();
  const status: Batch["status"] =
    rawStatus === "upcoming" || rawStatus === "completed" ? rawStatus : "active";
  return {
    id: String(raw.id),
    name: String(raw.name || "Untitled Batch"),
    code: String(raw.code || raw.id || "BATCH").toUpperCase(),
    mentorId: raw.mentorId ?? raw.mentor_id ?? null,
    pathway: String(raw.pathway || raw.pathwayName || raw.pathway_name || "General Program"),
    schedule: String(raw.schedule || raw.scheduleText || raw.schedule_text || "TBD"),
    startDate: String(raw.startDate || raw.start_date || new Date().toISOString()).slice(0, 10),
    capacity: Number(raw.capacity ?? 45),
    status,
    attendanceAvg: Number(raw.attendanceAvg ?? raw.attendance_avg ?? 90),
    completionAvg: Number(raw.completionAvg ?? raw.completion_avg ?? 0),
  };
}

export function mapApiStudent(raw: any, fallbackBatchId: string): Student {
  const user = raw.user || raw;
  return {
    id: String(raw.userId || raw.user_id || user.id || raw.id),
    name: String(raw.studentName || user.name || raw.name || "Student"),
    phone: String(raw.studentPhone || user.phone || raw.phone || ""),
    email: String(raw.studentEmail || user.email || raw.email || ""),
    rollNumber: String(
      raw.universityRollNumber || raw.rollNumber || raw.roll_number || user.rollNumber || "—"
    ),
    collegeName: String(
      raw.collegeName || raw.college_name || user.collegeName || user.college || "Unisole Partner College"
    ),
    batchId: String(raw.batchId || raw.batch_id || fallbackBatchId),
    attendanceRate: Number(raw.attendanceRate ?? raw.attendance_rate ?? 0),
    assignmentScoreAvg: Number(raw.assignmentScoreAvg ?? raw.assignment_score_avg ?? 0),
    logbookHours: Number(raw.logbookHours ?? raw.logbook_hours ?? 0),
    telegramVerified: Boolean(raw.telegramVerified ?? raw.telegram_verified ?? false),
    telegramHandle: raw.telegramHandle || raw.telegram_handle || undefined,
  };
}

export function mapApiMessage(raw: any, fallbackBatchId: string, fallbackStudentId: string): ChatMessage {
  return {
    id: String(raw.id || `msg_${Date.now()}`),
    batchId: String(raw.batchId || raw.batch_id || fallbackBatchId),
    studentId: String(raw.studentId || raw.student_user_id || fallbackStudentId),
    senderRole:
      String(raw.senderRole || raw.sender_role || "").toLowerCase() === "student"
        ? "student"
        : "mentor",
    senderName: String(raw.senderName || raw.sender_name || "User"),
    text: String(raw.text || raw.message || ""),
    attachmentLabel: raw.attachmentLabel || raw.attachment_label || undefined,
    sentAt: String(raw.sentAt || raw.created_at || "Just now"),
  };
}

export function mapApiBroadcast(raw: any, fallbackBatchId: string): Broadcast {
  return {
    id: String(raw.id || `bcast_${Date.now()}`),
    batchId: String(raw.batchId || raw.batch_id || fallbackBatchId),
    title: String(raw.title || "Announcement"),
    message: String(raw.message || raw.body || ""),
    channel: raw.channel === "In-App Only" ? "In-App Only" : "In-App + Telegram",
    sentAt: String(raw.sentAt || raw.created_at || new Date().toISOString()).slice(0, 16).replace("T", " "),
    sentBy: String(raw.sentBy || raw.sender_name || "Admin"),
    deliveredCount: Number(raw.deliveredCount ?? raw.delivered_count ?? 0),
  };
}
