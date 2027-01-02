import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  ArrowDownUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  EyeOff,
  Globe,
  Laptop,
  MousePointerClick,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
  Tablet,
  Terminal,
  X,
} from "lucide-react";
import {
  v2Api,
  type AnalyticsUserRow,
  type TelemetryActivityItem,
  type TelemetryActivityResponse,
} from "@/lib/v2Api";

type KindFilter = "all" | "page_view" | "click" | "api_call" | "error";

interface Person360DrawerProps {
  userId: string;
  userSummary?: AnalyticsUserRow | null;
  initialSessionId?: string | null;
  initialDays?: number;
  isMockMode: boolean;
  onClose: () => void;
}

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
  return `+${Math.floor(mins / 60)}h`;
}

function DeviceIcon({ type }: { type?: string | null }) {
  const t = String(type || "").toLowerCase();
  if (t === "mobile") return <Smartphone className="h-3.5 w-3.5 text-sky-600" />;
  if (t === "tablet") return <Tablet className="h-3.5 w-3.5 text-violet-600" />;
  return <Laptop className="h-3.5 w-3.5 text-slate-500" />;
}

function CopyCodeBlock({ label, data, colorClass = "text-emerald-200" }: { label: string; data: unknown; colorClass?: string }) {
  const [copied, setCopied] = useState(false);
  const text = useMemo(() => {
    if (data === null || data === undefined) return "null";
    if (typeof data === "string") return data;
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  }, [data]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between bg-slate-100 px-2.5 py-1 border-b border-slate-200">
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-600">{label}</span>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-200"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className={`max-h-56 overflow-auto bg-slate-950 p-2.5 font-mono text-[10px] leading-relaxed ${colorClass}`}>
        {text}
      </pre>
    </div>
  );
}

function mockActivityFor(userId: string, userSummary?: AnalyticsUserRow | null): TelemetryActivityResponse {
  return {
    user: {
      id: userId,
      name: userSummary?.name || "Aarav Sharma",
      email: userSummary?.email || "aarav@unisole.org",
      phone: userSummary?.phone || "9876543210",
      role: userSummary?.role || "STUDENT",
    },
    sessions: [
      {
        id: "sess_preview_1",
        deviceType: userSummary?.lastDeviceType || "mobile",
        os: userSummary?.lastOs || "Android 14",
        browser: userSummary?.lastBrowser || "Chrome 131",
        screenSize: userSummary?.lastScreenSize || "390x844",
        ip: userSummary?.lastIp || "103.21.58.12",
        entryPath: "/student",
        exitPath: "/student/assignments/sub_42",
        eventCount: 14,
        startedAt: new Date(Date.now() - 18 * 60000).toISOString(),
        lastSeenAt: new Date(Date.now() - 4 * 60000).toISOString(),
      },
    ],
    counts: { pageViews: 3, clicks: 2, apiCalls: 2, errors: 1 },
    items: [
      {
        id: "m_1",
        kind: "page_view",
        occurredAt: new Date(Date.now() - 14 * 60000).toISOString(),
        sessionId: "sess_preview_1",
        userId,
        userName: userSummary?.name || "Aarav Sharma",
        userRole: userSummary?.role || "STUDENT",
        routePath: "/student",
        summary: "Opened /student",
        detail: { eventName: "page_view" },
      },
      {
        id: "m_2",
        kind: "api_call",
        occurredAt: new Date(Date.now() - 13 * 60000 - 50000).toISOString(),
        sessionId: "sess_preview_1",
        userId,
        userName: userSummary?.name || "Aarav Sharma",
        userRole: userSummary?.role || "STUDENT",
        routePath: "/student",
        summary: "GET /api/v2/student/batches → 200 (148ms)",
        detail: {
          method: "GET",
          endpoint: "/api/v2/student/batches",
          statusCode: 200,
          durationMs: 148,
          isError: false,
          responseBody: { batches: [{ id: "batch_ai_01", name: "AI & ML Cohort", progressPct: 64 }] },
        },
      },
      {
        id: "m_3",
        kind: "click",
        occurredAt: new Date(Date.now() - 12 * 60000).toISOString(),
        sessionId: "sess_preview_1",
        userId,
        userName: userSummary?.name || "Aarav Sharma",
        userRole: userSummary?.role || "STUDENT",
        routePath: "/student",
        summary: 'Clicked "Open Lecture"',
        detail: { targetLabel: "Open Lecture" },
      },
      {
        id: "m_4",
        kind: "error",
        occurredAt: new Date(Date.now() - 11 * 60000 - 45000).toISOString(),
        sessionId: "sess_preview_1",
        userId,
        userName: userSummary?.name || "Aarav Sharma",
        userRole: userSummary?.role || "STUDENT",
        routePath: "/student/lectures/lec_109",
        summary: "[Error Screen] TypeError: Cannot read properties of undefined (reading 'meetingLink')",
        detail: {
          source: "error_boundary",
          severity: "fatal",
          errorName: "TypeError",
          status: "unresolved",
          stack: "TypeError: Cannot read properties of undefined\n    at StudentLectureDetailsScreen:214:32",
          componentStack: "at StudentLectureDetailsScreen\n    at ChunkErrorBoundary",
        },
      },
    ],
  };
}

function itemBadge(item: TelemetryActivityItem) {
  if (item.kind === "page_view") {
    return { label: "PAGE", dot: "bg-sky-500 ring-sky-100", cls: "bg-sky-50 text-sky-700 border-sky-200", icon: <Globe className="h-3 w-3" /> };
  }
  if (item.kind === "click") {
    return { label: "CLICK", dot: "bg-violet-500 ring-violet-100", cls: "bg-violet-50 text-violet-700 border-violet-200", icon: <MousePointerClick className="h-3 w-3" /> };
  }
  if (item.kind === "api_call") {
    const isErr = Boolean(item.detail.isError);
    return {
      label: isErr ? "API ERR" : "API",
      dot: isErr ? "bg-amber-500 ring-amber-100" : "bg-emerald-500 ring-emerald-100",
      cls: isErr ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-emerald-50 text-emerald-700 border-emerald-200",
      icon: <Terminal className="h-3 w-3" />,
    };
  }
  if (item.kind === "error") {
    return { label: "ERROR", dot: "bg-rose-600 ring-rose-200", cls: "bg-rose-600 text-white border-rose-600", icon: <AlertOctagon className="h-3 w-3" /> };
  }
  return { label: "EVENT", dot: "bg-indigo-500 ring-indigo-100", cls: "bg-indigo-50 text-indigo-700 border-indigo-200", icon: <Sparkles className="h-3 w-3" /> };
}

export const Person360Drawer: React.FC<Person360DrawerProps> = ({
  userId,
  userSummary,
  initialSessionId = null,
  initialDays = 14,
  isMockMode,
  onClose,
}) => {
  const [days, setDays] = useState(initialDays);
  const [sessionId, setSessionId] = useState(initialSessionId || "");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [oldestFirst, setOldestFirst] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<TelemetryActivityResponse | null>(null);

  const load = useCallback(async () => {
    if (isMockMode) {
      setData(mockActivityFor(userId, userSummary));
      return;
    }
    setLoading(true);
    try {
      const res = await v2Api.getTelemetryActivity({
        userId,
        sessionId: sessionId || undefined,
        days,
        limit: 200,
      });
      setData(res);
    } catch {
      // keep previous state
    } finally {
      setLoading(false);
    }
  }, [isMockMode, userId, sessionId, days, userSummary]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const visibleItems = useMemo(() => {
    const list = data?.items || [];
    const filtered = kindFilter === "all" ? list : list.filter((i) => i.kind === kindFilter);
    return [...filtered].sort((a, b) => {
      const d = new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime();
      return oldestFirst ? d : -d;
    });
  }, [data, kindFilter, oldestFirst]);

  const user = data?.user || (userSummary ? {
    id: userSummary.userId,
    name: userSummary.name,
    email: userSummary.email,
    phone: userSummary.phone,
    role: userSummary.role,
  } : null);

  const activeSession = data?.sessions.find((s) => s.id === sessionId) || data?.sessions[0] || null;

  const handleErrorAction = async (itemId: string, status: "resolved" | "ignored" | "unresolved") => {
    if (!isMockMode) {
      await v2Api.updateTelemetryErrorStatus({ id: itemId, status });
    }
    setData((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((it) =>
              it.id === itemId ? { ...it, detail: { ...it.detail, status } } : it
            ),
          }
        : prev
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Person 360 Activity Inspector"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl"
      >
        {/* Pinned Header */}
        <div className="shrink-0 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-base font-bold text-slate-900">
                  {user?.name || "Loading..."}
                </h2>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                  user?.role === "MENTOR"
                    ? "bg-violet-100 text-violet-800"
                    : user?.role === "ADMIN"
                    ? "bg-slate-800 text-white"
                    : "bg-sky-100 text-sky-800"
                }`}>
                  {user?.role || "USER"}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {[user?.email, user?.phone].filter(Boolean).join(" · ") || "—"}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
              >
                <option value={1}>24h</option>
                <option value={7}>7d</option>
                <option value={14}>14d</option>
                <option value={30}>30d</option>
              </select>
              <button
                type="button"
                onClick={() => void load()}
                disabled={loading}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100"
                title="Refresh"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Device + Session Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <div className="flex flex-wrap items-center gap-2">
              {activeSession && (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1">
                  <DeviceIcon type={activeSession.deviceType} />
                  <span>{activeSession.os || "OS"} · {activeSession.browser || "Browser"}</span>
                  {activeSession.screenSize && <span className="text-slate-400">{activeSession.screenSize}</span>}
                  {activeSession.ip && <span className="font-mono text-[10px] text-slate-400">{activeSession.ip}</span>}
                </span>
              )}
            </div>

            {(data?.sessions.length || 0) > 0 && (
              <select
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
              >
                <option value="">All Sessions ({data?.sessions.length})</option>
                {(data?.sessions || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDate(s.startedAt)} {formatTime(s.startedAt)} · {s.eventCount} events
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Filter Pills + Order */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All", count: data?.items.length || 0 },
                  { id: "page_view", label: "Pages", count: data?.counts.pageViews || 0 },
                  { id: "click", label: "Clicks", count: data?.counts.clicks || 0 },
                  { id: "api_call", label: "API", count: data?.counts.apiCalls || 0 },
                  { id: "error", label: "Errors", count: data?.counts.errors || 0 },
                ] as Array<{ id: KindFilter; label: string; count: number }>
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setKindFilter(p.id)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                    kindFilter === p.id
                      ? p.id === "error"
                        ? "border-rose-600 bg-rose-600 text-white"
                        : "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {p.label}
                  <span className="tabular-nums opacity-80">{p.count}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOldestFirst((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
            >
              <ArrowDownUp className="h-3 w-3" />
              {oldestFirst ? "1 → N" : "Newest"}
            </button>
          </div>
        </div>

        {/* Scrollable Unified Timeline */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5">
          {loading && !data ? (
            <div className="py-16 text-center text-xs text-slate-500">Loading full journey...</div>
          ) : visibleItems.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-500">
              No activity found in this time range.
            </div>
          ) : (
            <ol className="relative ml-2.5 border-l-2 border-slate-200 space-y-2.5 pl-5">
              {visibleItems.map((item, idx) => {
                const badge = itemBadge(item);
                const isOpen = Boolean(expanded[item.id]);
                const prev = idx > 0 ? visibleItems[idx - 1] : null;
                const deltaMs = prev
                  ? new Date(item.occurredAt).getTime() - new Date(prev.occurredAt).getTime()
                  : 0;
                const canExpand =
                  item.kind === "api_call" ||
                  item.kind === "error" ||
                  (item.detail && Object.keys(item.detail).length > 0);

                return (
                  <li key={item.id} className="relative">
                    <span className={`absolute -left-[27px] top-3 h-2.5 w-2.5 rounded-full ring-4 ${badge.dot}`} />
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
                        onClick={() =>
                          canExpand && setExpanded((p) => ({ ...p, [item.id]: !p[item.id] }))
                        }
                        className="flex w-full items-start justify-between gap-2 px-3 py-2 text-left"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${badge.cls}`}>
                              {badge.icon}
                              {badge.label}
                            </span>
                            <span className="text-xs font-semibold text-slate-900 break-words">
                              {item.summary}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                            <span className="font-mono">{item.routePath || "/"}</span>
                            {idx > 0 && oldestFirst && (
                              <span className="rounded bg-slate-100 px-1 py-0.2 font-mono text-slate-600">
                                {formatDeltaMs(deltaMs)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="text-right text-[10px] text-slate-400 tabular-nums">
                            <span className="block font-medium text-slate-600">{formatTime(item.occurredAt)}</span>
                            <span>{formatDate(item.occurredAt)}</span>
                          </span>
                          {canExpand && (isOpen ? <ChevronDown className="h-3.5 w-3.5 text-slate-400" /> : <ChevronRight className="h-3.5 w-3.5 text-slate-400" />)}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="border-t border-slate-200/70 bg-slate-50/80 p-3 space-y-2.5">
                          {item.kind === "api_call" && (
                            <>
                              {item.detail.requestBody !== null && item.detail.requestBody !== undefined && (
                                <CopyCodeBlock label="Request Body" data={item.detail.requestBody} colorClass="text-sky-200" />
                              )}
                              <CopyCodeBlock label="Response Body" data={item.detail.responseBody} />
                            </>
                          )}
                          {item.kind === "error" && (
                            <>
                              {Boolean(item.detail.stack) && (
                                <CopyCodeBlock label="Stack Trace" data={item.detail.stack} colorClass="text-rose-200" />
                              )}
                              {Boolean(item.detail.componentStack) && (
                                <CopyCodeBlock label="React Component Stack" data={item.detail.componentStack} colorClass="text-amber-200" />
                              )}
                              <div className="flex items-center gap-1.5 pt-1">
                                {item.detail.status !== "resolved" ? (
                                  <button
                                    type="button"
                                    onClick={() => void handleErrorAction(item.id, "resolved")}
                                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                                  >
                                    <CheckCircle2 className="h-3 w-3" /> Resolve
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => void handleErrorAction(item.id, "unresolved")}
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                                  >
                                    <RotateCcw className="h-3 w-3" /> Reopen
                                  </button>
                                )}
                                {item.detail.status !== "ignored" && (
                                  <button
                                    type="button"
                                    onClick={() => void handleErrorAction(item.id, "ignored")}
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                                  >
                                    <EyeOff className="h-3 w-3" /> Ignore
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                          {item.kind !== "api_call" && item.kind !== "error" && (
                            <CopyCodeBlock label="Event Details" data={item.detail} colorClass="text-slate-200" />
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
    </div>
  );
};
