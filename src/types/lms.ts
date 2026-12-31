export type PersonaRole = "admin" | "mentor" | "student";

export interface MentorCredentials {
  username: string;
  email: string | null;
  phone: string | null;
  tempPassword: string;
  mustChangePassword: boolean;
  isReset?: boolean;
}

export interface Mentor {
  id: string;
  name: string;
  email: string;
  phone: string;
  username?: string | null;
  hasLogin?: boolean;
  mustChangePassword?: boolean;
  specialization: string;
  status: "active" | "inactive";
  studentRating: number | null;
  ratingCount?: number;
  aiRating: number | null;
  attendanceRate: number | null;
  joinedAt: string;
}

export interface Batch {
  id: string;
  name: string;
  code: string;
  pathwayId?: string | null;
  mentorId: string | null;
  mentorName?: string | null;
  supervisorId?: string | null;
  supervisorName?: string | null;
  collegeName?: string | null;
  pathway: string;
  schedule: string;
  startDate: string;
  capacity?: number;
  status: "active" | "upcoming" | "completed";
  attendanceAvg: number | null;
  completionAvg: number | null;
  studentCount?: number;
}

export interface Student {
  id: string;
  name: string;
  phone: string;
  email: string;
  rollNumber: string;
  collegeName: string;
  batchId: string;
  attendanceRate: number | null;
  assignmentScoreAvg: number | null;
  logbookHours: number;
  telegramVerified: boolean;
  telegramHandle?: string;
}

export interface Lecture {
  id: string;
  batchId: string;
  title: string;
  description?: string;
  classLink?: string;
  videoUrl?: string;
  date: string;
  time: string;
  durationMins: number;
  status: "scheduled" | "completed";
  hasTranscript: boolean;
  transcriptSummary?: string;
  transcriptFull?: string;
  attendanceCount: number | null;
}

export interface StudyMaterialResource {
  title: string;
  url: string;
  type?: string;
}

export interface StudyMaterial {
  id: string;
  batchId: string;
  title: string;
  description?: string;
  content?: string;
  resources?: StudyMaterialResource[];
  type: "PDF" | "Slides" | "Code" | "Video" | "Document";
  uploadedBy: string;
  uploadedAt: string;
  sizeLabel: string;
}

export interface Assignment {
  id: string;
  batchId: string;
  title: string;
  dueDate: string;
  maxMarks: number;
  description: string;
  status: "published" | "draft";
  submissionCount?: number;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName?: string;
  rollNumber?: string;
  submittedAt: string;
  artifactUrl: string;
  text?: string;
  status: "pending" | "approved" | "revision_requested";
  marks?: number;
  revisionNote?: string;
}

export interface DailyLogEntry {
  id: string;
  studentId: string;
  studentName?: string;
  batchId: string;
  pathwayId?: string;
  weekNumber?: number;
  title?: string;
  date: string;
  mode: "Theory" | "Practical" | "Field";
  hours: number;
  summary: string;
  proofUrl?: string;
  status: "pending" | "approved" | "revision_requested";
  revisionNote?: string;
}

export interface ChatMessage {
  id: string;
  batchId: string;
  studentId: string;
  senderRole: "mentor" | "admin" | "student";
  channel?: "mentor" | "admin";
  senderName: string;
  text: string;
  attachmentLabel?: string;
  sentAt: string;
  sentAtIso?: string;
}

export interface Broadcast {
  id: string;
  batchId: string;
  isGlobal?: boolean;
  title: string;
  message: string;
  channel: "In-App + Telegram" | "In-App Only";
  sentAt: string;
  sentBy: string;
  deliveredCount: number;
}
