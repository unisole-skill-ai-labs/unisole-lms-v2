import React, { createContext, useContext, useState } from "react";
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
  addMentor: (input: { name: string; email: string; phone: string; specialization: string }) => Mentor;
  removeMentor: (mentorId: string) => void;
  assignBatchToMentor: (batchId: string, mentorId: string) => void;
  unassignBatchFromMentor: (batchId: string) => void;
  transferBatchBetweenMentors: (batchId: string, toMentorId: string) => void;
  addBatch: (input: { name: string; code: string; pathway: string; schedule: string; startDate: string }) => Batch;
  removeBatch: (batchId: string) => void;
  updateBatchInfo: (batchId: string, patch: Partial<Pick<Batch, "name" | "schedule" | "status">>) => void;
  addStudentToBatch: (batchId: string, input: { name: string; phone: string; email: string; rollNumber: string; collegeName: string }) => Student;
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
  const [activeMentorId] = useState<string>("mnt_1");
  const [activeStudentId, setActiveStudentId] = useState<string>("stu_1");
  const [masqueradeStudentId, setMasqueradeStudentId] = useState<string | null>(null);

  const [mentors, setMentors] = useState<Mentor[]>(INITIAL_MENTORS);
  const [batches, setBatches] = useState<Batch[]>(INITIAL_BATCHES);
  const [students, setStudents] = useState<Student[]>(INITIAL_STUDENTS);
  const [lectures, setLectures] = useState<Lecture[]>(INITIAL_LECTURES);
  const [materials, setMaterials] = useState<StudyMaterial[]>(INITIAL_MATERIALS);
  const [assignments, setAssignments] = useState<Assignment[]>(INITIAL_ASSIGNMENTS);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>(INITIAL_SUBMISSIONS);
  const [logs, setLogs] = useState<DailyLogEntry[]>(INITIAL_LOGS);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>(INITIAL_BROADCASTS);

  const startMasquerade = (studentId: string) => {
    setMasqueradeStudentId(studentId);
    setActiveStudentId(studentId);
    setPersona("student");
  };

  const exitMasquerade = () => {
    setMasqueradeStudentId(null);
    setPersona("admin");
  };

  const addMentor = (input: { name: string; email: string; phone: string; specialization: string }): Mentor => {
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
  };

  const assignBatchToMentor = (batchId: string, mentorId: string) => {
    setBatches((prev) => prev.map((b) => (b.id === batchId ? { ...b, mentorId } : b)));
  };

  const unassignBatchFromMentor = (batchId: string) => {
    setBatches((prev) => prev.map((b) => (b.id === batchId ? { ...b, mentorId: null } : b)));
  };

  const transferBatchBetweenMentors = (batchId: string, toMentorId: string) => {
    setBatches((prev) => prev.map((b) => (b.id === batchId ? { ...b, mentorId: toMentorId } : b)));
  };

  const addBatch = (input: {
    name: string;
    code: string;
    pathway: string;
    schedule: string;
    startDate: string;
  }): Batch => {
    const created: Batch = {
      id: `bat_${Date.now()}`,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      mentorId: null,
      pathway: input.pathway.trim(),
      schedule: input.schedule.trim(),
      startDate: input.startDate || new Date().toISOString().slice(0, 10),
      status: "active",
      attendanceAvg: 100,
      completionAvg: 0,
    };
    setBatches((prev) => [created, ...prev]);
    return created;
  };

  const removeBatch = (batchId: string) => {
    setBatches((prev) => prev.filter((b) => b.id !== batchId));
    setStudents((prev) => prev.filter((s) => s.batchId !== batchId));
  };

  const updateBatchInfo = (
    batchId: string,
    patch: Partial<Pick<Batch, "name" | "schedule" | "status">>
  ) => {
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
        ? mentors.find((m) => m.id === activeMentorId)?.name || "Mentor"
        : students.find((s) => s.id === studentId)?.name || "Student";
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

