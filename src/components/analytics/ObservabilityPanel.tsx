import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  EyeOff,
  MonitorX,
  RefreshCw,
  RotateCcw,
  Search,
  ServerCrash,
  Terminal,
  X,
} from "lucide-react";
import {
  v2Api,
  type TelemetryApiLogRow,
  type TelemetryErrorRow,
  type TelemetryOverviewResponse,
  type TelemetryUserSummary,
} from "@/lib/v2Api";

type SubView = "api" | "errors" | "health";

interface ObservabilityPanelProps {
  isMockMode: boolean;
  onOpenUserActivity: (userId: string, sessionId?: string | null) => void;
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
    { bucket: "3xx", count: 26 },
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
    {
      method: "GET",
      endpoint: "/api/v2/batches/batch_ai_01/lectures",
      totalCalls: 310,
      errorCalls: 9,
      avgLatencyMs: 245,
      lastStatusCode: 403,
      lastSeenAt: new Date(Date.now() - 25 * 60000).toISOString(),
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
    {
      method: "GET",
      endpoint: "/api/v2/admin/overview",
      totalCalls: 148,
      avgLatencyMs: 410,
      p95LatencyMs: 1120,
    },
  ],
  errorsBySource: [
    { source: "error_boundary", count: 3 },
    { source: "chunk_load", count: 2 },
    { source: "unhandled_rejection", count: 18 },
    { source: "window_error", count: 15 },
  ],
};

const MOCK_LOGS: TelemetryApiLogRow[] = [
  {
    id: "api_demo_1",
    sessionId: "sess_demo_1",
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
    errorMessage: "Storage bucket upload timed out while saving submission PDF",
    requestBody: { assignmentId: "sub_42", fileName: "week3-report.pdf", sizeBytes: 421880 },
    responseBody: {
      error: "Storage bucket upload timed out while saving submission PDF",
      code: "STORAGE_TIMEOUT",
    },
    occurredAt: new Date(Date.now() - 6 * 60000).toISOString(),
  },
  {
    id: "api_demo_2",
    sessionId: "sess_demo_1",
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
    responseBody: {
      batches: [
        { id: "batch_ai_01", name: "AI & ML Spring Cohort", progressPct: 64, mentor: "Priya Verma" },
      ],
    },
    occurredAt: new Date(Date.now() - 9 * 60000).toISOString(),
  },
  {
    id: "api_demo_3",
    sessionId: "sess_demo_2",
    userId: "stu_demo_2",
    userName: "Riya Patel",
    userEmail: "riya@unisole.org",
    userRole: "STUDENT",
    batchId: "batch_ai_01",
    method: "GET",
    endpoint: "/api/v2/student/lectures/lec_109",
    queryParams: null,
    routePath: "/student/lectures/lec_109",
    statusCode: 404,
    durationMs: 91,
    isError: true,
    errorMessage: "Lecture not found or access revoked",
    requestBody: null,
    responseBody: { error: "Lecture not found or access revoked", code: "NOT_FOUND" },
    occurredAt: new Date(Date.now() - 22 * 60000).toISOString(),
  },
];

const MOCK_ERRORS: TelemetryErrorRow[] = [
  {
    id: "err_demo_1",
    fingerprint: "fp_demo_boundary_1",
    sessionId: "sess_demo_1",
    userId: "stu_demo_1",
    userName: "Aarav Sharma",
    userEmail: "aarav@unisole.org",
    userRole: "STUDENT",
    source: "error_boundary",
    severity: "fatal",
    errorName: "TypeError",
    message: "Cannot read properties of undefined (reading 'meetingLink')",
    stack:
      "TypeError: Cannot read properties of undefined (reading 'meetingLink')\n    at StudentLectureDetailsScreen (StudentLearningScreens.tsx:214:32)\n    at renderWithHooks (react-dom.development.js:15486:18)",
    componentStack:
      "\n    at StudentLectureDetailsScreen\n    at ChunkErrorBoundary\n    at AppShell",
    routePath: "/student/lectures/lec_109",
    browser: "Chrome 131",
    os: "Android 14",
    deviceType: "mobile",
    screenSize: "390x844",
    metadata: { boundary: "ChunkErrorBoundary", homePath: "/student" },
    status: "unresolved",
    occurredAt: new Date(Date.now() - 12 * 60000).toISOString(),
    occurrenceCount: 3,
    affectedUsers: 2,
    firstSeenAt: new Date(Date.now() - 6 * 3600000).toISOString(),
    lastSeenAt: new Date(Date.now() - 12 * 60000).toISOString(),
  },
  {
    id: "err_demo_2",
    fingerprint: "fp_demo_chunk_1",
    sessionId: "sess_demo_2",
    userId: "stu_demo_2",
    userName: "Riya Patel",
    userEmail: "riya@unisole.org",
    userRole: "STUDENT",
    source: "chunk_load",
    severity: "fatal",
    errorName: "ChunkLoadError",
    message: "Failed to fetch dynamically imported module: /assets/StudentWorkScreens-ab91f.js",
    stack: "Error: Failed to fetch dynamically imported module",
    componentStack: "\n    at Suspense\n    at ChunkErrorBoundary",
    routePath: "/student/logbook",
    browser: "Edge 131",
    os: "Windows 10/11",
    deviceType: "desktop",
    screenSize: "1366x768",
    metadata: { boundary: "ChunkErrorBoundary" },
    status: "unresolved",
    occurredAt: new Date(Date.now() - 48 * 60000).toISOString(),
    occurrenceCount: 2,
    affectedUsers: 2,
    firstSeenAt: new Date(Date.now() - 14 * 3600000).toISOString(),
    lastSeenAt: new Date(Date.now() - 48 * 60000).toISOString(),
  },
];

function formatTimeShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function statusBadgeClass(statusCode: number): string {
  if (statusCode === 0 || statusCode >= 500)
    return "bg-rose-50 text-rose-700 border-rose-200";
  if (statusCode >= 400) return "bg-amber-50 text-amber-800 border-amber-200";
  if (statusCode >= 300) return "bg-sky-50 text-sky-700 border-sky-200";
  return "bg-emerald-50 text-emerald-700 border-emerald-200";
}

function methodBadgeClass(method: string): string {
  const m = method.toUpperCase();
  if (m === "GET") return "bg-sky-50 text-sky-700";
  if (m === "POST") return "bg-indigo-50 text-indigo-700";
  if (m === "PATCH" || m === "PUT") return "bg-amber-50 text-amber-800";
  if (m === "DELETE") return "bg-rose-50 text-rose-700";
  return "bg-slate-100 text-slate-700";
}

function sourceLabel(source: string): { label: string; isScreen: boolean } {
  if (source === "error_boundary") return { label: "Error Screen", isScreen: true };
  if (source === "chunk_load") return { label: "Chunk Error Screen", isScreen: true };
  if (source === "unhandled_rejection") return { label: "Unhandled Promise", isScreen: false };
  if (source === "window_error") return { label: "JS Runtime Error", isScreen: false };
  if (source === "api_error") return { label: "API Error", isScreen: false };
  return { label: source, isScreen: false };
}

function JsonViewer({ label, data }: { label: string; data: unknown }) {
  const [copied, setCopied] = useState(false);
  const formatted = useMemo(() => {
    if (data === null || data === undefined) return "null";
    if (typeof data === "string") return data;
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  }, [data]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between bg-slate-100 px-3 py-1.5 border-b border-slate-200">
        <span className="text-[11px] font-semibold text-slate-700">{label}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-200"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="max-h-72 overflow-auto bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-200">
        {formatted}
      </pre>
    </div>
  );
}

export const ObservabilityPanel: React.FC<ObservabilityPanelProps> = ({
  isMockMode,
  onOpenUserActivity,
}) => {
  const [subView, setSubView] = useState<SubView>("api");
  const [days, setDays] = useState(7);
  const [userId, setUserId] = useState("");
  const [users, setUsers] = useState<TelemetryUserSummary[]>([]);
  const [loading, setLoading] = useState(false);

  const [overview, setOverview] = useState<TelemetryOverviewResponse | null>(null);
  const [apiLogs, setApiLogs] = useState<TelemetryApiLogRow[]>([]);
  const [apiTotal, setApiTotal] = useState(0);
  const [apiMethod, setApiMethod] = useState("");
  const [apiStatusGroup, setApiStatusGroup] = useState("all");
  const [apiSearch, setApiSearch] = useState("");

  const [errors, setErrors] = useState<TelemetryErrorRow[]>([]);
  const [errGrouped, setErrGrouped] = useState(true);
  const [errStatus, setErrStatus] = useState("unresolved");
  const [errSource, setErrSource] = useState("");
  const [errSearch, setErrSearch] = useState("");

  const [selectedLog, setSelectedLog] = useState<TelemetryApiLogRow | null>(null);
  const [selectedError, setSelectedError] = useState<TelemetryErrorRow | null>(null);

  const loadAll = useCallback(async () => {
    if (isMockMode) {
      setOverview(MOCK_OVERVIEW);
      setUsers([
        {
          userId: "stu_demo_1",
          name: "Aarav Sharma",
          email: "aarav@unisole.org",
          phone: "9876543210",
          role: "STUDENT",
          lastSeenAt: new Date().toISOString(),
          apiCallCount: 142,
          errorCount: 3,
        },
        {
          userId: "stu_demo_2",
          name: "Riya Patel",
          email: "riya@unisole.org",
          phone: "9876543219",
          role: "STUDENT",
          lastSeenAt: new Date(Date.now() - 25 * 60000).toISOString(),
          apiCallCount: 88,
          errorCount: 2,
        },
      ]);
      setApiLogs(
        MOCK_LOGS.filter((l) => {
          if (userId && l.userId !== userId) return false;
          if (apiMethod && l.method !== apiMethod) return false;
          if (apiStatusGroup === "error" && !l.isError) return false;
          if (apiStatusGroup === "2xx" && (l.statusCode < 200 || l.statusCode > 299)) return false;
          if (apiStatusGroup === "4xx" && (l.statusCode < 400 || l.statusCode > 499)) return false;
          if (apiStatusGroup === "5xx" && l.statusCode < 500) return false;
          if (
            apiSearch &&
            !l.endpoint.toLowerCase().includes(apiSearch.toLowerCase()) &&
            !l.userName.toLowerCase().includes(apiSearch.toLowerCase())
          )
            return false;
          return true;
        })
      );
      setApiTotal(MOCK_LOGS.length);
      setErrors(
        MOCK_ERRORS.filter((e) => {
          if (userId && e.userId !== userId) return false;
          if (errStatus !== "all" && e.status !== errStatus) return false;
          if (errSource && e.source !== errSource) return false;
          if (
            errSearch &&
            !e.message.toLowerCase().includes(errSearch.toLowerCase()) &&
            !e.errorName.toLowerCase().includes(errSearch.toLowerCase())
          )
            return false;
          return true;
        })
      );
      return;
    }

    setLoading(true);
    try {
      const [ov, us, logsRes, errRes] = await Promise.all([
        v2Api.getTelemetryOverview({ days, userId: userId || undefined }),
        v2Api.getTelemetryUsers({ days }),
        v2Api.getTelemetryApiLogs({
          days,
          userId: userId || undefined,
          method: apiMethod || undefined,
          statusGroup: apiStatusGroup !== "all" ? apiStatusGroup : undefined,
          search: apiSearch.trim() || undefined,
          limit: 60,
        }),
        v2Api.getTelemetryErrors({
          days,
          userId: userId || undefined,
          status: errStatus !== "all" ? errStatus : undefined,
          source: errSource || undefined,
          grouped: errGrouped,
          search: errSearch.trim() || undefined,
          limit: 50,
        }),
      ]);
      setOverview(ov);
      setUsers(us.users || []);
      setApiLogs(logsRes.logs || []);
      setApiTotal(logsRes.total || 0);
      setErrors(errRes.errors || []);
    } catch {
      // Keep previous data visible if refresh fails
    } finally {
      setLoading(false);
    }
  }, [isMockMode, days, userId, apiMethod, apiStatusGroup, apiSearch, errStatus, errSource, errGrouped, errSearch]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleUpdateErrorStatus = async (
    row: TelemetryErrorRow,
    status: "unresolved" | "resolved" | "ignored"
  ) => {
    if (isMockMode) {
      setErrors((prev) =>
        prev.map((e) => (e.fingerprint === row.fingerprint ? { ...e, status } : e))
      );
      if (selectedError?.fingerprint === row.fingerprint) {
        setSelectedError({ ...selectedError, status });
      }
      return;
    }
    await v2Api.updateTelemetryErrorStatus({
      fingerprint: errGrouped ? row.fingerprint : undefined,
      id: errGrouped ? undefined : row.id,
      status,
    });
    setSelectedError((prev) => (prev ? { ...prev, status } : null));
    void loadAll();
  };

  const k = overview?.kpis;
  const totalStatusCount = useMemo(
    () => (overview?.statusDistribution || []).reduce((acc, s) => acc + s.count, 0) || 1,
    [overview]
  );

  return (
    <div className="space-y-5">
      {/* Top Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {(
              [
                { id: "api", label: "API Calls", icon: <Terminal className="h-3.5 w-3.5" /> },
                { id: "errors", label: "Errors & Screens", icon: <AlertOctagon className="h-3.5 w-3.5" /> },
                { id: "health", label: "Health", icon: <ServerCrash className="h-3.5 w-3.5" /> },
              ] as Array<{ id: SubView; label: string; icon: React.ReactNode }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubView(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  subView === t.id
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t.icon}
                {t.label}
                {t.id === "errors" && (k?.unresolvedErrorGroups || 0) > 0 && (
                  <span className="rounded-full bg-rose-100 px-1.5 py-0.2 text-[10px] font-bold text-rose-700 tabular-nums">
                    {k?.unresolvedErrorGroups}
                  </span>
                )}
              </button>
            ))}
          </div>

          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none"
          >
            <option value="">All Users / Learners</option>
            {users.map((u) => (
              <option key={u.userId} value={u.userId}>
                {u.name} ({u.role}) · {u.apiCallCount} API{u.errorCount > 0 ? `, ${u.errorCount} err` : ""}
              </option>
            ))}
          </select>

          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none"
          >
            <option value={1}>Last 24 hours</option>
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Total API Calls</p>
          <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
            {(k?.totalApiCalls || 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3.5">
          <p className="text-[11px] font-medium text-rose-700">API Error Rate</p>
          <p className="mt-1 text-xl font-bold text-rose-700 tabular-nums">
            {k?.errorRatePct ?? 0}%
          </p>
          <p className="text-[10px] text-rose-600/80 tabular-nums">
            {k?.errorApiCalls || 0} failed calls
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Latency (Avg / P95)</p>
          <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
            {k?.avgLatencyMs || 0}
            <span className="text-xs font-medium text-slate-500"> / {k?.p95LatencyMs || 0}ms</span>
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5">
          <p className="text-[11px] font-medium text-amber-800">Unresolved Errors</p>
          <p className="mt-1 text-xl font-bold text-amber-900 tabular-nums">
            {k?.unresolvedErrorGroups || 0}
          </p>
          <p className="text-[10px] text-amber-700/80 tabular-nums">
            {k?.totalErrors || 0} total events
          </p>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5">
          <p className="text-[11px] font-medium text-indigo-700 flex items-center gap-1">
            <MonitorX className="h-3.5 w-3.5" /> Error Screens
          </p>
          <p className="mt-1 text-xl font-bold text-indigo-900 tabular-nums">
            {k?.errorScreens || 0}
          </p>
          <p className="text-[10px] text-indigo-600/80">Boundary + Chunk crashes</p>
        </div>
      </div>

      {/* API CALLS INSPECTOR */}
      {subView === "api" && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 bg-slate-50/60">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={apiSearch}
                onChange={(e) => setApiSearch(e.target.value)}
                placeholder="Search endpoint, route, learner, or error..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-indigo-400 focus:outline-none"
              />
            </div>
            <select
              value={apiMethod}
              onChange={(e) => setApiMethod(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="">All Methods</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PATCH">PATCH</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
            </select>
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              {(["all", "error", "2xx", "4xx", "5xx"] as const).map((sg) => (
                <button
                  key={sg}
                  type="button"
                  onClick={() => setApiStatusGroup(sg)}
                  className={`rounded px-2.5 py-1 text-[11px] font-semibold uppercase transition ${
                    apiStatusGroup === sg
                      ? sg === "error" || sg === "5xx"
                        ? "bg-rose-600 text-white"
                        : "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {sg === "error" ? "Errors" : sg}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-500 tabular-nums">
              Showing {apiLogs.length} / {apiTotal}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                <tr>
                  <th className="px-3 py-2.5">Time</th>
                  <th className="px-3 py-2.5">Method</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Endpoint</th>
                  <th className="px-3 py-2.5">Latency</th>
                  <th className="px-3 py-2.5">Learner / User</th>
                  <th className="px-3 py-2.5">Page Route</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apiLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-xs text-slate-500">
                      No API calls matched your filters.
                    </td>
                  </tr>
                ) : (
                  apiLogs.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className={`cursor-pointer transition hover:bg-indigo-50/40 ${
                        log.isError ? "bg-rose-50/20" : ""
                      }`}
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap text-[11px] text-slate-500 tabular-nums">
                        {formatTimeShort(log.occurredAt)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${methodBadgeClass(
                            log.method
                          )}`}
                        >
                          {log.method}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${statusBadgeClass(
                            log.statusCode
                          )}`}
                        >
                          {log.statusCode || "NET"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 max-w-[320px]">
                        <p className="truncate font-mono text-[11px] font-medium text-slate-900">
                          {log.endpoint}
                        </p>
                        {log.errorMessage && (
                          <p className="truncate text-[10px] text-rose-600">{log.errorMessage}</p>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-[11px] tabular-nums text-slate-700">
                        {log.durationMs}ms
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <p className="font-medium text-slate-800">{log.userName}</p>
                        <p className="text-[10px] text-slate-400">{log.userRole}</p>
                      </td>
                      <td className="px-3 py-2.5 max-w-[180px] truncate font-mono text-[11px] text-slate-500">
                        {log.routePath || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ERRORS & ERROR SCREENS (ROLLBAR-STYLE) */}
      {subView === "errors" && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3 bg-slate-50/60">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={errSearch}
                onChange={(e) => setErrSearch(e.target.value)}
                placeholder="Search error message, name, or route..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-indigo-400 focus:outline-none"
              />
            </div>
            <select
              value={errStatus}
              onChange={(e) => setErrStatus(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="unresolved">Unresolved</option>
              <option value="resolved">Resolved</option>
              <option value="ignored">Ignored</option>
              <option value="all">All Statuses</option>
            </select>
            <select
              value={errSource}
              onChange={(e) => setErrSource(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="">All Sources</option>
              <option value="error_boundary">Error Screen (React)</option>
              <option value="chunk_load">Chunk Load Error Screen</option>
              <option value="window_error">JS Runtime Error</option>
              <option value="unhandled_rejection">Unhandled Promise</option>
            </select>
            <button
              type="button"
              onClick={() => setErrGrouped((g) => !g)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                errGrouped
                  ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-600"
              }`}
            >
              {errGrouped ? "Grouped (Rollbar)" : "All Occurrences"}
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {errors.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500 mb-2" />
                <p className="text-sm font-semibold text-slate-800">All clear!</p>
                <p className="text-xs text-slate-500">No errors match your current filters.</p>
              </div>
            ) : (
              errors.map((err) => {
                const src = sourceLabel(err.source);
                return (
                  <div
                    key={errGrouped ? err.fingerprint : err.id}
                    onClick={() => setSelectedError(err)}
                    className="flex cursor-pointer items-start justify-between gap-4 px-4 py-3.5 transition hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            err.severity === "fatal"
                              ? "bg-rose-600 text-white"
                              : err.severity === "warning"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {err.severity}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            src.isScreen
                              ? "bg-indigo-100 text-indigo-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {src.label}
                        </span>
                        <span className="text-xs font-bold text-slate-900">{err.errorName}</span>
                        {err.status !== "unresolved" && (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">
                            {err.status}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-700 line-clamp-2">{err.message}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span className="font-mono">{err.routePath || "/"}</span>
                        <span>Last: {err.userName}</span>
                        <span>{err.browser || "Browser"} · {err.os || "OS"}</span>
                        <span>{formatTimeShort(err.lastSeenAt || err.occurredAt)}</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        {err.occurrenceCount}×
                      </p>
                      <p className="text-[10px] text-slate-500 tabular-nums">
                        {err.affectedUsers} user{err.affectedUsers === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* HEALTH OVERVIEW */}
      {subView === "health" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900">HTTP Status Distribution</h3>
            <div className="space-y-2.5">
              {(overview?.statusDistribution || []).map((s) => {
                const pct = Math.round((s.count / totalStatusCount) * 1000) / 10;
                const barColor =
                  s.bucket === "2xx"
                    ? "bg-emerald-500"
                    : s.bucket === "4xx"
                    ? "bg-amber-500"
                    : s.bucket === "5xx" || s.bucket === "Network"
                    ? "bg-rose-500"
                    : "bg-sky-500";
                return (
                  <div key={s.bucket} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700">{s.bucket}</span>
                      <span className="text-slate-500 tabular-nums">
                        {s.count.toLocaleString()} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Top Failing Endpoints</h3>
            {(overview?.topFailingEndpoints || []).length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No failing endpoints recorded.</p>
            ) : (
              <div className="space-y-2">
                {(overview?.topFailingEndpoints || []).map((ep, i) => (
                  <div
                    key={i}
                    onClick={() => {
                      setApiSearch(ep.endpoint);
                      setApiStatusGroup("error");
                      setSubView("api");
                    }}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 hover:border-rose-200 hover:bg-rose-50/30"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${methodBadgeClass(ep.method)}`}>
                          {ep.method}
                        </span>
                        <p className="truncate font-mono text-[11px] font-medium text-slate-900">
                          {ep.endpoint}
                        </p>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        Avg {ep.avgLatencyMs}ms · Last status {ep.lastStatusCode}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-rose-600 tabular-nums">
                        {ep.errorCalls} fail
                      </p>
                      <p className="text-[10px] text-slate-400 tabular-nums">
                        of {ep.totalCalls}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3 lg:col-span-2">
            <h3 className="text-sm font-bold text-slate-900">Slowest Endpoints (by P95 Latency)</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(overview?.slowestEndpoints || []).map((ep, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <p className="truncate font-mono text-[11px] font-medium text-slate-900">
                      {ep.method} {ep.endpoint}
                    </p>
                    <p className="text-[10px] text-slate-500 tabular-nums">{ep.totalCalls} calls</p>
                  </div>
                  <div className="text-right shrink-0 font-mono text-[11px] tabular-nums">
                    <span className="font-bold text-slate-900">{ep.p95LatencyMs}ms</span>
                    <span className="block text-[10px] text-slate-400">avg {ep.avgLatencyMs}ms</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* API LOG DETAIL MODAL */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-[1px]"
          onClick={() => setSelectedLog(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${methodBadgeClass(selectedLog.method)}`}>
                  {selectedLog.method}
                </span>
                <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${statusBadgeClass(selectedLog.statusCode)}`}>
                  {selectedLog.statusCode || "NET_ERR"}
                </span>
                <span className="truncate font-mono text-xs font-bold text-slate-900">
                  {selectedLog.endpoint}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Learner / User</p>
                  <p className="font-semibold text-slate-900">{selectedLog.userName}</p>
                  <p className="text-[10px] text-slate-500">{selectedLog.userRole}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Latency</p>
                  <p className="font-mono font-semibold text-slate-900">{selectedLog.durationMs}ms</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Page Route</p>
                  <p className="font-mono text-slate-800 truncate">{selectedLog.routePath || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Timestamp</p>
                  <p className="text-slate-800">{formatTimeShort(selectedLog.occurredAt)}</p>
                </div>
              </div>

              {selectedLog.errorMessage && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{selectedLog.errorMessage}</span>
                </div>
              )}

              {selectedLog.queryParams && (
                <JsonViewer label="Query Parameters" data={selectedLog.queryParams} />
              )}

              <JsonViewer label="Request Body (Redacted)" data={selectedLog.requestBody} />
              <JsonViewer label="Response Body (Redacted)" data={selectedLog.responseBody} />
            </div>

            <div className="flex shrink-0 items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5">
              {selectedLog.userId ? (
                <button
                  type="button"
                  onClick={() => {
                    onOpenUserActivity(selectedLog.userId!, selectedLog.sessionId);
                    setSelectedLog(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <Activity className="h-3.5 w-3.5" />
                  View Activity Timeline
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ERROR DETAIL MODAL */}
      {selectedError && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-[1px]"
          onClick={() => setSelectedError(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-rose-100 bg-rose-50/70 px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                    {sourceLabel(selectedError.source).label}
                  </span>
                  <h3 className="truncate text-sm font-bold text-slate-900">
                    {selectedError.errorName}
                  </h3>
                </div>
                <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Fingerprint: {selectedError.fingerprint} · Ref: {selectedError.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedError(null)}
                className="rounded p-1 text-slate-500 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
              <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3 text-xs font-medium text-rose-900">
                {selectedError.message}
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Occurrences</p>
                  <p className="font-bold text-slate-900 tabular-nums">
                    {selectedError.occurrenceCount}× ({selectedError.affectedUsers} users)
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Route</p>
                  <p className="font-mono text-slate-800 truncate">{selectedError.routePath || "/"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Device / OS</p>
                  <p className="text-slate-800">
                    {selectedError.deviceType || "—"} · {selectedError.os || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Browser / Screen</p>
                  <p className="text-slate-800">
                    {selectedError.browser || "—"} · {selectedError.screenSize || "—"}
                  </p>
                </div>
              </div>

              {selectedError.stack && (
                <JsonViewer label="Stack Trace" data={selectedError.stack} />
              )}
              {selectedError.componentStack && (
                <JsonViewer label="React Component Stack" data={selectedError.componentStack} />
              )}
              {selectedError.metadata && Object.keys(selectedError.metadata).length > 0 && (
                <JsonViewer label="Extra Context Metadata" data={selectedError.metadata} />
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedError.status !== "resolved" ? (
                  <button
                    type="button"
                    onClick={() => void handleUpdateErrorStatus(selectedError, "resolved")}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Resolved
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleUpdateErrorStatus(selectedError, "unresolved")}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reopen
                  </button>
                )}
                {selectedError.status !== "ignored" && (
                  <button
                    type="button"
                    onClick={() => void handleUpdateErrorStatus(selectedError, "ignored")}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    Ignore
                  </button>
                )}
                {selectedError.userId && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenUserActivity(selectedError.userId!, selectedError.sessionId);
                      setSelectedError(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Activity className="h-3.5 w-3.5" />
                    User Activity
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedError(null)}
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
