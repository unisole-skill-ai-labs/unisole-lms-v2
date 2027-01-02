import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, ChevronRight, ExternalLink, FileText, Loader2, Pencil, Plus, Search, Trash2, Upload, Video } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { BackLink, PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { VideoPlayer } from "@/components/lms/VideoPlayer";
import { useLmsStore } from "@/data/mockDb";
import { USE_MOCK_DATA, v2Api } from "@/lib/v2Api";
import { trackEvent } from "@/lib/analytics";

function formatSegmentTime(seconds: number | undefined): string {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const BatchLecturesListScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, lectures } = useLmsStore();
  const [filter, setFilter] = useState<"all" | "scheduled" | "completed">("all");
  const [query, setQuery] = useState("");
  const batch = batches.find((b) => b.id === batchId);

  const batchLectures = useMemo(
    () => lectures.filter((l) => l.batchId === batchId),
    [lectures, batchId]
  );
  const lecCounts = useMemo(() => {
    let scheduled = 0;
    let completed = 0;
    for (const l of batchLectures) {
      if (l.status === "completed") completed += 1;
      else scheduled += 1;
    }
    return { all: batchLectures.length, scheduled, completed };
  }, [batchLectures]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return batchLectures.filter((l) => {
      if (filter !== "all" && l.status !== filter) return false;
      if (q && !l.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [batchLectures, filter, query]);

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}`} label={`Back to ${batch.name}`} />
      <PageHeader
        title="Batch Lectures List"
        subtitle={`${batch.name} · ${list.length} ${list.length === 1 ? "session" : "sessions"}`}
        actions={
          <Link
            to={`/batches/${batch.id}/lectures/new`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Schedule New Lecture
          </Link>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            id="lectures-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lectures..."
            aria-label="Search lectures"
            className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm shadow-sm focus:border-indigo-400"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: "All", count: lecCounts.all },
              { key: "scheduled", label: "Scheduled", count: lecCounts.scheduled },
              { key: "completed", label: "Completed", count: lecCounts.completed },
            ] as const
          ).map((chip) => {
            const active = filter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilter(chip.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {chip.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No lectures found</p>
            <p className="text-xs text-slate-500">Schedule a session or adjust your filter.</p>
          </div>
        ) : (
          list.map((lec) => (
            <Link
              key={lec.id}
              to={`/batches/${batch.id}/lectures/${lec.id}`}
              className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5 hover:bg-slate-50 active:scale-[0.995] transition-all"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{lec.title}</p>
                  <p className="text-xs text-slate-500">
                    <span className="font-mono">{lec.date}</span> · {lec.time} ·{" "}
                    <span className="font-mono">{lec.durationMins}</span> mins
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {lec.hasTranscript && <StatusBadge label="Transcript" tone="info" />}
                <StatusBadge
                  label={lec.status}
                  tone={lec.status === "completed" ? "success" : "warning"}
                />
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export const ScheduleNewLectureScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, scheduleLecture, createBroadcast } = useLmsStore();
  const navigate = useNavigate();
  const batch = batches.find((b) => b.id === batchId);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;
  });
  const [time, setTime] = useState("6:00 PM");
  const [durationMins, setDurationMins] = useState(75);
  const [classLink, setClassLink] = useState("");
  const [preGeneratedMeet, setPreGeneratedMeet] = useState<any>(null);
  const [generatingMeet, setGeneratingMeet] = useState(false);
  const [editingClassLink, setEditingClassLink] = useState(false);
  const [description, setDescription] = useState("");
  const [notifyStudents, setNotifyStudents] = useState(true);
  const [customMessage, setCustomMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!batch?.id || USE_MOCK_DATA) return;
    let cancelled = false;
    setGeneratingMeet(true);
    v2Api
      .generateLectureMeet(batch.id)
      .then((res) => {
        if (cancelled) return;
        const meta = res.meetMeta || null;
        setPreGeneratedMeet(meta);
        if (meta?.meetingUri) {
          setClassLink((prev) => prev || meta.meetingUri);
        }
      })
      .catch(() => {
        // Fallback: backend will auto-create Meet link on submit
      })
      .finally(() => {
        if (!cancelled) setGeneratingMeet(false);
      });
    return () => {
      cancelled = true;
    };
  }, [batch?.id]);

  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const defaultNotificationTitle = `Live Class: ${title.trim() || "New Lecture"}`;
  const defaultNotificationBody = [
    `📢 Live Class Scheduled — ${batch.name}`,
    ``,
    `Topic: ${title.trim() || "[Lecture Title]"}`,
    `Date: ${date || "[Date]"}`,
    `Time: ${time.trim() || "[Time]"} (${durationMins} mins)`,
    ...(classLink.trim() ? [`Join Link: ${classLink.trim()}`] : []),
    ...(description.trim() ? [``, description.trim()] : []),
    ``,
    `Please join on time!`,
  ].join("\n");
  const notificationBody = customMessage ?? defaultNotificationBody;

  return (
    <div className="max-w-xl space-y-6">
      <BackLink to={`/batches/${batch.id}/lectures`} label="Back to Batch Lectures" />
      <PageHeader title="Schedule New Lecture" subtitle={`Add a live session to ${batch.name}.`} />

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim()) return;
          setSubmitting(true);
          setErrorMsg("");
          try {
            const trimmedLink = classLink.trim();
            const usingPreGenerated = Boolean(
              preGeneratedMeet?.meetingUri && (!trimmedLink || trimmedLink === preGeneratedMeet.meetingUri)
            );
            const created = await scheduleLecture(batch.id, {
              title,
              date,
              time,
              durationMins,
              classLink: trimmedLink || undefined,
              description: description.trim() || undefined,
              autoCreateMeet: !trimmedLink,
              meetMeta: usingPreGenerated ? preGeneratedMeet : undefined,
            });
            if (notifyStudents && notificationBody.trim()) {
              try {
                await createBroadcast(batch.id, {
                  title: defaultNotificationTitle,
                  message: notificationBody.trim(),
                  channel: "In-App + Telegram",
                });
              } catch {
                // Lecture is already scheduled; do not block navigation if broadcast fails
              }
            }
            navigate(`/batches/${batch.id}/lectures/${created.id}`);
          } catch (err: any) {
            setErrorMsg(err?.message || "Failed to schedule lecture.");
          } finally {
            setSubmitting(false);
          }
        }}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {errorMsg && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{errorMsg}</p>
        )}
        <div>
          <label htmlFor="lec-title" className="block text-xs font-semibold text-slate-700">
            Lecture Title *
          </label>
          <input
            id="lec-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Async Python & FastAPI Fundamentals"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="lec-date" className="block text-xs font-semibold text-slate-700">Date</label>
            <input
              id="lec-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="lec-time" className="block text-xs font-semibold text-slate-700">Time</label>
            <input
              id="lec-time"
              type="text"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="lec-dur" className="block text-xs font-semibold text-slate-700">Duration (mins)</label>
            <input
              id="lec-dur"
              type="number"
              min={5}
              max={480}
              value={durationMins}
              onChange={(e) => setDurationMins(Number(e.target.value) || 60)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-slate-900">
                Google Meet Link (Auto-Generated · OPEN + Auto-Record + Auto-Transcribe)
              </div>
              <p className="text-[11px] text-slate-500">
                Automatically linked for mentors and students. Click Edit only if you need a custom link.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingClassLink((v) => !v)}
              className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-3 w-3" />
              {editingClassLink ? "Done" : "Edit"}
            </button>
          </div>
          {editingClassLink ? (
            <input
              id="lec-class-link"
              type="url"
              value={classLink}
              onChange={(e) => setClassLink(e.target.value)}
              placeholder="https://meet.google.com/... or custom link"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          ) : (
            <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2.5 text-xs">
              {generatingMeet && !classLink ? (
                <div className="flex items-center gap-2.5 text-slate-600">
                  <span
                    className="inline-block h-4 w-4 shrink-0 rounded-full border-2 border-slate-200 border-t-indigo-600 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Generating live Google Meet link...</span>
                </div>
              ) : classLink ? (
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={classLink}
                    target="_blank"
                    rel="noreferrer"
                    className="truncate font-mono text-indigo-600 hover:underline"
                  >
                    {classLink}
                  </a>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                    Ready
                  </span>
                </div>
              ) : (
                <span className="text-slate-500">Will be generated automatically on Schedule.</span>
              )}
            </div>
          )}
        </div>
        <div>
          <label htmlFor="lec-desc" className="block text-xs font-semibold text-slate-700">
            Description / Agenda (optional)
          </label>
          <textarea
            id="lec-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Key topics and prerequisites..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyStudents}
                onChange={(e) => setNotifyStudents(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 shrink-0"
              />
              <span>
                <strong className="text-slate-900">Notify students (In-App + Telegram)</strong>
                <br />
                Sends a broadcast alert with class details and join link to this batch.
              </span>
            </label>
            {notifyStudents && customMessage !== null && (
              <button
                type="button"
                onClick={() => setCustomMessage(null)}
                className="shrink-0 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Reset template
              </button>
            )}
          </div>
          {notifyStudents && (
            <div>
              <label htmlFor="lec-notify-template" className="sr-only">
                Notification template
              </label>
              <textarea
                id="lec-notify-template"
                rows={7}
                value={notificationBody}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Link
            to={`/batches/${batch.id}/lectures`}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? "Scheduling..." : "Schedule Lecture"}
          </button>
        </div>
      </form>
    </div>
  );
};

export const LectureDetailsScreen: React.FC = () => {
  const { batchId, lectureId } = useParams<{ batchId: string; lectureId: string }>();
  const { batches, lectures, updateLectureVideoUrl, updateLectureSchedule } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  const lecture = lectures.find((l) => l.id === lectureId);

  const [editingLink, setEditingLink] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(false);
  const [schedDate, setSchedDate] = useState("");
  const [schedTime, setSchedTime] = useState("");
  const [schedDur, setSchedDur] = useState(60);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleError, setScheduleError] = useState("");
  const [linkInput, setLinkInput] = useState("");
  const [savingLink, setSavingLink] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [meetSyncError, setMeetSyncError] = useState("");
  const [botStatusMsg, setBotStatusMsg] = useState("");
  const [meetMetaState, setMeetMetaState] = useState<any>(lecture?.meetMeta || null);

  useEffect(() => {
    setMeetMetaState(lecture?.meetMeta || null);
  }, [lecture?.id, lecture?.meetMeta]);

  useEffect(() => {
    if (!lecture) return;
    trackEvent("lecture_opened", {
      category: "learning",
      entityType: "lecture",
      entityId: lecture.id,
      batchId: batchId || lecture.batchId || null,
      metadata: { title: lecture.title },
    });
  }, [lecture?.id, batchId]);

  if (!batch || !lecture) {
    return <BackLink to={`/batches/${batchId || ""}/lectures`} label="Back to Batch Lectures" />;
  }

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = linkInput.trim();
    if (trimmed && !/^https?:\/\/\S+$/i.test(trimmed)) {
      setLinkError("Enter a valid URL starting with http:// or https://");
      return;
    }
    setSavingLink(true);
    setLinkError("");
    try {
      await updateLectureVideoUrl(batch.id, lecture.id, trimmed || null);
      setEditingLink(false);
    } catch (err: any) {
      setLinkError(err?.message || "Failed to save video link.");
    } finally {
      setSavingLink(false);
    }
  };

  const handleRemoveLink = async () => {
    setSavingLink(true);
    setLinkError("");
    try {
      await updateLectureVideoUrl(batch.id, lecture.id, null);
      setLinkInput("");
      setEditingLink(false);
    } catch (err: any) {
      setLinkError(err?.message || "Failed to remove video link.");
    } finally {
      setSavingLink(false);
    }
  };

  const handleTriggerBot = async (autoTriggered = false) => {
    if (USE_MOCK_DATA) {
      if (!autoTriggered) {
        setMeetSyncError("Host bot is available in Local, Staging, and Production modes.");
      }
      return;
    }
    setMeetSyncError("");
    if (!autoTriggered) setBotStatusMsg("");
    try {
      const res = await v2Api.triggerLectureBot(batch.id, lecture.id, { staySec: 15, headless: true });
      setBotStatusMsg(res.message || "Host bot auto-joining (Join → Record → Leave).");
    } catch (err: any) {
      if (!autoTriggered) {
        setMeetSyncError(err?.message || "Failed to launch host bot.");
      }
    }
  };

  const isGoogleMeetLecture = Boolean(
    meetMetaState?.spaceName || (lecture.classLink && /meet\.google\.com/i.test(lecture.classLink))
  );

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedDate.trim() || !schedTime.trim()) {
      setScheduleError("Date and time are required.");
      return;
    }
    setSavingSchedule(true);
    setScheduleError("");
    try {
      await updateLectureSchedule(batch.id, lecture.id, {
        date: schedDate,
        time: schedTime,
        durationMins: schedDur,
      });
      setEditingSchedule(false);
    } catch (err: any) {
      setScheduleError(err?.message || "Failed to update date & time.");
    } finally {
      setSavingSchedule(false);
    }
  };

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/lectures`} label={`Back to ${batch.name} Lectures`} />
      <PageHeader
        title={lecture.title}
        subtitle={`${lecture.date} · ${lecture.time} · ${lecture.durationMins} mins`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSchedDate(lecture.date);
                setSchedTime(lecture.time);
                setSchedDur(lecture.durationMins || 60);
                setScheduleError("");
                setEditingSchedule((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Date &amp; Time
            </button>
            {lecture.classLink && (
              <a
                href={lecture.classLink}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  if (isGoogleMeetLecture) {
                    void handleTriggerBot(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Join Live Class
              </a>
            )}
            {lecture.videoUrl && !/drive\.google\.com/i.test(lecture.videoUrl) && (
              <a
                href={lecture.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Video / Link
              </a>
            )}
            <StatusBadge
              label={lecture.status}
              tone={lecture.status === "completed" ? "success" : "warning"}
            />
          </div>
        }
      />

      {editingSchedule && (
        <form
          onSubmit={handleSaveSchedule}
          className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 shadow-sm space-y-3"
        >
          {scheduleError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{scheduleError}</p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="edit-lec-date" className="block text-[11px] font-semibold text-slate-700">
                Date
              </label>
              <input
                id="edit-lec-date"
                type="date"
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-lec-time" className="block text-[11px] font-semibold text-slate-700">
                Time (IST)
              </label>
              <input
                id="edit-lec-time"
                type="text"
                value={schedTime}
                onChange={(e) => setSchedTime(e.target.value)}
                placeholder="e.g. 6:00 PM"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-lec-dur" className="block text-[11px] font-semibold text-slate-700">
                Duration (mins)
              </label>
              <input
                id="edit-lec-dur"
                type="number"
                min={5}
                max={480}
                value={schedDur}
                onChange={(e) => setSchedDur(Number(e.target.value) || 60)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingSchedule(false);
                setScheduleError("");
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingSchedule}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingSchedule && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Date &amp; Time
            </button>
          </div>
        </form>
      )}

      {isGoogleMeetLecture && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Google Meet Session &amp; Artifacts</h3>
              <p className="text-[11px] text-slate-500">
                Host: <code>{meetMetaState?.hostEmail || "ajay.mokta@unisole.org"}</code>
                {meetMetaState?.spaceName ? (
                  <>
                    {" "}· Space: <code>{meetMetaState.spaceName}</code>
                  </>
                ) : null}
                {meetMetaState?.lastSyncedAt ? (
                  <> · Last synced: {new Date(meetMetaState.lastSyncedAt).toLocaleString()}</>
                ) : null}
              </p>
            </div>
            {lecture.classLink && (
              <code className="rounded bg-slate-100 px-2 py-1 text-[11px] text-slate-700">
                {lecture.classLink}
              </code>
            )}
          </div>
          {botStatusMsg && (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{botStatusMsg}</p>
          )}
          {meetSyncError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{meetSyncError}</p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="text-slate-500">Recording</div>
              <div className="mt-1 font-semibold text-slate-900">
                {meetMetaState?.recordingState === "FILE_GENERATED"
                  ? "Ready in player"
                  : meetMetaState?.recordingState || "Not synced yet"}
              </div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="text-slate-500">Transcript (Google Docs)</div>
              <div className="mt-1 font-semibold text-slate-900">
                {meetMetaState?.transcriptState || "Not synced yet"}
              </div>
              {meetMetaState?.transcriptUrl && (
                <a
                  href={meetMetaState.transcriptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-indigo-600 hover:underline"
                >
                  <ExternalLink className="h-3 w-3" /> Open Transcript
                </a>
              )}
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="text-slate-500">Participants Tracked</div>
              <div className="mt-1 font-semibold text-slate-900">
                {Array.isArray(meetMetaState?.participants) ? meetMetaState.participants.length : "—"}
              </div>
              {meetMetaState?.conferenceCount !== undefined && (
                <div className="mt-1 text-[11px] text-slate-500">
                  {meetMetaState.conferenceCount} session(s)
                </div>
              )}
            </div>
          </div>
          {Array.isArray(meetMetaState?.participants) && meetMetaState.participants.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-100">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-1.5 font-medium">Participant</th>
                    <th className="px-3 py-1.5 font-medium">Joined</th>
                    <th className="px-3 py-1.5 font-medium">Left</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {meetMetaState.participants.map((p: any, idx: number) => (
                    <tr key={`${p.displayName}-${idx}`}>
                      <td className="px-3 py-1.5 font-medium text-slate-800">{p.displayName}</td>
                      <td className="px-3 py-1.5 text-slate-600">
                        {p.earliestStartTime ? new Date(p.earliestStartTime).toLocaleTimeString() : "—"}
                      </td>
                      <td className="px-3 py-1.5 text-slate-600">
                        {p.latestEndTime ? new Date(p.latestEndTime).toLocaleTimeString() : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {lecture.description && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-700">{lecture.description}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Students Attended"
          value={lecture.attendanceCount !== null ? lecture.attendanceCount : "—"}
          hint={
            lecture.attendanceCount === null
              ? "Attendance logs not yet tracked"
              : lecture.status === "scheduled"
              ? "Session not started yet"
              : "Verified join logs"
          }
          icon={<BookOpen className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Transcript Status"
          value={lecture.hasTranscript ? "Available" : "Pending"}
          hint={lecture.hasTranscript ? "Ready for AI rating & student review" : "Generated post-class"}
          icon={<FileText className="h-5 w-5" />}
          accent="violet"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Video className="h-4 w-4 text-slate-500" />
            <h3 className="text-sm font-semibold text-slate-900">Class Recording / Video Link</h3>
          </div>
          {!editingLink && lecture.videoUrl && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={savingLink}
                onClick={() => void handleRemoveLink()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
              <button
                type="button"
                onClick={() => {
                  setLinkInput(lecture.videoUrl || "");
                  setLinkError("");
                  setEditingLink(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Video Link
              </button>
            </div>
          )}
        </div>

        {editingLink ? (
          <form onSubmit={handleSaveLink} className="space-y-3 pt-1">
            {linkError && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{linkError}</p>
            )}
            <input
              type="url"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              placeholder="https://youtube.com/... or https://drive.google.com/..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingLink(false);
                  setLinkError("");
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingLink}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {savingLink && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Link
              </button>
            </div>
          </form>
        ) : lecture.videoUrl ? (
          <div className="space-y-3 pt-1">
            <VideoPlayer url={lecture.videoUrl} title={lecture.title} />
            {!/drive\.google\.com/i.test(lecture.videoUrl) && (
              <a
                href={lecture.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 break-all text-xs font-medium text-indigo-600 hover:underline"
              >
                {lecture.videoUrl}
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-600">
            No recording yet. It will be added automatically from the Google Meet integration after class.
          </p>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-slate-500" />
            <h3 className="text-sm font-semibold text-slate-900">Class Transcript</h3>
          </div>
          {lecture.hasTranscript && (
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to={`/batches/${batch.id}/lectures/${lecture.id}/transcript?edit=1`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Transcript
              </Link>
              <Link
                to={`/batches/${batch.id}/lectures/${lecture.id}/transcript`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Open Viewer →
              </Link>
            </div>
          )}
        </div>
        <p className="text-sm text-slate-600">
          {lecture.transcriptSummary ||
            "No transcript yet. It will be synced automatically from the Google Meet integration after class."}
        </p>
      </div>
    </div>
  );
};

export const BatchClassTranscriptsScreen: React.FC = () => {
  const { batchId } = useParams<{ batchId: string }>();
  const { batches, lectures } = useLmsStore();
  const batch = batches.find((b) => b.id === batchId);
  if (!batch) return <BackLink to="/batches" label="Back to Batches" />;

  const withTranscript = lectures.filter((l) => l.batchId === batch.id && l.hasTranscript);

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/lectures`} label="Back to Batch Lectures" />
      <PageHeader
        title="Batch Class Transcripts"
        subtitle={`${batch.name} · ${withTranscript.length} recorded ${withTranscript.length === 1 ? "transcript" : "transcripts"}`}
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
        {withTranscript.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No transcripts generated yet.</div>
        ) : (
          withTranscript.map((lec) => (
            <Link
              key={lec.id}
              to={`/batches/${batch.id}/lectures/${lec.id}/transcript`}
              className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{lec.title}</p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {lec.transcriptSummary || "Open to view full transcript"}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

interface TranscriptPayload {
  id?: string;
  version?: number;
  language?: string;
  normalizedText?: string;
  wordCount?: number;
  processingStatus?: string;
  segments?: Array<{ start?: number; end?: number; text?: string }>;
}

export const FullTranscriptViewerScreen: React.FC = () => {
  const { batchId, lectureId } = useParams<{ batchId: string; lectureId: string }>();
  const [searchParams] = useSearchParams();
  const { batches, lectures, markLectureHasTranscript, clearLectureTranscript } = useLmsStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [transcript, setTranscript] = useState<TranscriptPayload | null>(null);
  const [loading, setLoading] = useState(!USE_MOCK_DATA);
  const [errorMsg, setErrorMsg] = useState("");
  const [showEditor, setShowEditor] = useState(searchParams.get("edit") === "1");
  const [draftText, setDraftText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [language, setLanguage] = useState("en");
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [saveNotice, setSaveNotice] = useState("");

  const batch = batches.find((b) => b.id === batchId);
  const lecture = lectures.find((l) => l.id === lectureId);

  useEffect(() => {
    if (USE_MOCK_DATA && lecture?.transcriptFull && !draftText) {
      setDraftText(lecture.transcriptFull);
    }
  }, [lecture?.transcriptFull]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!batchId || !lectureId || USE_MOCK_DATA) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setErrorMsg("");
    v2Api
      .getLectureTranscript(batchId, lectureId)
      .then((res) => {
        if (!cancelled) {
          setTranscript(res.transcript || null);
          setDraftText(res.transcript?.normalizedText || "");
          if (res.transcript?.language) setLanguage(res.transcript.language);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const msg = String(err?.message || "");
          if (/not found/i.test(msg)) {
            setTranscript(null);
            setShowEditor(true);
          } else {
            setErrorMsg(msg || "Failed to load transcript.");
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [batchId, lectureId]);

  const rawText = USE_MOCK_DATA ? lecture?.transcriptFull || "" : transcript?.normalizedText || "";
  const segments = useMemo(
    () => (USE_MOCK_DATA ? [] : Array.isArray(transcript?.segments) ? transcript.segments : []),
    [transcript]
  );
  const q = searchTerm.trim().toLowerCase();

  const filteredSegments = useMemo(
    () =>
      segments.filter(
        (seg) => seg?.text && (!q || seg.text.toLowerCase().includes(q))
      ),
    [segments, q]
  );

  if (!batch || !lecture) {
    return <BackLink to={`/batches/${batchId || ""}/lectures/transcripts`} label="Back to Transcripts" />;
  }

  const lines = rawText.split("\n").filter(Boolean);
  const filteredLines = q ? lines.filter((ln) => ln.toLowerCase().includes(q)) : lines;

  const handleTranscriptFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    try {
      const text = await file.text();
      setDraftText(text);
    } catch {
      setErrorMsg("Could not read the selected transcript file.");
    }
  };

  const handleSaveTranscript = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!draftText.trim() && !selectedFile) || !batchId || !lectureId) return;
    setSaving(true);
    setErrorMsg("");
    setSaveNotice("");
    try {
      if (USE_MOCK_DATA) {
        markLectureHasTranscript(lectureId, draftText.trim());
        setTranscript({ normalizedText: draftText.trim(), version: 1, language });
        setSelectedFile(null);
        setShowEditor(false);
        setSaveNotice("Transcript saved (preview mode).");
      } else {
        const res = selectedFile
          ? await v2Api.uploadTranscriptFile(batchId, lectureId, selectedFile, language)
          : await v2Api.uploadTranscript(batchId, lectureId, {
              text: draftText.trim(),
              language,
            });
        setTranscript(res.transcript || null);
        markLectureHasTranscript(lectureId, res.transcript?.normalizedText || draftText.trim());
        setSelectedFile(null);
        setShowEditor(false);
        setSaveNotice(`Saved transcript version v${res.transcript?.version ?? 1}.`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to save transcript.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <BackLink to={`/batches/${batch.id}/lectures/${lecture.id}`} label="Back to Lecture Details" />
      <PageHeader
        title="Full Transcript Viewer"
        subtitle={`${lecture.title} · ${lecture.date}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {rawText && (
              <button
                type="button"
                disabled={removing}
                onClick={async () => {
                  if (!batchId || !lectureId) return;
                  setRemoving(true);
                  setErrorMsg("");
                  setSaveNotice("");
                  try {
                    if (!USE_MOCK_DATA) {
                      await v2Api.deleteTranscript(batchId, lectureId);
                    }
                    setTranscript(null);
                    setDraftText("");
                    setSelectedFile(null);
                    setShowEditor(false);
                    clearLectureTranscript(lectureId);
                    setSaveNotice("Transcript removed.");
                  } catch (err: any) {
                    setErrorMsg(err?.message || "Failed to remove transcript.");
                  } finally {
                    setRemoving(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
              >
                {removing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Remove Transcript
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (!showEditor && rawText && !draftText) setDraftText(rawText);
                setShowEditor((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Upload className="h-3.5 w-3.5" />
              {rawText ? "Edit / Replace Transcript" : "Add Transcript"}
            </button>
          </div>
        }
      />

      {transcript && (
        <div className="flex flex-wrap items-center gap-2">
          {transcript.version !== undefined && (
            <StatusBadge label={`v${transcript.version}`} tone="info" />
          )}
          {transcript.language && (
            <StatusBadge label={transcript.language.toUpperCase()} tone="neutral" />
          )}
          {transcript.wordCount !== undefined && (
            <StatusBadge label={`${transcript.wordCount} words`} tone="neutral" />
          )}
          {transcript.processingStatus && (
            <StatusBadge
              label={transcript.processingStatus}
              tone={transcript.processingStatus === "COMPLETED" ? "success" : "warning"}
            />
          )}
        </div>
      )}

      {saveNotice && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {saveNotice}
        </p>
      )}
      {errorMsg && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {errorMsg}
        </p>
      )}

      {showEditor && (
        <form
          onSubmit={handleSaveTranscript}
          className="space-y-4 rounded-xl border border-indigo-200 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">
              {rawText ? "Upload New Transcript Version" : "Add Class Transcript"}
            </h3>
            <div className="flex items-center gap-2">
              <label htmlFor="transcript-lang" className="text-xs font-medium text-slate-600">
                Language
              </label>
              <select
                id="transcript-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              >
                <option value="en">English (en)</option>
                <option value="hi">Hindi (hi)</option>
                <option value="hinglish">Hinglish</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="transcript-file"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-indigo-300 bg-indigo-50/50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {selectedFile
                ? `${selectedFile.name} (${Math.max(1, Math.round(selectedFile.size / 1024))} KB)`
                : "Upload Local File (.txt, .vtt, .srt, .md)"}
              <input
                id="transcript-file"
                type="file"
                accept=".txt,.md,.vtt,.srt,text/plain"
                onChange={handleTranscriptFile}
                className="sr-only"
              />
            </label>
            {selectedFile && (
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                className="text-xs font-medium text-slate-500 hover:text-rose-600"
              >
                Clear file
              </button>
            )}
          </div>
          <div>
            <label htmlFor="transcript-text" className="sr-only">
              Transcript text
            </label>
            <textarea
              id="transcript-text"
              rows={7}
              required={!selectedFile}
              value={draftText}
              onChange={(e) => {
                setSelectedFile(null);
                setDraftText(e.target.value);
              }}
              placeholder="Upload a file above or paste transcript lines (one segment per line)..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-xs leading-relaxed focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowEditor(false)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !draftText.trim()}
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : rawText ? "Save New Version" : "Save Transcript"}
            </button>
          </div>
        </form>
      )}

      {rawText && (
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            id="transcript-search"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search inside transcript..."
            aria-label="Search inside transcript"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        {loading ? (
          <p className="text-sm text-slate-500">Loading transcript...</p>
        ) : !rawText ? (
          <p className="text-sm text-slate-500">
            No transcript uploaded for this lecture yet. Use the form above to add one.
          </p>
        ) : segments.length > 0 ? (
          filteredSegments.length === 0 ? (
            <p className="text-sm text-slate-500">No matching transcript lines found.</p>
          ) : (
            filteredSegments.map((seg, i) => (
              <div key={i} className="flex items-start gap-3 text-xs leading-relaxed">
                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                  {formatSegmentTime(seg.start)}
                </span>
                <p className="text-slate-700 whitespace-pre-wrap">{seg.text}</p>
              </div>
            ))
          )
        ) : filteredLines.length === 0 ? (
          <p className="text-sm text-slate-500">No matching transcript lines found.</p>
        ) : (
          filteredLines.map((line, i) => (
            <p key={i} className="font-mono text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
              {line}
            </p>
          ))
        )}
      </div>
    </div>
  );
};
