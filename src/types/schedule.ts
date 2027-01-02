export type ScheduleStatus = "confirmed" | "tbd" | "rescheduled" | "cancelled";

export type ScheduleProgram = "BCA" | "B.Sc" | "BA" | "B.Com";

/** 0 = Mon, 1 = Tue, 2 = Wed, 3 = Thu, 4 = Fri, 5 = Sat */
export type ScheduleDay = 0 | 1 | 2 | 3 | 4 | 5;

export interface ScheduleHistoryEntry {
  id: string;
  timestamp: string;
  actor: string;
  summary: string;
}

export interface ScheduleSessionException {
  id: string;
  /** ISO date YYYY-MM-DD */
  date: string;
  dayIndex: ScheduleDay;
  status: "rescheduled" | "cancelled";
  newStartTime?: string;
  newEndTime?: string;
  reason?: string;
}

/**
 * Frontend-first Single Source of Truth for a batch's schedule.
 * Phase 1 (Local JSON): Stored in src/data/mockSchedule.json + localStorage.
 * Phase 2 (Backend mapping): Will sync with recurring_slots + lecture exceptions.
 */
export interface ScheduleSeries {
  id: string;
  batchId: string;
  batchCode: string;
  batchName: string;
  program: ScheduleProgram;
  mentorId: string;
  mentorName: string;
  studentCount: number;
  capacity: number;
  days: ScheduleDay[];
  /** 24h format "HH:MM" in IST */
  startTime: string;
  /** 24h format "HH:MM" in IST */
  endTime: string;
  status: ScheduleStatus;
  previousTimeLabel?: string;
  note?: string;
  /** Reserved Phase 2 hook for Google Meet integration */
  meetingHookStatus: "not_linked" | "ready" | "live";
  meetingLink?: string;
  exceptions: ScheduleSessionException[];
  history: ScheduleHistoryEntry[];
  updatedAt: string;
}

export interface ScheduleConflict {
  seriesId: string;
  conflictingWithIds: string[];
  overlappingDays: ScheduleDay[];
  mentorName: string;
}

export type ScheduleViewMode = "unified" | "snippets" | "agenda";

export type ScheduleStatusFilter =
  | "all"
  | "conflict"
  | "rescheduled"
  | "tbd"
  | "cancelled";

export type ScheduleEditScope = "single" | "series";
