export type PersonaRole = "admin" | "mentor" | "student";

export interface Mentor {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialization: string;
  status: "active" | "inactive";
  studentRating: number;
  aiRating: number;
  attendanceRate: number;
  joinedAt: string;
}

export interface Batch {
  id: string;
  name: string;
  code: string;
  mentorId: string | null;
  pathway: string;
  schedule: string;
  startDate: string;
  capacity?: number;
  status: "active" | "upcoming" | "completed";
  attendanceAvg: number;
  completionAvg: number;
}

export interface Student {
  id: string;
  name: string;
  phone: string;
  email: string;
  rollNumber: string;
  collegeName: string;
  batchId: string;
  attendanceRate: number;
  assignmentScoreAvg: number;
  logbookHours: number;
  telegramVerified: boolean;
  telegramHandle?: string;
}

export interface Lecture {
  id: string;
  batchId: string;
  title: string;
  date: string;
  time: string;
  durationMins: number;
  status: "scheduled" | "completed";
  hasTranscript: boolean;
  transcriptSummary?: string;
  transcriptFull?: string;
  attendanceCount: number;
}

export interface StudyMaterial {
  id: string;
  batchId: string;
  title: string;
  type: "PDF" | "Slides" | "Code" | "Video";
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
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  submittedAt: string;
  artifactUrl: string;
  status: "pending" | "approved" | "revision_requested";
  marks?: number;
  revisionNote?: string;
}

export interface DailyLogEntry {
  id: string;
  studentId: string;
  batchId: string;
  date: string;
  mode: "Theory" | "Practical" | "Field";
  hours: number;
  summary: string;
  status: "pending" | "approved" | "revision_requested";
  revisionNote?: string;
}

export interface ChatMessage {
  id: string;
  batchId: string;
  studentId: string;
  senderRole: "mentor" | "student";
  senderName: string;
  text: string;
  attachmentLabel?: string;
  sentAt: string;
}

export interface Broadcast {
  id: string;
  batchId: string;
  title: string;
  message: string;
  channel: "In-App + Telegram" | "In-App Only";
  sentAt: string;
  sentBy: string;
  deliveredCount: number;
}

