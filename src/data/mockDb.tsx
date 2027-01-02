import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import mockProdSeed from "@/data/mockProdSeed.json";
import mockMentorContent from "@/data/mockMentorContent.json";
import mockGroupChatSeed from "@/data/mockGroupChat.json";
import { resetAnalyticsSession, trackEvent, trackLogin } from "@/lib/analytics";
import {
  ADMIN_BACKUP_TOKEN_KEY,
  API_BASE,
  PORTAL_MODE_KEY,
  USE_MOCK_DATA,
  getStoredToken,
  setStoredRefreshToken,
  setStoredToken,
  v2Api,
  type AuthUser,
} from "@/lib/v2Api";
import {
  formatTimestamp,
  mapApiAssignment,
  mapApiBatch,
  mapApiBroadcast,
  mapApiLecture,
  mapApiLogEntry,
  mapApiMaterial,
  mapApiMentor,
  mapApiMessage,
  mapApiStudent,
  mapApiSubmission,
  resolveUserPersona,
} from "@/lib/v2Mappers";
import type {
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  Batch,
  Broadcast,
  ChatMessage,
  DailyLogEntry,
  GroupChatMessage,
  Lecture,
  Mentor,
  MentorCredentials,
  PersonaRole,
  Student,
  StudyMaterial,
  SubmissionAttachment,
} from "@/types/lms";

const MASQUERADE_RETURN_KEY = "unisole_masquerade_return";

function normalizeMockBatches(raw: unknown[]): Batch[] {
  return raw.map((item) => {
    const b = item as Batch;
    const rawStatus = String(b.status || "active").toLowerCase();
    const status: Batch["status"] =
      rawStatus === "upcoming" || rawStatus === "completed" ? rawStatus : "active";
    return { ...b, status };
  });
}

const INITIAL_MENTORS: Mentor[] = [
  {
    id: "mnt_1",
    name: "Aarav Sharma",
    email: "aarav@unisole.org",
    phone: "+91 98160 11223",
    specialization: "Python & GenAI Engineering",
    status: "active",
    studentRating: 4.8,
    ratingCount: 12,
    aiRating: 4.7,
    attendanceRate: 96,
    joinedAt: "2026-09-10",
  },
  {
    id: "mnt_2",
    name: "Priya Thakur",
    email: "priya@unisole.org",
    phone: "+91 98162 44556",
    specialization: "Data Analytics & PowerBI",
    status: "active",
    studentRating: 4.6,
    ratingCount: 8,
    aiRating: 4.5,
    attendanceRate: 94,
    joinedAt: "2026-10-02",
  },
  {
    id: "mnt_3",
    name: "Rohan Verma",
    email: "rohan@unisole.org",
    phone: "+91 98165 77889",
    specialization: "Full-Stack Web & Cloud",
    status: "active",
    studentRating: 4.9,
    ratingCount: 15,
    aiRating: 4.8,
    attendanceRate: 98,
    joinedAt: "2026-08-21",
  },
];

const INITIAL_BATCHES: Batch[] = [
  {
    id: "bat_1",
    name: "HP NEP Batch A — AI & Python",
    code: "NEP-AI-26A",
    mentorId: "mnt_1",
    mentorName: "Aarav Sharma",
    pathway: "Python & AI Agent Development",
    schedule: "Mon–Fri · 6:00 PM IST",
    startDate: "2026-11-15",
    status: "active",
    attendanceAvg: 91,
    completionAvg: 78,
  },
  {
    id: "bat_2",
    name: "Kotshera & Dharampur Cohort",
    code: "KOT-DHAR-26",
    mentorId: "mnt_2",
    mentorName: "Priya Thakur",
    pathway: "Data Science & Business Analytics",
    schedule: "Mon–Fri · 7:30 PM IST",
    startDate: "2026-12-01",
    status: "active",
    attendanceAvg: 88,
    completionAvg: 64,
  },
  {
    id: "bat_3",
    name: "Mandi Cluster — Web & Automation",
    code: "MND-WEB-26",
    mentorId: "mnt_3",
    mentorName: "Rohan Verma",
    pathway: "Full-Stack & Workflow Automation",
    schedule: "Tue–Sat · 5:30 PM IST",
    startDate: "2026-12-10",
    status: "active",
    attendanceAvg: 93,
    completionAvg: 72,
  },
];

const INITIAL_STUDENTS: Student[] = [
  {
    id: "stu_1",
    name: "Ananya Chauhan",
    phone: "+91 78764 10101",
    email: "ananya.c@student.unisole.org",
    rollNumber: "24HP1042",
    collegeName: "Rajiv Gandhi Government Degree College, Chaura Maidan (Kotshera)",
    batchId: "bat_1",
    attendanceRate: 95,
    assignmentScoreAvg: 91,
    logbookHours: 48,
    telegramVerified: true,
    telegramHandle: "@ananya_c",
  },
  {
    id: "stu_2",
    name: "Vikramaditya Katoch",
    phone: "+91 78764 20202",
    email: "vikram.k@student.unisole.org",
    rollNumber: "24HP1088",
    collegeName: "Dr. Sarvepalli Radhakrishnan Govt. Degree College, Dharampur (Mandi)",
    batchId: "bat_2",
    attendanceRate: 89,
    assignmentScoreAvg: 84,
    logbookHours: 36,
    telegramVerified: true,
    telegramHandle: "@vikram_k",
  },
  {
    id: "stu_3",
    name: "Sneha Sharma",
    phone: "+91 78764 30303",
    email: "sneha.s@student.unisole.org",
    rollNumber: "24HP1115",
    collegeName: "Government Degree College Baldwara, District Mandi (HP)",
    batchId: "bat_1",
    attendanceRate: 82,
    assignmentScoreAvg: 79,
    logbookHours: 30,
    telegramVerified: false,
  },
  {
    id: "stu_4",
    name: "Kabir Thakur",
    phone: "+91 78764 40404",
    email: "kabir.t@student.unisole.org",
    rollNumber: "24HP1190",
    collegeName: "Center of Excellence, Government College, Sanjauli",
    batchId: "bat_3",
    attendanceRate: 94,
    assignmentScoreAvg: 88,
    logbookHours: 42,
    telegramVerified: true,
    telegramHandle: "@kabir_t",
  },
];

const INITIAL_LECTURES: Lecture[] = [
  {
    id: "lec_1",
    batchId: "bat_1",
    title: "Python Functions, Scope & Clean Modules",
    date: "2026-12-28",
    time: "6:00 PM",
    durationMins: 75,
    status: "completed",
    hasTranscript: true,
    transcriptSummary: "Covered positional vs keyword args, LEGB scope rules, and modular imports.",
    transcriptFull:
      "[00:02:14] Mentor Aarav: Today we break down Python function scope and why clean helper modules prevent bugs.\n[00:18:40] Demo: Writing reusable data validators for internship logbook exports.",
    attendanceCount: 44,
  },
  {
    id: "lec_2",
    batchId: "bat_1",
    title: "REST APIs & JSON Handling with Python",
    date: "2026-12-31",
    time: "6:00 PM",
    durationMins: 75,
    status: "scheduled",
    hasTranscript: false,
    attendanceCount: 0,
  },
];

const INITIAL_MATERIALS: StudyMaterial[] = [
  {
    id: "mat_1",
    batchId: "bat_1",
    title: "Python Functions & Scope Cheat Sheet",
    type: "PDF",
    uploadedBy: "Aarav Sharma",
    uploadedAt: "2026-12-28",
    sizeLabel: "1.4 MB",
  },
];

const INITIAL_ASSIGNMENTS: Assignment[] = [
  {
    id: "asg_1",
    batchId: "bat_1",
    title: "Lab 03: Build a CLI Expense Tracker",
    dueDate: "2027-01-03",
    maxMarks: 100,
    description: "Create a modular Python CLI script with JSON persistence and input validation.",
    status: "published",
  },
];

const INITIAL_SUBMISSIONS: AssignmentSubmission[] = [
  {
    id: "sub_1",
    assignmentId: "asg_1",
    studentId: "stu_1",
    submittedAt: "2026-12-29 18:40",
    artifactUrl: "https://github.com/student/expense-tracker",
    status: "pending",
  },
];

const INITIAL_LOGS: DailyLogEntry[] = [
  {
    id: "log_1",
    studentId: "stu_1",
    batchId: "bat_1",
    date: "2026-12-29",
    mode: "Practical",
    hours: 4,
    summary: "Implemented JSON file storage and unit tests for CLI expense tracker.",
    status: "pending",
  },
  {
    id: "log_2",
    studentId: "stu_2",
    batchId: "bat_2",
    date: "2026-12-29",
    mode: "Theory",
    hours: 3,
    summary: "Studied SQL joins, aggregations, and KPI normalization for college datasets.",
    status: "approved",
  },
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "msg_1",
    batchId: "bat_1",
    studentId: "stu_1",
    senderRole: "student",
    senderName: "Ananya Chauhan",
    text: "Sir, should we include negative-amount validation in Lab 03?",
    sentAt: "10:15 AM",
  },
  {
    id: "msg_2",
    batchId: "bat_1",
    studentId: "stu_1",
    senderRole: "mentor",
    senderName: "Aarav Sharma",
    text: "Yes! Reject amounts <= 0 with a clear error message.",
    sentAt: "10:18 AM",
  },
];

const INITIAL_BROADCASTS: Broadcast[] = [
  {
    id: "bcast_1",
    batchId: "bat_1",
    title: "New Year Week Schedule & Logbook Reminder",
    message: "Please ensure all daily logbook entries up to Dec 30 are submitted before 9 PM.",
    channel: "In-App + Telegram",
    sentAt: "2026-12-29 16:00",
    sentBy: "Aarav Sharma",
    deliveredCount: 44,
  },
];

export interface AdminOverviewData {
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
}

interface LmsStoreContextValue {
  persona: PersonaRole;
  setPersona: (role: PersonaRole) => void;
  activeMentorId: string;
  activeStudentId: string;
  masqueradeStudentId: string | null;
  masqueradeMentorId: string | null;
  masqueradeReturnPath: string | null;
  lastLogoutTarget: "/login" | "/admin/login";
  startMasquerade: (studentId: string, returnPath?: string) => void;
  startMentorMasquerade: (mentorId: string, returnPath?: string) => void;
  exitMasquerade: () => string;
  isMockMode: boolean;
  apiBaseUrl: string;
  authUser: AuthUser | null;
  authLoading: boolean;
  dataLoading: boolean;
  apiError: string | null;
  clearApiError: () => void;
  handleLoginSuccess: (
    user: AuthUser,
    token: string,
    refreshToken?: string,
    loginPortal?: "student" | "staff"
  ) => void;
  logout: () => "/login" | "/admin/login";
  refreshLiveData: () => Promise<void>;
  ensureBatchLoaded: (batchId: string, force?: boolean) => Promise<void>;
  adminOverview: AdminOverviewData | null;
  syncBatchRoster: (batchId: string) => Promise<void>;
  mentors: Mentor[];
  batches: Batch[];
  students: Student[];
  lectures: Lecture[];
  materials: StudyMaterial[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  logs: DailyLogEntry[];
  messages: ChatMessage[];
  groupMessages: GroupChatMessage[];
  broadcasts: Broadcast[];
  attendanceRecords: AttendanceRecord[];
  addMentor: (input: { name: string; email: string; phone: string; specialization: string; generateCredentials?: boolean }) => Promise<{ mentor: Mentor; credentials?: MentorCredentials }>;
  generateMentorCredentials: (mentorId: string) => Promise<MentorCredentials>;
  updateMentor: (mentorId: string, patch: Partial<Pick<Mentor, "name" | "email" | "phone" | "specialization" | "status">>) => Promise<Mentor>;
  removeMentor: (mentorId: string) => Promise<void>;
  assignBatchToMentor: (batchId: string, mentorId: string) => void;
  unassignBatchFromMentor: (batchId: string) => void;
  transferBatchBetweenMentors: (batchId: string, toMentorId: string) => void;
  addBatch: (input: { name: string; code: string; pathway: string; schedule: string; startDate: string; capacity?: number }) => Promise<Batch>;
  removeBatch: (batchId: string) => Promise<void>;
  updateBatchInfo: (batchId: string, patch: Partial<Pick<Batch, "name" | "schedule" | "status" | "capacity">>) => Promise<void>;
  addStudentToBatch: (batchId: string, input: { name: string; phone: string; email: string; rollNumber: string; collegeName: string }) => Promise<Student>;
  assignExistingStudentsToBatch: (batchId: string, userIds: string[]) => Promise<void>;
  removeStudentFromBatch: (studentId: string, batchId?: string) => void;
  scheduleLecture: (batchId: string, input: { title: string; date: string; time: string; durationMins: number; classLink?: string; videoUrl?: string; description?: string; autoCreateMeet?: boolean; hostEmail?: string; meetMeta?: any }) => Promise<Lecture>;
  updateLectureVideoUrl: (batchId: string, lectureId: string, videoUrl: string | null) => Promise<void>;
  updateLectureSchedule: (batchId: string, lectureId: string, input: { date: string; time: string; durationMins?: number }) => Promise<void>;
  uploadStudyMaterial: (batchId: string, input: { title: string; type: StudyMaterial["type"]; sizeLabel: string; url?: string; content?: string; file?: File }) => Promise<StudyMaterial>;
  deleteStudyMaterial: (batchId: string, materialId: string) => Promise<void>;
  createAssignment: (batchId: string, input: { title: string; dueDate: string; maxMarks: number; description: string; attachmentUrl?: string }) => Promise<Assignment>;
  markLectureHasTranscript: (lectureId: string, summary: string) => void;
  clearLectureTranscript: (lectureId: string) => void;
  reviewSubmission: (submissionId: string, status: AssignmentSubmission["status"], marks?: number, revisionNote?: string) => void;
  reviewLogEntry: (logId: string, status: DailyLogEntry["status"], revisionNote?: string) => void;
  sendChatMessage: (batchId: string, studentId: string, senderRole: "mentor" | "admin" | "student", text: string, attachmentLabel?: string, channel?: "mentor" | "admin") => void;
  sendGroupMessage: (batchId: string, senderRole: "mentor" | "student", text: string, attachmentLabel?: string) => void;
  markThreadRead: (batchId: string, studentId: string, readerRole: "student" | "mentor" | "admin") => void;
  createBroadcast: (batchId: string, input: { title: string; message: string; channel: Broadcast["channel"] }) => Promise<Broadcast>;
  markBroadcastRead: (broadcastId: string, studentId: string) => void;
  submitAssignment: (
    assignmentId: string,
    studentId: string,
    artifactUrl: string,
    extras?: { text?: string; extraLinks?: string[]; attachments?: SubmissionAttachment[] }
  ) => void;
  saveStudentLogEntry: (input: { id?: string; studentId: string; batchId: string; date: string; mode: DailyLogEntry["mode"]; hours: number; summary: string }) => Promise<DailyLogEntry>;
  verifyStudentTelegram: (studentId: string, handle: string) => void;
}

const LmsStoreContext = createContext<LmsStoreContextValue | null>(null);

export const LmsStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [persona, setPersona] = useState<PersonaRole>("admin");
  const [activeMentorId, setActiveMentorId] = useState<string>("mnt_1");
  const [activeStudentId, setActiveStudentId] = useState<string>("stu_1");
  const [masqueradeStudentId, setMasqueradeStudentId] = useState<string | null>(null);
  const [masqueradeMentorId, setMasqueradeMentorId] = useState<string | null>(null);
  const [masqueradeReturnPath, setMasqueradeReturnPath] = useState<string | null>(() =>
    typeof window !== "undefined" ? localStorage.getItem(MASQUERADE_RETURN_KEY) : null
  );
  const [lastLogoutTarget, setLastLogoutTarget] = useState<"/login" | "/admin/login">("/login");

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(!USE_MOCK_DATA);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [adminOverview, setAdminOverview] = useState<AdminOverviewData | null>(null);
  const loadedBatchIdsRef = React.useRef<Set<string>>(new Set());
  const inFlightBatchesRef = React.useRef<Map<string, Promise<void>>>(new Map());

  const [mentors, setMentors] = useState<Mentor[]>(
    USE_MOCK_DATA ? (mockProdSeed.mentors as Mentor[]) : INITIAL_MENTORS.slice(0, 0)
  );
  const [batches, setBatches] = useState<Batch[]>(
    USE_MOCK_DATA ? normalizeMockBatches(mockProdSeed.batches) : INITIAL_BATCHES.slice(0, 0)
  );
  const [students, setStudents] = useState<Student[]>(
    USE_MOCK_DATA ? (mockProdSeed.students as Student[]) : INITIAL_STUDENTS.slice(0, 0)
  );
  const [lectures, setLectures] = useState<Lecture[]>(
    USE_MOCK_DATA ? (mockMentorContent.lectures as Lecture[]) : INITIAL_LECTURES.slice(0, 0)
  );
  const [materials, setMaterials] = useState<StudyMaterial[]>(
    USE_MOCK_DATA ? (mockMentorContent.materials as StudyMaterial[]) : INITIAL_MATERIALS.slice(0, 0)
  );
  const [assignments, setAssignments] = useState<Assignment[]>(
    USE_MOCK_DATA ? (mockMentorContent.assignments as Assignment[]) : INITIAL_ASSIGNMENTS.slice(0, 0)
  );
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>(
    USE_MOCK_DATA ? (mockMentorContent.submissions as AssignmentSubmission[]) : INITIAL_SUBMISSIONS.slice(0, 0)
  );
  const [logs, setLogs] = useState<DailyLogEntry[]>(
    USE_MOCK_DATA ? (mockMentorContent.logs as DailyLogEntry[]) : INITIAL_LOGS.slice(0, 0)
  );
  const [messages, setMessages] = useState<ChatMessage[]>(
    USE_MOCK_DATA ? (mockMentorContent.messages as ChatMessage[]) : INITIAL_MESSAGES.slice(0, 0)
  );
  const [groupMessages, setGroupMessages] = useState<GroupChatMessage[]>(() => {
    try {
      const saved = typeof window !== "undefined" ? localStorage.getItem("unisole_mock_group_chat_v1") : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed as GroupChatMessage[];
      }
    } catch {
      // ignore corrupted local preview storage
    }
    return (mockGroupChatSeed.messages || []) as GroupChatMessage[];
  });
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>(
    USE_MOCK_DATA ? (mockMentorContent.broadcasts as Broadcast[]) : INITIAL_BROADCASTS.slice(0, 0)
  );
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(
    USE_MOCK_DATA
      ? ((mockMentorContent as { attendanceRecords?: AttendanceRecord[] }).attendanceRecords || [])
      : []
  );

  // Keep mock state immediately in sync with Vite HMR JSON edits (no manual refresh needed)
  useEffect(() => {
    if (!USE_MOCK_DATA) return;
    setMentors(mockProdSeed.mentors as Mentor[]);
    setBatches(normalizeMockBatches(mockProdSeed.batches));
    setStudents(mockProdSeed.students as Student[]);
    setLectures(mockMentorContent.lectures as Lecture[]);
    setMaterials(mockMentorContent.materials as StudyMaterial[]);
    setAssignments(mockMentorContent.assignments as Assignment[]);
    setSubmissions(mockMentorContent.submissions as AssignmentSubmission[]);
    setLogs(mockMentorContent.logs as DailyLogEntry[]);
    setMessages(mockMentorContent.messages as ChatMessage[]);
    setBroadcasts(mockMentorContent.broadcasts as Broadcast[]);
    setAttendanceRecords(
      (mockMentorContent as { attendanceRecords?: AttendanceRecord[] }).attendanceRecords || []
    );
  }, []);

  useEffect(() => {
    if (!USE_MOCK_DATA || !import.meta.hot) return;
    import.meta.hot.accept("@/data/mockProdSeed.json", (mod) => {
      if (!mod?.default) return;
      setMentors(mod.default.mentors as Mentor[]);
      setBatches(normalizeMockBatches(mod.default.batches));
      setStudents(mod.default.students as Student[]);
    });
    import.meta.hot.accept("@/data/mockMentorContent.json", (mod) => {
      if (!mod?.default) return;
      setLectures(mod.default.lectures as Lecture[]);
      setMaterials(mod.default.materials as StudyMaterial[]);
      setAssignments(mod.default.assignments as Assignment[]);
      setSubmissions(mod.default.submissions as AssignmentSubmission[]);
      setLogs(mod.default.logs as DailyLogEntry[]);
      setMessages(mod.default.messages as ChatMessage[]);
      setBroadcasts(mod.default.broadcasts as Broadcast[]);
      setAttendanceRecords(
        (mod.default as { attendanceRecords?: AttendanceRecord[] }).attendanceRecords || []
      );
    });
  }, []);

  const clearApiError = useCallback(() => setApiError(null), []);

  const clearAllSlices = useCallback(() => {
    if (USE_MOCK_DATA) return;
    setMentors([]);
    setBatches([]);
    setStudents([]);
    setLectures([]);
    setMaterials([]);
    setAssignments([]);
    setSubmissions([]);
    setLogs([]);
    setMessages([]);
    setBroadcasts([]);
    setAttendanceRecords([]);
    setAdminOverview(null);
    loadedBatchIdsRef.current.clear();
    inFlightBatchesRef.current.clear();
  }, []);

  const ensureBatchLoaded = useCallback(async (batchId: string, force = false): Promise<void> => {
    if (USE_MOCK_DATA || !batchId) return;
    if (!force && loadedBatchIdsRef.current.has(batchId)) return;
    const existing = inFlightBatchesRef.current.get(batchId);
    if (existing) return existing;

    const promise = (async () => {
      try {
        const [stuRes, lecRes, matRes, asgRes, subRes, logRes, msgRes, bcRes] = await Promise.all([
          v2Api.getBatchStudents(batchId).catch(() => ({ students: [] })),
          v2Api.getBatchLectures(batchId).catch(() => ({ lectures: [] })),
          v2Api.getBatchMaterials(batchId).catch(() => ({ materials: [] })),
          v2Api.getBatchAssignments(batchId).catch(() => ({ assignments: [] })),
          v2Api.getBatchSubmissions(batchId).catch(() => ({ submissions: [] })),
          v2Api.getBatchLogbooks(batchId).catch(() => ({ entries: [] })),
          v2Api.getBatchMessages(batchId).catch(() => ({ messages: [] })),
          v2Api.getBatchBroadcasts(batchId).catch(() => ({ broadcasts: [] })),
        ]);

        const mappedStudents = (stuRes.students || []).map((s: any) => mapApiStudent(s, batchId));
        const mappedLectures = (lecRes.lectures || []).map((l: any) => mapApiLecture(l, batchId));
        const mappedMaterials = (matRes.materials || []).map((m: any) => mapApiMaterial(m, batchId));
        const mappedAssignments = (asgRes.assignments || []).map((a: any) => mapApiAssignment(a, batchId));
        const assignmentIds = new Set(mappedAssignments.map((a) => a.id));
        const mappedSubmissions = (subRes.submissions || []).map(mapApiSubmission);
        const mappedLogs = (logRes.entries || []).map((e: any) => mapApiLogEntry(e, batchId));
        const mappedMessages = (msgRes.messages || []).map((m: any) =>
          mapApiMessage(m, batchId, String(m.studentId || ""))
        );
        const mappedBroadcasts = (bcRes.broadcasts || []).map((b: any) => mapApiBroadcast(b, batchId));

        setStudents((prev) => [...prev.filter((s) => s.batchId !== batchId), ...mappedStudents]);
        setLectures((prev) => [...prev.filter((l) => l.batchId !== batchId), ...mappedLectures]);
        setMaterials((prev) => [...prev.filter((m) => m.batchId !== batchId), ...mappedMaterials]);
        setAssignments((prev) => [...prev.filter((a) => a.batchId !== batchId), ...mappedAssignments]);
        setSubmissions((prev) => [
          ...prev.filter((s) => !assignmentIds.has(s.assignmentId)),
          ...mappedSubmissions,
        ]);
        setLogs((prev) => [...prev.filter((l) => l.batchId !== batchId), ...mappedLogs]);
        setMessages((prev) => [...prev.filter((m) => m.batchId !== batchId), ...mappedMessages]);
        setBroadcasts((prev) => [...prev.filter((b) => b.batchId !== batchId), ...mappedBroadcasts]);
        if (mappedStudents[0]) setActiveStudentId((curr) => curr || mappedStudents[0].id);
        loadedBatchIdsRef.current.add(batchId);
      } finally {
        inFlightBatchesRef.current.delete(batchId);
      }
    })();

    inFlightBatchesRef.current.set(batchId, promise);
    return promise;
  }, []);

  const loadLiveData = useCallback(
    async (user: AuthUser, effectiveRole?: PersonaRole) => {
      if (USE_MOCK_DATA) return;
      setDataLoading(true);
      setApiError(null);
      const role = effectiveRole || resolveUserPersona(user);
      try {
        if (role === "student" || user.isImpersonation) {
          const [dash, lecRes, matRes, asgRes, logRes, chatRes, annRes] = await Promise.all([
            v2Api.getStudentDashboard().catch(() => null),
            v2Api.getStudentLectures().catch(() => ({ lectures: [] })),
            v2Api.getStudentMaterials().catch(() => ({ materials: [] })),
            v2Api.getStudentAssignments().catch(() => ({ assignments: [], submissions: [] })),
            v2Api.getStudentLogbook().catch(() => ({ entries: [] })),
            v2Api.getStudentChat().catch(() => ({ messages: [] })),
            v2Api.getStudentAnnouncements().catch(() => ({ announcements: [] })),
          ]);

          const batchObj = dash?.batch ? mapApiBatch(dash.batch) : null;
          const batchId = batchObj?.id || "";

          const enrolledCourses: Array<{ id: string; title: string; source?: string }> =
            Array.isArray(dash?.enrolledCourses)
              ? dash.enrolledCourses.filter((c: any) => c && c.title)
              : [];
          const enrolledCourseTitle: string | null =
            enrolledCourses[0]?.title ||
            dash?.student?.enrolledCourseTitle ||
            dash?.student?.selectedPathwayTitle ||
            batchObj?.pathway ||
            null;

          const studentRecord: Student = {
            id: user.id,
            name: dash?.student?.name || user.name || "Student",
            phone: dash?.student?.phone || user.phone || "",
            email: dash?.student?.email || user.email || "",
            rollNumber: dash?.student?.rollNumber || "—",
            collegeName: dash?.student?.collegeName || batchObj?.collegeName || "—",
            batchId,
            enrolledCourseTitle,
            enrolledCourses,
            attendanceRate:
              dash?.attendanceRate !== undefined && dash?.attendanceRate !== null
                ? Number(dash.attendanceRate)
                : null,
            assignmentScoreAvg:
              dash?.assignmentScoreAvg !== undefined && dash?.assignmentScoreAvg !== null
                ? Number(dash.assignmentScoreAvg)
                : null,
            logbookHours: Number(dash?.stats?.logbookHours ?? 0),
            telegramVerified: Boolean(
              dash?.telegramVerified ?? dash?.student?.telegramVerified ?? false
            ),
            telegramHandle: dash?.student?.telegramHandle || undefined,
          };

          setStudents([studentRecord]);
          setActiveStudentId(studentRecord.id);
          setBatches(batchObj ? [batchObj] : []);
          if (batchObj?.mentorId && batchObj.mentorName) {
            setMentors([
              mapApiMentor({
                id: batchObj.mentorId,
                name: batchObj.mentorName,
                studentRating: null,
                aiRating: null,
                attendanceRate: null,
              }),
            ]);
          } else {
            setMentors([]);
          }

          setLectures((lecRes.lectures || []).map((l: any) => mapApiLecture(l, batchId)));
          setMaterials((matRes.materials || []).map((m: any) => mapApiMaterial(m, batchId)));
          setAssignments((asgRes.assignments || []).map((a: any) => mapApiAssignment(a, batchId)));
          setSubmissions((asgRes.submissions || []).map(mapApiSubmission));
          setLogs((logRes.entries || []).map((e: any) => mapApiLogEntry(e, batchId)));
          setMessages(
            (chatRes.messages || []).map((m: any) =>
              mapApiMessage(m, batchId, studentRecord.id)
            )
          );
          setBroadcasts(
            (annRes.announcements || []).map((b: any) => mapApiBroadcast(b, batchId))
          );
        } else {
          // Fast initial boot: ONLY fetch mentors, batches, and lightweight admin overview
          // (no more 40-batch x 8-endpoint N+1 storm! Individual batches lazy-load on open.)
          const [mentorsRes, batchesRes, overviewRes] = await Promise.all([
            role === "admin" ? v2Api.listMentors() : Promise.resolve({ mentors: [] }),
            v2Api.listBatches(),
            role === "admin" ? v2Api.getAdminOverview().catch(() => null) : Promise.resolve(null),
          ]);
          setAdminOverview(overviewRes);

          const allMappedBatches = (batchesRes.batches || []).map(mapApiBatch);
          const mappedBatches =
            role === "mentor"
              ? allMappedBatches.filter(
                  (b) => b.mentorId === user.id || b.supervisorId === user.id
                )
              : allMappedBatches;

          const mappedMentors =
            role === "admin"
              ? (mentorsRes.mentors || []).map(mapApiMentor)
              : (() => {
                  const byId = new Map<string, Mentor>();
                  for (const b of mappedBatches) {
                    if (b.mentorId && b.mentorName && !byId.has(b.mentorId)) {
                      byId.set(
                        b.mentorId,
                        mapApiMentor({
                          id: b.mentorId,
                          name: b.mentorName,
                          studentRating: null,
                          aiRating: null,
                          attendanceRate: null,
                        })
                      );
                    }
                  }
                  return Array.from(byId.values());
                })();

          setMentors(mappedMentors);
          setBatches(mappedBatches);
          loadedBatchIdsRef.current.clear();
          inFlightBatchesRef.current.clear();
          if (role === "mentor") {
            setActiveMentorId(user.id);
          } else if (mappedMentors[0]) {
            setActiveMentorId(mappedMentors[0].id);
          }
          // Pre-load only the currently active batch if URL is already /batches/:batchId
          if (typeof window !== "undefined") {
            const match = window.location.pathname.match(/^\/batches\/([^/]+)/);
            const urlBatchId = match?.[1];
            if (urlBatchId && urlBatchId !== "new") {
              void ensureBatchLoaded(urlBatchId);
            }
          }
        }
      } catch (err: any) {
        setApiError(err?.message || "Failed to load data from backend API.");
      } finally {
        setDataLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (USE_MOCK_DATA) return;
    const token = getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    let cancelled = false;
    v2Api
      .me()
      .then((user) => {
        if (cancelled) return;
        const savedPortal =
          typeof window !== "undefined" ? localStorage.getItem(PORTAL_MODE_KEY) : null;
        const nextPersona: PersonaRole =
          user.isImpersonation || savedPortal === "student"
            ? "student"
            : resolveUserPersona(user);
        setAuthUser(user);
        setPersona(nextPersona);
        setLastLogoutTarget(savedPortal === "student" ? "/login" : "/admin/login");
        if (user.isImpersonation) {
          setMasqueradeStudentId(user.id);
        }
        return loadLiveData(user, nextPersona);
      })
      .catch(() => {
        if (cancelled) return;
        setStoredToken(null);
        setStoredRefreshToken(null);
        if (typeof window !== "undefined") {
          localStorage.removeItem(PORTAL_MODE_KEY);
          localStorage.removeItem(MASQUERADE_RETURN_KEY);
        }
        setAuthUser(null);
      })
      .finally(() => {
        if (!cancelled) setAuthLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadLiveData]);

  const handleLoginSuccess = (
    user: AuthUser,
    token: string,
    refreshToken?: string,
    loginPortal: "student" | "staff" = "student"
  ) => {
    setStoredToken(token);
    if (user.isImpersonation) {
      setStoredRefreshToken(null);
    } else if (refreshToken) {
      setStoredRefreshToken(refreshToken);
    }
    const nextPersona: PersonaRole =
      user.isImpersonation || loginPortal === "student"
        ? "student"
        : resolveUserPersona(user);
    if (typeof window !== "undefined") {
      localStorage.setItem(PORTAL_MODE_KEY, loginPortal === "student" ? "student" : "staff");
      localStorage.removeItem(MASQUERADE_RETURN_KEY);
    }
    setLastLogoutTarget(loginPortal === "student" ? "/login" : "/admin/login");
    setAuthUser(user);
    setPersona(nextPersona);
    if (nextPersona === "mentor" && user.id) {
      setActiveMentorId(user.id);
    } else if (nextPersona === "student" && user.id) {
      setActiveStudentId(user.id);
      if (USE_MOCK_DATA && !user.isImpersonation) {
        setStudents((prev) => {
          if (prev.some((s) => s.id === user.id)) return prev;
          const cleanEmail =
            user.email && user.email !== "student" ? user.email : "";
          return [
            {
              id: user.id,
              name: user.name || "Learner",
              phone: user.phone || "",
              email: cleanEmail,
              rollNumber: "—",
              collegeName: "—",
              batchId: "",
              attendanceRate: null,
              assignmentScoreAvg: null,
              logbookHours: 0,
              telegramVerified: false,
            },
            ...prev,
          ];
        });
      }
    }
    setMasqueradeReturnPath(null);
    if (user.isImpersonation) {
      setMasqueradeStudentId(user.id);
    } else {
      setMasqueradeStudentId(null);
    }
    setApiError(null);
    clearAllSlices();
    if (!user.isImpersonation) {
      trackLogin(loginPortal, nextPersona);
    }
    void loadLiveData(user, nextPersona);
  };

  const logout = (): "/login" | "/admin/login" => {
    resetAnalyticsSession();
    const savedPortal =
      typeof window !== "undefined" ? localStorage.getItem(PORTAL_MODE_KEY) : null;
    const target: "/login" | "/admin/login" =
      savedPortal === "staff" || persona === "admin" || persona === "mentor"
        ? "/admin/login"
        : "/login";
    setLastLogoutTarget(target);
    setStoredToken(null);
    setStoredRefreshToken(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem(ADMIN_BACKUP_TOKEN_KEY);
      localStorage.removeItem(PORTAL_MODE_KEY);
      localStorage.removeItem(MASQUERADE_RETURN_KEY);
    }
    setAuthUser(null);
    setMasqueradeStudentId(null);
    setMasqueradeReturnPath(null);
    clearAllSlices();
    setApiError(null);
    return target;
  };

  const refreshLiveData = async () => {
    if (authUser) {
      await loadLiveData(authUser, persona);
    }
  };

  const syncBatchRoster = useCallback(async (batchId: string) => {
    if (USE_MOCK_DATA || !batchId) return;
    try {
      const stuRes = await v2Api.getBatchStudents(batchId);
      const mapped = (stuRes.students || []).map((s: any) => mapApiStudent(s, batchId));
      setStudents((prev) => [...prev.filter((s) => s.batchId !== batchId), ...mapped]);
      setBatches((prev) =>
        prev.map((b) => (b.id === batchId ? { ...b, studentCount: mapped.length } : b))
      );
    } catch {
      // Keep existing state if transient network error occurs
    }
  }, []);

  const startMasquerade = (studentId: string, returnPath?: string) => {
    if (persona !== "admin") return;
    if (returnPath) {
      setMasqueradeReturnPath(returnPath);
      if (typeof window !== "undefined") {
        localStorage.setItem(MASQUERADE_RETURN_KEY, returnPath);
      }
    }
    if (USE_MOCK_DATA) {
      setMasqueradeStudentId(studentId);
      setActiveStudentId(studentId);
      setPersona("student");
      return;
    }
    const previousToken = getStoredToken();
    v2Api
      .impersonateStudent(studentId)
      .then((res) => {
        const nextToken = res.token || res.accessToken;
        if (!nextToken) throw new Error("No impersonation token returned.");
        if (previousToken && typeof window !== "undefined") {
          localStorage.setItem(ADMIN_BACKUP_TOKEN_KEY, previousToken);
        }
        setStoredToken(nextToken);
        setDataLoading(true);
        return v2Api
          .me()
          .then(async (u) => {
            setAuthUser(u);
            setMasqueradeStudentId(studentId);
            setActiveStudentId(studentId);
            setPersona("student");
            clearAllSlices();
            await loadLiveData(u, "student");
          })
          .catch((meErr) => {
            if (previousToken) setStoredToken(previousToken);
            if (typeof window !== "undefined") localStorage.removeItem(ADMIN_BACKUP_TOKEN_KEY);
            throw meErr;
          })
          .finally(() => {
            setDataLoading(false);
          });
      })
      .catch((err: any) => {
        setApiError(err?.message || "Failed to start masquerade session.");
      });
  };

  const startMentorMasquerade = (mentorId: string, returnPath?: string) => {
    if (persona !== "admin") return;
    if (returnPath) {
      setMasqueradeReturnPath(returnPath);
      if (typeof window !== "undefined") {
        localStorage.setItem(MASQUERADE_RETURN_KEY, returnPath);
      }
    }
    if (USE_MOCK_DATA) {
      setMasqueradeStudentId(null);
      setMasqueradeMentorId(mentorId);
      setActiveMentorId(mentorId);
      setPersona("mentor");
      return;
    }
    const previousToken = getStoredToken();
    v2Api
      .impersonateStudent(mentorId)
      .then((res) => {
        const nextToken = res.token || res.accessToken;
        if (!nextToken) throw new Error("No impersonation token returned.");
        if (previousToken && typeof window !== "undefined") {
          localStorage.setItem(ADMIN_BACKUP_TOKEN_KEY, previousToken);
        }
        setStoredToken(nextToken);
        setDataLoading(true);
        return v2Api
          .me()
          .then(async (u) => {
            setAuthUser(u);
            setMasqueradeStudentId(null);
            setMasqueradeMentorId(mentorId);
            setActiveMentorId(mentorId);
            setPersona("mentor");
            clearAllSlices();
            await loadLiveData(u, "mentor");
          })
          .catch((meErr) => {
            if (previousToken) setStoredToken(previousToken);
            if (typeof window !== "undefined") localStorage.removeItem(ADMIN_BACKUP_TOKEN_KEY);
            throw meErr;
          })
          .finally(() => {
            setDataLoading(false);
          });
      })
      .catch((err: any) => {
        setApiError(err?.message || "Failed to start mentor masquerade session.");
      });
  };

  const exitMasquerade = (): string => {
    const dest =
      masqueradeReturnPath ||
      (typeof window !== "undefined" ? localStorage.getItem(MASQUERADE_RETURN_KEY) : null) ||
      "/";
    setMasqueradeReturnPath(null);
    if (typeof window !== "undefined") localStorage.removeItem(MASQUERADE_RETURN_KEY);

    if (USE_MOCK_DATA) {
      setMasqueradeStudentId(null);
      setMasqueradeMentorId(null);
      setPersona("admin");
      return dest;
    }
    v2Api.stopImpersonation().catch(() => {});
    const backup =
      typeof window !== "undefined" ? localStorage.getItem(ADMIN_BACKUP_TOKEN_KEY) : null;
    if (!backup) {
      return logout();
    }
    setStoredToken(backup);
    localStorage.removeItem(ADMIN_BACKUP_TOKEN_KEY);
    return dest;
  };

  const addMentor = async (input: {
    name: string;
    email: string;
    phone: string;
    specialization: string;
    generateCredentials?: boolean;
  }): Promise<{ mentor: Mentor; credentials?: MentorCredentials }> => {
    if (!USE_MOCK_DATA) {
      const res = await v2Api.createMentor(input);
      const mapped = mapApiMentor(res.mentor);
      setMentors((prev) => [mapped, ...prev]);
      return { mentor: mapped, credentials: res.credentials || undefined };
    }
    const created: Mentor = {
      id: `mnt_${Date.now()}`,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      username: input.generateCredentials ? input.email.split("@")[0] : null,
      hasLogin: Boolean(input.generateCredentials),
      mustChangePassword: Boolean(input.generateCredentials),
      specialization: input.specialization.trim(),
      status: "active",
      studentRating: null,
      ratingCount: 0,
      aiRating: null,
      attendanceRate: null,
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    setMentors((prev) => [created, ...prev]);
    const credentials: MentorCredentials | undefined = input.generateCredentials
      ? {
          username: created.username || created.id,
          email: created.email || null,
          phone: created.phone || null,
          tempPassword: `Uni${Math.floor(1000 + Math.random() * 9000)}Kp`,
          mustChangePassword: true,
          isReset: false,
        }
      : undefined;
    return { mentor: created, credentials };
  };

  const generateMentorCredentials = async (mentorId: string): Promise<MentorCredentials> => {
    if (!USE_MOCK_DATA) {
      const res = await v2Api.generateMentorCredentials(mentorId);
      setMentors((prev) =>
        prev.map((m) =>
          m.id === mentorId
            ? {
                ...m,
                username: res.credentials?.username || m.username,
                hasLogin: true,
                mustChangePassword: true,
              }
            : m
        )
      );
      return res.credentials as MentorCredentials;
    }
    const target = mentors.find((m) => m.id === mentorId);
    const creds: MentorCredentials = {
      username: target?.username || target?.email?.split("@")[0] || mentorId,
      email: target?.email || null,
      phone: target?.phone || null,
      tempPassword: `Uni${Math.floor(1000 + Math.random() * 9000)}Kp`,
      mustChangePassword: true,
      isReset: Boolean(target?.hasLogin),
    };
    setMentors((prev) =>
      prev.map((m) =>
        m.id === mentorId
          ? { ...m, username: creds.username, hasLogin: true, mustChangePassword: true }
          : m
      )
    );
    return creds;
  };

  const updateMentor = async (
    mentorId: string,
    patch: Partial<Pick<Mentor, "name" | "email" | "phone" | "specialization" | "status">>
  ): Promise<Mentor> => {
    if (!USE_MOCK_DATA) {
      const res = await v2Api.updateMentor(mentorId, patch);
      const mapped = mapApiMentor(res.mentor);
      setMentors((prev) => prev.map((m) => (m.id === mentorId ? { ...m, ...mapped } : m)));
      if (patch.name) {
        setBatches((prev) =>
          prev.map((b) => (b.mentorId === mentorId ? { ...b, mentorName: mapped.name } : b))
        );
      }
      if (mapped.status === "inactive") {
        setBatches((prev) =>
          prev.map((b) => (b.mentorId === mentorId ? { ...b, mentorId: null, mentorName: null } : b))
        );
      }
      return mapped;
    }
    let updated: Mentor | undefined;
    setMentors((prev) =>
      prev.map((m) => {
        if (m.id !== mentorId) return m;
        updated = { ...m, ...patch };
        return updated;
      })
    );
    if (patch.name) {
      setBatches((prev) =>
        prev.map((b) => (b.mentorId === mentorId ? { ...b, mentorName: patch.name! } : b))
      );
    }
    if (patch.status === "inactive") {
      setBatches((prev) =>
        prev.map((b) => (b.mentorId === mentorId ? { ...b, mentorId: null, mentorName: null } : b))
      );
    }
    if (!updated) throw new Error("Mentor not found.");
    return updated;
  };

  const removeMentor = async (mentorId: string): Promise<void> => {
    if (!USE_MOCK_DATA) {
      await v2Api.deleteMentor(mentorId);
    }
    setBatches((prev) =>
      prev.map((b) => (b.mentorId === mentorId ? { ...b, mentorId: null, mentorName: null } : b))
    );
    setMentors((prev) =>
      prev.map((m) => (m.id === mentorId ? { ...m, status: "inactive" } : m))
    );
  };

  const assignBatchToMentor = (batchId: string, mentorId: string) => {
    const targetName = mentors.find((m) => m.id === mentorId)?.name || null;
    setBatches((prev) =>
      prev.map((b) => (b.id === batchId ? { ...b, mentorId, mentorName: targetName } : b))
    );
    if (!USE_MOCK_DATA) {
      v2Api.assignBatchToMentor(mentorId, batchId).catch((err: any) => {
        setApiError(err?.message || "Failed to assign batch to mentor.");
        if (authUser) void loadLiveData(authUser, persona);
      });
    }
  };

  const unassignBatchFromMentor = (batchId: string) => {
    const previousMentorId = batches.find((b) => b.id === batchId)?.mentorId;
    setBatches((prev) =>
      prev.map((b) => (b.id === batchId ? { ...b, mentorId: null, mentorName: null } : b))
    );
    if (!USE_MOCK_DATA && previousMentorId) {
      v2Api.unassignBatchFromMentor(previousMentorId, batchId).catch((err: any) => {
        setApiError(err?.message || "Failed to unassign batch.");
        if (authUser) void loadLiveData(authUser, persona);
      });
    }
  };

  const transferBatchBetweenMentors = (batchId: string, toMentorId: string) => {
    const fromMentorId = batches.find((b) => b.id === batchId)?.mentorId;
    const targetName = mentors.find((m) => m.id === toMentorId)?.name || null;
    setBatches((prev) =>
      prev.map((b) =>
        b.id === batchId ? { ...b, mentorId: toMentorId, mentorName: targetName } : b
      )
    );
    if (!USE_MOCK_DATA) {
      const req = fromMentorId
        ? v2Api.transferBatchBetweenMentors(fromMentorId, batchId, toMentorId)
        : v2Api.assignBatchToMentor(toMentorId, batchId);
      req.catch((err: any) => {
        setApiError(err?.message || "Failed to transfer batch.");
        if (authUser) void loadLiveData(authUser, persona);
      });
    }
  };

  const addBatch = async (input: {
    name: string;
    code: string;
    pathway: string;
    schedule: string;
    startDate: string;
    capacity?: number;
  }): Promise<Batch> => {
    if (!USE_MOCK_DATA) {
      const res = await v2Api.createBatch({
        name: input.name.trim(),
        scheduleText: input.schedule.trim() || undefined,
        capacity: input.capacity ?? 45,
        status: "ACTIVE",
      });
      await refreshLiveData();
      return mapApiBatch(res.batch);
    }
    const created: Batch = {
      id: `bat_${Date.now()}`,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      mentorId: null,
      mentorName: null,
      pathway: input.pathway.trim(),
      schedule: input.schedule.trim(),
      startDate: input.startDate || new Date().toISOString().slice(0, 10),
      capacity: input.capacity ?? 45,
      status: "active",
      attendanceAvg: null,
      completionAvg: 0,
    };
    setBatches((prev) => [created, ...prev]);
    return created;
  };

  const removeBatch = async (batchId: string) => {
    if (!USE_MOCK_DATA) {
      await v2Api.deleteBatch(batchId);
      await refreshLiveData();
      return;
    }
    setBatches((prev) => prev.filter((b) => b.id !== batchId));
    setStudents((prev) => prev.filter((s) => s.batchId !== batchId));
  };

  const updateBatchInfo = async (
    batchId: string,
    patch: Partial<Pick<Batch, "name" | "schedule" | "status" | "capacity">>
  ) => {
    if (!USE_MOCK_DATA) {
      await v2Api.updateBatch(batchId, {
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.schedule !== undefined ? { scheduleText: patch.schedule } : {}),
        ...(patch.capacity !== undefined ? { capacity: patch.capacity } : {}),
        ...(patch.status !== undefined ? { status: patch.status.toUpperCase() } : {}),
      });
      await refreshLiveData();
      return;
    }
    setBatches((prev) => prev.map((b) => (b.id === batchId ? { ...b, ...patch } : b)));
  };

  const addStudentToBatch = async (
    batchId: string,
    input: { name: string; phone: string; email: string; rollNumber: string; collegeName: string }
  ): Promise<Student> => {
    if (!USE_MOCK_DATA) {
      const res = await v2Api.createAndAssignStudent(batchId, {
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email.trim() || undefined,
        rollNumber: input.rollNumber.trim() || undefined,
        collegeName: input.collegeName.trim() || undefined,
      });
      const created = mapApiStudent(res.student, batchId);
      setStudents((prev) =>
        prev.some((s) => s.id === created.id && s.batchId === batchId) ? prev : [created, ...prev]
      );
      return created;
    }
    const created: Student = {
      id: `stu_${Date.now()}`,
      name: input.name.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      rollNumber: input.rollNumber.trim().toUpperCase(),
      collegeName: input.collegeName.trim(),
      batchId,
      attendanceRate: null,
      assignmentScoreAvg: null,
      logbookHours: 0,
      telegramVerified: false,
    };
    setStudents((prev) => [created, ...prev]);
    return created;
  };

  const assignExistingStudentsToBatch = async (batchId: string, userIds: string[]) => {
    if (userIds.length === 0) return;
    if (!USE_MOCK_DATA) {
      await v2Api.assignStudentsToBatch(batchId, userIds);
      await syncBatchRoster(batchId);
      void refreshLiveData();
      return;
    }
    const idSet = new Set(userIds);
    setStudents((prev) => prev.map((s) => (idSet.has(s.id) ? { ...s, batchId } : s)));
  };

  const removeStudentFromBatch = (studentId: string, explicitBatchId?: string) => {
    const target = students.find(
      (s) => s.id === studentId && (!explicitBatchId || s.batchId === explicitBatchId)
    );
    const resolvedBatchId = explicitBatchId || target?.batchId;
    setStudents((prev) =>
      prev.filter((s) => !(s.id === studentId && (!resolvedBatchId || s.batchId === resolvedBatchId)))
    );
    if (resolvedBatchId) {
      setBatches((prev) =>
        prev.map((b) =>
          b.id === resolvedBatchId && b.studentCount !== undefined
            ? { ...b, studentCount: Math.max(0, b.studentCount - 1) }
            : b
        )
      );
    }
    if (!USE_MOCK_DATA && resolvedBatchId) {
      v2Api
        .removeStudentFromBatch(resolvedBatchId, studentId)
        .then(() => syncBatchRoster(resolvedBatchId))
        .catch((err: any) => {
          setApiError(err?.message || "Failed to remove student from batch.");
          void syncBatchRoster(resolvedBatchId);
        });
    }
  };

  const scheduleLecture = async (
    batchId: string,
    input: { title: string; date: string; time: string; durationMins: number; classLink?: string; videoUrl?: string; description?: string; autoCreateMeet?: boolean; hostEmail?: string; meetMeta?: any }
  ): Promise<Lecture> => {
    const cleanClassLink = input.classLink?.trim() || undefined;
    const combineDateAndTimeToIso = (dateStr?: string, timeStr?: string): string | undefined => {
      const cleanDate = String(dateStr || "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return undefined;
      const rawTime = String(timeStr || "").trim();
      let hh = 18;
      let mm = 0;
      const m12 = rawTime.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
      const m24 = rawTime.match(/^(\d{1,2}):(\d{2})$/);
      if (m12) {
        let h = parseInt(m12[1], 10);
        const min = parseInt(m12[2] || "0", 10);
        const mer = m12[3].toLowerCase();
        if (mer === "pm" && h < 12) h += 12;
        if (mer === "am" && h === 12) h = 0;
        if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
          hh = h;
          mm = min;
        }
      } else if (m24) {
        const h = parseInt(m24[1], 10);
        const min = parseInt(m24[2], 10);
        if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
          hh = h;
          mm = min;
        }
      }
      const d = new Date(`${cleanDate}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00+05:30`);
      return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
    };
    if (!USE_MOCK_DATA) {
      const scheduledAt = combineDateAndTimeToIso(input.date, input.time);
      const res = await v2Api.createLecture(batchId, {
        title: input.title.trim(),
        classLink: cleanClassLink,
        videoUrl: input.videoUrl?.trim() || undefined,
        durationMinutes: input.durationMins,
        date: input.date || undefined,
        time: input.time?.trim() || undefined,
        scheduledAt,
        description: input.description?.trim() || undefined,
        autoCreateMeet: input.autoCreateMeet,
        hostEmail: input.hostEmail?.trim() || undefined,
        meetMeta: input.meetMeta || undefined,
      });
      const created = mapApiLecture(res.lecture, batchId);
      setLectures((prev) => [created, ...prev]);
      trackEvent("lecture_scheduled", {
        category: "learning",
        entityType: "lecture",
        entityId: created.id,
        batchId,
        metadata: { title: created.title, durationMins: input.durationMins },
      });
      return created;
    }
    const created: Lecture = {
      id: `lec_${Date.now()}`,
      batchId,
      title: input.title.trim(),
      description: input.description?.trim() || undefined,
      classLink: cleanClassLink,
      videoUrl: input.videoUrl?.trim() || undefined,
      date: input.date,
      time: input.time,
      durationMins: input.durationMins,
      status: "scheduled",
      hasTranscript: false,
      attendanceCount: null,
    };
    setLectures((prev) => [created, ...prev]);
    return created;
  };

  const updateLectureVideoUrl = async (
    batchId: string,
    lectureId: string,
    videoUrl: string | null
  ): Promise<void> => {
    const clean = videoUrl?.trim() || "";
    if (!USE_MOCK_DATA) {
      const res = await v2Api.updateLectureVideoUrl(batchId, lectureId, clean || null);
      setLectures((prev) =>
        prev.map((l) => {
          if (l.id !== lectureId) return l;
          if (res.lecture) {
            const mapped = mapApiLecture(
              { ...res.lecture, hasTranscript: l.hasTranscript, meetMeta: l.meetMeta },
              batchId
            );
            return { ...l, videoUrl: mapped.videoUrl, status: mapped.status };
          }
          return { ...l, videoUrl: clean || undefined, status: clean ? "completed" : l.status };
        })
      );
      return;
    }
    setLectures((prev) =>
      prev.map((l) =>
        l.id === lectureId
          ? { ...l, videoUrl: clean || undefined, status: clean ? "completed" : "scheduled" }
          : l
      )
    );
  };

  const updateLectureSchedule = async (
    batchId: string,
    lectureId: string,
    input: { date: string; time: string; durationMins?: number }
  ): Promise<void> => {
    const cleanDate = input.date.trim();
    const cleanTime = input.time.trim();
    const durationMins = input.durationMins;
    let hh = 18;
    let mm = 0;
    const m12 = cleanTime.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
    const m24 = cleanTime.match(/^(\d{1,2}):(\d{2})$/);
    if (m12) {
      let h = parseInt(m12[1], 10);
      const min = parseInt(m12[2] || "0", 10);
      if (m12[3].toLowerCase() === "pm" && h < 12) h += 12;
      if (m12[3].toLowerCase() === "am" && h === 12) h = 0;
      if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
        hh = h;
        mm = min;
      }
    } else if (m24) {
      const h = parseInt(m24[1], 10);
      const min = parseInt(m24[2], 10);
      if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
        hh = h;
        mm = min;
      }
    }
    const isoDate = new Date(
      `${cleanDate}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00+05:30`
    );
    if (Number.isNaN(isoDate.getTime())) {
      throw new Error("Enter a valid date and time.");
    }
    if (!USE_MOCK_DATA) {
      const res = await v2Api.updateLecture(batchId, lectureId, {
        scheduledAt: isoDate.toISOString(),
        ...(durationMins ? { durationMinutes: durationMins } : {}),
      });
      setLectures((prev) =>
        prev.map((l) => {
          if (l.id !== lectureId) return l;
          const mapped = mapApiLecture(
            { ...res.lecture, hasTranscript: l.hasTranscript, meetMeta: l.meetMeta },
            batchId
          );
          return { ...l, date: mapped.date, time: mapped.time, durationMins: mapped.durationMins, status: mapped.status };
        })
      );
      return;
    }
    setLectures((prev) =>
      prev.map((l) =>
        l.id === lectureId
          ? {
              ...l,
              date: cleanDate,
              time: cleanTime,
              durationMins: durationMins ?? l.durationMins,
            }
          : l
      )
    );
  };

  const uploadStudyMaterial = async (
    batchId: string,
    input: { title: string; type: StudyMaterial["type"]; sizeLabel: string; url?: string; content?: string; file?: File }
  ): Promise<StudyMaterial> => {
    if (!USE_MOCK_DATA) {
      const res = input.file
        ? await v2Api.uploadMaterialFile(batchId, input.file, {
            title: input.title.trim(),
            type: input.type,
            content: input.content?.trim() || undefined,
          })
        : await v2Api.createMaterial(batchId, {
            title: input.title.trim(),
            type: input.type,
            url: input.url?.trim() || undefined,
            content: input.content?.trim() || undefined,
          });
      const created = mapApiMaterial(res.material, batchId);
      setMaterials((prev) => [created, ...prev]);
      return created;
    }
    const created: StudyMaterial = {
      id: `mat_${Date.now()}`,
      batchId,
      title: input.title.trim(),
      type: input.type,
      content: input.content?.trim() || undefined,
      resources: input.file
        ? [{ title: input.file.name, url: "", type: input.type }]
        : input.url?.trim()
        ? [{ title: input.title.trim(), url: input.url.trim(), type: input.type }]
        : [],
      uploadedBy: authUser?.name || "Admin",
      uploadedAt: new Date().toISOString().slice(0, 10),
      sizeLabel: input.sizeLabel.trim() || "1.2 MB",
    };
    setMaterials((prev) => [created, ...prev]);
    return created;
  };

  const deleteStudyMaterial = async (batchId: string, materialId: string): Promise<void> => {
    if (!USE_MOCK_DATA) {
      await v2Api.deleteMaterial(batchId, materialId);
    }
    setMaterials((prev) => prev.filter((m) => m.id !== materialId));
  };

  const createAssignment = async (
    batchId: string,
    input: { title: string; dueDate: string; maxMarks: number; description: string; attachmentUrl?: string }
  ): Promise<Assignment> => {
    if (!USE_MOCK_DATA) {
      const res = await v2Api.createAssignment(batchId, {
        title: input.title.trim(),
        dueDate: input.dueDate || undefined,
        maxMarks: input.maxMarks,
        description: input.description.trim() || undefined,
        attachmentUrl: input.attachmentUrl?.trim() || undefined,
      });
      const created = mapApiAssignment(res.assignment, batchId);
      setAssignments((prev) => [created, ...prev]);
      trackEvent("assignment_created", {
        category: "learning",
        entityType: "assignment",
        entityId: created.id,
        batchId,
        metadata: { title: created.title, maxMarks: created.maxMarks },
      });
      return created;
    }
    const created: Assignment = {
      id: `asg_${Date.now()}`,
      batchId,
      title: input.title.trim(),
      dueDate: input.dueDate,
      maxMarks: input.maxMarks,
      description: input.description.trim(),
      status: "published",
    };
    setAssignments((prev) => [created, ...prev]);
    return created;
  };

  const markLectureHasTranscript = (lectureId: string, summary: string) => {
    setLectures((prev) =>
      prev.map((l) =>
        l.id === lectureId
          ? {
              ...l,
              hasTranscript: true,
              transcriptSummary: summary.slice(0, 220),
              transcriptFull: summary,
            }
          : l
      )
    );
  };

  const clearLectureTranscript = (lectureId: string) => {
    setLectures((prev) =>
      prev.map((l) =>
        l.id === lectureId
          ? { ...l, hasTranscript: false, transcriptSummary: undefined, transcriptFull: undefined }
          : l
      )
    );
  };

  const reviewSubmission = (
    submissionId: string,
    status: AssignmentSubmission["status"],
    marks?: number,
    revisionNote?: string
  ) => {
    const sub = submissions.find((s) => s.id === submissionId);
    const asg = sub ? assignments.find((a) => a.id === sub.assignmentId) : undefined;
    trackEvent("assignment_reviewed", {
      category: "learning",
      entityType: "assignment",
      entityId: asg?.id || submissionId,
      batchId: asg?.batchId || null,
      metadata: { status, hasMarks: marks !== undefined },
    });
    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              status,
              marks: marks !== undefined ? marks : s.marks,
              revisionNote: revisionNote !== undefined ? revisionNote : s.revisionNote,
            }
          : s
      )
    );
    if (!USE_MOCK_DATA && asg?.batchId) {
      const apiStatus =
        status === "approved"
          ? "APPROVED"
          : status === "revision_requested"
          ? "REVISION_REQUESTED"
          : "NOT_REVIEWED";
      v2Api
        .reviewSubmission(asg.batchId, submissionId, {
          reviewStatus: apiStatus,
          adminComment: revisionNote,
          ...(marks !== undefined ? { marks } : {}),
        })
        .catch((err: any) => {
          setApiError(err?.message || "Failed to save submission review.");
          if (authUser) void loadLiveData(authUser, persona);
        });
    }
  };

  const reviewLogEntry = (
    logId: string,
    status: DailyLogEntry["status"],
    revisionNote?: string
  ) => {
    const entry = logs.find((l) => l.id === logId);
    trackEvent("logbook_entry_reviewed", {
      category: "learning",
      entityType: "logbook",
      entityId: logId,
      batchId: entry?.batchId || null,
      metadata: { status },
    });
    setLogs((prev) =>
      prev.map((l) =>
        l.id === logId
          ? {
              ...l,
              status,
              revisionNote: revisionNote !== undefined ? revisionNote : l.revisionNote,
            }
          : l
      )
    );
    if (!USE_MOCK_DATA && entry?.batchId) {
      const apiStatus = status === "approved" ? "VERIFIED" : "NEEDS_REVISION";
      v2Api
        .verifyLogbookEntry(entry.batchId, logId, {
          status: apiStatus,
          reviewerNote: revisionNote,
        })
        .catch((err: any) => {
          setApiError(err?.message || "Failed to update logbook verification.");
          if (authUser) void loadLiveData(authUser, persona);
        });
    }
  };

  const sendChatMessage = (
    batchId: string,
    studentId: string,
    senderRole: "mentor" | "admin" | "student",
    text: string,
    attachmentLabel?: string,
    channel: "mentor" | "admin" = "mentor"
  ) => {
    const senderName =
      senderRole === "admin"
        ? authUser?.name || "Admin"
        : senderRole === "mentor"
        ? authUser?.name || mentors.find((m) => m.id === activeMentorId)?.name || "Mentor"
        : authUser?.name || students.find((s) => s.id === studentId)?.name || "Student";
    const tempId = `msg_${Date.now()}`;
    const created: ChatMessage = {
      id: tempId,
      batchId,
      studentId,
      senderRole,
      channel,
      senderName,
      text: text.trim(),
      attachmentLabel: attachmentLabel?.trim() || undefined,
      sentAt: formatTimestamp(new Date().toISOString()),
      sentAtIso: new Date().toISOString(),
      status: "sent",
    };
    setMessages((prev) => [...prev, created]);
    trackEvent("message_sent", {
      category: "communication",
      entityType: "message",
      batchId,
      metadata: { senderRole, channel, hasAttachment: Boolean(attachmentLabel?.trim()) },
    });
    if (!USE_MOCK_DATA) {
      const apiChannel: "MENTOR" | "ADMIN" = channel === "admin" ? "ADMIN" : "MENTOR";
      const req =
        senderRole === "student"
          ? v2Api.sendStudentChat({ batchId, text: text.trim(), attachmentLabel, channel: apiChannel })
          : v2Api.sendBatchMessage(batchId, studentId, { text: text.trim(), attachmentLabel, channel: apiChannel });
      req
        .then((res) => {
          if (res?.message) {
            const saved = mapApiMessage(
              { ...res.message, senderName },
              batchId,
              studentId
            );
            setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
          }
        })
        .catch((err: any) => {
          setMessages((prev) => prev.filter((m) => m.id !== tempId));
          setApiError(err?.message || "Failed to send message.");
        });
    }
  };

  const createBroadcast = async (
    batchId: string,
    input: { title: string; message: string; channel: Broadcast["channel"] }
  ): Promise<Broadcast> => {
    const count = students.filter((s) => s.batchId === batchId).length;
    if (!USE_MOCK_DATA) {
      const res = await v2Api.createBatchBroadcast(batchId, {
        title: input.title.trim(),
        message: input.message.trim(),
        channel: input.channel,
      });
      const senderLabel = authUser?.name || (persona === "mentor" ? "Mentor" : "Admin");
      const mapped = mapApiBroadcast(
        {
          ...res.broadcast,
          channel: input.channel,
          sentBy: senderLabel,
          deliveredCount: res.broadcast?.deliveredCount ?? count,
        },
        batchId
      );
      setBroadcasts((prev) => [mapped, ...prev]);
      return mapped;
    }
    const created: Broadcast = {
      id: `bcast_${Date.now()}`,
      batchId,
      title: input.title.trim(),
      message: input.message.trim(),
      channel: input.channel,
      sentAt: formatTimestamp(new Date().toISOString()),
      sentBy: mentors.find((m) => m.id === activeMentorId)?.name || "Admin",
      deliveredCount: count,
    };
    setBroadcasts((prev) => [created, ...prev]);
    trackEvent("broadcast_sent", {
      category: "communication",
      entityType: "broadcast",
      batchId,
      metadata: { channel: input.channel, deliveredCount: count },
    });
    return created;
  };

  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const broadcastsRef = useRef(broadcasts);
  broadcastsRef.current = broadcasts;

  const sendGroupMessage = (
    batchId: string,
    senderRole: "mentor" | "student",
    text: string,
    attachmentLabel?: string
  ) => {
    const clean = text.trim();
    if (!clean) return;
    const senderUserId =
      senderRole === "student"
        ? activeStudentId || authUser?.id || "stu_unknown"
        : authUser?.id || "usr_4";
    const senderName =
      senderRole === "student"
        ? students.find((s) => s.id === activeStudentId)?.name || authUser?.name || "Student"
        : authUser?.name || "Mentor";
    const nextMsg: GroupChatMessage = {
      id: `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      batchId,
      senderUserId,
      senderName,
      senderRole,
      text: clean,
      attachmentLabel: attachmentLabel?.trim() || undefined,
      sentAtIso: new Date().toISOString(),
    };
    setGroupMessages((prev) => {
      const updated = [...prev, nextMsg];
      try {
        localStorage.setItem("unisole_mock_group_chat_v1", JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
      return updated;
    });
  };

  const markThreadRead = useCallback(
    (batchId: string, studentId: string, readerRole: "student" | "mentor" | "admin") => {
      // Central principle: Admin (or Mentor Masquerade) must NEVER mark Mentor Chat messages as read.
      if (readerRole === "admin" || (readerRole === "mentor" && masqueradeMentorId)) {
        return;
      }
      const hasUnread = messagesRef.current.some((m) => {
        if (m.batchId !== batchId || m.studentId !== studentId) return false;
        const isIncoming =
          readerRole === "student" ? m.senderRole !== "student" : m.senderRole === "student";
        return isIncoming && m.status !== "read";
      });
      if (!hasUnread) return;
      const nowIso = new Date().toISOString();
      setMessages((prev) =>
        prev.map((m) => {
          if (m.batchId !== batchId || m.studentId !== studentId) return m;
          const isIncoming =
            readerRole === "student" ? m.senderRole !== "student" : m.senderRole === "student";
          if (!isIncoming || m.status === "read") return m;
          return {
            ...m,
            status: "read" as const,
            deliveredAt: m.deliveredAt || nowIso,
            readAt: nowIso,
          };
        })
      );
      if (!USE_MOCK_DATA) {
        if (readerRole === "student") {
          v2Api.markStudentChatRead(batchId).catch(() => {});
        } else {
          v2Api.markBatchThreadRead(batchId, studentId, "MENTOR").catch(() => {});
        }
      }
    },
    [masqueradeMentorId]
  );

  const markBroadcastRead = useCallback((broadcastId: string, studentId: string) => {
    if (!studentId) return;
    const target = broadcastsRef.current.find((b) => b.id === broadcastId);
    if (!target) return;
    if ((target.readReceipts || []).some((r) => r.studentId === studentId)) return;
    const nowIso = new Date().toISOString();
    setBroadcasts((prev) =>
      prev.map((b) => {
        if (b.id !== broadcastId) return b;
        const existing = b.readReceipts || [];
        if (existing.some((r) => r.studentId === studentId)) return b;
        const updatedReceipts = [...existing, { studentId, readAt: nowIso }];
        return {
          ...b,
          readReceipts: updatedReceipts,
          seenCount: Math.max((b.seenCount || 0) + 1, updatedReceipts.length),
        };
      })
    );
    if (!USE_MOCK_DATA) {
      v2Api.markStudentAnnouncementRead(broadcastId).catch(() => {});
    }
  }, []);

  const submitAssignment = (
    assignmentId: string,
    studentId: string,
    artifactUrl: string,
    extras?: { text?: string; extraLinks?: string[]; attachments?: SubmissionAttachment[] }
  ) => {
    const existing = submissions.find(
      (s) => s.assignmentId === assignmentId && s.studentId === studentId
    );
    const cleanUrl = artifactUrl.trim();
    const cleanText = extras?.text?.trim() || undefined;
    const cleanExtraLinks =
      extras?.extraLinks && extras.extraLinks.length > 0 ? extras.extraLinks : undefined;
    const cleanAttachments =
      extras?.attachments && extras.attachments.length > 0 ? extras.attachments : undefined;
    trackEvent("assignment_submitted", {
      category: "learning",
      entityType: "assignment",
      entityId: assignmentId,
      metadata: { isResubmit: Boolean(existing), attachmentCount: cleanAttachments?.length || 0 },
    });
    if (existing) {
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === existing.id
            ? {
                ...s,
                artifactUrl: cleanUrl,
                text: cleanText !== undefined ? cleanText : s.text,
                extraLinks: cleanExtraLinks !== undefined ? cleanExtraLinks : s.extraLinks,
                attachments: cleanAttachments !== undefined ? cleanAttachments : s.attachments,
                status: "pending",
                submittedAt: "Just now",
              }
            : s
        )
      );
      return;
    }
    setSubmissions((prev) => [
      {
        id: `sub_${Date.now()}`,
        assignmentId,
        studentId,
        submittedAt: "Just now",
        artifactUrl: cleanUrl,
        text: cleanText,
        extraLinks: cleanExtraLinks,
        attachments: cleanAttachments,
        status: "pending",
      },
      ...prev,
    ]);
  };

  const saveStudentLogEntry = async (input: {
    id?: string;
    studentId: string;
    batchId: string;
    date: string;
    mode: DailyLogEntry["mode"];
    hours: number;
    summary: string;
  }): Promise<DailyLogEntry> => {
    if (!USE_MOCK_DATA && !input.id) {
      const batch = batches.find((b) => b.id === input.batchId);
      const activityType =
        input.mode === "Theory" ? "THEORY" : input.mode === "Field" ? "FIELD_WORK" : "PRACTICAL";
      const res = await v2Api.createStudentLogEntry({
        pathwayId: batch?.pathwayId || undefined,
        batchId: input.batchId,
        weekNumber: 1,
        entryDate: input.date,
        hoursCompleted: input.hours,
        activityType,
        summary: input.summary.trim(),
        status: "SUBMITTED",
      });
      const created = mapApiLogEntry(res.entry || res, input.batchId);
      setLogs((prev) => [created, ...prev]);
      setStudents((prev) =>
        prev.map((s) =>
          s.id === input.studentId ? { ...s, logbookHours: s.logbookHours + input.hours } : s
        )
      );
      return created;
    }
    if (input.id) {
      let updatedEntry: DailyLogEntry | null = null;
      setLogs((prev) =>
        prev.map((l) => {
          if (l.id !== input.id) return l;
          updatedEntry = {
            ...l,
            date: input.date,
            mode: input.mode,
            hours: input.hours,
            summary: input.summary.trim(),
            status: "pending",
          };
          return updatedEntry;
        })
      );
      return (
        updatedEntry || {
          id: input.id,
          studentId: input.studentId,
          batchId: input.batchId,
          date: input.date,
          mode: input.mode,
          hours: input.hours,
          summary: input.summary.trim(),
          status: "pending",
        }
      );
    }
    const created: DailyLogEntry = {
      id: `log_${Date.now()}`,
      studentId: input.studentId,
      batchId: input.batchId,
      date: input.date,
      mode: input.mode,
      hours: input.hours,
      summary: input.summary.trim(),
      status: "pending",
    };
    setLogs((prev) => [created, ...prev]);
    return created;
  };

  const verifyStudentTelegram = (studentId: string, handle: string) => {
    const trimmed = handle.trim();
    const clean = trimmed ? (trimmed.startsWith("@") ? trimmed : `@${trimmed}`) : undefined;
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId ? { ...s, telegramVerified: true, telegramHandle: clean } : s
      )
    );
  };

  return (
    <LmsStoreContext.Provider
      value={{
        persona,
        setPersona,
        activeMentorId,
        activeStudentId,
        masqueradeStudentId,
        masqueradeMentorId,
        masqueradeReturnPath,
        lastLogoutTarget,
        startMasquerade,
        startMentorMasquerade,
        exitMasquerade,
        isMockMode: USE_MOCK_DATA,
        apiBaseUrl: API_BASE,
        authUser,
        authLoading,
        dataLoading,
        apiError,
        clearApiError,
        handleLoginSuccess,
        logout,
        refreshLiveData,
        ensureBatchLoaded,
        adminOverview,
        syncBatchRoster,
        mentors,
        batches,
        students,
        lectures,
        materials,
        assignments,
        submissions,
        logs,
        messages,
        groupMessages,
        broadcasts,
        attendanceRecords,
        addMentor,
        generateMentorCredentials,
        updateMentor,
        removeMentor,
        assignBatchToMentor,
        unassignBatchFromMentor,
        transferBatchBetweenMentors,
        addBatch,
        removeBatch,
        updateBatchInfo,
        addStudentToBatch,
        assignExistingStudentsToBatch,
        removeStudentFromBatch,
        scheduleLecture,
        updateLectureVideoUrl,
        updateLectureSchedule,
        uploadStudyMaterial,
        deleteStudyMaterial,
        createAssignment,
        markLectureHasTranscript,
        clearLectureTranscript,
        reviewSubmission,
        reviewLogEntry,
        sendChatMessage,
        sendGroupMessage,
        markThreadRead,
        createBroadcast,
        markBroadcastRead,
        submitAssignment,
        saveStudentLogEntry,
        verifyStudentTelegram,
      }}
    >
      {children}
    </LmsStoreContext.Provider>
  );
};

export function useLmsStore(): LmsStoreContextValue {
  const ctx = useContext(LmsStoreContext);
  if (!ctx) throw new Error("useLmsStore must be used inside LmsStoreProvider");
  return ctx;
}
