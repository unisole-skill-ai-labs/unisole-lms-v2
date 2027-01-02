import rawScheduleData from "@/data/mockSchedule.json";
import type {
  ScheduleConflict,
  ScheduleDay,
  ScheduleSeries,
} from "@/types/schedule";

const STORAGE_KEY = "unisole_lms_v2_central_schedule_v1";

export const SCHEDULE_DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const SCHEDULE_DAY_SHORT = ["M", "T", "W", "T", "F", "S"] as const;

export const PROGRAM_STYLE_MAP: Record<
  ScheduleSeries["program"],
  { borderLeft: string; dot: string; chip: string }
> = {
  BCA: {
    borderLeft: "border-l-blue-500",
    dot: "bg-blue-500",
    chip: "bg-blue-50 text-blue-700 border-blue-200",
  },
  "B.Sc": {
    borderLeft: "border-l-violet-500",
    dot: "bg-violet-500",
    chip: "bg-violet-50 text-violet-700 border-violet-200",
  },
  BA: {
    borderLeft: "border-l-emerald-500",
    dot: "bg-emerald-500",
    chip: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  "B.Com": {
    borderLeft: "border-l-amber-500",
    dot: "bg-amber-500",
    chip: "bg-amber-50 text-amber-700 border-amber-200",
  },
};

export function loadScheduleSeries(): ScheduleSeries[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as ScheduleSeries[];
      }
    }
  } catch {
    // ignore corrupt localStorage
  }
  return (rawScheduleData as ScheduleSeries[]).map((item) => ({
    ...item,
    days: [...item.days],
    exceptions: [...item.exceptions],
    history: [...item.history],
  }));
}

export function saveScheduleSeries(series: ScheduleSeries[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(series));
  } catch {
    // ignore storage quota errors
  }
}

export function resetScheduleSeries(): ScheduleSeries[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return (rawScheduleData as ScheduleSeries[]).map((item) => ({
    ...item,
    days: [...item.days],
    exceptions: [...item.exceptions],
    history: [...item.history],
  }));
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(":").map((n) => parseInt(n, 10));
  if (Number.isNaN(hRaw)) return hhmm;
  const suffix = hRaw >= 12 ? "PM" : "AM";
  const hour12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  const mins = Number.isNaN(mRaw) || mRaw === 0 ? "" : `:${String(mRaw).padStart(2, "0")}`;
  return `${hour12}${mins} ${suffix}`;
}

export function formatTimeRange(startTime: string, endTime: string): string {
  return `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`;
}

export function formatDaysLabel(days: ScheduleDay[]): string {
  if (days.length === 0) return "No days set";
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (sorted.length === 5 && sorted[0] === 0 && sorted[4] === 4) return "Mon–Fri";
  if (sorted.length === 6 && sorted[0] === 0 && sorted[5] === 5) return "Mon–Sat";
  return sorted.map((d) => SCHEDULE_DAY_LABELS[d]).join(", ");
}

export function detectMentorConflicts(
  seriesList: ScheduleSeries[]
): Map<string, ScheduleConflict> {
  const map = new Map<string, ScheduleConflict>();
  const active = seriesList.filter((s) => s.status !== "cancelled");

  for (let i = 0; i < active.length; i += 1) {
    for (let j = i + 1; j < active.length; j += 1) {
      const a = active[i];
      const b = active[j];
      if (a.mentorName.toLowerCase() !== b.mentorName.toLowerCase()) continue;

      const overlappingDays = a.days.filter((d) => b.days.includes(d));
      if (overlappingDays.length === 0) continue;

      const aStart = toMinutes(a.startTime);
      const aEnd = toMinutes(a.endTime);
      const bStart = toMinutes(b.startTime);
      const bEnd = toMinutes(b.endTime);

      if (aStart < bEnd && bStart < aEnd) {
        const add = (src: ScheduleSeries, other: ScheduleSeries) => {
          const existing = map.get(src.id);
          if (existing) {
            if (!existing.conflictingWithIds.includes(other.id)) {
              existing.conflictingWithIds.push(other.id);
            }
            for (const d of overlappingDays) {
              if (!existing.overlappingDays.includes(d)) {
                existing.overlappingDays.push(d);
              }
            }
          } else {
            map.set(src.id, {
              seriesId: src.id,
              conflictingWithIds: [other.id],
              overlappingDays: [...overlappingDays],
              mentorName: src.mentorName,
            });
          }
        };
        add(a, b);
        add(b, a);
      }
    }
  }
  return map;
}

export function formatRelativeTimestamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function getBatchScheduleLabel(series: ScheduleSeries): string {
  const time = formatTimeRange(series.startTime, series.endTime);
  const days = formatDaysLabel(series.days);
  return `${days} · ${time} IST`;
}
