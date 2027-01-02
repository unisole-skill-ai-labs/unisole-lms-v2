import type {
  Assignment,
  AssignmentSubmission,
  Batch,
  Broadcast,
  ChatMessage,
  DailyLogEntry,
  Lecture,
  Mentor,
  PersonaRole,
  Student,
  StudyMaterial,
} from "@/types/lms";

export function formatTimestamp(raw?: string | null): string {
  if (!raw) return "—";
  const str = String(raw).trim();
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str;
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const timePart = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (sameDay) return `Today, ${timePart}`;
  const datePart = d.toLocaleDateString([], { month: "short", day: "numeric" });
  return `${datePart}, ${timePart}`;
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

export function isSupervisorUser(user?: {
  role?: string | null;
  roles?: string[];
  metadata?: { roles?: string[] };
} | null): boolean {
  if (!user) return false;
  const allRoles = [
    user.role,
    ...(Array.isArray(user.roles) ? user.roles : []),
    ...(Array.isArray(user.metadata?.roles) ? user.metadata.roles : []),
  ]
    .filter(Boolean)
    .map((r) => String(r).toUpperCase());
  return allRoles.some((r) => ["SUPERVISOR", "FACULTY_SUPERVISOR", "COLLEGE_COORDINATOR"].includes(r));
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
    username: raw.username ? String(raw.username) : null,
    hasLogin: Boolean(raw.hasLogin),
    mustChangePassword: Boolean(raw.mustChangePassword),
    specialization: String(raw.specialization || "General Mentorship"),
    status: raw.status === "inactive" ? "inactive" : "active",
    studentRating:
      raw.studentRating === null || raw.studentRating === undefined
        ? null
        : Number(raw.studentRating),
    ratingCount: Number(raw.ratingCount ?? 0),
    aiRating:
      raw.aiRating === null || raw.aiRating === undefined ? null : Number(raw.aiRating),
    attendanceRate:
      raw.attendanceRate === null || raw.attendanceRate === undefined
        ? null
        : Number(raw.attendanceRate),
    joinedAt: String(raw.joinedAt || new Date().toISOString()).slice(0, 10),
  };
}

export function mapApiBatch(raw: any): Batch {
  const rawStatus = String(raw.status || "active").toLowerCase();
  const status: Batch["status"] =
    rawStatus === "upcoming" || rawStatus === "completed" ? rawStatus : "active";
  const rawMentorId = raw.mentorId ?? raw.mentor_id ?? raw.mentorUserId ?? raw.mentor_user_id ?? null;
  const rawMentorName = raw.mentorName ?? raw.mentor_name ?? null;
  return {
    id: String(raw.id),
    name: String(raw.name || "Untitled Batch"),
    code: String(raw.code || raw.id || "BATCH").toUpperCase(),
    pathwayId: raw.pathwayId ?? raw.pathway_id ?? null,
    mentorId: rawMentorId ? String(rawMentorId) : null,
    mentorName: rawMentorName && rawMentorName !== "Unassigned" ? String(rawMentorName) : null,
    supervisorId: raw.supervisorId ?? raw.supervisor_id ?? null,
    supervisorName: raw.supervisorName ?? raw.supervisor_name ?? null,
    collegeName: raw.collegeName ?? raw.college_name ?? null,
    pathway: String(
      raw.pathway || raw.pathwayTitle || raw.pathwayName || raw.pathway_name || "General Program"
    ),
    schedule: String(raw.schedule || raw.scheduleText || raw.schedule_text || "Schedule TBD"),
    startDate: String(raw.startDate || raw.start_date || raw.createdAt || new Date().toISOString()).slice(0, 10),
    capacity: Number(raw.capacity ?? 45),
    status,
    attendanceAvg:
      raw.attendanceAvg !== undefined && raw.attendanceAvg !== null
        ? Number(raw.attendanceAvg)
        : raw.attendance_avg !== undefined && raw.attendance_avg !== null
        ? Number(raw.attendance_avg)
        : null,
    completionAvg:
      raw.completionAvg !== undefined && raw.completionAvg !== null
        ? Number(raw.completionAvg)
        : raw.completion_avg !== undefined && raw.completion_avg !== null
        ? Number(raw.completion_avg)
        : null,
    studentCount:
      raw.studentCount !== undefined && raw.studentCount !== null ? Number(raw.studentCount) : undefined,
    pendingLogs:
      raw.pendingLogs !== undefined && raw.pendingLogs !== null ? Number(raw.pendingLogs) : undefined,
    pendingSubmissions:
      raw.pendingSubmissions !== undefined && raw.pendingSubmissions !== null ? Number(raw.pendingSubmissions) : undefined,
    unreadMessages:
      raw.unreadMessages !== undefined && raw.unreadMessages !== null ? Number(raw.unreadMessages) : undefined,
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
      raw.collegeName || raw.college_name || user.collegeName || user.college || "—"
    ),
    batchId: String(raw.batchId || raw.batch_id || fallbackBatchId),
    attendanceRate:
      raw.attendanceRate !== undefined && raw.attendanceRate !== null
        ? Number(raw.attendanceRate)
        : raw.attendance_rate !== undefined && raw.attendance_rate !== null
        ? Number(raw.attendance_rate)
        : null,
    assignmentScoreAvg:
      raw.assignmentScoreAvg !== undefined && raw.assignmentScoreAvg !== null
        ? Number(raw.assignmentScoreAvg)
        : raw.assignment_score_avg !== undefined && raw.assignment_score_avg !== null
        ? Number(raw.assignment_score_avg)
        : null,
    logbookHours: Number(raw.logbookHours ?? raw.logbook_hours ?? 0),
    telegramVerified: Boolean(raw.telegramVerified ?? raw.telegram_verified ?? false),
    telegramHandle: raw.telegramHandle || raw.telegram_handle || undefined,
    isTestLearner: Boolean(raw.isTestLearner ?? raw.metadata?.isTestLearner ?? false),
  };
}

export function mapApiLecture(raw: any, batchId: string): Lecture {
  const durationMins =
    raw.durationMinutes !== undefined && raw.durationMinutes !== null
      ? Number(raw.durationMinutes)
      : raw.durationSeconds
      ? Math.round(Number(raw.durationSeconds) / 60)
      : 0;
  const rawDateStr = String(raw.scheduledAt || raw.createdAt || new Date().toISOString());
  const d = new Date(rawDateStr);
  const rawVideoUrl = raw.videoUrl ? String(raw.videoUrl) : undefined;
  const rawClassLink = raw.classLink || raw.meetingLink ? String(raw.classLink || raw.meetingLink) : undefined;
  const isDraft = String(raw.status || "PUBLISHED").toUpperCase() === "DRAFT";
  const startMs = d.getTime();
  const endMs = !Number.isNaN(startMs) ? startMs + Math.max(durationMins, 0) * 60_000 : NaN;
  const hasEnded = !Number.isNaN(endMs) && endMs <= Date.now();
  const isMeetSynced = Boolean(
    raw.meetMeta?.conferenceRecordId || Number(raw.meetMeta?.conferenceCount || 0) > 0
  );
  const isCompleted =
    !isDraft &&
    (Boolean(rawVideoUrl) || Boolean(raw.hasTranscript) || isMeetSynced || hasEnded);
  const localDate = Number.isNaN(startMs)
    ? rawDateStr.slice(0, 10)
    : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
  return {
    id: String(raw.id),
    batchId,
    title: String(raw.title || "Untitled Lecture"),
    description: raw.description ? String(raw.description) : undefined,
    classLink: rawClassLink,
    videoUrl: rawVideoUrl,
    date: localDate,
    time: Number.isNaN(startMs)
      ? "—"
      : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    durationMins,
    status: isCompleted ? "completed" : "scheduled",
    hasTranscript: Boolean(raw.hasTranscript),
    transcriptSummary: raw.transcriptSummary ? String(raw.transcriptSummary) : undefined,
    attendanceCount:
      raw.attendanceCount !== undefined && raw.attendanceCount !== null
        ? Number(raw.attendanceCount)
        : null,
    meetMeta: raw.meetMeta || null,
  };
}

export function mapApiMaterial(raw: any, batchId: string): StudyMaterial {
  const resources = Array.isArray(raw.resources) ? raw.resources : [];
  const firstType = String(resources[0]?.type || "").toUpperCase();
  const type: StudyMaterial["type"] =
    firstType === "PDF"
      ? "PDF"
      : firstType === "SLIDES"
      ? "Slides"
      : firstType === "CODE"
      ? "Code"
      : firstType === "VIDEO"
      ? "Video"
      : "Document";
  return {
    id: String(raw.id),
    batchId,
    title: String(raw.title || "Study Resource"),
    description: raw.description ? String(raw.description) : undefined,
    content: raw.content ? String(raw.content) : undefined,
    resources,
    type,
    uploadedBy: "Curriculum Team",
    uploadedAt: String(raw.createdAt || "").slice(0, 10) || "—",
    sizeLabel: resources.length > 0 ? `${resources.length} file${resources.length === 1 ? "" : "s"}` : "Notes",
  };
}

export function mapApiAssignment(raw: any, batchId: string): Assignment {
  const maxMarks = Number(raw.maxMarks ?? raw.assignmentAttachment?.maxMarks ?? 100);
  return {
    id: String(raw.id),
    batchId,
    title: String(raw.title || "Assignment"),
    dueDate: raw.deadlineAt ? String(raw.deadlineAt).slice(0, 10) : "Open",
    maxMarks: Number.isFinite(maxMarks) && maxMarks > 0 ? maxMarks : 100,
    description: String(raw.description || "Complete the assigned task and submit your work."),
    status: "published",
    submissionCount:
      raw.submissionCount !== undefined ? Number(raw.submissionCount) : undefined,
  };
}

export function mapApiSubmission(raw: any): AssignmentSubmission {
  const rawStatus = String(raw.reviewStatus || "NOT_REVIEWED").toUpperCase();
  const status: AssignmentSubmission["status"] =
    rawStatus === "APPROVED"
      ? "approved"
      : rawStatus === "REVISION_REQUESTED" || rawStatus === "REJECTED"
      ? "revision_requested"
      : "pending";
  const firstLink =
    Array.isArray(raw.links) && raw.links.length > 0
      ? String(raw.links[0]?.url || raw.links[0])
      : "";
  return {
    id: String(raw.id),
    assignmentId: String(raw.assignmentId || raw.assignment_id),
    studentId: String(raw.studentId || raw.student_id),
    studentName: raw.studentName ? String(raw.studentName) : undefined,
    rollNumber: raw.rollNumber ? String(raw.rollNumber) : undefined,
    submittedAt: formatTimestamp(raw.submittedAt || raw.createdAt),
    artifactUrl: firstLink || String(raw.text || "—"),
    text: raw.text ? String(raw.text) : undefined,
    marks:
      raw.marks !== null && raw.marks !== undefined && Number.isFinite(Number(raw.marks))
        ? Number(raw.marks)
        : undefined,
    status,
    revisionNote: raw.adminComment ? String(raw.adminComment) : undefined,
  };
}

export function mapApiLogEntry(raw: any, fallbackBatchId: string): DailyLogEntry {
  const rawMode = String(raw.activityType || "PRACTICAL").toUpperCase();
  const mode: DailyLogEntry["mode"] =
    rawMode === "THEORY" ? "Theory" : rawMode === "FIELD_WORK" ? "Field" : "Practical";
  const rawStatus = String(raw.status || "SUBMITTED").toUpperCase();
  const status: DailyLogEntry["status"] =
    rawStatus === "VERIFIED"
      ? "approved"
      : rawStatus === "NEEDS_REVISION"
      ? "revision_requested"
      : "pending";
  return {
    id: String(raw.id),
    studentId: String(raw.userId || raw.studentId || ""),
    studentName: raw.studentName ? String(raw.studentName) : undefined,
    batchId: String(raw.batchId || fallbackBatchId),
    pathwayId: raw.pathwayId ? String(raw.pathwayId) : undefined,
    weekNumber: raw.weekNumber ? Number(raw.weekNumber) : undefined,
    title: raw.title ? String(raw.title) : undefined,
    date: String(raw.entryDate || raw.date || "").slice(0, 10) || "—",
    mode,
    hours: Number(raw.hoursCompleted ?? raw.hours ?? 0),
    summary: String(raw.summary || raw.title || ""),
    proofUrl: raw.proofUrl ? String(raw.proofUrl) : undefined,
    status,
    revisionNote: raw.reviewerNote ? String(raw.reviewerNote) : undefined,
  };
}

export function mapApiMessage(
  raw: any,
  fallbackBatchId: string,
  fallbackStudentId: string
): ChatMessage {
  const iso = String(raw.sentAt || raw.created_at || "");
  const rawRole = String(raw.senderRole || raw.sender_role || "").toLowerCase();
  const rawChannel = String(raw.channel || "MENTOR").toLowerCase();
  const rawStatus = String(raw.status || "").toLowerCase();
  const status: ChatMessage["status"] = raw.readAt || rawStatus === "read"
    ? "read"
    : raw.deliveredAt || rawStatus === "delivered"
    ? "delivered"
    : "sent";
  return {
    id: String(raw.id || `msg_${Date.now()}`),
    batchId: String(raw.batchId || raw.batch_id || fallbackBatchId),
    studentId: String(raw.studentId || raw.student_user_id || fallbackStudentId),
    senderRole: rawRole === "student" ? "student" : rawRole === "admin" ? "admin" : "mentor",
    channel: rawChannel === "admin" ? "admin" : "mentor",
    senderName: String(raw.senderName || raw.sender_name || "User"),
    text: String(raw.text || raw.message || ""),
    attachmentLabel: raw.attachmentLabel || raw.attachment_label || undefined,
    sentAt: iso ? formatTimestamp(iso) : "Just now",
    sentAtIso: iso || new Date().toISOString(),
    status,
    deliveredAt: raw.deliveredAt ? String(raw.deliveredAt) : undefined,
    readAt: raw.readAt ? String(raw.readAt) : undefined,
  };
}

export function mapApiBroadcast(raw: any, fallbackBatchId: string): Broadcast {
  const iso = String(raw.sentAt || raw.created_at || new Date().toISOString());
  const readReceipts = Array.isArray(raw.readReceipts) ? raw.readReceipts : [];
  return {
    id: String(raw.id || `bcast_${Date.now()}`),
    batchId: String(raw.batchId || raw.batch_id || fallbackBatchId),
    isGlobal: Boolean(raw.isGlobal ?? raw.is_global ?? false),
    title: String(raw.title || "Announcement"),
    message: String(raw.message || raw.body || ""),
    channel: raw.channel === "In-App + Telegram" ? "In-App + Telegram" : "In-App Only",
    sentAt: formatTimestamp(iso),
    sentBy: String(raw.sentBy || raw.sender_name || "Admin"),
    deliveredCount: Number(raw.deliveredCount ?? raw.delivered_count ?? 0),
    seenCount: Number(raw.seenCount ?? readReceipts.length ?? 0),
    readReceipts,
  };
}
