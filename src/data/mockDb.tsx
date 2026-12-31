import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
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
  mapApiBatch,
  mapApiBroadcast,
  mapApiMentor,
  mapApiMessage,
  mapApiStudent,
  resolveUserPersona,
} from "@/lib/v2Mappers";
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

const INITIAL_MENTORS: Mentor[] = [
  {
    id: "mnt_1",
    name: "Aarav Sharma",
    email: "aarav@unisole.org",
    phone: "+91 98160 11223",
    specialization: "Python & GenAI Engineering",
    status: "active",
    studentRating: 4.8,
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

interface LmsStoreContextValue {
  persona: PersonaRole;
  setPersona: (role: PersonaRole) => void;
  activeMentorId: string;
  activeStudentId: string;
  masqueradeStudentId: string | null;
  startMasquerade: (studentId: string) => void;
  exitMasquerade: () => void;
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
  logout: () => void;
  refreshLiveData: () => Promise<void>;
  mentors: Mentor[];
  batches: Batch[];
  students: Student[];
  lectures: Lecture[];
  materials: StudyMaterial[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  logs: DailyLogEntry[];
  messages: ChatMessage[];
  broadcasts: Broadcast[];
  addMentor: (input: { name: string; email: string; phone: string; specialization: string }) => Promise<Mentor>;
  removeMentor: (mentorId: string) => void;
  assignBatchToMentor: (batchId: string, mentorId: string) => void;
  unassignBatchFromMentor: (batchId: string) => void;
  transferBatchBetweenMentors: (batchId: string, toMentorId: string) => void;
  addBatch: (input: { name: string; code: string; pathway: string; schedule: string; startDate: string; capacity?: number }) => Promise<Batch>;
  removeBatch: (batchId: string) => Promise<void>;
  updateBatchInfo: (batchId: string, patch: Partial<Pick<Batch, "name" | "schedule" | "status" | "capacity">>) => Promise<void>;
  addStudentToBatch: (batchId: string, input: { name: string; phone: string; email: string; rollNumber: string; collegeName: string }) => Student;
  assignExistingStudentsToBatch: (batchId: string, userIds: string[]) => Promise<void>;
  removeStudentFromBatch: (studentId: string) => void;
  scheduleLecture: (batchId: string, input: { title: string; date: string; time: string; durationMins: number }) => Lecture;
  uploadStudyMaterial: (batchId: string, input: { title: string; type: StudyMaterial["type"]; sizeLabel: string }) => StudyMaterial;
  createAssignment: (batchId: string, input: { title: string; dueDate: string; maxMarks: number; description: string }) => Assignment;
  reviewSubmission: (submissionId: string, status: AssignmentSubmission["status"], marks?: number, revisionNote?: string) => void;
  reviewLogEntry: (logId: string, status: DailyLogEntry["status"], revisionNote?: string) => void;
  sendChatMessage: (batchId: string, studentId: string, senderRole: "mentor" | "student", text: string, attachmentLabel?: string) => void;
  createBroadcast: (batchId: string, input: { title: string; message: string; channel: Broadcast["channel"] }) => Broadcast;
  submitAssignment: (assignmentId: string, studentId: string, artifactUrl: string) => void;
  saveStudentLogEntry: (input: { id?: string; studentId: string; batchId: string; date: string; mode: DailyLogEntry["mode"]; hours: number; summary: string }) => DailyLogEntry;
  verifyStudentTelegram: (studentId: string, handle: string) => void;
}

const LmsStoreContext = createContext<LmsStoreContextValue | null>(null);

export const LmsStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [persona, setPersona] = useState<PersonaRole>("admin");
  const [activeMentorId, setActiveMentorId] = useState<string>("mnt_1");
  const [activeStudentId, setActiveStudentId] = useState<string>("stu_1");
  const [masqueradeStudentId, setMasqueradeStudentId] = useState<string | null>(null);

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(!USE_MOCK_DATA);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [mentors, setMentors] = useState<Mentor[]>(USE_MOCK_DATA ? INITIAL_MENTORS : []);
  const [batches, setBatches] = useState<Batch[]>(USE_MOCK_DATA ? INITIAL_BATCHES : []);
  const [students, setStudents] = useState<Student[]>(USE_MOCK_DATA ? INITIAL_STUDENTS : []);
  const [lectures, setLectures] = useState<Lecture[]>(USE_MOCK_DATA ? INITIAL_LECTURES : []);
  const [materials, setMaterials] = useState<StudyMaterial[]>(USE_MOCK_DATA ? INITIAL_MATERIALS : []);
  const [assignments, setAssignments] = useState<Assignment[]>(USE_MOCK_DATA ? INITIAL_ASSIGNMENTS : []);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>(USE_MOCK_DATA ? INITIAL_SUBMISSIONS : []);
  const [logs, setLogs] = useState<DailyLogEntry[]>(USE_MOCK_DATA ? INITIAL_LOGS : []);
  const [messages, setMessages] = useState<ChatMessage[]>(USE_MOCK_DATA ? INITIAL_MESSAGES : []);
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>(USE_MOCK_DATA ? INITIAL_BROADCASTS : []);

  const clearApiError = useCallback(() => setApiError(null), []);

  const loadLiveData = useCallback(async (user: AuthUser, effectiveRole?: PersonaRole) => {
    if (USE_MOCK_DATA) return;
    setDataLoading(true);
    setApiError(null);
    const role = effectiveRole || resolveUserPersona(user);
    try {
      if (role === "student" || user.isImpersonation) {
        const dash = await v2Api.getStudentDashboard().catch(() => null);
        const [chatRes, annRes] = await Promise.all([
          v2Api.getStudentChat().catch(() => ({ messages: [] })),
          v2Api.getStudentAnnouncements().catch(() => ({ announcements: [], broadcasts: [] })),
        ]);
        const studentRecord: Student = {
          id: user.id,
          name: dash?.student?.name || user.name || "Student",
          phone: dash?.student?.phone || user.phone || "",
          email: dash?.student?.email || user.email || "",
          rollNumber: dash?.student?.rollNumber || "—",
          collegeName: dash?.student?.collegeName || "Unisole Partner College",
          batchId: dash?.batch?.id || dash?.student?.batchId || "",
          attendanceRate: Number(dash?.attendanceRate ?? dash?.metrics?.attendanceRate ?? 0),
          assignmentScoreAvg: Number(dash?.assignmentScoreAvg ?? 0),
          logbookHours: Number(dash?.stats?.logbookHours ?? dash?.logbookHours ?? 0),
          telegramVerified: Boolean(dash?.telegramVerified ?? false),
        };
        setStudents([studentRecord]);
        setActiveStudentId(studentRecord.id);
        if (dash?.batch) {
          setBatches([mapApiBatch(dash.batch)]);
        } else {
          setBatches([]);
        }
        const chatList = Array.isArray(chatRes?.messages) ? chatRes.messages : [];
        setMessages(chatList.map((m: any) => mapApiMessage(m, studentRecord.batchId, studentRecord.id)));
        const annList = Array.isArray(annRes?.announcements)
          ? annRes.announcements
          : Array.isArray(annRes?.broadcasts)
          ? annRes.broadcasts
          : [];
        setBroadcasts(annList.map((b: any) => mapApiBroadcast(b, studentRecord.batchId)));
      } else {
        const [mentorsRes, batchesRes] = await Promise.all([
          role === "admin"
            ? v2Api.listMentors()
            : v2Api.listMentors().catch(() => ({ mentors: [] })),
          v2Api.listBatches(),
        ]);
        const mappedMentors = (mentorsRes.mentors || []).map(mapApiMentor);
        const allMappedBatches = (batchesRes.batches || []).map(mapApiBatch);
        const mappedBatches =
          role === "mentor"
            ? allMappedBatches.filter((b) => !b.mentorId || b.mentorId === user.id)
            : allMappedBatches;
        setMentors(mappedMentors);
        setBatches(mappedBatches);
        if (role === "mentor") {
          setActiveMentorId(user.id);
        } else if (mappedMentors[0]) {
          setActiveMentorId(mappedMentors[0].id);
        }

        // Fetch rosters for up to 10 active batches in parallel
        const targetBatches = mappedBatches.slice(0, 10);
        const rosterResults = await Promise.all(
          targetBatches.map(async (batch) => {
            try {
              const res = await v2Api.getBatchStudents(batch.id);
              return (res.students || []).map((s: any) => mapApiStudent(s, batch.id));
            } catch {
              return [];
            }
          })
        );
        const allStudents = rosterResults.flat();
        setStudents(allStudents);
        if (allStudents[0]) setActiveStudentId(allStudents[0].id);
      }
    } catch (err: any) {
      setApiError(err?.message || "Failed to load data from backend API.");
    } finally {
      setDataLoading(false);
    }
  }, []);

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
        if (user.isImpersonation) {
          setMasqueradeStudentId(user.id);
        }
        return loadLiveData(user, nextPersona);
      })
      .catch(() => {
        if (cancelled) return;
        setStoredToken(null);
        setStoredRefreshToken(null);
        if (typeof window !== "undefined") localStorage.removeItem(PORTAL_MODE_KEY);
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
    }
    setAuthUser(user);
    setPersona(nextPersona);
    if (user.isImpersonation) {
      setMasqueradeStudentId(user.id);
    } else {
      setMasqueradeStudentId(null);
    }
    setApiError(null);
    void loadLiveData(user, nextPersona);
  };

  const logout = () => {
    setStoredToken(null);
    setStoredRefreshToken(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem(ADMIN_BACKUP_TOKEN_KEY);
      localStorage.removeItem(PORTAL_MODE_KEY);
    }
    setAuthUser(null);
    setMasqueradeStudentId(null);
    setMentors([]);
    setBatches([]);
    setStudents([]);
    setMessages([]);
    setBroadcasts([]);
    setApiError(null);
  };

  const refreshLiveData = async () => {
    if (authUser) {
      await loadLiveData(authUser, persona);
    }
  };

  const startMasquerade = (studentId: string) => {
    if (USE_MOCK_DATA) {
      setMasqueradeStudentId(studentId);
      setActiveStudentId(studentId);
      setPersona("student");
      return;
    }
    const currentToken = getStoredToken();
    if (currentToken && typeof window !== "undefined") {
      localStorage.setItem(ADMIN_BACKUP_TOKEN_KEY, currentToken);
    }
    v2Api
      .impersonateStudent(studentId)
      .then((res) => {
        const nextToken = res.token || res.accessToken;
        if (nextToken) {
          setStoredToken(nextToken);
          setMasqueradeStudentId(studentId);
          setActiveStudentId(studentId);
          setPersona("student");
          void v2Api.me().then((u) => {
            setAuthUser(u);
            void loadLiveData(u);
          });
        }
      })
      .catch((err: any) => {
        setApiError(err?.message || "Failed to start masquerade session.");
      });
  };

  const exitMasquerade = () => {
    if (USE_MOCK_DATA) {
      setMasqueradeStudentId(null);
      setPersona("admin");
      return;
    }
    v2Api.stopImpersonation().catch(() => {});
    const backup =
      typeof window !== "undefined" ? localStorage.getItem(ADMIN_BACKUP_TOKEN_KEY) : null;
    if (backup) {
      setStoredToken(backup);
      localStorage.removeItem(ADMIN_BACKUP_TOKEN_KEY);
    }
    setMasqueradeStudentId(null);
    setPersona("admin");
    void v2Api
      .me()
      .then((u) => {
        setAuthUser(u);
        void loadLiveData(u);
      })
      .catch(() => logout());
  };

  const addMentor = async (input: {
    name: string;
    email: string;
    phone: string;
    specialization: string;
  }): Promise<Mentor> => {
    if (!USE_MOCK_DATA) {
      const res = await v2Api.createMentor(input);
      const mapped = mapApiMentor(res.mentor);
      setMentors((prev) => [mapped, ...prev]);
      return mapped;
    }
    const created: Mentor = {
      id: `mnt_${Date.now()}`,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      specialization: input.specialization.trim(),
      status: "active",
      studentRating: 5.0,
      aiRating: 4.8,
      attendanceRate: 100,
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    setMentors((prev) => [created, ...prev]);
    return created;
  };

  const removeMentor = (mentorId: string) => {
    setBatches((prev) => prev.map((b) => (b.mentorId === mentorId ? { ...b, mentorId: null } : b)));
    setMentors((prev) => prev.filter((m) => m.id !== mentorId));
    if (!USE_MOCK_DATA) {
      v2Api.deleteMentor(mentorId).catch((err: any) => {
        setApiError(err?.message || "Failed to remove mentor.");
        if (authUser) void loadLiveData(authUser);
      });
    }
  };

  const assignBatchToMentor = (batchId: string, mentorId: string) => {
    setBatches((prev) => prev.map((b) => (b.id === batchId ? { ...b, mentorId } : b)));
    if (!USE_MOCK_DATA) {
      v2Api.assignBatchToMentor(mentorId, batchId).catch((err: any) => {
        setApiError(err?.message || "Failed to assign batch to mentor.");
        if (authUser) void loadLiveData(authUser);
      });
    }
  };

  const unassignBatchFromMentor = (batchId: string) => {
    const previousMentorId = batches.find((b) => b.id === batchId)?.mentorId;
    setBatches((prev) => prev.map((b) => (b.id === batchId ? { ...b, mentorId: null } : b)));
    if (!USE_MOCK_DATA && previousMentorId) {
      v2Api.unassignBatchFromMentor(previousMentorId, batchId).catch((err: any) => {
        setApiError(err?.message || "Failed to unassign batch.");
        if (authUser) void loadLiveData(authUser);
      });
    }
  };

  const transferBatchBetweenMentors = (batchId: string, toMentorId: string) => {
    const fromMentorId = batches.find((b) => b.id === batchId)?.mentorId;
    setBatches((prev) => prev.map((b) => (b.id === batchId ? { ...b, mentorId: toMentorId } : b)));
    if (!USE_MOCK_DATA && fromMentorId) {
      v2Api
        .transferBatchBetweenMentors(fromMentorId, batchId, toMentorId)
        .catch((err: any) => {
          setApiError(err?.message || "Failed to transfer batch.");
          if (authUser) void loadLiveData(authUser);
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
      pathway: input.pathway.trim(),
      schedule: input.schedule.trim(),
      startDate: input.startDate || new Date().toISOString().slice(0, 10),
      capacity: input.capacity ?? 45,
      status: "active",
      attendanceAvg: 100,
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

  const addStudentToBatch = (
    batchId: string,
    input: { name: string; phone: string; email: string; rollNumber: string; collegeName: string }
  ): Student => {
    const created: Student = {
      id: `stu_${Date.now()}`,
      name: input.name.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      rollNumber: input.rollNumber.trim().toUpperCase(),
      collegeName: input.collegeName.trim(),
      batchId,
      attendanceRate: 100,
      assignmentScoreAvg: 0,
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
      await refreshLiveData();
      return;
    }
    const idSet = new Set(userIds);
    setStudents((prev) =>
      prev.map((s) => (idSet.has(s.id) ? { ...s, batchId } : s))
    );
  };

  const removeStudentFromBatch = (studentId: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
  };

  const scheduleLecture = (
    batchId: string,
    input: { title: string; date: string; time: string; durationMins: number }
  ): Lecture => {
    const created: Lecture = {
      id: `lec_${Date.now()}`,
      batchId,
      title: input.title.trim(),
      date: input.date,
      time: input.time,
      durationMins: input.durationMins,
      status: "scheduled",
      hasTranscript: false,
      attendanceCount: 0,
    };
    setLectures((prev) => [created, ...prev]);
    return created;
  };

  const uploadStudyMaterial = (
    batchId: string,
    input: { title: string; type: StudyMaterial["type"]; sizeLabel: string }
  ): StudyMaterial => {
    const created: StudyMaterial = {
      id: `mat_${Date.now()}`,
      batchId,
      title: input.title.trim(),
      type: input.type,
      uploadedBy: "Aarav Sharma",
      uploadedAt: new Date().toISOString().slice(0, 10),
      sizeLabel: input.sizeLabel.trim() || "1.2 MB",
    };
    setMaterials((prev) => [created, ...prev]);
    return created;
  };

  const createAssignment = (
    batchId: string,
    input: { title: string; dueDate: string; maxMarks: number; description: string }
  ): Assignment => {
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

  const reviewSubmission = (
    submissionId: string,
    status: AssignmentSubmission["status"],
    marks?: number,
    revisionNote?: string
  ) => {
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
  };

  const reviewLogEntry = (
    logId: string,
    status: DailyLogEntry["status"],
    revisionNote?: string
  ) => {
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
  };

  const sendChatMessage = (
    batchId: string,
    studentId: string,
    senderRole: "mentor" | "student",
    text: string,
    attachmentLabel?: string
  ) => {
    const senderName =
      senderRole === "mentor"
        ? authUser?.name || mentors.find((m) => m.id === activeMentorId)?.name || "Mentor"
        : authUser?.name || students.find((s) => s.id === studentId)?.name || "Student";
    const created: ChatMessage = {
      id: `msg_${Date.now()}`,
      batchId,
      studentId,
      senderRole,
      senderName,
      text: text.trim(),
      attachmentLabel: attachmentLabel?.trim() || undefined,
      sentAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((prev) => [...prev, created]);
    if (!USE_MOCK_DATA) {
      const req =
        senderRole === "student"
          ? v2Api.sendStudentChat({ batchId, text: text.trim(), attachmentLabel })
          : v2Api.sendBatchMessage(batchId, studentId, { text: text.trim(), attachmentLabel });
      req.catch((err: any) => {
        setApiError(err?.message || "Failed to send message.");
      });
    }
  };

  const createBroadcast = (
    batchId: string,
    input: { title: string; message: string; channel: Broadcast["channel"] }
  ): Broadcast => {
    const count = students.filter((s) => s.batchId === batchId).length;
    const created: Broadcast = {
      id: `bcast_${Date.now()}`,
      batchId,
      title: input.title.trim(),
      message: input.message.trim(),
      channel: input.channel,
      sentAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      sentBy: mentors.find((m) => m.id === activeMentorId)?.name || "Admin",
      deliveredCount: count,
    };
    setBroadcasts((prev) => [created, ...prev]);
    if (!USE_MOCK_DATA) {
      v2Api
        .createBatchBroadcast(batchId, {
          title: input.title.trim(),
          message: input.message.trim(),
          channel: input.channel,
        })
        .catch((err: any) => {
          setApiError(err?.message || "Failed to send broadcast.");
        });
    }
    return created;
  };

  const submitAssignment = (assignmentId: string, studentId: string, artifactUrl: string) => {
    const existing = submissions.find(
      (s) => s.assignmentId === assignmentId && s.studentId === studentId
    );
    if (existing) {
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === existing.id
            ? { ...s, artifactUrl: artifactUrl.trim(), status: "pending", submittedAt: "Just now" }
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
        artifactUrl: artifactUrl.trim(),
        status: "pending",
      },
      ...prev,
    ]);
  };

  const saveStudentLogEntry = (input: {
    id?: string;
    studentId: string;
    batchId: string;
    date: string;
    mode: DailyLogEntry["mode"];
    hours: number;
    summary: string;
  }): DailyLogEntry => {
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
    const clean = handle.trim().startsWith("@") ? handle.trim() : `@${handle.trim()}`;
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
        startMasquerade,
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
        mentors,
        batches,
        students,
        lectures,
        materials,
        assignments,
        submissions,
        logs,
        messages,
        broadcasts,
        addMentor,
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
        uploadStudyMaterial,
        createAssignment,
        reviewSubmission,
        reviewLogEntry,
        sendChatMessage,
        createBroadcast,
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

