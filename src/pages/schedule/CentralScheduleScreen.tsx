import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  History,
  LayoutGrid,
  List,
  RotateCcw,
  Users,
  Video,
  X,
} from "lucide-react";
import { useLmsStore } from "@/data/mockDb";
import { v2Api } from "@/lib/v2Api";
import {
  PROGRAM_STYLE_MAP,
  SCHEDULE_DAY_LABELS,
  SCHEDULE_DAY_SHORT,
  detectMentorConflicts,
  formatDaysLabel,
  formatRelativeTimestamp,
  formatTime12h,
  formatTimeRange,
  getBatchScheduleLabel,
  loadScheduleSeries,
  resetScheduleSeries,
  saveScheduleSeries,
  toMinutes,
} from "@/data/scheduleStore";
import { PageHeader, StatusBadge } from "@/components/ui/Primitives";
import { smoothEase } from "@/components/ui/Motion";
import type { PersonaRole } from "@/types/lms";
import type {
  ScheduleDay,
  ScheduleEditScope,
  ScheduleSeries,
  ScheduleStatusFilter,
  ScheduleViewMode,
} from "@/types/schedule";

const STATUS_BADGE_MAP: Record<
  ScheduleSeries["status"],
  { label: string; tone: "success" | "neutral" | "warning" | "info" | "violet" }
> = {
  confirmed: { label: "Confirmed", tone: "success" },
  tbd: { label: "Timing TBD", tone: "neutral" },
  rescheduled: { label: "Rescheduled", tone: "warning" },
  cancelled: { label: "Cancelled", tone: "warning" },
};

const WEEK_DATES = [
  { dayIndex: 0 as ScheduleDay, label: "Mon", date: "2027-01-04", num: 4 },
  { dayIndex: 1 as ScheduleDay, label: "Tue", date: "2027-01-05", num: 5 },
  { dayIndex: 2 as ScheduleDay, label: "Wed", date: "2027-01-06", num: 6 },
  { dayIndex: 3 as ScheduleDay, label: "Thu", date: "2027-01-07", num: 7 },
  { dayIndex: 4 as ScheduleDay, label: "Fri", date: "2027-01-08", num: 8 },
  { dayIndex: 5 as ScheduleDay, label: "Sat", date: "2027-01-09", num: 9 },
];

export const CentralScheduleScreen: React.FC = () => {
  const { persona, masqueradeStudentId, masqueradeMentorId, authUser, isMockMode } = useLmsStore();
  const effectiveRole: PersonaRole = masqueradeStudentId
    ? "student"
    : masqueradeMentorId
    ? "mentor"
    : persona;

  const isMobileDefault =
    typeof window !== "undefined" ? window.innerWidth < 768 : false;

  const [seriesList, setSeriesList] = useState<ScheduleSeries[]>(() =>
    isMockMode ? loadScheduleSeries() : []
  );
  const [apiLoading, setApiLoading] = useState(!isMockMode);
  const [apiError, setApiError] = useState<string | null>(null);
  const [savingApi, setSavingApi] = useState(false);
  const [linkingMeet, setLinkingMeet] = useState(false);
  const [viewMode, setViewMode] = useState<ScheduleViewMode>(() =>
    effectiveRole === "student" || isMobileDefault ? "agenda" : "unified"
  );
  const [statusFilter, setStatusFilter] = useState<ScheduleStatusFilter>("all");
  const [selectedMentor, setSelectedMentor] = useState<string>("ALL");
  const [selectedId, setSelectedId] = useState<string>("sch_bcom_market");
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // Lean edit drawer state
  const [isEditing, setIsEditing] = useState(false);
  const [editStart, setEditStart] = useState("18:00");
  const [editEnd, setEditEnd] = useState("19:00");
  const [editDays, setEditDays] = useState<ScheduleDay[]>([0, 1, 2, 3, 4]);
  const [editScope, setEditScope] = useState<ScheduleEditScope>("series");
  const [editDate, setEditDate] = useState("2027-01-07");
  const [editNote, setEditNote] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isMockMode) {
      saveScheduleSeries(seriesList);
    }
  }, [seriesList, isMockMode]);

  useEffect(() => {
    if (isMockMode) {
      setSeriesList(loadScheduleSeries());
      setApiLoading(false);
      setApiError(null);
      return;
    }
    let cancelled = false;
    setApiLoading(true);
    setApiError(null);
    v2Api
      .getSchedule()
      .then((res) => {
        if (cancelled) return;
        const rows = Array.isArray(res.series) ? (res.series as ScheduleSeries[]) : [];
        setSeriesList(rows);
        if (rows.length > 0) {
          setSelectedId((prev) => (rows.some((r) => r.id === prev) ? prev : rows[0].id));
        }
      })
      .catch((err: any) => {
        if (!cancelled) setApiError(err?.message || "Failed to load schedule from backend.");
      })
      .finally(() => {
        if (!cancelled) setApiLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isMockMode]);

  useEffect(() => {
    if (!feedbackMsg) return;
    const t = window.setTimeout(() => setFeedbackMsg(null), 2600);
    return () => window.clearTimeout(t);
  }, [feedbackMsg]);

  // Role-scoped visible base list (backend already scopes in live mode)
  const roleScopedSeries = useMemo(() => {
    if (!isMockMode) return seriesList;
    if (effectiveRole === "admin") return seriesList;
    if (effectiveRole === "mentor") {
      const targetName = (authUser?.name || "").trim().toLowerCase();
      const matched = targetName
        ? seriesList.filter((s) => s.mentorName.toLowerCase().includes(targetName))
        : [];
      // Demo fallback in JSON preview mode so mentors with 0 exact name matches see multi-batch UX
      return matched.length > 0
        ? matched
        : seriesList.filter((s) => s.mentorName === "Ajay Mokta");
    }
    // Student sees only their batch (demo fallback to BCA GenAI B2 with rescheduled/regular examples)
    return seriesList.filter((s) => s.batchCode === "BCA-G2" || s.batchCode === "BCA-ML").slice(0, 1);
  }, [seriesList, effectiveRole, authUser?.name, isMockMode]);

  const conflictsMap = useMemo(
    () => detectMentorConflicts(seriesList),
    [seriesList]
  );

  const mentors = useMemo(
    () => Array.from(new Set(roleScopedSeries.map((s) => s.mentorName))),
    [roleScopedSeries]
  );

  const counts = useMemo(() => {
    let overlap = 0;
    let rescheduled = 0;
    let tbd = 0;
    let cancelled = 0;
    for (const s of roleScopedSeries) {
      if (conflictsMap.has(s.id)) overlap += 1;
      if (s.status === "rescheduled") rescheduled += 1;
      if (s.status === "tbd") tbd += 1;
      if (s.status === "cancelled") cancelled += 1;
    }
    return { all: roleScopedSeries.length, overlap, rescheduled, tbd, cancelled };
  }, [roleScopedSeries, conflictsMap]);

  const filteredSeries = useMemo(() => {
    return roleScopedSeries.filter((s) => {
      if (selectedMentor !== "ALL" && s.mentorName !== selectedMentor) return false;
      if (statusFilter === "all") return true;
      if (statusFilter === "conflict") return conflictsMap.has(s.id);
      return s.status === statusFilter;
    });
  }, [roleScopedSeries, selectedMentor, statusFilter, conflictsMap]);

  const selectedSeries = useMemo(() => {
    return (
      roleScopedSeries.find((s) => s.id === selectedId) ||
      filteredSeries[0] ||
      roleScopedSeries[0] ||
      null
    );
  }, [roleScopedSeries, filteredSeries, selectedId]);

  const timeSlots = useMemo(() => {
    const unique = new Set<string>();
    for (const s of filteredSeries) unique.add(s.startTime);
    return Array.from(unique).sort((a, b) => toMinutes(a) - toMinutes(b));
  }, [filteredSeries]);

  const actorLabel =
    effectiveRole === "admin"
      ? authUser?.name || "Admin"
      : effectiveRole === "mentor"
      ? authUser?.name || "Mentor"
      : "Student";

  const openInspector = (item: ScheduleSeries) => {
    setSelectedId(item.id);
    setIsEditing(false);
    setEditStart(item.startTime);
    setEditEnd(item.endTime);
    setEditDays([...item.days]);
    setEditNote("");
    if (window.innerWidth < 1024) setMobileSheetOpen(true);
  };

  const startEditing = (item: ScheduleSeries) => {
    setEditStart(item.startTime);
    setEditEnd(item.endTime);
    setEditDays([...item.days]);
    setEditScope("series");
    setEditDate("2027-01-07");
    setEditNote("");
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeries) return;
    if (toMinutes(editEnd) <= toMinutes(editStart)) {
      setFeedbackMsg("End time must be after start time.");
      return;
    }

    if (!isMockMode) {
      setSavingApi(true);
      try {
        const res =
          editScope === "single"
            ? await v2Api.upsertScheduleException(selectedSeries.batchId, {
                date: editDate,
                dayIndex: (WEEK_DATES.find((d) => d.date === editDate)?.dayIndex ?? 3) as number,
                status: "rescheduled",
                newStartTime: editStart,
                newEndTime: editEnd,
                reason: editNote.trim() || undefined,
              })
            : await v2Api.updateScheduleSeries(selectedSeries.batchId, {
                days: editDays.length > 0 ? [...editDays].sort((a, b) => a - b) : selectedSeries.days,
                startTime: editStart,
                endTime: editEnd,
                status: "rescheduled",
                note: editNote.trim() || `Updated to ${formatTimeRange(editStart, editEnd)} IST`,
              });
        setSeriesList(res.series as ScheduleSeries[]);
        setIsEditing(false);
        setFeedbackMsg(
          editScope === "single" ? "Single class updated in database." : "Recurring schedule saved to database."
        );
      } catch (err: any) {
        setFeedbackMsg(err?.message || "Failed to save schedule update.");
      } finally {
        setSavingApi(false);
      }
      return;
    }

    const nowIso = new Date().toISOString();
    const oldRange = formatTimeRange(selectedSeries.startTime, selectedSeries.endTime);
    const newRange = formatTimeRange(editStart, editEnd);
    const reasonText = editNote.trim() ? ` (${editNote.trim()})` : "";

    setSeriesList((prev) =>
      prev.map((item) => {
        if (item.id !== selectedSeries.id) return item;
        if (editScope === "single") {
          const dateObj = WEEK_DATES.find((d) => d.date === editDate);
          const dayIdx = (dateObj?.dayIndex ?? 3) as ScheduleDay;
          return {
            ...item,
            status: "rescheduled",
            exceptions: [
              ...item.exceptions.filter((ex) => ex.date !== editDate),
              {
                id: `ex_${Date.now()}`,
                date: editDate,
                dayIndex: dayIdx,
                status: "rescheduled",
                newStartTime: editStart,
                newEndTime: editEnd,
                reason: editNote.trim() || undefined,
              },
            ],
            history: [
              {
                id: `h_${Date.now()}`,
                timestamp: nowIso,
                actor: actorLabel,
                summary: `Moved ${editDate} class only: ${oldRange} → ${newRange}${reasonText}`,
              },
              ...item.history,
            ],
            updatedAt: nowIso,
          };
        }

        return {
          ...item,
          days: editDays.length > 0 ? [...editDays].sort((a, b) => a - b) : item.days,
          startTime: editStart,
          endTime: editEnd,
          previousTimeLabel: oldRange !== newRange ? oldRange : item.previousTimeLabel,
          status: "rescheduled",
          note: editNote.trim() || `Updated to ${newRange} IST`,
          history: [
            {
              id: `h_${Date.now()}`,
              timestamp: nowIso,
              actor: actorLabel,
              summary: `Updated series: ${oldRange} → ${newRange}, ${formatDaysLabel(editDays)}${reasonText}`,
            },
            ...item.history,
          ],
          updatedAt: nowIso,
        };
      })
    );
    setIsEditing(false);
    setFeedbackMsg(
      editScope === "single"
        ? "Single class updated in local JSON."
        : "Recurring schedule updated in local JSON."
    );
  };

  const handleConfirmTiming = async (item: ScheduleSeries) => {
    if (!isMockMode) {
      setSavingApi(true);
      try {
        const res = await v2Api.updateScheduleSeries(item.batchId, {
          status: "confirmed",
          note: "Timing locked & visible to all",
        });
        setSeriesList(res.series as ScheduleSeries[]);
        setFeedbackMsg(`${item.batchCode} timing confirmed.`);
      } catch (err: any) {
        setFeedbackMsg(err?.message || "Failed to confirm timing.");
      } finally {
        setSavingApi(false);
      }
      return;
    }
    const nowIso = new Date().toISOString();
    setSeriesList((prev) =>
      prev.map((s) =>
        s.id !== item.id
          ? s
          : {
              ...s,
              status: "confirmed",
              note: "Timing locked & visible to all",
              history: [
                {
                  id: `h_${Date.now()}`,
                  timestamp: nowIso,
                  actor: actorLabel,
                  summary: `Confirmed timing: ${getBatchScheduleLabel(s)}`,
                },
                ...s.history,
              ],
              updatedAt: nowIso,
            }
      )
    );
    setFeedbackMsg(`${item.batchCode} timing confirmed.`);
  };

  const handleToggleCancel = async (item: ScheduleSeries) => {
    const restoring = item.status === "cancelled";
    if (!isMockMode) {
      setSavingApi(true);
      try {
        const res = await v2Api.updateScheduleSeries(item.batchId, {
          status: restoring ? "confirmed" : "cancelled",
          note: restoring
            ? "Class restored — visible to students & mentor"
            : "Cancelled with visible notice (never silently deleted)",
        });
        setSeriesList(res.series as ScheduleSeries[]);
        setFeedbackMsg(restoring ? "Schedule restored." : "Marked cancelled with visible notice.");
      } catch (err: any) {
        setFeedbackMsg(err?.message || "Failed to update cancellation status.");
      } finally {
        setSavingApi(false);
      }
      return;
    }
    const nowIso = new Date().toISOString();
    setSeriesList((prev) =>
      prev.map((s) =>
        s.id !== item.id
          ? s
          : {
              ...s,
              status: restoring ? "confirmed" : "cancelled",
              note: restoring
                ? "Class restored — visible to students & mentor"
                : "Cancelled with visible notice (never silently deleted)",
              history: [
                {
                  id: `h_${Date.now()}`,
                  timestamp: nowIso,
                  actor: actorLabel,
                  summary: restoring
                    ? "Restored cancelled schedule"
                    : "Cancelled class (reason visible in calendar)",
                },
                ...s.history,
              ],
              updatedAt: nowIso,
            }
      )
    );
    setFeedbackMsg(restoring ? "Schedule restored." : "Marked cancelled with visible notice.");
  };

  const handleLinkMeet = async (item: ScheduleSeries) => {
    if (isMockMode) {
      setFeedbackMsg("Switch to Local/Staging/Production to create a live Google Meet link.");
      return;
    }
    setLinkingMeet(true);
    try {
      const res = await v2Api.linkScheduleMeet(item.batchId);
      setSeriesList(res.series as ScheduleSeries[]);
      setFeedbackMsg(`Linked Google Meet to ${item.batchCode}.`);
    } catch (err: any) {
      setFeedbackMsg(err?.message || "Failed to link Google Meet.");
    } finally {
      setLinkingMeet(false);
    }
  };

  const handleResetDemo = () => {
    if (!isMockMode) {
      setApiLoading(true);
      v2Api
        .getSchedule()
        .then((res) => {
          setSeriesList(res.series as ScheduleSeries[]);
          setFeedbackMsg("Refreshed from database.");
        })
        .catch((err: any) => setFeedbackMsg(err?.message || "Failed to refresh."))
        .finally(() => setApiLoading(false));
      return;
    }
    const fresh = resetScheduleSeries();
    setSeriesList(fresh);
    setStatusFilter("all");
    setSelectedMentor("ALL");
    setIsEditing(false);
    setFeedbackMsg("Reset to default local JSON seed.");
  };

  const pageTitle =
    effectiveRole === "admin"
      ? "Central Schedule & Calendar"
      : effectiveRole === "mentor"
      ? "My Teaching Schedule"
      : "My Class Schedule";

  const pageSubtitle =
    effectiveRole === "admin"
      ? isMockMode
        ? "Single source of truth for all batches & mentors (IST) · Mock JSON preview."
        : "Single source of truth for all active batches & mentors (IST) · Connected to database."
      : effectiveRole === "mentor"
      ? "Your assigned batch timings, overlaps & updates in one place (IST)."
      : "Live view of your batch classes, timing changes & notices (IST).";

  const canEdit = effectiveRole === "admin" || effectiveRole === "mentor";

  const renderInspectorContent = () => {
    if (!selectedSeries) {
      return (
        <div className="py-10 text-center text-xs text-slate-500">
          Select any batch card or calendar slot to inspect details &amp; change history.
        </div>
      );
    }
    const conflict = conflictsMap.get(selectedSeries.id);
    const conflictNames = conflict
      ? conflict.conflictingWithIds
          .map((cid) => seriesList.find((x) => x.id === cid)?.batchCode || cid)
          .join(", ")
      : "";
    const statusInfo = STATUS_BADGE_MAP[selectedSeries.status];
    const progStyle = PROGRAM_STYLE_MAP[selectedSeries.program];

    return (
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={`inline-block h-2 w-2 rounded-full ${progStyle.dot}`} />
              <span className="font-mono text-[11px] font-semibold text-slate-500">
                {selectedSeries.batchCode} · {selectedSeries.program}
              </span>
            </div>
            <h2 className="mt-1 text-sm font-semibold leading-snug text-slate-900">
              {selectedSeries.batchName}
            </h2>
          </div>
          <StatusBadge label={statusInfo.label} tone={statusInfo.tone} />
        </div>

        {/* Overlap Alert */}
        {conflict && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Same-Mentor Overlap Detected</p>
              <p className="mt-0.5">
                {conflict.mentorName} also has <strong>{conflictNames}</strong> at the same time on{" "}
                {formatDaysLabel(conflict.overlappingDays)}.
              </p>
            </div>
          </div>
        )}

        {/* Quick facts */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5">
            <p className="text-[11px] text-slate-500">Mentor</p>
            <p className="mt-0.5 font-semibold text-slate-900 truncate">
              {selectedSeries.mentorName}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5">
            <p className="text-[11px] text-slate-500">Enrolled</p>
            <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
              {selectedSeries.studentCount} / {selectedSeries.capacity}
            </p>
          </div>
        </div>

        {/* Single Source of Truth Timing Box */}
        <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            <span>Master Schedule (IST)</span>
          </div>
          <p className="font-mono text-sm font-semibold tabular-nums text-slate-900">
            {selectedSeries.previousTimeLabel && selectedSeries.status === "rescheduled" && (
              <span className="mr-1.5 text-xs font-normal text-slate-400 line-through">
                {selectedSeries.previousTimeLabel}
              </span>
            )}
            {formatTimeRange(selectedSeries.startTime, selectedSeries.endTime)}
          </p>
          <p className="text-slate-600">{formatDaysLabel(selectedSeries.days)}</p>
          {selectedSeries.note && (
            <p className="pt-1 text-[11px] text-slate-500">{selectedSeries.note}</p>
          )}
        </div>

        {/* Google Meet Link (Live Workspace Hook) */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <Video className="h-3.5 w-3.5 text-emerald-600" />
            Google Meet
          </span>
          {selectedSeries.meetingLink ? (
            <a
              href={selectedSeries.meetingLink}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
            >
              Join Meet
            </a>
          ) : canEdit && !isMockMode ? (
            <button
              type="button"
              onClick={() => void handleLinkMeet(selectedSeries)}
              disabled={linkingMeet}
              className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
            >
              {linkingMeet ? "Linking..." : "Link Meet"}
            </button>
          ) : (
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 border border-slate-200">
              Not Linked
            </span>
          )}
        </div>

        {/* Edit Form OR Action Buttons */}
        {canEdit && (
          <div className="border-t border-slate-200/80 pt-3">
            {isEditing ? (
              <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-900">Update Timing</p>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                </div>

                {/* Scope toggle */}
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                  {(["series", "single"] as ScheduleEditScope[]).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setEditScope(sc)}
                      className={`rounded-md py-1.5 text-[11px] font-medium transition ${
                        editScope === sc
                          ? "bg-white text-indigo-700 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {sc === "series" ? "All Recurring" : "Single Date"}
                    </button>
                  ))}
                </div>

                {editScope === "single" ? (
                  <div className="flex flex-wrap gap-1.5">
                    {WEEK_DATES.map((d) => (
                      <button
                        key={d.date}
                        type="button"
                        onClick={() => setEditDate(d.date)}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${
                          editDate === d.date
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-white text-slate-600"
                        }`}
                      >
                        {d.label} {d.num}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex gap-1">
                    {SCHEDULE_DAY_LABELS.map((lbl, idx) => {
                      const d = idx as ScheduleDay;
                      const active = editDays.includes(d);
                      return (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() =>
                            setEditDays((prev) =>
                              prev.includes(d)
                                ? prev.filter((x) => x !== d)
                                : [...prev, d]
                            )
                          }
                          className={`flex-1 rounded-lg border py-1 text-[11px] font-medium transition ${
                            active
                              ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                              : "border-slate-200 bg-white text-slate-500"
                          }`}
                        >
                          {lbl[0]}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-500">Start (IST)</span>
                    <input
                      type="time"
                      value={editStart}
                      onChange={(e) => setEditStart(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
                      required
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-500">End (IST)</span>
                    <input
                      type="time"
                      value={editEnd}
                      onChange={(e) => setEditEnd(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
                      required
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-500">Short Reason (optional)</span>
                  <input
                    type="text"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="e.g. Lab clash / student poll"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </label>

                <button
                  type="submit"
                  disabled={savingApi}
                  className="w-full rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition disabled:opacity-60"
                >
                  {savingApi ? "Saving..." : "Save Schedule Change"}
                </button>
              </form>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => startEditing(selectedSeries)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-indigo-300 hover:text-indigo-700 transition"
                  >
                    Move Time
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleCancel(selectedSeries)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      selectedSeries.status === "cancelled"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                    }`}
                  >
                    {selectedSeries.status === "cancelled" ? "Restore Class" : "Cancel Class"}
                  </button>
                </div>
                {selectedSeries.status === "tbd" && (
                  <button
                    type="button"
                    onClick={() => handleConfirmTiming(selectedSeries)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm Timing
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Change History */}
        <div className="border-t border-slate-200/80 pt-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <History className="h-3.5 w-3.5" />
            Change History
          </div>
          <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {selectedSeries.history.map((h) => (
              <li
                key={h.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
              >
                <p className="text-slate-800 leading-snug">{h.summary}</p>
                <p className="mt-1 font-mono text-[10px] text-slate-500">
                  {h.actor} · {formatRelativeTimestamp(h.timestamp)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={pageTitle}
        subtitle={pageSubtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Data source indicator */}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                isMockMode
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              {isMockMode ? "Mock JSON Preview" : apiLoading ? "Loading Live DB..." : "Live Database"}
            </span>
            {apiError && !isMockMode && (
              <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700">
                {apiError}
              </span>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm hover:border-slate-300 hover:text-slate-900"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset JSON
              </button>
            )}
          </div>
        }
      />

      {/* Toast feedback */}
      <AnimatePresence>
        {feedbackMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800"
          >
            {feedbackMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toolbar: View switcher + Zero-dropdown Status pills */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: "all" as const, label: `All (${counts.all})` },
            { key: "conflict" as const, label: `Overlaps (${counts.overlap})`, danger: counts.overlap > 0 },
            { key: "rescheduled" as const, label: `Rescheduled (${counts.rescheduled})` },
            { key: "tbd" as const, label: `Timing TBD (${counts.tbd})` },
            { key: "cancelled" as const, label: `Cancelled (${counts.cancelled})` },
          ].map((pill) => {
            const active = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                    : pill.danger
                    ? "border-red-200 bg-red-50 text-red-700 hover:border-red-300"
                    : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* View switcher */}
        {effectiveRole !== "student" && (
          <div className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {[
              { key: "unified" as const, label: "Unified Week", icon: <Calendar className="h-3.5 w-3.5" /> },
              { key: "snippets" as const, label: `Snippets (${filteredSeries.length})`, icon: <LayoutGrid className="h-3.5 w-3.5" /> },
              { key: "agenda" as const, label: "Agenda", icon: <List className="h-3.5 w-3.5" /> },
            ].map((tab) => {
              const active = viewMode === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setViewMode(tab.key)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-indigo-50 text-indigo-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Mentor Click-Chips (Admin only — replaces heavy dropdowns!) */}
      {effectiveRole === "admin" && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <span className="mr-1 whitespace-nowrap text-xs font-medium text-slate-500">
            Mentors:
          </span>
          <button
            type="button"
            onClick={() => setSelectedMentor("ALL")}
            className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-xs transition ${
              selectedMentor === "ALL"
                ? "border-indigo-300 bg-indigo-50 font-semibold text-indigo-700"
                : "border-slate-200 bg-white text-slate-600 hover:text-slate-900"
            }`}
          >
            All ({mentors.length})
          </button>
          {mentors.map((m) => {
            const batchCount = roleScopedSeries.filter((s) => s.mentorName === m).length;
            const hasClash = roleScopedSeries.some(
              (s) => s.mentorName === m && conflictsMap.has(s.id)
            );
            const active = selectedMentor === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setSelectedMentor(active ? "ALL" : m)}
                className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-xs transition ${
                  active
                    ? "border-indigo-300 bg-indigo-50 font-semibold text-indigo-700"
                    : hasClash
                    ? "border-red-200 bg-red-50 font-medium text-red-700"
                    : "border-slate-200 bg-white text-slate-600 hover:text-slate-900"
                }`}
              >
                {m.split(" ")[0]} ({batchCount}){hasClash ? " !" : ""}
              </button>
            );
          })}
        </div>
      )}

      {/* Program Color Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
        {(["BCA", "B.Sc", "BA", "B.Com"] as ScheduleSeries["program"][]).map((prog) => (
          <span key={prog} className="inline-flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-sm ${PROGRAM_STYLE_MAP[prog].dot}`} />
            {prog}
          </span>
        ))}
        <span className="ml-auto hidden sm:inline">
          Dashed card = Timing TBD · Red outline = Same-mentor overlap
        </span>
      </div>

      {/* Main Layout: View Canvas + Right Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 min-w-0">
          {filteredSeries.length === 0 ? (
            <div className="bento-surface rounded-2xl p-10 text-center text-sm text-slate-500">
              No batches match the active filter chips. Click <strong>All</strong> to reset.
            </div>
          ) : viewMode === "unified" ? (
            <div className="bento-surface rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500">
                      <th className="w-20 p-3 text-left font-semibold">IST</th>
                      {WEEK_DATES.map((d) => (
                        <th
                          key={d.date}
                          className="border-l border-slate-200/80 p-3 text-left font-semibold"
                        >
                          <span>{d.label}</span>
                          <span className="ml-1 font-mono text-[11px] font-normal text-slate-400">
                            {d.num}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {timeSlots.map((slot) => {
                      const slotItems = filteredSeries.filter((s) => s.startTime === slot);
                      return (
                        <tr
                          key={slot}
                          className="border-b border-slate-200/80 last:border-b-0 align-top"
                        >
                          <td className="p-3 font-mono text-[11px] font-semibold tabular-nums text-slate-500 whitespace-nowrap">
                            {formatTime12h(slot)}
                          </td>
                          {WEEK_DATES.map((d) => {
                            const dayItems = slotItems.filter((s) =>
                              s.days.includes(d.dayIndex)
                            );
                            return (
                              <td
                                key={d.date}
                                className="min-w-[104px] border-l border-slate-200/80 p-1.5 space-y-1.5"
                              >
                                {dayItems.map((item) => {
                                  const conflict = conflictsMap.has(item.id);
                                  const isSelected = selectedSeries?.id === item.id;
                                  const prog = PROGRAM_STYLE_MAP[item.program];
                                  const ex = item.exceptions.find((e) => e.date === d.date);
                                  const isCancelledDay =
                                    item.status === "cancelled" || ex?.status === "cancelled";

                                  return (
                                    <button
                                      key={item.id}
                                      type="button"
                                      onClick={() => openInspector(item)}
                                      className={`w-full rounded-lg border border-l-[3px] p-1.5 text-left transition ${prog.borderLeft} ${
                                        isSelected
                                          ? "ring-2 ring-indigo-500/40 border-indigo-400"
                                          : ""
                                      } ${
                                        conflict
                                          ? "border-red-300 bg-red-50/70"
                                          : item.status === "tbd"
                                          ? "border-dashed border-slate-300 bg-slate-50"
                                          : item.status === "rescheduled" || ex?.status === "rescheduled"
                                          ? "border-amber-300 bg-amber-50/60"
                                          : isCancelledDay
                                          ? "border-slate-200 bg-slate-50 opacity-70"
                                          : "border-slate-200 bg-white hover:border-indigo-300"
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <span
                                          className={`font-semibold text-slate-900 truncate ${
                                            isCancelledDay ? "line-through text-slate-500" : ""
                                          }`}
                                        >
                                          {item.batchCode}
                                        </span>
                                        {conflict && (
                                          <AlertTriangle className="h-3 w-3 shrink-0 text-red-600" />
                                        )}
                                      </div>
                                      <p className="truncate text-[10px] text-slate-500">
                                        {item.mentorName.split(" ")[0]}
                                      </p>
                                    </button>
                                  );
                                })}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : viewMode === "snippets" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredSeries.map((item) => {
                const conflict = conflictsMap.has(item.id);
                const statusInfo = STATUS_BADGE_MAP[item.status];
                const prog = PROGRAM_STYLE_MAP[item.program];
                const isSelected = selectedSeries?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openInspector(item)}
                    className={`rounded-2xl border border-l-4 p-4 text-left transition bento-surface ${prog.borderLeft} ${
                      isSelected ? "ring-2 ring-indigo-500/35 border-indigo-300" : "bento-surface-hover"
                    } ${
                      conflict
                        ? "border-red-300"
                        : item.status === "tbd"
                        ? "border-dashed border-slate-300"
                        : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {item.batchName}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                          <span>{item.mentorName}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Users className="h-3 w-3" />
                            {item.studentCount}
                          </span>
                        </p>
                      </div>
                      {conflict ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 whitespace-nowrap">
                          <AlertTriangle className="h-3 w-3" />
                          Overlap
                        </span>
                      ) : (
                        <StatusBadge label={statusInfo.label} tone={statusInfo.tone} />
                      )}
                    </div>

                    {/* Mini M-T-W-T-F-S calendar strip */}
                    <div className="mt-3 grid grid-cols-6 gap-1">
                      {SCHEDULE_DAY_SHORT.map((letter, idx) => {
                        const d = idx as ScheduleDay;
                        const active = item.days.includes(d);
                        const hasCancelEx = item.exceptions.some(
                          (e) => e.dayIndex === d && e.status === "cancelled"
                        );
                        return (
                          <div
                            key={`${item.id}_d_${idx}`}
                            className={`rounded-md border py-1 text-center font-mono text-[11px] font-medium ${
                              !active
                                ? "border-transparent text-slate-300"
                                : hasCancelEx || item.status === "cancelled"
                                ? "border-red-200 bg-red-50 text-red-600 line-through"
                                : conflict
                                ? "border-red-200 bg-red-50/70 text-red-700"
                                : item.status === "tbd"
                                ? "border-dashed border-slate-300 text-slate-500"
                                : "border-slate-200 bg-slate-50 text-slate-800"
                            }`}
                          >
                            {letter}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {item.previousTimeLabel && item.status === "rescheduled" && (
                          <span className="mr-1 font-normal text-slate-400 line-through">
                            {item.previousTimeLabel}
                          </span>
                        )}
                        {formatTimeRange(item.startTime, item.endTime)}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${prog.chip}`}>
                        {item.program}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            /* Mobile-First Agenda Feed */
            <div className="space-y-4">
              <div className="bento-surface rounded-2xl p-3">
                <div className="grid grid-cols-6 gap-1.5 text-center">
                  {WEEK_DATES.map((d, idx) => (
                    <div
                      key={d.date}
                      className={`rounded-xl py-2 text-xs ${
                        idx === 3
                          ? "bg-indigo-600 font-semibold text-white shadow-sm"
                          : "text-slate-600"
                      }`}
                    >
                      <div className="text-[11px]">{d.label}</div>
                      <div className="mt-0.5 font-mono tabular-nums">{d.num}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Upcoming Classes · This Week
                </p>
                {filteredSeries.map((item) => {
                  const conflict = conflictsMap.has(item.id);
                  const statusInfo = STATUS_BADGE_MAP[item.status];
                  const prog = PROGRAM_STYLE_MAP[item.program];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openInspector(item)}
                      className={`w-full rounded-2xl border border-l-4 p-4 text-left bento-surface bento-surface-hover transition ${prog.borderLeft}`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold tabular-nums text-slate-900">
                          {item.previousTimeLabel && item.status === "rescheduled" && (
                            <span className="mr-1 font-normal text-slate-400 line-through">
                              {item.previousTimeLabel}
                            </span>
                          )}
                          {formatTimeRange(item.startTime, item.endTime)} IST
                        </span>
                        {conflict ? (
                          <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                            Overlap
                          </span>
                        ) : (
                          <StatusBadge label={statusInfo.label} tone={statusInfo.tone} />
                        )}
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {item.batchName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.mentorName} · {formatDaysLabel(item.days)}
                        {item.note ? ` · ${item.note}` : ""}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Desktop Sticky Right Inspector */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-20 bento-surface rounded-2xl p-5">
          {renderInspectorContent()}
        </aside>
      </div>

      {/* Mobile Slide-Over Sheet Inspector */}
      <AnimatePresence>
        {mobileSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end lg:hidden" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
              onClick={() => setMobileSheetOpen(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.24, ease: smoothEase }}
              className="relative z-10 max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Class Inspector
                </p>
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="Close inspector"
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderInspectorContent()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CentralScheduleScreen;
