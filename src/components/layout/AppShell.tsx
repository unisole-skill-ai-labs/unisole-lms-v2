import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  BookOpen,
  CheckCheck,
  ClipboardCheck,
  Eye,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Radio,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { useLmsStore } from "@/data/mockDb";
import { isSupervisorUser } from "@/lib/v2Mappers";
import { PageTransition, smoothEase } from "@/components/ui/Motion";
import { ChunkErrorBoundary } from "@/components/common/ChunkErrorBoundary";
import { PageSkeletonFallback } from "@/components/common/PageSkeletonFallback";
import { prefetchHandlers } from "@/utils/routePrefetch";

interface NavItem {
  to: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  end?: boolean;
}

export const AppShell: React.FC = () => {
  const {
    persona,
    masqueradeStudentId,
    masqueradeMentorId,
    exitMasquerade,
    students,
    mentors,
    batches,
    broadcasts,
    messages,
    logs,
    assignments,
    submissions,
    markBroadcastRead,
    markThreadRead,
    activeMentorId,
    activeStudentId,
    isMockMode,
    authUser,
    dataLoading,
    apiError,
    clearApiError,
    logout,
    refreshLiveData,
    ensureBatchLoaded,
  } = useLmsStore();
  const navigate = useNavigate();
  const location = useLocation();

  // Lazy-load batch roster & operational data only when visiting /batches/:batchId
  useEffect(() => {
    if (isMockMode || !authUser || persona === "student") return;
    const match = location.pathname.match(/^\/batches\/([^/]+)/);
    const batchId = match?.[1];
    if (batchId && batchId !== "new") {
      void ensureBatchLoaded(batchId);
    }
  }, [location.pathname, isMockMode, authUser, persona, ensureBatchLoaded]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);
  const drawerTouchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [notifOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = "";
      document.removeEventListener("keydown", handleKey);
    };
  }, [mobileNavOpen]);

  const masqueradeStudent = masqueradeStudentId
    ? students.find((s) => s.id === masqueradeStudentId)
    : null;
  const masqueradeMentor = masqueradeMentorId
    ? mentors.find((m) => m.id === masqueradeMentorId) || { id: masqueradeMentorId, name: authUser?.name || "Mentor" }
    : null;
  const currentStudent = students.find((s) => s.id === activeStudentId);
  const currentMentor =
    (authUser?.id ? mentors.find((m) => m.id === authUser.id) : undefined) ||
    mentors.find((m) => m.id === activeMentorId) ||
    mentors[0];

  const isSupervisor = !isMockMode && persona === "mentor" && isSupervisorUser(authUser);

  const studentNotifications = useMemo(() => {
    if (persona !== "student" || !currentStudent?.batchId) return [];
    const announcementItems = broadcasts
      .filter((b) => b.batchId === currentStudent.batchId)
      .slice(0, 5)
      .map((b) => ({
        id: b.id,
        kind: "announcement" as const,
        title: b.title,
        subtitle: `${b.sentAt} · ${b.sentBy}`,
        isUnread: !(b.readReceipts || []).some((r) => r.studentId === currentStudent.id),
        to: `/student/announcements/${b.id}`,
      }));

    const mentorMsgItems = messages
      .filter(
        (m) =>
          m.batchId === currentStudent.batchId &&
          m.studentId === currentStudent.id &&
          m.senderRole === "mentor" &&
          (m.channel || "mentor") === "mentor"
      )
      .sort((a, b) => (b.sentAtIso || "").localeCompare(a.sentAtIso || ""))
      .slice(0, 5)
      .map((m) => ({
        id: m.id,
        kind: "mentor" as const,
        title: `${m.senderName}: ${m.text}`,
        subtitle: m.sentAt,
        isUnread: m.status !== "read",
        to: "/student/chat",
      }));

    return [...mentorMsgItems, ...announcementItems].slice(0, 8);
  }, [persona, currentStudent?.batchId, currentStudent?.id, broadcasts, messages]);

  const mentorBatchesForNotif = useMemo(
    () =>
      isMockMode && persona === "mentor" && authUser?.id
        ? batches.filter((b) => b.mentorId === authUser.id)
        : batches,
    [isMockMode, persona, authUser?.id, batches]
  );

  const mentorNotifications = useMemo(() => {
    if (persona !== "mentor") return [];
    const batchIds = new Set(mentorBatchesForNotif.map((b) => b.id));
    const batchMap = new Map(mentorBatchesForNotif.map((b) => [b.id, b.name]));
    const studentMap = new Map(students.map((s) => [s.id, s.name]));

    const unreadMsgItems = messages
      .filter(
        (m) =>
          batchIds.has(m.batchId) &&
          m.senderRole === "student" &&
          (m.channel || "mentor") === "mentor" &&
          m.status !== "read"
      )
      .sort((a, b) => (b.sentAtIso || "").localeCompare(a.sentAtIso || ""))
      .slice(0, 5)
      .map((m) => ({
        id: m.id,
        kind: "message" as const,
        batchId: m.batchId,
        studentId: m.studentId,
        title: `${m.senderName}: ${m.text}`,
        subtitle: `${batchMap.get(m.batchId) || "Batch"} · ${m.sentAt}`,
        isUnread: true,
        to: `/batches/${m.batchId}/inbox/students/${m.studentId}`,
      }));

    const pendingLogItems = logs
      .filter((l) => batchIds.has(l.batchId) && l.status === "pending")
      .slice(0, 3)
      .map((l) => ({
        id: l.id,
        kind: "logbook" as const,
        batchId: l.batchId,
        studentId: l.studentId,
        title: `Logbook pending: ${studentMap.get(l.studentId) || "Student"}`,
        subtitle: `${l.date} · ${l.hours} hrs`,
        isUnread: true,
        to: `/batches/${l.batchId}/logbooks/${l.studentId}/logs/${l.id}`,
      }));

    const asgMap = new Map(assignments.map((a) => [a.id, a]));
    const pendingSubItems = submissions
      .filter((s) => {
        const asg = asgMap.get(s.assignmentId);
        return asg && batchIds.has(asg.batchId) && s.status === "pending";
      })
      .slice(0, 3)
      .map((s) => {
        const asg = asgMap.get(s.assignmentId)!;
        return {
          id: s.id,
          kind: "submission" as const,
          batchId: asg.batchId,
          studentId: s.studentId,
          title: `Submission: ${s.studentName || studentMap.get(s.studentId) || "Student"}`,
          subtitle: `${asg.title} · ${s.submittedAt}`,
          isUnread: true,
          to: `/batches/${asg.batchId}/assignments/${asg.id}/submissions/${s.id}`,
        };
      });

    const loadedItems = [...unreadMsgItems, ...pendingSubItems, ...pendingLogItems];
    if (loadedItems.length > 0 || isMockMode) {
      return loadedItems.slice(0, 8);
    }

    // Fallback summary items from enriched batch stats before a batch is lazily opened
    const summaryItems: Array<{
      id: string;
      kind: "message" | "submission" | "logbook";
      batchId: string;
      studentId: string;
      title: string;
      subtitle: string;
      isUnread: boolean;
      to: string;
    }> = [];
    for (const b of mentorBatchesForNotif) {
      if ((b.unreadMessages || 0) > 0) {
        summaryItems.push({
          id: `sum_msg_${b.id}`,
          kind: "message",
          batchId: b.id,
          studentId: "",
          title: `${b.unreadMessages} unread student ${b.unreadMessages === 1 ? "message" : "messages"}`,
          subtitle: b.name,
          isUnread: true,
          to: `/batches/${b.id}/inbox`,
        });
      }
      if ((b.pendingSubmissions || 0) > 0) {
        summaryItems.push({
          id: `sum_sub_${b.id}`,
          kind: "submission",
          batchId: b.id,
          studentId: "",
          title: `${b.pendingSubmissions} pending ${b.pendingSubmissions === 1 ? "submission" : "submissions"}`,
          subtitle: b.name,
          isUnread: true,
          to: `/batches/${b.id}/assignments`,
        });
      }
      if ((b.pendingLogs || 0) > 0) {
        summaryItems.push({
          id: `sum_log_${b.id}`,
          kind: "logbook",
          batchId: b.id,
          studentId: "",
          title: `${b.pendingLogs} pending ${b.pendingLogs === 1 ? "logbook" : "logbooks"}`,
          subtitle: b.name,
          isUnread: true,
          to: `/batches/${b.id}/logbooks`,
        });
      }
    }
    return summaryItems.slice(0, 8);
  }, [persona, isMockMode, mentorBatchesForNotif, students, messages, logs, assignments, submissions]);

  const unreadCount = useMemo(
    () =>
      persona === "student"
        ? studentNotifications.filter((n) => n.isUnread).length
        : persona === "mentor"
        ? mentorNotifications.length
        : 0,
    [persona, studentNotifications, mentorNotifications]
  );

  const markNoticeRead = (notice: { id: string; kind: "announcement" | "mentor" }) => {
    if (!currentStudent) return;
    if (notice.kind === "announcement") {
      markBroadcastRead(notice.id, currentStudent.id);
    } else if (currentStudent.batchId) {
      markThreadRead(currentStudent.batchId, currentStudent.id, "student");
    }
  };

  const markAllNoticesRead = () => {
    if (!currentStudent) return;
    for (const n of studentNotifications) {
      if (n.isUnread && n.kind === "announcement") {
        markBroadcastRead(n.id, currentStudent.id);
      }
    }
    if (currentStudent.batchId) {
      markThreadRead(currentStudent.batchId, currentStudent.id, "student");
    }
  };

  const handleLogout = () => {
    const target = logout();
    setMobileNavOpen(false);
    setProfileMenuOpen(false);
    navigate(target, { replace: true });
  };

  const adminNav: NavItem[] = [
    { to: "/", label: "Admin Dashboard", shortLabel: "Home", icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: "/mentors", label: "Mentor Management", shortLabel: "Mentors", icon: <UserCheck className="h-4 w-4" /> },
    { to: "/batches", label: "Batches", shortLabel: "Batches", icon: <Layers className="h-4 w-4" /> },
    { to: "/admin/telegram", label: "Central Messaging System", shortLabel: "Messages", icon: <MessageSquare className="h-4 w-4" /> },
    { to: "/admin/analytics", label: "In-House Analytics", shortLabel: "Analytics", icon: <BarChart3 className="h-4 w-4" /> },
  ];

  const mentorBatches =
    isMockMode && persona === "mentor" && authUser?.id
      ? batches.filter((b) => b.mentorId === authUser.id)
      : batches;
  const routeBatchMatch = location.pathname.match(/^\/batches\/([^/]+)/);
  const routeBatchId =
    routeBatchMatch && routeBatchMatch[1] !== "new" ? routeBatchMatch[1] : undefined;
  const activeMentorBatchId =
    routeBatchId && mentorBatches.some((b) => b.id === routeBatchId)
      ? routeBatchId
      : undefined;
  const mentorNav: NavItem[] = [
    { to: "/batches", label: "My Batches", shortLabel: "Batches", icon: <Layers className="h-4 w-4" />, end: true },
    ...(activeMentorBatchId
      ? [
          { to: `/batches/${activeMentorBatchId}/lectures`, label: "Lectures", shortLabel: "Lectures", icon: <BookOpen className="h-4 w-4" /> },
          { to: `/batches/${activeMentorBatchId}/assignments`, label: "Assignments", shortLabel: "Tasks", icon: <ClipboardCheck className="h-4 w-4" /> },
          { to: `/batches/${activeMentorBatchId}/logbooks`, label: "Logbooks", shortLabel: "Logbook", icon: <GraduationCap className="h-4 w-4" /> },
          { to: `/batches/${activeMentorBatchId}/inbox`, label: "Inbox", shortLabel: "Inbox", icon: <MessageSquare className="h-4 w-4" /> },
          { to: `/batches/${activeMentorBatchId}/broadcasts`, label: "Broadcasts", shortLabel: "Alerts", icon: <Radio className="h-4 w-4" /> },
        ]
      : []),
  ];

  const studentNav: NavItem[] = [
    { to: "/student", label: "Student Dashboard", shortLabel: "Home", icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: "/student/lectures", label: "Lectures", shortLabel: "Lectures", icon: <BookOpen className="h-4 w-4" /> },
    { to: "/student/materials", label: "Study Material", shortLabel: "Material", icon: <Layers className="h-4 w-4" /> },
    { to: "/student/assignments", label: "Assignments", shortLabel: "Tasks", icon: <ClipboardCheck className="h-4 w-4" /> },
    { to: "/student/logbook", label: "Logbook", shortLabel: "Logbook", icon: <GraduationCap className="h-4 w-4" /> },
    { to: "/student/chat", label: "Mentor Chat", shortLabel: "Chat", icon: <MessageSquare className="h-4 w-4" /> },
    { to: "/student/announcements", label: "Announcements", shortLabel: "Updates", icon: <Radio className="h-4 w-4" /> },
    { to: "/student/profile", label: "Profile & Telegram", shortLabel: "Profile", icon: <ShieldCheck className="h-4 w-4" /> },
  ];

  const navItems = persona === "admin" ? adminNav : persona === "mentor" ? mentorNav : studentNav;
  const bottomNavItems =
    persona === "student"
      ? [
          studentNav[0], // Home
          studentNav[1], // Lectures
          studentNav[3], // Assignments (Tasks)
          studentNav[4], // Logbook
          studentNav[5], // Mentor Chat
        ]
      : navItems.slice(0, 5);
  const hideMobileBottomNav =
    bottomNavItems.length <= 1 ||
    /^\/student\/lectures\/[^/]+$/.test(location.pathname) ||
    /^\/batches\/[^/]+\/inbox\/students\/[^/]+$/.test(location.pathname) ||
    /^\/batches\/[^/]+\/lectures\/[^/]+$/.test(location.pathname);

  const portalLabel = isSupervisor
    ? "Supervisor Portal"
    : `${persona.charAt(0).toUpperCase() + persona.slice(1)} Portal`;

  const activeUserLabel =
    !isMockMode && authUser && !masqueradeStudent
      ? authUser.name ||
        authUser.phone ||
        authUser.email ||
        (persona === "admin" ? "Unisole Admin" : persona === "mentor" ? "Mentor" : "Student")
      : persona === "admin"
      ? "Unisole Admin"
      : persona === "mentor"
      ? currentMentor?.name || "Mentor"
      : currentStudent?.name || "Student";

  const activeUserEmail =
    !isMockMode && authUser && !masqueradeStudent
      ? authUser.email || authUser.phone || ""
      : "";

  const activeUserSubtitle =
    persona === "student"
      ? ""
      : !isMockMode && authUser && !masqueradeStudent
      ? isSupervisor
        ? "Supervisor"
        : String(authUser.role || persona)
            .replace(/_/g, " ")
            .toLowerCase()
            .replace(/\b\w/g, (c) => c.toUpperCase())
      : `${persona.charAt(0).toUpperCase() + persona.slice(1)} View`;

  const initials =
    activeUserLabel
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "U";

  const sidebarBody = (layoutGroup: string, onNavigate?: () => void) => (
    <>
      <div className="flex h-14 items-center justify-between gap-2.5 border-b border-slate-200/80 px-5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="https://res.cloudinary.com/hehmsemf/image/upload/f_auto,q_auto,w_64/v1785299421/Unisole_logo_new_mhqbma.png"
            alt="Unisole"
            className="h-8 w-8 rounded-lg object-contain shrink-0"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-slate-900">
              Unisole LMS
            </p>
            <p className="truncate text-[11px] text-slate-500">{portalLabel}</p>
          </div>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-1 p-3 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            {...prefetchHandlers(item.to)}
            className="relative block rounded-xl outline-none"
          >
            {({ isActive }) => (
              <div
                className={`relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId={layoutGroup}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-indigo-50 border border-indigo-100/90 shadow-sm"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                  <span className={isActive ? "text-indigo-600" : "text-slate-500"}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
              </div>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  );

  const homePath = persona === "admin" ? "/" : persona === "mentor" ? "/batches" : "/student";

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-slate-200/80 bg-white shrink-0 sticky top-0 h-screen">
        {sidebarBody("desktopActiveNav")}
      </aside>

      {/* Animated Mobile Slide-Over Drawer (with swipe-left to close) */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px]"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              onTouchStart={(e) => {
                drawerTouchStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (drawerTouchStartX.current === null) return;
                const delta = (e.changedTouches[0]?.clientX ?? 0) - drawerTouchStartX.current;
                drawerTouchStartX.current = null;
                if (delta < -60) setMobileNavOpen(false);
              }}
              className="relative z-10 flex w-72 max-w-[84vw] flex-col bg-white shadow-2xl h-[100dvh]"
            >
              {sidebarBody("mobileActiveNav", () => setMobileNavOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {(masqueradeStudent || masqueradeMentor) && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-amber-500 px-4 py-2 text-xs font-medium text-white shadow-sm">
            <div className="flex items-center gap-2 min-w-0">
              <Eye className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {masqueradeStudent ? (
                  <>
                    Masquerade Active: <strong>{masqueradeStudent.name}</strong> (
                    {masqueradeStudent.rollNumber}) — Sensitive actions disabled
                  </>
                ) : (
                  <>
                    Mentor Masquerade Active: <strong>{masqueradeMentor?.name}</strong> — Sensitive
                    actions disabled
                  </>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                const dest = exitMasquerade();
                if (!isMockMode) {
                  window.location.assign(dest);
                } else {
                  navigate(dest, { replace: true });
                }
              }}
              className="inline-flex items-center gap-1 rounded-md bg-white/20 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/30 shrink-0 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit Masquerade
            </button>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="no-print flex items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700 sm:px-6"
          >
            <span>{apiError}</span>
            <button
              type="button"
              onClick={clearApiError}
              className="rounded p-0.5 hover:bg-red-100 shrink-0"
              aria-label="Dismiss error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Sticky Frosted Glass Header */}
        <header className="glass-bar no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            {!(persona === "mentor" && !activeMentorBatchId) && (
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 shadow-sm hover:bg-slate-50 shrink-0"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}
            <p className="truncate text-xs font-medium text-slate-500 md:hidden">
              {portalLabel}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(persona === "student" || persona === "mentor") && (
              <div className="relative" ref={notifMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setProfileMenuOpen(false);
                  }}
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-600 ring-2 ring-white" />
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: smoothEase }}
                      className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-slate-200 bg-white shadow-xl z-40 overflow-hidden"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                        <p className="text-xs font-semibold text-slate-900">
                          Notifications
                          {unreadCount > 0 && (
                            <span className="ml-1.5 rounded-full bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700">
                              {unreadCount}
                            </span>
                          )}
                        </p>
                        {persona === "student" && unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllNoticesRead}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700"
                          >
                            <CheckCheck className="h-3.5 w-3.5" />
                            Mark all read
                          </button>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {persona === "student" ? (
                          studentNotifications.length === 0 ? (
                            <p className="px-4 py-8 text-center text-xs text-slate-500">
                              You&apos;re all caught up — no notifications yet.
                            </p>
                          ) : (
                            studentNotifications.map((notice) => {
                              const isUnread = notice.isUnread;
                              const isMentor = notice.kind === "mentor";
                              return (
                                <button
                                  key={`${notice.kind}:${notice.id}`}
                                  type="button"
                                  onClick={() => {
                                    markNoticeRead(notice);
                                    setNotifOpen(false);
                                    navigate(notice.to);
                                  }}
                                  className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                                    isUnread ? "bg-indigo-50/40" : ""
                                  }`}
                                >
                                  <div
                                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                                      isMentor
                                        ? "bg-violet-50 text-violet-600"
                                        : "bg-amber-50 text-amber-600"
                                    }`}
                                  >
                                    {isMentor ? (
                                      <MessageSquare className="h-3.5 w-3.5" />
                                    ) : (
                                      <Radio className="h-3.5 w-3.5" />
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${
                                          isMentor
                                            ? "bg-violet-100 text-violet-700"
                                            : "bg-amber-100 text-amber-700"
                                        }`}
                                      >
                                        {isMentor ? "Mentor" : "Announcement"}
                                      </span>
                                      {isUnread && (
                                        <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
                                      )}
                                    </div>
                                    <p className="mt-1 truncate text-xs font-semibold text-slate-900">
                                      {notice.title}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-slate-500">
                                      {notice.subtitle}
                                    </p>
                                  </div>
                                </button>
                              );
                            })
                          )
                        ) : mentorNotifications.length === 0 ? (
                          <p className="px-4 py-8 text-center text-xs text-slate-500">
                            All caught up — no unread doubts or pending reviews.
                          </p>
                        ) : (
                          mentorNotifications.map((item) => {
                            const badgeTone =
                              item.kind === "message"
                                ? "bg-amber-100 text-amber-700"
                                : item.kind === "submission"
                                ? "bg-violet-100 text-violet-700"
                                : "bg-blue-100 text-blue-700";
                            const iconTone =
                              item.kind === "message"
                                ? "bg-amber-50 text-amber-600"
                                : item.kind === "submission"
                                ? "bg-violet-50 text-violet-600"
                                : "bg-blue-50 text-blue-600";
                            return (
                              <button
                                key={`${item.kind}:${item.id}`}
                                type="button"
                                onClick={() => {
                                  // NEVER mark Mentor Chat messages as read during Mentor Masquerade
                                  if (item.kind === "message" && item.studentId && !masqueradeMentorId) {
                                    markThreadRead(item.batchId, item.studentId, "mentor");
                                  }
                                  setNotifOpen(false);
                                  navigate(item.to);
                                }}
                                className="flex w-full items-start gap-2.5 bg-indigo-50/35 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                              >
                                <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconTone}`}>
                                  {item.kind === "message" ? (
                                    <MessageSquare className="h-3.5 w-3.5" />
                                  ) : item.kind === "submission" ? (
                                    <ClipboardCheck className="h-3.5 w-3.5" />
                                  ) : (
                                    <GraduationCap className="h-3.5 w-3.5" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${badgeTone}`}>
                                      {item.kind === "message"
                                        ? "Doubt"
                                        : item.kind === "submission"
                                        ? "Submission"
                                        : "Logbook"}
                                    </span>
                                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
                                  </div>
                                  <p className="mt-1 truncate text-xs font-semibold text-slate-900">
                                    {item.title}
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-slate-500">
                                    {item.subtitle}
                                  </p>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      {persona === "student" ? (
                        <div className="grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-100 bg-slate-50/60">
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate("/student/chat");
                            }}
                            className="py-2 text-center text-[11px] font-semibold text-violet-600 hover:bg-slate-100/80"
                          >
                            Mentor Chat
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate("/student/announcements");
                            }}
                            className="py-2 text-center text-[11px] font-semibold text-indigo-600 hover:bg-slate-100/80"
                          >
                            Announcements
                          </button>
                        </div>
                      ) : activeMentorBatchId ? (
                        <div className="grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-100 bg-slate-50/60">
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate(`/batches/${activeMentorBatchId}/inbox`);
                            }}
                            className="py-2 text-center text-[11px] font-semibold text-amber-700 hover:bg-slate-100/80"
                          >
                            Open Inbox
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate(`/batches/${activeMentorBatchId}/logbooks`);
                            }}
                            className="py-2 text-center text-[11px] font-semibold text-indigo-600 hover:bg-slate-100/80"
                          >
                            Logbooks
                          </button>
                        </div>
                      ) : null}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label="Open profile menu"
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white shadow-sm ring-2 ring-white hover:bg-slate-800 transition-colors"
              >
                {initials}
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: smoothEase }}
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl z-40"
                  >
                    <div className="px-3 py-2.5 border-b border-slate-100">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {activeUserLabel}
                      </p>
                      {activeUserSubtitle && (
                        <p className="truncate text-xs text-slate-500">{activeUserSubtitle}</p>
                      )}
                      {activeUserEmail && (
                        <p className="mt-0.5 truncate text-[11px] text-slate-400">
                          {activeUserEmail}
                        </p>
                      )}
                    </div>

                    <div className="py-1">
                      {persona === "student" ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            navigate("/student/profile");
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
                          Profile &amp; Telegram
                        </button>
                      ) : (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            navigate("/profile/password");
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                          Change Password
                        </button>
                      )}

                      {!isMockMode && (
                        <button
                          type="button"
                          role="menuitem"
                          disabled={dataLoading}
                          onClick={() => {
                            setProfileMenuOpen(false);
                            void refreshLiveData();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 text-slate-500 ${dataLoading ? "animate-spin" : ""}`}
                          />
                          Refresh data
                        </button>
                      )}
                    </div>

                    {authUser && (
                      <div className="border-t border-slate-100 pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Sign out
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main
          className={`relative flex-1 px-4 pt-5 sm:px-6 sm:pt-6 lg:px-8 max-w-7xl w-full mx-auto min-w-0 ${
            hideMobileBottomNav ? "pb-8" : "pb-24 md:pb-10"
          }`}
        >
          <ChunkErrorBoundary homePath={homePath}>
            <Suspense fallback={<PageSkeletonFallback />}>
              <PageTransition routeKey={location.pathname}>
                <Outlet />
              </PageTransition>
            </Suspense>
          </ChunkErrorBoundary>
        </main>
      </div>

      {/* Floating Mobile Bottom Navigation Bar */}
      {!hideMobileBottomNav && (
        <nav
          aria-label="Mobile quick navigation"
          className="glass-bar no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 border-b-0 md:hidden pb-safe"
        >
          <div className="grid grid-cols-5 h-14 px-1">
            {bottomNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                {...prefetchHandlers(item.to)}
                className="relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium outline-none"
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="bottomNavGlow"
                        transition={{ type: "spring", stiffness: 450, damping: 35 }}
                        className="absolute top-0 h-0.5 w-8 rounded-full bg-indigo-600"
                      />
                    )}
                    <span className={isActive ? "text-indigo-600" : "text-slate-500"}>
                      {item.icon}
                    </span>
                    <span
                      className={`truncate max-w-full px-1 ${
                        isActive ? "text-indigo-700 font-semibold" : "text-slate-500"
                      }`}
                    >
                      {item.shortLabel || item.label}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
};
