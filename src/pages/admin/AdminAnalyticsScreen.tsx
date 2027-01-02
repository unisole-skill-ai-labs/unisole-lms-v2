import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  ClipboardCheck,
  Clock,
  Download,
  FileText,
  Globe,
  Laptop,
  LogIn,
  MessageSquare,
  MousePointerClick,
  Radio,
  Search,
  ShieldAlert,
  Smartphone,
  Tablet,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import {
  ConversionFunnelCard,
  DauTrendChart,
  HourlyActivityCard,
  TimeSpentCard,
  TopPagesCard,
  formatDuration,
} from "@/components/analytics/AnalyticsCharts";
import { ObservabilityPanel } from "@/components/analytics/ObservabilityPanel";
import { ActivityTimelinePanel } from "@/components/analytics/ActivityTimelinePanel";
import { useLmsStore } from "@/data/mockDb";
import {
  API_BASE,
  getStoredToken,
  v2Api,
  type AnalyticsOverviewResponse,
  type AnalyticsUserRow,
  type AnalyticsUserTimelineResponse,
} from "@/lib/v2Api";

type ViewTab = "overview" | "students" | "mentors" | "observability" | "activity";
type EventFilterPill = "all" | "auth" | "learning" | "click" | "communication" | "navigation";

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
    totalActivities: 1465,
    totalEvents: 10495,
    avgEventsPerActiveUser: 82.0,
    avgSessionDurationSec: 542,
    totalEngagementMinutes: 5556,
    dau: 102,
    wau: 119,
    mau: 128,
    stickinessPct: 80,
  },
  funnel: [
    { key: "active", label: "Active Users", users: 128 },
    { key: "explored", label: "Explored LMS (2+ views / Login)", users: 114 },
    { key: "engaged", label: "Completed Learning / Ops Action", users: 86 },
    { key: "retained", label: "Returned (2+ Active Days)", users: 68 },
  ],
  durationBuckets: [
    { label: "< 1m", sessions: 64 },
    { label: "1–5m", sessions: 148 },
    { label: "5–15m", sessions: 226 },
    { label: "15–30m", sessions: 118 },
    { label: "30m+", sessions: 59 },
  ],
  hourlyActivity: [
    { hour: 0, events: 45, users: 6 },
    { hour: 1, events: 22, users: 3 },
    { hour: 6, events: 80, users: 11 },
    { hour: 7, events: 140, users: 19 },
    { hour: 8, events: 290, users: 36 },
    { hour: 9, events: 460, users: 54 },
    { hour: 10, events: 620, users: 68 },
    { hour: 11, events: 580, users: 64 },
    { hour: 12, events: 430, users: 48 },
    { hour: 13, events: 390, users: 44 },
    { hour: 14, events: 510, users: 57 },
    { hour: 15, events: 640, users: 71 },
    { hour: 16, events: 720, users: 79 },
    { hour: 17, events: 890, users: 92 },
    { hour: 18, events: 1040, users: 104 },
    { hour: 19, events: 1180, users: 112 },
    { hour: 20, events: 980, users: 96 },
    { hour: 21, events: 740, users: 78 },
    { hour: 22, events: 460, users: 52 },
    { hour: 23, events: 220, users: 28 },
  ],
  topPages: [
    { path: "/student", views: 1620, users: 112 },
    { path: "/student/lectures", views: 1240, users: 106 },
    { path: "/batches", views: 890, users: 24 },
    { path: "/student/assignments", views: 740, users: 88 },
    { path: "/student/logbook", views: 580, users: 79 },
    { path: "/admin/telegram", views: 410, users: 8 },
    { path: "/admin/forms", views: 210, users: 6 },
    { path: "/admin/analytics", views: 150, users: 5 },
  ],
  dailySeries: [
    { date: "2026-12-26", activeUsers: 52, logins: 29, pageViews: 320, clicks: 185, activities: 94 },
    { date: "2026-12-27", activeUsers: 61, logins: 34, pageViews: 410, clicks: 220, activities: 116 },
    { date: "2026-12-28", activeUsers: 79, logins: 45, pageViews: 510, clicks: 295, activities: 144 },
    { date: "2026-12-29", activeUsers: 88, logins: 52, pageViews: 590, clicks: 312, activities: 167 },
    { date: "2026-12-30", activeUsers: 95, logins: 60, pageViews: 640, clicks: 358, activities: 192 },
    { date: "2026-12-31", activeUsers: 84, logins: 48, pageViews: 560, clicks: 302, activities: 158 },
    { date: "2027-01-01", activeUsers: 102, logins: 63, pageViews: 710, clicks: 390, activities: 215 },
  ],
  topEvents: [
    { eventName: "page_view", eventCategory: "navigation", totalCount: 5840, uniqueUsers: 128 },
    { eventName: "ui_click", eventCategory: "click", totalCount: 3190, uniqueUsers: 121 },
    { eventName: "login_success", eventCategory: "auth", totalCount: 482, uniqueUsers: 128 },
    { eventName: "lecture_opened", eventCategory: "learning", totalCount: 412, uniqueUsers: 108 },
    { eventName: "material_opened", eventCategory: "learning", totalCount: 286, uniqueUsers: 94 },
    { eventName: "message_sent", eventCategory: "communication", totalCount: 245, uniqueUsers: 64 },
    { eventName: "lecture_join_clicked", eventCategory: "learning", totalCount: 198, uniqueUsers: 87 },
    { eventName: "assignment_submitted", eventCategory: "learning", totalCount: 112, uniqueUsers: 76 },
    { eventName: "material_downloaded", eventCategory: "learning", totalCount: 95, uniqueUsers: 58 },
    { eventName: "assignment_reviewed", eventCategory: "learning", totalCount: 84, uniqueUsers: 11 },
    { eventName: "logbook_entry_reviewed", eventCategory: "learning", totalCount: 68, uniqueUsers: 10 },
    { eventName: "broadcast_sent", eventCategory: "communication", totalCount: 42, uniqueUsers: 10 },
    { eventName: "lecture_scheduled", eventCategory: "learning", totalCount: 26, uniqueUsers: 12 },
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

const MOCK_USERS: AnalyticsUserRow[] = [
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
    activityCount: 34,
    lastSeenAt: new Date().toISOString(),
    lastDeviceType: "mobile",
    lastOs: "Android 14",
    lastBrowser: "Chrome 131",
    lastScreenSize: "390x844",
    lastIp: "103.21.58.12",
  },
  {
    userId: "stu_demo_2",
    name: "Riya Patel",
    email: "riya@unisole.org",
    phone: "9876543219",
    role: "STUDENT",
    sessionCount: 9,
    loginCount: 7,
    pageViewCount: 94,
    clickCount: 51,
    activityCount: 19,
    lastSeenAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    lastDeviceType: "desktop",
    lastOs: "Windows 10/11",
    lastBrowser: "Edge 131",
    lastScreenSize: "1366x768",
    lastIp: "49.37.88.2",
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
    activityCount: 56,
    lastSeenAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    lastDeviceType: "desktop",
    lastOs: "macOS 15",
    lastBrowser: "Chrome 131",
    lastScreenSize: "1440x900",
    lastIp: "49.36.120.4",
  },
];

function formatFetchedTime(date: Date | null): string {
  if (!date) return "—";
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

const AUTO_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export const AdminAnalyticsScreen: React.FC<{ initialTab?: ViewTab }> = ({
  initialTab = "overview",
}) => {
  const { isMockMode, batches } = useLmsStore();
  const [days, setDays] = useState<number>(14);
  const [batchId, setBatchId] = useState<string>("");
  const [tab, setTab] = useState<ViewTab>(initialTab);
  const [activityUserId, setActivityUserId] = useState<string>("");
  const [activitySessionId, setActivitySessionId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState<string>("");
  const [searchOpen, setSearchOpen] = useState<boolean>(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const [overview, setOverview] = useState<AnalyticsOverviewResponse | null>(
    isMockMode ? MOCK_OVERVIEW : null
  );
  const [allUsers, setAllUsers] = useState<AnalyticsUserRow[]>(
    isMockMode ? MOCK_USERS : []
  );
  const [searchResults, setSearchResults] = useState<AnalyticsUserRow[]>([]);
  const [loading, setLoading] = useState<boolean>(!isMockMode);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(
    isMockMode ? new Date() : null
  );
  const lastFetchedMsRef = useRef<number>(isMockMode ? Date.now() : 0);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // User timeline drawer
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUserSummary, setSelectedUserSummary] = useState<AnalyticsUserRow | null>(null);
  const [timeline, setTimeline] = useState<AnalyticsUserTimelineResponse | null>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [eventFilter, setEventFilter] = useState<EventFilterPill>("all");

  const effectiveRole = tab === "students" ? "STUDENT" : tab === "mentors" ? "MENTOR" : "ALL";

  const loadData = useCallback(async (opts?: { silent?: boolean }) => {
    const silent = Boolean(opts?.silent);
    if (isMockMode) {
      setOverview({
        ...MOCK_OVERVIEW,
        rangeDays: days,
        role: effectiveRole,
        batchId: batchId || null,
        batches: batches.map((b) => ({ id: b.id, name: b.name })),
      });
      setAllUsers(MOCK_USERS);
      const now = new Date();
      setLastFetchedAt(now);
      lastFetchedMsRef.current = now.getTime();
      setLoading(false);
      setError(null);
      return;
    }

    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const [ov, us] = await Promise.all([
        v2Api.getAdminAnalyticsOverview({
          days,
          role: effectiveRole,
          batchId: batchId || undefined,
        }),
        v2Api.getAdminAnalyticsUsers({
          days,
          role: effectiveRole,
          batchId: batchId || undefined,
          limit: 100,
        }),
      ]);
      setOverview(ov);
      setAllUsers(us.users || []);
      const fetchedDate = ov.fetchedAt ? new Date(ov.fetchedAt) : new Date();
      setLastFetchedAt(Number.isNaN(fetchedDate.getTime()) ? new Date() : fetchedDate);
      lastFetchedMsRef.current = Date.now();
      if (silent) setError(null);
    } catch (err: any) {
      if (!silent) {
        setError(err?.message || "Failed to load analytics data.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [isMockMode, days, effectiveRole, batchId, batches]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Silently auto-refresh every 5 minutes while tab is visible
  useEffect(() => {
    if (isMockMode) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadData({ silent: true });
      }
    }, AUTO_REFRESH_INTERVAL_MS);
    const onVisibility = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastFetchedMsRef.current >= AUTO_REFRESH_INTERVAL_MS
      ) {
        void loadData({ silent: true });
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isMockMode, loadData]);

  // Debounced global search across ALL students & mentors
  useEffect(() => {
    const q = globalSearch.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    if (isMockMode) {
      const ql = q.toLowerCase();
      setSearchResults(
        MOCK_USERS.filter(
          (u) =>
            u.name.toLowerCase().includes(ql) ||
            u.email.toLowerCase().includes(ql) ||
            u.phone.includes(ql)
        )
      );
      return;
    }
    const timer = window.setTimeout(() => {
      v2Api
        .getAdminAnalyticsUsers({ days: Math.max(days, 30), role: "ALL", q, limit: 15 })
        .then((res) => setSearchResults(res.users || []))
        .catch(() => setSearchResults([]));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [globalSearch, isMockMode, days]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleExportCsv = async () => {
    if (isMockMode) {
      setToast("CSV export works on live backend.");
      return;
    }
    try {
      const token = getStoredToken();
      const params = new URLSearchParams({ days: String(days), role: effectiveRole });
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
      a.download = `unisole-analytics-${effectiveRole.toLowerCase()}-${days}d.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setToast("CSV exported.");
    } catch {
      setToast("Failed to export CSV.");
    }
  };

  const openTimeline = async (userRow: AnalyticsUserRow) => {
    setSelectedUserId(userRow.userId);
    setSelectedUserSummary(userRow);
    setEventFilter("all");
    setSearchOpen(false);

    if (isMockMode) {
      setTimeline({
        user: {
          id: userRow.userId,
          name: userRow.name,
          email: userRow.email,
          phone: userRow.phone,
          role: userRow.role,
        },
        sessions: [
          {
            id: "sess_preview_1",
            deviceType: userRow.lastDeviceType || "desktop",
            os: userRow.lastOs || "macOS",
            browser: userRow.lastBrowser || "Chrome",
            screenSize: userRow.lastScreenSize || "1440x900",
            language: "en-IN",
            timezone: "Asia/Kolkata",
            ip: userRow.lastIp || "127.0.0.1",
            entryPath: userRow.role === "MENTOR" ? "/batches" : "/student",
            exitPath: userRow.role === "MENTOR" ? "/batches" : "/student/lectures",
            eventCount: 18,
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
            routePath: userRow.role === "MENTOR" ? "/mentor/login" : "/login",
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
            eventName: "lecture_opened",
            eventCategory: "learning",
            routePath: "/student/lectures/lec_101",
            targetLabel: null,
            entityType: "lecture",
            entityId: "lec_101",
            metadata: { title: "Intro to Data Structures" },
            isImpersonation: false,
            actorUserId: null,
            occurredAt: new Date(Date.now() - 2400000).toISOString(),
          },
          {
            id: "evt_3",
            sessionId: "sess_preview_1",
            batchId: null,
            eventName: "ui_click",
            eventCategory: "click",
            routePath: userRow.role === "MENTOR" ? "/batches" : "/student/lectures",
            targetLabel: userRow.role === "MENTOR" ? "Assignments" : "Join Class",
            entityType: null,
            entityId: null,
            metadata: {},
            isImpersonation: false,
            actorUserId: null,
            occurredAt: new Date(Date.now() - 1200000).toISOString(),
          },
          {
            id: "evt_4",
            sessionId: "sess_preview_1",
            batchId: null,
            eventName: "message_sent",
            eventCategory: "communication",
            routePath: userRow.role === "MENTOR" ? "/batches/b1/inbox" : "/student/chat",
            targetLabel: null,
            entityType: "message",
            entityId: null,
            metadata: {},
            isImpersonation: false,
            actorUserId: null,
            occurredAt: new Date(Date.now() - 300000).toISOString(),
          },
        ],
      });
      return;
    }

    setTimelineLoading(true);
    setTimeline(null);
    try {
      const res = await v2Api.getAdminAnalyticsUserTimeline(userRow.userId, {
        days: Math.max(days, 30),
        limit: 150,
      });
      setTimeline(res);
    } catch {
      setTimeline(null);
    } finally {
      setTimelineLoading(false);
    }
  };

  const eventCountMap = useMemo(() => {
    const map = new Map<string, { count: number; users: number }>();
    for (const ev of overview?.topEvents || []) {
      map.set(ev.eventName, { count: ev.totalCount, users: ev.uniqueUsers });
    }
    return map;
  }, [overview]);

  const featureHighlights = useMemo(
    () => [
      {
        label: "Lectures Opened",
        key: "lecture_opened",
        icon: <BookOpen className="h-4 w-4 text-indigo-600" />,
        bg: "bg-indigo-50 border-indigo-100",
      },
      {
        label: "Class Joins Clicked",
        key: "lecture_join_clicked",
        icon: <Users className="h-4 w-4 text-sky-600" />,
        bg: "bg-sky-50 border-sky-100",
      },
      {
        label: "Materials Opened",
        key: "material_opened",
        icon: <FileText className="h-4 w-4 text-blue-600" />,
        bg: "bg-blue-50 border-blue-100",
      },
      {
        label: "Materials Downloaded",
        key: "material_downloaded",
        icon: <Download className="h-4 w-4 text-cyan-600" />,
        bg: "bg-cyan-50 border-cyan-100",
      },
      {
        label: "Assignments Submitted",
        key: "assignment_submitted",
        icon: <ClipboardCheck className="h-4 w-4 text-emerald-600" />,
        bg: "bg-emerald-50 border-emerald-100",
      },
      {
        label: "Assignments Reviewed",
        key: "assignment_reviewed",
        icon: <UserCheck className="h-4 w-4 text-violet-600" />,
        bg: "bg-violet-50 border-violet-100",
      },
      {
        label: "Logbooks Reviewed",
        key: "logbook_entry_reviewed",
        icon: <ClipboardCheck className="h-4 w-4 text-purple-600" />,
        bg: "bg-purple-50 border-purple-100",
      },
      {
        label: "Messages & Broadcasts",
        keys: ["message_sent", "broadcast_sent"],
        icon: <MessageSquare className="h-4 w-4 text-amber-600" />,
        bg: "bg-amber-50 border-amber-100",
      },
    ],
    []
  );

  const visibleUsers = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (tab === "students" && u.role !== "STUDENT") return false;
      if (tab === "mentors" && u.role !== "MENTOR") return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.includes(q)
      );
    });
  }, [allUsers, tab, globalSearch]);

  const filteredTimelineEvents = useMemo(() => {
    const list = timeline?.events || [];
    if (eventFilter === "all") return list;
    return list.filter((ev) => ev.eventCategory === eventFilter);
  }, [timeline, eventFilter]);

  const totalDeviceSessions = useMemo(
    () => (overview?.devices.byType || []).reduce((acc, d) => acc + d.sessions, 0) || 1,
    [overview]
  );

  const batchOptions = overview?.batches || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {lastFetchedAt && (
              <span
                title="Data auto-refreshes every 5 minutes"
                className="inline-flex items-center gap-1.5 text-xs text-slate-500"
              >
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Last fetched at {formatFetchedTime(lastFetchedAt)}
              </span>
            )}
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

      {/* Global Individual Search Bar (Works across ALL Students & Mentors) */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-3 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={globalSearch}
          onFocus={() => setSearchOpen(true)}
          onChange={(e) => {
            setGlobalSearch(e.target.value);
            setSearchOpen(true);
          }}
          placeholder="Search any Student or Mentor by name, email, or phone to inspect full activity..."
          aria-label="Search individual analytics"
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-11 pr-10 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        {globalSearch && (
          <button
            type="button"
            onClick={() => {
              setGlobalSearch("");
              setSearchResults([]);
              setSearchOpen(false);
            }}
            className="absolute right-3 top-2.5 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {searchOpen && globalSearch.trim().length > 0 && (
          <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            {searchResults.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-slate-400">
                No matching Student or Mentor found for &ldquo;{globalSearch}&rdquo;.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {searchResults.map((u) => (
                  <button
                    key={u.userId}
                    type="button"
                    onClick={() => openTimeline(u)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-slate-900">
                          {u.name}
                        </span>
                        <StatusBadge
                          label={u.role}
                          tone={u.role === "MENTOR" ? "violet" : u.role === "ADMIN" ? "warning" : "info"}
                        />
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {u.email || u.phone} · {u.loginCount} logins · {u.clickCount} clicks · {u.activityCount} activities
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                      Open Activity →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filter & View Tabs Bar */}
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

          {batchOptions.length > 0 && (
            <>
              <span className="mx-1 h-5 w-px bg-slate-200" />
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
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {([
            { id: "overview", label: "Overview" },
            { id: "students", label: "Students" },
            { id: "mentors", label: "Mentors" },
            { id: "observability", label: "Errors & API (Rollbar)" },
            { id: "activity", label: "Activity" },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                tab === t.id
                  ? t.id === "observability"
                    ? "bg-rose-600 text-white shadow-sm"
                    : t.id === "activity"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "observability" && (
        <ObservabilityPanel
          isMockMode={isMockMode}
          onOpenUserActivity={(uid, sid) => {
            setActivityUserId(uid);
            setActivitySessionId(sid || null);
            setTab("activity");
          }}
        />
      )}

      {tab === "activity" && (
        <ActivityTimelinePanel
          isMockMode={isMockMode}
          initialUserId={activityUserId}
          initialSessionId={activitySessionId}
        />
      )}

      {tab !== "observability" && tab !== "activity" && (
        <>
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={tab === "students" ? "Active Students" : tab === "mentors" ? "Active Mentors" : "Active Users"}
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
          label="Avg Time Spent"
          value={formatDuration(overview?.kpis.avgSessionDurationSec)}
          hint={`${Math.round((overview?.kpis.totalEngagementMinutes || 0) / 60)} hrs total · ${overview?.kpis.stickinessPct ?? 0}% DAU/MAU`}
          icon={<Clock className="h-5 w-5" />}
          accent="orange"
        />
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading analytics...
        </div>
      ) : tab === "overview" ? (
        <div className="space-y-6">
          {/* In-Depth Feature Usage Cards */}
          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              In-Depth Learning & Mentoring Activity
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {featureHighlights.map((item) => {
                const count = item.keys
                  ? item.keys.reduce((s, k) => s + (eventCountMap.get(k)?.count || 0), 0)
                  : eventCountMap.get(item.key!)?.count || 0;
                const unique = item.keys
                  ? Math.max(...item.keys.map((k) => eventCountMap.get(k)?.users || 0))
                  : eventCountMap.get(item.key!)?.users || 0;
                return (
                  <div
                    key={item.label}
                    className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${item.bg}`}>
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-500">{item.label}</p>
                      <p className="text-xl font-bold text-slate-900">{count}</p>
                      <p className="text-[10px] text-slate-400">{unique} unique users</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mixpanel-style DAU / Events / Logins Interactive Area Chart */}
          <DauTrendChart series={overview?.dailySeries || []} />

          {/* Funnel + Time Spent & Stickiness */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ConversionFunnelCard
              steps={
                overview?.funnel || [
                  { key: "active", label: "Active Users", users: overview?.kpis.activeUsers || 0 },
                  { key: "explored", label: "Explored LMS (2+ views / Login)", users: 0 },
                  { key: "engaged", label: "Completed Learning / Ops Action", users: 0 },
                  { key: "retained", label: "Returned (2+ Active Days)", users: 0 },
                ]
              }
            />
            <TimeSpentCard
              avgDurationSec={overview?.kpis.avgSessionDurationSec || 0}
              totalMinutes={overview?.kpis.totalEngagementMinutes || 0}
              dau={overview?.kpis.dau || 0}
              wau={overview?.kpis.wau || 0}
              mau={overview?.kpis.mau || 0}
              stickinessPct={overview?.kpis.stickinessPct || 0}
              buckets={
                overview?.durationBuckets || [
                  { label: "< 1m", sessions: 0 },
                  { label: "1–5m", sessions: 0 },
                  { label: "5–15m", sessions: 0 },
                  { label: "15–30m", sessions: 0 },
                  { label: "30m+", sessions: 0 },
                ]
              }
            />
          </div>

          {/* Peak Hours (IST) + Top Pages */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <HourlyActivityCard hourly={overview?.hourlyActivity || []} />
            <TopPagesCard pages={overview?.topPages || []} />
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

          {/* Top Events Leaderboard */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">All Tracked Events & Features</h3>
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
        /* Students OR Mentors Table (identical rich format for both!) */
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-slate-900">
              {tab === "students" ? "Student Activity Report" : "Mentor Activity Report"} ({visibleUsers.length})
            </h3>
            <span className="text-[11px] text-slate-400">
              Click &ldquo;View Full Activity&rdquo; for device specs, clicks & timeline
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">{tab === "students" ? "Student" : "Mentor"}</th>
                  <th className="px-4 py-3 font-semibold">Last Device</th>
                  <th className="px-4 py-3 font-semibold text-right">Sessions</th>
                  <th className="px-4 py-3 font-semibold text-right">Logins</th>
                  <th className="px-4 py-3 font-semibold text-right">Page Views</th>
                  <th className="px-4 py-3 font-semibold text-right">Clicks</th>
                  <th className="px-4 py-3 font-semibold text-right">Activities</th>
                  <th className="px-4 py-3 font-semibold text-right">Last Seen</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleUsers.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                      No {tab} matched your filter.
                    </td>
                  </tr>
                ) : (
                  visibleUsers.map((u) => (
                    <tr key={u.userId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{u.name}</p>
                        <p className="text-[11px] text-slate-500">{u.email || u.phone}</p>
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
                      <td className="px-4 py-3 text-right font-mono">{u.sessionCount}</td>
                      <td className="px-4 py-3 text-right font-mono">{u.loginCount}</td>
                      <td className="px-4 py-3 text-right font-mono">{u.pageViewCount}</td>
                      <td className="px-4 py-3 text-right font-mono">{u.clickCount}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-indigo-700">
                        {u.activityCount}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-500">
                        {formatRelative(u.lastSeenAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openTimeline(u)}
                          className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          View Full Activity
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
        </>
      )}

      {/* Individual User Activity Timeline Drawer */}
      {selectedUserId && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
          onClick={() => setSelectedUserId(null)}
        >
          <div
            className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    {timeline?.user?.name || selectedUserSummary?.name || "User Timeline"}
                  </h2>
                  <StatusBadge
                    label={timeline?.user?.role || selectedUserSummary?.role || "USER"}
                    tone={
                      (timeline?.user?.role || selectedUserSummary?.role) === "MENTOR"
                        ? "violet"
                        : "info"
                    }
                  />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {timeline?.user?.email || selectedUserSummary?.email || ""}{" "}
                  {(timeline?.user?.phone || selectedUserSummary?.phone) &&
                    `· ${timeline?.user?.phone || selectedUserSummary?.phone}`}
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
              {/* Summary Strip */}
              {selectedUserSummary && (
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { label: "Sessions", val: selectedUserSummary.sessionCount },
                    { label: "Logins", val: selectedUserSummary.loginCount },
                    { label: "Views", val: selectedUserSummary.pageViewCount },
                    { label: "Clicks", val: selectedUserSummary.clickCount },
                    { label: "Activities", val: selectedUserSummary.activityCount },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-center"
                    >
                      <p className="text-base font-bold text-slate-900">{item.val}</p>
                      <p className="text-[10px] text-slate-500">{item.label}</p>
                    </div>
                  ))}
                </div>
              )}

              {timelineLoading ? (
                <p className="py-10 text-center text-xs text-slate-400">Loading timeline...</p>
              ) : (
                <>
                  {/* Recent Sessions & Devices */}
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

                  {/* Filterable Activity Timeline */}
                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Activity Timeline ({filteredTimelineEvents.length})
                      </h3>
                      <div className="flex flex-wrap items-center gap-1">
                        {([
                          { key: "all", label: "All" },
                          { key: "auth", label: "Logins" },
                          { key: "learning", label: "Learning" },
                          { key: "click", label: "Clicks" },
                          { key: "communication", label: "Messages" },
                          { key: "navigation", label: "Pages" },
                        ] as const).map((pill) => (
                          <button
                            key={pill.key}
                            type="button"
                            onClick={() => setEventFilter(pill.key)}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              eventFilter === pill.key
                                ? "bg-indigo-600 text-white"
                                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {pill.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {filteredTimelineEvents.map((ev) => (
                        <div key={ev.id} className="flex items-start justify-between gap-3 px-3 py-2.5 text-xs">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {ev.eventCategory === "communication" ? (
                                <Radio className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                              ) : ev.eventCategory === "learning" ? (
                                <BookOpen className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                              ) : ev.eventCategory === "click" ? (
                                <MousePointerClick className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                              ) : null}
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
                              {ev.metadata && typeof ev.metadata.title === "string"
                                ? ` · ${ev.metadata.title}`
                                : ""}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] text-slate-400">
                            {formatDateTime(ev.occurredAt)}
                          </span>
                        </div>
                      ))}
                      {filteredTimelineEvents.length === 0 && (
                        <p className="px-3 py-6 text-center text-xs text-slate-400">
                          No events in this filter.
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
