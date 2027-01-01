import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  Clock,
  Download,
  Globe,
  Laptop,
  LogIn,
  MousePointerClick,
  RefreshCw,
  Search,
  ShieldAlert,
  Smartphone,
  Tablet,
  Users,
  X,
} from "lucide-react";
import { PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { useLmsStore } from "@/data/mockDb";
import {
  API_BASE,
  getStoredToken,
  v2Api,
  type AnalyticsOverviewResponse,
  type AnalyticsUserRow,
  type AnalyticsUserTimelineResponse,
} from "@/lib/v2Api";

function formatRelative(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return iso;
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function DeviceIcon({ type }: { type: string | null | undefined }) {
  const t = String(type || "").toLowerCase();
  if (t === "mobile") return <Smartphone className="h-3.5 w-3.5 text-sky-600" />;
  if (t === "tablet") return <Tablet className="h-3.5 w-3.5 text-violet-600" />;
  return <Laptop className="h-3.5 w-3.5 text-slate-500" />;
}

const MOCK_OVERVIEW: AnalyticsOverviewResponse = {
  rangeDays: 14,
  role: "ALL",
  batchId: null,
  retentionDays: 90,
  kpis: {
    activeUsers: 128,
    activeStudents: 116,
    activeMentors: 12,
    totalLogins: 482,
    totalSessions: 615,
    totalPageViews: 5840,
    totalClicks: 3190,
    totalActivities: 940,
    totalEvents: 9970,
    avgEventsPerActiveUser: 77.9,
  },
  dailySeries: [
    { date: "2026-12-26", activeUsers: 52, logins: 29, pageViews: 320, clicks: 185, activities: 54 },
    { date: "2026-12-27", activeUsers: 61, logins: 34, pageViews: 410, clicks: 220, activities: 66 },
    { date: "2026-12-28", activeUsers: 79, logins: 45, pageViews: 510, clicks: 295, activities: 84 },
    { date: "2026-12-29", activeUsers: 88, logins: 52, pageViews: 590, clicks: 312, activities: 97 },
    { date: "2026-12-30", activeUsers: 95, logins: 60, pageViews: 640, clicks: 358, activities: 110 },
    { date: "2026-12-31", activeUsers: 84, logins: 48, pageViews: 560, clicks: 302, activities: 91 },
    { date: "2027-01-01", activeUsers: 102, logins: 63, pageViews: 710, clicks: 390, activities: 125 },
  ],
  topEvents: [
    { eventName: "page_view", eventCategory: "navigation", totalCount: 5840, uniqueUsers: 128 },
    { eventName: "ui_click", eventCategory: "click", totalCount: 3190, uniqueUsers: 121 },
    { eventName: "login_success", eventCategory: "auth", totalCount: 482, uniqueUsers: 128 },
    { eventName: "message_sent", eventCategory: "communication", totalCount: 245, uniqueUsers: 64 },
    { eventName: "broadcast_sent", eventCategory: "communication", totalCount: 42, uniqueUsers: 10 },
  ],
  devices: {
    byType: [
      { name: "mobile", sessions: 382, users: 86 },
      { name: "desktop", sessions: 215, users: 44 },
      { name: "tablet", sessions: 18, users: 6 },
    ],
    byOs: [
      { name: "Android", sessions: 312 },
      { name: "Windows", sessions: 142 },
      { name: "iOS", sessions: 88 },
      { name: "macOS", sessions: 64 },
    ],
    byBrowser: [
      { name: "Chrome", sessions: 468 },
      { name: "Safari", sessions: 92 },
      { name: "Edge", sessions: 35 },
      { name: "Firefox", sessions: 20 },
    ],
  },
  batches: [],
};

export const AdminAnalyticsScreen: React.FC = () => {
  const { isMockMode, batches } = useLmsStore();
  const [days, setDays] = useState<number>(14);
  const [role, setRole] = useState<"ALL" | "STUDENT" | "MENTOR">("ALL");
  const [batchId, setBatchId] = useState<string>("");
  const [tab, setTab] = useState<"overview" | "users">("overview");
  const [search, setSearch] = useState<string>("");

  const [overview, setOverview] = useState<AnalyticsOverviewResponse | null>(
    isMockMode ? MOCK_OVERVIEW : null
  );
  const [users, setUsers] = useState<AnalyticsUserRow[]>([]);
  const [loading, setLoading] = useState<boolean>(!isMockMode);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // User timeline drawer
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<AnalyticsUserTimelineResponse | null>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (isMockMode) {
      setOverview({
        ...MOCK_OVERVIEW,
        rangeDays: days,
        role,
        batchId: batchId || null,
        batches: batches.map((b) => ({ id: b.id, name: b.name })),
      });
      setUsers([
        {
          userId: "stu_demo_1",
          name: "Aarav Sharma",
          email: "aarav@unisole.org",
          phone: "9876543210",
          role: "STUDENT",
          sessionCount: 14,
          loginCount: 10,
          pageViewCount: 142,
          clickCount: 88,
          activityCount: 24,
          lastSeenAt: new Date().toISOString(),
          lastDeviceType: "mobile",
          lastOs: "Android 14",
          lastBrowser: "Chrome 131",
          lastScreenSize: "390x844",
          lastIp: "103.21.58.12",
        },
        {
          userId: "mnt_demo_1",
          name: "Priya Verma",
          email: "priya@unisole.org",
          phone: "9876500001",
          role: "MENTOR",
          sessionCount: 18,
          loginCount: 14,
          pageViewCount: 210,
          clickCount: 134,
          activityCount: 41,
          lastSeenAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
          lastDeviceType: "desktop",
          lastOs: "macOS 15",
          lastBrowser: "Chrome 131",
          lastScreenSize: "1440x900",
          lastIp: "49.36.120.4",
        },
      ]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [ov, us] = await Promise.all([
        v2Api.getAdminAnalyticsOverview({ days, role, batchId: batchId || undefined }),
        v2Api.getAdminAnalyticsUsers({
          days,
          role,
          batchId: batchId || undefined,
          q: search.trim() || undefined,
          limit: 60,
        }),
      ]);
      setOverview(ov);
      setUsers(us.users || []);
    } catch (err: any) {
      setError(err?.message || "Failed to load analytics data.");
    } finally {
      setLoading(false);
    }
  }, [isMockMode, days, role, batchId, search, batches]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleRefreshRollup = async () => {
    if (isMockMode) {
      setToast("Rollup refreshed (mock preview).");
      return;
    }
    setRefreshing(true);
    try {
      await v2Api.triggerAdminAnalyticsRollup();
      await loadData();
      setToast("Daily rollups refreshed.");
    } catch (err: any) {
      setToast(err?.message || "Failed to refresh rollups.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleExportCsv = async () => {
    if (isMockMode) {
      setToast("CSV export works on live backend.");
      return;
    }
    try {
      const token = getStoredToken();
      const params = new URLSearchParams({ days: String(days), role });
      if (batchId) params.set("batchId", batchId);
      const resp = await fetch(
        `${API_BASE}/api/v2/analytics/admin/events/export?${params.toString()}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      if (!resp.ok) throw new Error("Export failed");
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `unisole-analytics-${days}d.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setToast("CSV exported.");
    } catch {
      setToast("Failed to export CSV.");
    }
  };

  const openTimeline = async (userId: string) => {
    setSelectedUserId(userId);
    if (isMockMode) {
      const u = users.find((x) => x.userId === userId);
      setTimeline({
        user: u
          ? { id: u.userId, name: u.name, email: u.email, phone: u.phone, role: u.role }
          : null,
        sessions: [
          {
            id: "sess_preview_1",
            deviceType: u?.lastDeviceType || "desktop",
            os: u?.lastOs || "macOS",
            browser: u?.lastBrowser || "Chrome",
            screenSize: u?.lastScreenSize || "1440x900",
            language: "en-IN",
            timezone: "Asia/Kolkata",
            ip: u?.lastIp || "127.0.0.1",
            entryPath: "/batches",
            exitPath: "/batches",
            eventCount: 14,
            isImpersonation: false,
            actorUserId: null,
            startedAt: new Date(Date.now() - 3600000).toISOString(),
            lastSeenAt: new Date().toISOString(),
          },
        ],
        events: [
          {
            id: "evt_1",
            sessionId: "sess_preview_1",
            batchId: null,
            eventName: "login_success",
            eventCategory: "auth",
            routePath: "/login",
            targetLabel: null,
            entityType: null,
            entityId: null,
            metadata: {},
            isImpersonation: false,
            actorUserId: null,
            occurredAt: new Date(Date.now() - 3600000).toISOString(),
          },
          {
            id: "evt_2",
            sessionId: "sess_preview_1",
            batchId: null,
            eventName: "page_view",
            eventCategory: "navigation",
            routePath: "/batches",
            targetLabel: null,
            entityType: null,
            entityId: null,
            metadata: {},
            isImpersonation: false,
            actorUserId: null,
            occurredAt: new Date(Date.now() - 1800000).toISOString(),
          },
        ],
      });
      return;
    }

    setTimelineLoading(true);
    setTimeline(null);
    try {
      const res = await v2Api.getAdminAnalyticsUserTimeline(userId, { days: Math.max(days, 30), limit: 120 });
      setTimeline(res);
    } catch {
      setTimeline(null);
    } finally {
      setTimelineLoading(false);
    }
  };

  const maxChartValue = useMemo(() => {
    const vals = (overview?.dailySeries || []).map(
      (d) => d.pageViews + d.clicks + d.activities
    );
    return Math.max(1, ...vals);
  }, [overview]);

  const totalDeviceSessions = useMemo(
    () => (overview?.devices.byType || []).reduce((acc, d) => acc + d.sessions, 0) || 1,
    [overview]
  );

  const batchOptions = overview?.batches || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="In-House Analytics"
        subtitle={`Partitioned Postgres events + daily rollups · ${overview?.retentionDays || 90}-day raw retention · Zero third-party SaaS`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefreshRollup}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh Rollup
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {([7, 14, 30, 90] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                days === d
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {d}d
            </button>
          ))}

          <span className="mx-1 h-5 w-px bg-slate-200" />

          {(["ALL", "STUDENT", "MENTOR"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                role === r
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {r === "ALL" ? "All Roles" : r === "STUDENT" ? "Students" : "Mentors"}
            </button>
          ))}

          {batchOptions.length > 0 && (
            <select
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              aria-label="Filter by batch"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="">All Batches</option>
              {batchOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => setTab("overview")}
            className={`rounded-md px-3 py-1 text-xs font-semibold ${
              tab === "overview" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setTab("users")}
            className={`rounded-md px-3 py-1 text-xs font-semibold ${
              tab === "users" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            Students & Mentors ({users.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Users"
          value={overview?.kpis.activeUsers ?? 0}
          hint={`${overview?.kpis.activeStudents ?? 0} students · ${overview?.kpis.activeMentors ?? 0} mentors`}
          icon={<Users className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Total Logins"
          value={overview?.kpis.totalLogins ?? 0}
          hint={`${overview?.kpis.totalSessions ?? 0} total sessions`}
          icon={<LogIn className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Page Views & Clicks"
          value={(overview?.kpis.totalPageViews ?? 0) + (overview?.kpis.totalClicks ?? 0)}
          hint={`${overview?.kpis.totalPageViews ?? 0} views · ${overview?.kpis.totalClicks ?? 0} clicks`}
          icon={<MousePointerClick className="h-5 w-5" />}
          accent="violet"
        />
        <StatCard
          label="Activities Logged"
          value={overview?.kpis.totalActivities ?? 0}
          hint={`${overview?.kpis.avgEventsPerActiveUser ?? 0} avg events/user`}
          icon={<Activity className="h-5 w-5" />}
          accent="orange"
        />
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading analytics rollups...
        </div>
      ) : tab === "overview" ? (
        <div className="space-y-6">
          {/* Daily Trend Bar Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Daily Activity Trend</h3>
                <p className="text-xs text-slate-500">
                  Excludes Admin impersonation sessions automatically
                </p>
              </div>
              <BarChart3 className="h-4 w-4 text-slate-400" />
            </div>

            {(overview?.dailySeries || []).length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No rollup data yet for this window. Events appear automatically after users interact.
              </p>
            ) : (
              <div className="flex h-48 items-end gap-2 overflow-x-auto pt-4">
                {overview!.dailySeries.map((pt) => {
                  const total = pt.pageViews + pt.clicks + pt.activities;
                  const pct = Math.max(4, Math.round((total / maxChartValue) * 100));
                  const label = pt.date.slice(5);
                  return (
                    <div
                      key={pt.date}
                      className="group flex min-w-[36px] flex-1 flex-col items-center gap-1.5"
                      title={`${pt.date}: ${total} events · ${pt.activeUsers} users · ${pt.logins} logins`}
                    >
                      <span className="text-[10px] font-mono text-slate-500 opacity-0 transition-opacity group-hover:opacity-100">
                        {total}
                      </span>
                      <div className="flex h-36 w-full items-end rounded-md bg-slate-50 px-1">
                        <div
                          className="w-full rounded-t-md bg-indigo-500 transition-all group-hover:bg-indigo-600"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">{label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Device / OS / Browser Breakdown */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">Device Types</h3>
              <div className="space-y-3">
                {(overview?.devices.byType || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No session data yet.</p>
                ) : (
                  overview!.devices.byType.map((d) => {
                    const pct = Math.round((d.sessions / totalDeviceSessions) * 100);
                    return (
                      <div key={d.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-1.5 font-medium capitalize text-slate-700">
                            <DeviceIcon type={d.name} />
                            {d.name}
                          </span>
                          <span className="font-mono text-slate-500">
                            {d.sessions} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full bg-sky-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">Operating Systems</h3>
              <div className="space-y-2.5">
                {(overview?.devices.byOs || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No OS data yet.</p>
                ) : (
                  overview!.devices.byOs.map((d) => (
                    <div key={d.name} className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{d.name}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-slate-600">
                        {d.sessions}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">Browsers</h3>
              <div className="space-y-2.5">
                {(overview?.devices.byBrowser || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No browser data yet.</p>
                ) : (
                  overview!.devices.byBrowser.map((d) => (
                    <div key={d.name} className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{d.name}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-slate-600">
                        {d.sessions}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Top Events / Feature Usage */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">Top Features & Events</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold">Event</th>
                    <th className="px-5 py-2.5 font-semibold">Category</th>
                    <th className="px-5 py-2.5 font-semibold text-right">Total Count</th>
                    <th className="px-5 py-2.5 font-semibold text-right">Unique Users</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(overview?.topEvents || []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-slate-400">
                        No events rolled up yet.
                      </td>
                    </tr>
                  ) : (
                    overview!.topEvents.map((ev) => (
                      <tr key={ev.eventName} className="hover:bg-slate-50/70">
                        <td className="px-5 py-2.5 font-mono font-medium text-slate-800">
                          {ev.eventName}
                        </td>
                        <td className="px-5 py-2.5">
                          <StatusBadge label={ev.eventCategory} tone="info" />
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono text-slate-700">
                          {ev.totalCount}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono text-slate-500">
                          {ev.uniqueUsers}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Students & Mentors Table */
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or mentor by name, email, phone..."
              className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm shadow-sm focus:border-indigo-400"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">User</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Last Device</th>
                    <th className="px-4 py-3 font-semibold text-right">Logins</th>
                    <th className="px-4 py-3 font-semibold text-right">Views</th>
                    <th className="px-4 py-3 font-semibold text-right">Clicks</th>
                    <th className="px-4 py-3 font-semibold text-right">Last Seen</th>
                    <th className="px-4 py-3 font-semibold text-right">Timeline</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                        No users found.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.userId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{u.name}</p>
                          <p className="text-[11px] text-slate-500">{u.email || u.phone}</p>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            label={u.role}
                            tone={u.role === "MENTOR" ? "violet" : u.role === "ADMIN" ? "warning" : "info"}
                          />
                        </td>
                        <td className="px-4 py-3">
                          {u.lastDeviceType ? (
                            <div className="flex items-center gap-1.5 text-slate-700">
                              <DeviceIcon type={u.lastDeviceType} />
                              <span>
                                {u.lastOs || "Unknown"} · {u.lastBrowser || "Unknown"}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono">{u.loginCount}</td>
                        <td className="px-4 py-3 text-right font-mono">{u.pageViewCount}</td>
                        <td className="px-4 py-3 text-right font-mono">{u.clickCount}</td>
                        <td className="px-4 py-3 text-right text-slate-500">
                          {formatRelative(u.lastSeenAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openTimeline(u.userId)}
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            View Timeline
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* User Timeline Modal/Drawer */}
      {selectedUserId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
          onClick={() => setSelectedUserId(null)}
        >
          <div
            className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {timeline?.user?.name || "User Timeline"}
                </h2>
                <p className="text-xs text-slate-500">
                  {timeline?.user?.role} · {timeline?.user?.email || timeline?.user?.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {timelineLoading ? (
                <p className="py-10 text-center text-xs text-slate-400">Loading timeline...</p>
              ) : (
                <>
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Recent Sessions & Devices ({timeline?.sessions.length || 0})
                    </h3>
                    <div className="space-y-2">
                      {(timeline?.sessions || []).map((s) => (
                        <div
                          key={s.id}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 font-semibold text-slate-800">
                              <DeviceIcon type={s.deviceType} />
                              {s.os || "Unknown"} · {s.browser || "Unknown"}
                              {s.screenSize ? ` (${s.screenSize})` : ""}
                            </span>
                            {s.isImpersonation && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                <ShieldAlert className="h-3 w-3" />
                                Impersonated
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Globe className="h-3 w-3" />
                              {s.ip || "Unknown IP"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDateTime(s.startedAt)}
                            </span>
                            <span>{s.eventCount} events</span>
                          </div>
                        </div>
                      ))}
                      {(timeline?.sessions || []).length === 0 && (
                        <p className="text-xs text-slate-400">No sessions recorded yet.</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Activity Events ({timeline?.events.length || 0})
                    </h3>
                    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {(timeline?.events || []).map((ev) => (
                        <div key={ev.id} className="flex items-start justify-between gap-3 px-3 py-2.5 text-xs">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-semibold text-slate-800">
                                {ev.eventName}
                              </span>
                              {ev.isImpersonation && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800">
                                  ADMIN
                                </span>
                              )}
                            </div>
                            <p className="truncate text-[11px] text-slate-500">
                              {ev.routePath || "—"}
                              {ev.targetLabel ? ` · "${ev.targetLabel}"` : ""}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] text-slate-400">
                            {formatDateTime(ev.occurredAt)}
                          </span>
                        </div>
                      ))}
                      {(timeline?.events || []).length === 0 && (
                        <p className="px-3 py-6 text-center text-xs text-slate-400">
                          No events recorded yet.
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
};
