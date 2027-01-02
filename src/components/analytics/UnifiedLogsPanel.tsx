import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertOctagon,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  EyeOff,
  MonitorX,
  RefreshCw,
  RotateCcw,
  Search,
  Terminal,
  X,
} from "lucide-react";
import {
  v2Api,
  type TelemetryApiLogRow,
  type TelemetryErrorRow,
  type TelemetryOverviewResponse,
} from "@/lib/v2Api";

type StreamFilter = "all" | "errors" | "api" | "screens";

type UnifiedRow =
  | { kind: "api"; id: string; occurredAt: string; data: TelemetryApiLogRow }
  | { kind: "error"; id: string; occurredAt: string; data: TelemetryErrorRow };

interface UnifiedLogsPanelProps {
  isMockMode: boolean;
  days: number;
  onOpenPerson: (userId: string, sessionId?: string | null) => void;
}

const MOCK_OVERVIEW: TelemetryOverviewResponse = {
  rangeDays: 7,
  retentionDays: 30,
  kpis: {
    totalApiCalls: 4280,
    errorApiCalls: 94,
    errorRatePct: 2.2,
    avgLatencyMs: 184,
    p95LatencyMs: 642,
    totalErrors: 38,
    uniqueErrorGroups: 6,
    unresolvedErrorGroups: 4,
    errorScreens: 5,
    affectedUsers: 19,
  },
  statusDistribution: [
    { bucket: "2xx", count: 4160 },
    { bucket: "4xx", count: 68 },
    { bucket: "5xx", count: 19 },
    { bucket: "Network", count: 7 },
  ],
  topFailingEndpoints: [
    {
      method: "POST",
      endpoint: "/api/v2/student/assignments/sub_42/submit",
      totalCalls: 62,
      errorCalls: 14,
      avgLatencyMs: 820,
      lastStatusCode: 500,
      lastSeenAt: new Date(Date.now() - 8 * 60000).toISOString(),
    },
  ],
  slowestEndpoints: [
    {
      method: "POST",
      endpoint: "/api/v2/student/assignments/sub_42/submit",
      totalCalls: 62,
      avgLatencyMs: 820,
      p95LatencyMs: 1920,
    },
  ],
  errorsBySource: [],
};

const MOCK_LOGS: TelemetryApiLogRow[] = [
  {
    id: "api_d1",
    sessionId: "sess_preview_1",
    userId: "stu_demo_1",
    userName: "Aarav Sharma",
    userEmail: "aarav@unisole.org",
    userRole: "STUDENT",
    batchId: "batch_ai_01",
    method: "POST",
    endpoint: "/api/v2/student/assignments/sub_42/submit",
    queryParams: null,
    routePath: "/student/assignments/sub_42",
    statusCode: 500,
    durationMs: 1248,
    isError: true,
    errorMessage: "Storage bucket upload timed out",
    requestBody: { assignmentId: "sub_42", fileName: "week3-report.pdf" },
    responseBody: { error: "Storage bucket upload timed out", code: "STORAGE_TIMEOUT" },
    occurredAt: new Date(Date.now() - 6 * 60000).toISOString(),
  },
  {
    id: "api_d2",
    sessionId: "sess_preview_1",
    userId: "stu_demo_1",
    userName: "Aarav Sharma",
    userEmail: "aarav@unisole.org",
    userRole: "STUDENT",
    batchId: "batch_ai_01",
    method: "GET",
    endpoint: "/api/v2/student/batches",
    queryParams: "includeProgress=true",
    routePath: "/student",
    statusCode: 200,
    durationMs: 162,
    isError: false,
    errorMessage: null,
    requestBody: null,
    responseBody: { batches: [{ id: "batch_ai_01", name: "AI & ML Spring Cohort", progressPct: 64 }] },
    occurredAt: new Date(Date.now() - 10 * 60000).toISOString(),
  },
];

const MOCK_ERRORS: TelemetryErrorRow[] = [
  {
    id: "err_d1",
    fingerprint: "fp_boundary_1",
    sessionId: "sess_preview_1",
    userId: "stu_demo_1",
    userName: "Aarav Sharma",
    userEmail: "aarav@unisole.org",
    userRole: "STUDENT",
    source: "error_boundary",
    severity: "fatal",
    errorName: "TypeError",
    message: "Cannot read properties of undefined (reading 'meetingLink')",
    stack: "TypeError: Cannot read properties of undefined\n    at StudentLectureDetailsScreen:214:32",
    componentStack: "at StudentLectureDetailsScreen\n    at ChunkErrorBoundary",
    routePath: "/student/lectures/lec_109",
    browser: "Chrome 131",
    os: "Android 14",
    deviceType: "mobile",
    screenSize: "390x844",
    metadata: {},
    status: "unresolved",
    occurredAt: new Date(Date.now() - 8 * 60000).toISOString(),
    occurrenceCount: 3,
    affectedUsers: 2,
    firstSeenAt: new Date(Date.now() - 6 * 3600000).toISOString(),
    lastSeenAt: new Date(Date.now() - 8 * 60000).toISOString(),
  },
];

function fmtTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function JsonBox({ label, data, colorClass = "text-emerald-200" }: { label: string; data: unknown; colorClass?: string }) {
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
  return (
    <div className="rounded-lg border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between bg-slate-100 px-3 py-1.5 border-b border-slate-200">
        <span className="text-[11px] font-semibold text-slate-700">{label}</span>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(text);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1400);
          }}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-200"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className={`max-h-72 overflow-auto bg-slate-950 p-3 font-mono text-[11px] leading-relaxed ${colorClass}`}>
        {text}
      </pre>
    </div>
  );
}

export const UnifiedLogsPanel: React.FC<UnifiedLogsPanelProps> = ({
  isMockMode,
  days,
  onOpenPerson,
}) => {
  const [filter, setFilter] = useState<StreamFilter>("all");
  const [search, setSearch] = useState("");
  const [onlyUnresolved, setOnlyUnresolved] = useState(false);
  const [showHealth, setShowHealth] = useState(false);
  const [loading, setLoading] = useState(false);

  const [overview, setOverview] = useState<TelemetryOverviewResponse | null>(null);
  const [logs, setLogs] = useState<TelemetryApiLogRow[]>([]);
  const [errors, setErrors] = useState<TelemetryErrorRow[]>([]);
  const [selected, setSelected] = useState<UnifiedRow | null>(null);

  const load = useCallback(async () => {
    if (isMockMode) {
      setOverview(MOCK_OVERVIEW);
      setLogs(MOCK_LOGS);
      setErrors(MOCK_ERRORS);
      return;
    }
    setLoading(true);
    try {
      const [ov, lRes, eRes] = await Promise.all([
        v2Api.getTelemetryOverview({ days }),
        v2Api.getTelemetryApiLogs({
          days,
          search: search.trim() || undefined,
          statusGroup: filter === "errors" ? "error" : undefined,
          limit: 80,
        }),
        v2Api.getTelemetryErrors({
          days,
          grouped: true,
          status: onlyUnresolved ? "unresolved" : undefined,
          search: search.trim() || undefined,
          limit: 60,
        }),
      ]);
      setOverview(ov);
      setLogs(lRes.logs || []);
      setErrors(eRes.errors || []);
    } catch {
      // keep previous state
    } finally {
      setLoading(false);
    }
  }, [isMockMode, days, search, filter, onlyUnresolved]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 180);
    return () => window.clearTimeout(t);
  }, [load]);

  const rows = useMemo<UnifiedRow[]>(() => {
    const q = search.trim().toLowerCase();
    const out: UnifiedRow[] = [];

    if (filter === "all" || filter === "api" || filter === "errors") {
      for (const l of logs) {
        if (filter === "errors" && !l.isError) continue;
        if (
          q &&
          !l.endpoint.toLowerCase().includes(q) &&
          !l.userName.toLowerCase().includes(q) &&
          !(l.errorMessage || "").toLowerCase().includes(q) &&
          !(l.routePath || "").toLowerCase().includes(q)
        ) continue;
        out.push({ kind: "api", id: `api_${l.id}`, occurredAt: l.occurredAt, data: l });
      }
    }

    if (filter === "all" || filter === "errors" || filter === "screens") {
      for (const e of errors) {
        const isScreen = e.source === "error_boundary" || e.source === "chunk_load";
        if (filter === "screens" && !isScreen) continue;
        if (onlyUnresolved && e.status !== "unresolved") continue;
        if (
          q &&
          !e.message.toLowerCase().includes(q) &&
          !e.errorName.toLowerCase().includes(q) &&
          !e.userName.toLowerCase().includes(q) &&
          !(e.routePath || "").toLowerCase().includes(q)
        ) continue;
        out.push({ kind: "error", id: `err_${e.fingerprint}_${e.id}`, occurredAt: e.lastSeenAt || e.occurredAt, data: e });
      }
    }

    out.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
    return out;
  }, [logs, errors, filter, search, onlyUnresolved]);

  const handleStatus = async (err: TelemetryErrorRow, status: "unresolved" | "resolved" | "ignored") => {
    if (!isMockMode) {
      await v2Api.updateTelemetryErrorStatus({ fingerprint: err.fingerprint, status });
    }
    setErrors((prev) => prev.map((x) => (x.fingerprint === err.fingerprint ? { ...x, status } : x)));
    setSelected((prev) =>
      prev && prev.kind === "error" && prev.data.fingerprint === err.fingerprint
        ? { ...prev, data: { ...prev.data, status } }
        : prev
    );
  };

  const k = overview?.kpis;

  return (
    <div className="space-y-4">
      {/* Compact Health KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-[11px] font-medium text-slate-500">API Calls</p>
          <p className="mt-0.5 text-lg font-bold text-slate-900 tabular-nums">{(k?.totalApiCalls || 0).toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3">
          <p className="text-[11px] font-medium text-rose-700">API Error Rate</p>
          <p className="mt-0.5 text-lg font-bold text-rose-700 tabular-nums">{k?.errorRatePct ?? 0}%</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-[11px] font-medium text-slate-500">Avg / P95 Latency</p>
          <p className="mt-0.5 text-lg font-bold text-slate-900 tabular-nums">
            {k?.avgLatencyMs || 0}<span className="text-xs font-normal text-slate-500"> / {k?.p95LatencyMs || 0}ms</span>
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3">
          <p className="text-[11px] font-medium text-amber-800">Unresolved Errors</p>
          <p className="mt-0.5 text-lg font-bold text-amber-900 tabular-nums">{k?.unresolvedErrorGroups || 0}</p>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3">
          <p className="text-[11px] font-medium text-indigo-700 flex items-center gap-1">
            <MonitorX className="h-3.5 w-3.5" /> Error Screens
          </p>
          <p className="mt-0.5 text-lg font-bold text-indigo-900 tabular-nums">{k?.errorScreens || 0}</p>
        </div>
      </div>

      {/* Collapsible Failing & Slow Endpoints Summary (no extra tab!) */}
      {((overview?.topFailingEndpoints.length || 0) > 0 || (overview?.slowestEndpoints.length || 0) > 0) && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setShowHealth((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span>
              Endpoint Health Summary ({overview?.topFailingEndpoints.length || 0} failing · {overview?.slowestEndpoints.length || 0} tracked)
            </span>
            {showHealth ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
          </button>
          {showHealth && (
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 p-4 lg:grid-cols-2">
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase text-rose-600">Top Failing Endpoints</p>
                {(overview?.topFailingEndpoints || []).slice(0, 5).map((ep, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setSearch(ep.endpoint);
                      setFilter("errors");
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-1.5 text-left hover:border-rose-200"
                  >
                    <span className="truncate font-mono text-[11px] text-slate-800">{ep.method} {ep.endpoint}</span>
                    <span className="shrink-0 pl-2 text-[11px] font-bold text-rose-600 tabular-nums">{ep.errorCalls} fail</span>
                  </button>
                ))}
              </div>
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase text-slate-500">Slowest Endpoints (P95)</p>
                {(overview?.slowestEndpoints || []).slice(0, 5).map((ep, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setSearch(ep.endpoint);
                      setFilter("api");
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-1.5 text-left hover:border-indigo-200"
                  >
                    <span className="truncate font-mono text-[11px] text-slate-800">{ep.method} {ep.endpoint}</span>
                    <span className="shrink-0 pl-2 font-mono text-[11px] font-bold text-slate-700 tabular-nums">{ep.p95LatencyMs}ms</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ONE Unified Search & Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/60 p-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search endpoint, error message, route, or person..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "errors", label: "Errors Only" },
                { id: "api", label: "API Calls" },
                { id: "screens", label: "Error Screens" },
              ] as Array<{ id: StreamFilter; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  filter === f.id
                    ? f.id === "errors" || f.id === "screens"
                      ? "bg-rose-600 text-white"
                      : "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOnlyUnresolved((v) => !v)}
            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              onlyUnresolved
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            Unresolved Only
          </button>

          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Single Unified Feed */}
        <div className="divide-y divide-slate-100">
          {rows.length === 0 ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500 mb-1.5" />
              <p className="text-xs font-medium text-slate-600">Nothing matched your filters.</p>
            </div>
          ) : (
            rows.map((row) => {
              if (row.kind === "api") {
                const l = row.data;
                return (
                  <div
                    key={row.id}
                    onClick={() => setSelected(row)}
                    className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 transition hover:bg-slate-50 ${
                      l.isError ? "bg-amber-50/25" : ""
                    }`}
                  >
                    <div className="min-w-0 flex-1 flex items-center gap-2.5">
                      <Terminal className={`h-4 w-4 shrink-0 ${l.isError ? "text-amber-600" : "text-slate-400"}`} />
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                          l.statusCode === 0 || l.statusCode >= 500
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : l.statusCode >= 400
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {l.statusCode || "NET"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-[11px] font-medium text-slate-900">
                          <span className="font-bold text-slate-600 mr-1.5">{l.method}</span>
                          {l.endpoint}
                        </p>
                        <p className="truncate text-[10px] text-slate-500">
                          {l.userName} ({l.userRole}) · {l.routePath || "/"} · {l.durationMs}ms
                          {l.errorMessage ? <span className="text-rose-600"> — {l.errorMessage}</span> : ""}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[10px] text-slate-400 tabular-nums">{fmtTime(l.occurredAt)}</span>
                  </div>
                );
              }

              const e = row.data;
              const isScreen = e.source === "error_boundary" || e.source === "chunk_load";
              return (
                <div
                  key={row.id}
                  onClick={() => setSelected(row)}
                  className="flex cursor-pointer items-center justify-between gap-3 bg-rose-50/25 px-4 py-2.5 transition hover:bg-rose-50/50"
                >
                  <div className="min-w-0 flex-1 flex items-center gap-2.5">
                    {isScreen ? (
                      <MonitorX className="h-4 w-4 shrink-0 text-indigo-600" />
                    ) : (
                      <AlertOctagon className="h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        isScreen ? "bg-indigo-600 text-white" : "bg-rose-600 text-white"
                      }`}
                    >
                      {isScreen ? "ERROR SCREEN" : "ERROR"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {e.errorName}: {e.message}
                      </p>
                      <p className="truncate text-[10px] text-slate-500">
                        {e.userName} ({e.userRole}) · {e.routePath || "/"} · {e.occurrenceCount}× ({e.affectedUsers} users)
                        {e.status !== "unresolved" ? <span className="ml-1.5 font-semibold uppercase text-emerald-700">· {e.status}</span> : ""}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-400 tabular-nums">{fmtTime(e.lastSeenAt || e.occurredAt)}</span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Unified Inspector Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-[1px]"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900 font-mono">
                  {selected.kind === "api"
                    ? `${selected.data.method} ${selected.data.endpoint} → ${selected.data.statusCode || "NET"}`
                    : `${selected.data.errorName}: ${selected.data.message}`}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {selected.data.userName} ({selected.data.userRole}) · {selected.data.routePath || "/"} · {fmtTime(selected.occurredAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3">
              {selected.kind === "api" ? (
                <>
                  {selected.data.queryParams && <JsonBox label="Query Params" data={selected.data.queryParams} colorClass="text-amber-200" />}
                  <JsonBox label="Request Body (Redacted)" data={selected.data.requestBody} colorClass="text-sky-200" />
                  <JsonBox label="Response Body (Redacted)" data={selected.data.responseBody} />
                </>
              ) : (
                <>
                  <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-xs font-medium text-rose-900">
                    {selected.data.message}
                  </div>
                  {selected.data.stack && <JsonBox label="Stack Trace" data={selected.data.stack} colorClass="text-rose-200" />}
                  {selected.data.componentStack && <JsonBox label="React Component Stack" data={selected.data.componentStack} colorClass="text-amber-200" />}
                </>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {selected.data.userId && (
                  <button
                    type="button"
                    onClick={() => {
                      const uid = selected.data.userId!;
                      const sid = selected.data.sessionId;
                      setSelected(null);
                      onOpenPerson(uid, sid);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Activity className="h-3.5 w-3.5" />
                    Open Person 360°
                  </button>
                )}
                {selected.kind === "error" && (
                  selected.data.status !== "resolved" ? (
                    <button
                      type="button"
                      onClick={() => void handleStatus(selected.data, "resolved")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleStatus(selected.data, "unresolved")}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reopen
                    </button>
                  )
                )}
                {selected.kind === "error" && selected.data.status !== "ignored" && (
                  <button
                    type="button"
                    onClick={() => void handleStatus(selected.data, "ignored")}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
                  >
                    <EyeOff className="h-3.5 w-3.5" /> Ignore
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
