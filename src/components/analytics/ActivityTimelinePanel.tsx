import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  ArrowDownUp,
  ChevronDown,
  ChevronRight,
  Globe,
  Laptop,
  MousePointerClick,
  RefreshCw,
  Smartphone,
  Sparkles,
  Terminal,
} from "lucide-react";
import {
  v2Api,
  type TelemetryActivityItem,
  type TelemetryActivityResponse,
  type TelemetryUserSummary,
} from "@/lib/v2Api";

type KindFilter = "all" | "page_view" | "click" | "api_call" | "error" | "event";

interface ActivityTimelinePanelProps {
  isMockMode: boolean;
  initialUserId?: string;
  initialSessionId?: string | null;
}

const MOCK_ACTIVITY: TelemetryActivityResponse = {
  user: {
    id: "stu_demo_1",
    name: "Aarav Sharma",
    email: "aarav@unisole.org",
    phone: "9876543210",
    role: "STUDENT",
  },
  sessions: [
    {
      id: "sess_demo_1",
      deviceType: "mobile",
      os: "Android 14",
      browser: "Chrome 131",
      screenSize: "390x844",
      ip: "103.21.58.12",
      entryPath: "/student",
      exitPath: "/student/assignments/sub_42",
      eventCount: 18,
      startedAt: new Date(Date.now() - 18 * 60000).toISOString(),
      lastSeenAt: new Date(Date.now() - 5 * 60000).toISOString(),
    },
  ],
  counts: { pageViews: 3, clicks: 2, apiCalls: 3, errors: 1 },
  items: [
    {
      id: "act_1",
      kind: "page_view",
      occurredAt: new Date(Date.now() - 14 * 60000).toISOString(),
      sessionId: "sess_demo_1",
      userId: "stu_demo_1",
      userName: "Aarav Sharma",
      userRole: "STUDENT",
      routePath: "/student",
      summary: "Opened /student",
      detail: { eventName: "page_view", eventCategory: "navigation" },
    },
    {
      id: "act_2",
      kind: "api_call",
      occurredAt: new Date(Date.now() - 13 * 60000 - 52000).toISOString(),
      sessionId: "sess_demo_1",
      userId: "stu_demo_1",
      userName: "Aarav Sharma",
      userRole: "STUDENT",
      routePath: "/student",
      summary: "GET /api/v2/student/batches → 200 (162ms)",
      detail: {
        method: "GET",
        endpoint: "/api/v2/student/batches",
        statusCode: 200,
        durationMs: 162,
        isError: false,
        responseBody: {
          batches: [{ id: "batch_ai_01", name: "AI & ML Spring Cohort", progressPct: 64 }],
        },
      },
    },
    {
      id: "act_3",
      kind: "click",
      occurredAt: new Date(Date.now() - 12 * 60000 - 30000).toISOString(),
      sessionId: "sess_demo_1",
      userId: "stu_demo_1",
      userName: "Aarav Sharma",
      userRole: "STUDENT",
      routePath: "/student",
      summary: 'Clicked "Lectures"',
      detail: { eventName: "ui_click", targetLabel: "Lectures", metadata: { href: "/student/lectures" } },
    },
    {
      id: "act_4",
      kind: "page_view",
      occurredAt: new Date(Date.now() - 12 * 60000 - 29000).toISOString(),
      sessionId: "sess_demo_1",
      userId: "stu_demo_1",
      userName: "Aarav Sharma",
      userRole: "STUDENT",
      routePath: "/student/lectures/lec_109",
      summary: "Opened /student/lectures/lec_109",
      detail: { eventName: "page_view", eventCategory: "navigation" },
    },
    {
      id: "act_5",
      kind: "api_call",
      occurredAt: new Date(Date.now() - 12 * 60000 - 28000).toISOString(),
      sessionId: "sess_demo_1",
      userId: "stu_demo_1",
      userName: "Aarav Sharma",
      userRole: "STUDENT",
      routePath: "/student/lectures/lec_109",
      summary: "GET /api/v2/student/lectures/lec_109 → 404 (91ms)",
      detail: {
        method: "GET",
        endpoint: "/api/v2/student/lectures/lec_109",
        statusCode: 404,
        durationMs: 91,
        isError: true,
        errorMessage: "Lecture not found or access revoked",
        responseBody: { error: "Lecture not found or access revoked", code: "NOT_FOUND" },
      },
    },
    {
      id: "act_6",
      kind: "error",
      occurredAt: new Date(Date.now() - 12 * 60000 - 27000).toISOString(),
      sessionId: "sess_demo_1",
      userId: "stu_demo_1",
      userName: "Aarav Sharma",
      userRole: "STUDENT",
      routePath: "/student/lectures/lec_109",
      summary: "[Error Screen] TypeError: Cannot read properties of undefined (reading 'meetingLink')",
      detail: {
        source: "error_boundary",
        severity: "fatal",
        errorName: "TypeError",
        message: "Cannot read properties of undefined (reading 'meetingLink')",
        stack: "TypeError: Cannot read properties of undefined\n    at StudentLectureDetailsScreen:214:32",
        componentStack: "at StudentLectureDetailsScreen\n    at ChunkErrorBoundary",
        browser: "Chrome 131",
        os: "Android 14",
        deviceType: "mobile",
        screenSize: "390x844",
      },
    },
    {
      id: "act_7",
      kind: "page_view",
      occurredAt: new Date(Date.now() - 7 * 60000).toISOString(),
      sessionId: "sess_demo_1",
      userId: "stu_demo_1",
      userName: "Aarav Sharma",
      userRole: "STUDENT",
      routePath: "/student/assignments/sub_42",
      summary: "Opened /student/assignments/sub_42",
      detail: { eventName: "page_view", eventCategory: "navigation" },
    },
    {
      id: "act_8",
      kind: "click",
      occurredAt: new Date(Date.now() - 6 * 60000 - 5000).toISOString(),
      sessionId: "sess_demo_1",
      userId: "stu_demo_1",
      userName: "Aarav Sharma",
      userRole: "STUDENT",
      routePath: "/student/assignments/sub_42",
      summary: 'Clicked "Submit Assignment"',
      detail: { eventName: "ui_click", targetLabel: "Submit Assignment" },
    },
    {
      id: "act_9",
      kind: "api_call",
      occurredAt: new Date(Date.now() - 6 * 60000).toISOString(),
      sessionId: "sess_demo_1",
      userId: "stu_demo_1",
      userName: "Aarav Sharma",
      userRole: "STUDENT",
      routePath: "/student/assignments/sub_42",
      summary: "POST /api/v2/student/assignments/sub_42/submit → 500 (1248ms)",
      detail: {
        method: "POST",
        endpoint: "/api/v2/student/assignments/sub_42/submit",
        statusCode: 500,
        durationMs: 1248,
        isError: true,
        errorMessage: "Storage bucket upload timed out",
        requestBody: { assignmentId: "sub_42", fileName: "week3-report.pdf" },
        responseBody: { error: "Storage bucket upload timed out", code: "STORAGE_TIMEOUT" },
      },
    },
  ],
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatDeltaMs(ms: number): string {
  const abs = Math.abs(ms);
  if (abs < 1000) return `+${abs}ms`;
  if (abs < 60000) return `+${(abs / 1000).toFixed(1)}s`;
  const mins = Math.floor(abs / 60000);
  if (mins < 60) return `+${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `+${hrs}h`;
}

function kindMeta(item: TelemetryActivityItem): {
  label: string;
  dot: string;
  badge: string;
  icon: React.ReactNode;
} {
  if (item.kind === "page_view") {
    return {
      label: "PAGE",
      dot: "bg-sky-500 ring-sky-100",
      badge: "bg-sky-50 text-sky-700 border-sky-200",
      icon: <Globe className="h-3.5 w-3.5 text-sky-600" />,
    };
  }
  if (item.kind === "click") {
    return {
      label: "CLICK",
      dot: "bg-violet-500 ring-violet-100",
      badge: "bg-violet-50 text-violet-700 border-violet-200",
      icon: <MousePointerClick className="h-3.5 w-3.5 text-violet-600" />,
    };
  }
  if (item.kind === "api_call") {
    const isErr = Boolean(item.detail.isError);
    return {
      label: isErr ? "API ERR" : "API",
      dot: isErr ? "bg-rose-500 ring-rose-100" : "bg-emerald-500 ring-emerald-100",
      badge: isErr
        ? "bg-rose-50 text-rose-700 border-rose-200"
        : "bg-emerald-50 text-emerald-700 border-emerald-200",
      icon: <Terminal className={`h-3.5 w-3.5 ${isErr ? "text-rose-600" : "text-emerald-600"}`} />,
    };
  }
  if (item.kind === "error") {
    return {
      label: "ERROR",
      dot: "bg-rose-600 ring-rose-200",
      badge: "bg-rose-600 text-white border-rose-600",
      icon: <AlertOctagon className="h-3.5 w-3.5 text-rose-600" />,
    };
  }
  return {
    label: "EVENT",
    dot: "bg-indigo-500 ring-indigo-100",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    icon: <Sparkles className="h-3.5 w-3.5 text-indigo-600" />,
  };
}

export const ActivityTimelinePanel: React.FC<ActivityTimelinePanelProps> = ({
  isMockMode,
  initialUserId = "",
  initialSessionId = null,
}) => {
  const [days, setDays] = useState(7);
  const [userId, setUserId] = useState(initialUserId);
  const [sessionId, setSessionId] = useState<string>(initialSessionId || "");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [oldestFirst, setOldestFirst] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);

  const [users, setUsers] = useState<TelemetryUserSummary[]>([]);
  const [data, setData] = useState<TelemetryActivityResponse | null>(null);

  useEffect(() => {
    if (initialUserId) setUserId(initialUserId);
    if (initialSessionId !== undefined) setSessionId(initialSessionId || "");
  }, [initialUserId, initialSessionId]);

  const loadData = useCallback(async () => {
    if (isMockMode) {
      setUsers([
        {
          userId: "stu_demo_1",
          name: "Aarav Sharma",
          email: "aarav@unisole.org",
          phone: "9876543210",
          role: "STUDENT",
          lastSeenAt: new Date().toISOString(),
          apiCallCount: 3,
          errorCount: 1,
        },
      ]);
      setData(MOCK_ACTIVITY);
      return;
    }

    setLoading(true);
    try {
      const [usRes, actRes] = await Promise.all([
        v2Api.getTelemetryUsers({ days }),
        v2Api.getTelemetryActivity({
          userId: userId || undefined,
          sessionId: sessionId || undefined,
          days,
          limit: 180,
        }),
      ]);
      setUsers(usRes.users || []);
      setData(actRes);
    } catch {
      // keep previous state
    } finally {
      setLoading(false);
    }
  }, [isMockMode, days, userId, sessionId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const visibleItems = useMemo(() => {
    const raw = data?.items || [];
    const filtered = kindFilter === "all" ? raw : raw.filter((i) => i.kind === kindFilter);
    const copy = [...filtered];
    copy.sort((a, b) => {
      const diff = new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime();
      return oldestFirst ? diff : -diff;
    });
    return copy;
  }, [data, kindFilter, oldestFirst]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={userId}
            onChange={(e) => {
              setUserId(e.target.value);
              setSessionId("");
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-400 focus:outline-none"
          >
            <option value="">All Users (Global Stream)</option>
            {users.map((u) => (
              <option key={u.userId} value={u.userId}>
                {u.name} ({u.role}) · {u.apiCallCount} API{u.errorCount > 0 ? ` · ${u.errorCount} err` : ""}
              </option>
            ))}
          </select>

          {userId && (data?.sessions || []).length > 0 && (
            <select
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none"
            >
              <option value="">All Sessions ({data?.sessions.length})</option>
              {(data?.sessions || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {formatDate(s.startedAt)} {formatTime(s.startedAt)} — {s.deviceType || "web"} ({s.os || "?"}) · {s.eventCount} events
                </option>
              ))}
            </select>
          )}

          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value={1}>Last 24 hours</option>
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOldestFirst((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowDownUp className="h-3.5 w-3.5" />
            {oldestFirst ? "Chronological (1 → N)" : "Newest First"}
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Selected Session Banner */}
      {sessionId && data?.sessions.find((s) => s.id === sessionId) && (() => {
        const sess = data.sessions.find((s) => s.id === sessionId)!;
        return (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-100 bg-indigo-50/60 px-3.5 py-2 text-xs text-indigo-900">
            <div className="flex items-center gap-2">
              {sess.deviceType === "mobile" ? (
                <Smartphone className="h-4 w-4 text-indigo-600" />
              ) : (
                <Laptop className="h-4 w-4 text-indigo-600" />
              )}
              <span className="font-semibold">
                {sess.os || "OS"} · {sess.browser || "Browser"} · {sess.screenSize || "—"}
              </span>
              {sess.ip && <span className="font-mono text-[11px] text-indigo-700">{sess.ip}</span>}
            </div>
            <span className="text-[11px] text-indigo-700">
              Entry: <span className="font-mono">{sess.entryPath || "/"}</span> → Exit:{" "}
              <span className="font-mono">{sess.exitPath || "/"}</span>
            </span>
          </div>
        );
      })()}

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "all", label: "All Events", count: data?.items.length || 0 },
            { id: "page_view", label: "Pages Opened", count: data?.counts.pageViews || 0 },
            { id: "click", label: "Clicks", count: data?.counts.clicks || 0 },
            { id: "api_call", label: "API Calls", count: data?.counts.apiCalls || 0 },
            { id: "error", label: "Errors & Screens", count: data?.counts.errors || 0 },
          ] as Array<{ id: KindFilter; label: string; count: number }>
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setKindFilter(pill.id)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              kindFilter === pill.id
                ? pill.id === "error"
                  ? "border-rose-600 bg-rose-600 text-white"
                  : "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {pill.label}
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                kindFilter === pill.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
              }`}
            >
              {pill.count}
            </span>
          </button>
        ))}
      </div>

      {/* Event Sequence Timeline */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        {visibleItems.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            No activity events found for the selected filters.
          </div>
        ) : (
          <ol className="relative ml-3 border-l-2 border-slate-200 space-y-3 pl-5">
            {visibleItems.map((item, idx) => {
              const meta = kindMeta(item);
              const isOpen = Boolean(expandedIds[item.id]);
              const prev = idx > 0 ? visibleItems[idx - 1] : null;
              const deltaMs = prev
                ? new Date(item.occurredAt).getTime() - new Date(prev.occurredAt).getTime()
                : 0;
              const hasDetails =
                item.kind === "api_call" ||
                item.kind === "error" ||
                Object.keys(item.detail || {}).length > 0;

              return (
                <li key={item.id} className="relative">
                  <span
                    className={`absolute -left-[27px] top-2.5 h-3 w-3 rounded-full ring-4 ${meta.dot}`}
                  />

                  <div
                    className={`rounded-lg border transition ${
                      item.kind === "error"
                        ? "border-rose-200 bg-rose-50/40"
                        : item.kind === "api_call" && item.detail.isError
                        ? "border-amber-200 bg-amber-50/30"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => hasDetails && toggleExpand(item.id)}
                      className="flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-left"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-900 break-words">
                            {item.summary}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5 text-[10px] text-slate-500">
                          <span className="font-mono">{item.routePath || "/"}</span>
                          <span>{item.userName} ({item.userRole})</span>
                          {idx > 0 && oldestFirst && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.2 font-mono text-slate-600">
                              {formatDeltaMs(deltaMs)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-right text-[10px] text-slate-500 tabular-nums">
                          <span className="block font-medium text-slate-700">
                            {formatTime(item.occurredAt)}
                          </span>
                          <span>{formatDate(item.occurredAt)}</span>
                        </span>
                        {hasDetails &&
                          (isOpen ? (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                          ))}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="border-t border-slate-200/70 bg-slate-50/70 px-3.5 py-3 space-y-2.5">
                        {item.kind === "api_call" && (
                          <>
                            {item.detail.requestBody !== null &&
                              item.detail.requestBody !== undefined && (
                                <div>
                                  <p className="text-[10px] font-bold uppercase text-slate-500 mb-1">
                                    Request Body
                                  </p>
                                  <pre className="max-h-48 overflow-auto rounded-md bg-slate-950 p-2.5 font-mono text-[10px] text-sky-200">
                                    {JSON.stringify(item.detail.requestBody, null, 2)}
                                  </pre>
                                </div>
                              )}
                            <div>
                              <p className="text-[10px] font-bold uppercase text-slate-500 mb-1">
                                Response Body
                              </p>
                              <pre className="max-h-60 overflow-auto rounded-md bg-slate-950 p-2.5 font-mono text-[10px] text-emerald-200">
                                {JSON.stringify(item.detail.responseBody, null, 2)}
                              </pre>
                            </div>
                          </>
                        )}

                        {item.kind === "error" && (
                          <>
                            {Boolean(item.detail.stack) && (
                              <div>
                                <p className="text-[10px] font-bold uppercase text-rose-600 mb-1">
                                  Stack Trace
                                </p>
                                <pre className="max-h-56 overflow-auto rounded-md bg-slate-950 p-2.5 font-mono text-[10px] text-rose-200">
                                  {String(item.detail.stack)}
                                </pre>
                              </div>
                            )}
                            {Boolean(item.detail.componentStack) && (
                              <div>
                                <p className="text-[10px] font-bold uppercase text-slate-500 mb-1">
                                  React Component Stack
                                </p>
                                <pre className="max-h-40 overflow-auto rounded-md bg-slate-950 p-2.5 font-mono text-[10px] text-amber-200">
                                  {String(item.detail.componentStack)}
                                </pre>
                              </div>
                            )}
                          </>
                        )}

                        {item.kind !== "api_call" && item.kind !== "error" && (
                          <pre className="max-h-44 overflow-auto rounded-md bg-slate-950 p-2.5 font-mono text-[10px] text-slate-200">
                            {JSON.stringify(item.detail, null, 2)}
                          </pre>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
};
