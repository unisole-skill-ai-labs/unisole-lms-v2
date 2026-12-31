import React, { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BookOpen,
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
  Users,
  X,
} from "lucide-react";
import { useLmsStore } from "@/data/mockDb";
import { isSupervisorUser } from "@/lib/v2Mappers";
import type { PersonaRole } from "@/types/lms";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

export const AppShell: React.FC = () => {
  const {
    persona,
    setPersona,
    masqueradeStudentId,
    exitMasquerade,
    students,
    mentors,
    batches,
    activeMentorId,
    activeStudentId,
    isMockMode,
    authUser,
    dataLoading,
    apiError,
    clearApiError,
    logout,
    refreshLiveData,
  } = useLmsStore();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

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

  const masqueradeStudent = masqueradeStudentId
    ? students.find((s) => s.id === masqueradeStudentId)
    : null;
  const currentStudent = students.find((s) => s.id === activeStudentId) || students[0];
  const currentMentor = mentors.find((m) => m.id === activeMentorId) || mentors[0];

  const isSupervisor = !isMockMode && persona === "mentor" && isSupervisorUser(authUser);

  const handleRoleSwitch = (role: PersonaRole) => {
    if (masqueradeStudentId && role !== "student") {
      exitMasquerade();
    }
    setPersona(role);
    setMobileNavOpen(false);
    setProfileMenuOpen(false);
    if (role === "admin") navigate("/");
    if (role === "mentor") navigate("/batches");
    if (role === "student") navigate("/student");
  };

  const handleLogout = () => {
    const target = logout();
    setMobileNavOpen(false);
    setProfileMenuOpen(false);
    navigate(target, { replace: true });
  };

  const adminNav: NavItem[] = [
    { to: "/", label: "Admin Dashboard", icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: "/mentors", label: "Mentor Management", icon: <UserCheck className="h-4 w-4" /> },
    { to: "/batches", label: "Batches", icon: <Layers className="h-4 w-4" /> },
  ];

  const activeMentorBatchId = batches[0]?.id;
  const mentorNav: NavItem[] = [
    { to: "/batches", label: "My Batches", icon: <Layers className="h-4 w-4" />, end: true },
    ...(activeMentorBatchId
      ? [
          { to: `/batches/${activeMentorBatchId}/lectures`, label: "Lectures", icon: <BookOpen className="h-4 w-4" /> },
          { to: `/batches/${activeMentorBatchId}/assignments`, label: "Assignments", icon: <ClipboardCheck className="h-4 w-4" /> },
          { to: `/batches/${activeMentorBatchId}/logbooks`, label: "Logbooks", icon: <GraduationCap className="h-4 w-4" /> },
          { to: `/batches/${activeMentorBatchId}/inbox`, label: "Inbox", icon: <MessageSquare className="h-4 w-4" /> },
          { to: `/batches/${activeMentorBatchId}/broadcasts`, label: "Broadcasts", icon: <Radio className="h-4 w-4" /> },
        ]
      : []),
  ];

  const studentNav: NavItem[] = [
    { to: "/student", label: "Student Dashboard", icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: "/student/lectures", label: "Lectures", icon: <BookOpen className="h-4 w-4" /> },
    { to: "/student/materials", label: "Study Material", icon: <Layers className="h-4 w-4" /> },
    { to: "/student/assignments", label: "Assignments", icon: <ClipboardCheck className="h-4 w-4" /> },
    { to: "/student/logbook", label: "Logbook", icon: <GraduationCap className="h-4 w-4" /> },
    { to: "/student/performance", label: "Performance", icon: <Users className="h-4 w-4" /> },
    { to: "/student/chat", label: "Mentor Chat", icon: <MessageSquare className="h-4 w-4" /> },
    { to: "/student/announcements", label: "Announcements", icon: <Radio className="h-4 w-4" /> },
    { to: "/student/profile", label: "Profile & Telegram", icon: <ShieldCheck className="h-4 w-4" /> },
  ];

  const navItems = persona === "admin" ? adminNav : persona === "mentor" ? mentorNav : studentNav;

  const portalLabel = isMockMode
    ? "Local Frontend Preview"
    : isSupervisor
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
    !isMockMode && authUser && !masqueradeStudent
      ? persona === "student" && String(authUser.role || "").toUpperCase() !== "STUDENT"
        ? "Student View"
        : isSupervisor
        ? "Supervisor"
        : String(authUser.role || persona)
            .replace(/_/g, " ")
            .toLowerCase()
            .replace(/\b\w/g, (c) => c.toUpperCase())
      : `${persona.charAt(0).toUpperCase() + persona.slice(1)} View`;

  const initials = activeUserLabel
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("") || "U";

  const sidebarBody = (onNavigate?: () => void) => (
    <>
      <div className="flex h-16 items-center justify-between gap-2.5 border-b border-slate-200 px-5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="https://res.cloudinary.com/hehmsemf/image/upload/f_auto,q_auto,w_64/v1785299421/Unisole_logo_new_mhqbma.png"
            alt="Unisole"
            className="h-8 w-8 rounded-lg object-contain shrink-0"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-slate-900">
              Unisole LMS v2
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

      {isMockMode && (
        <div className="border-b border-slate-100 p-3">
          <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Preview Role
          </p>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
            {(["admin", "mentor", "student"] as PersonaRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleRoleSwitch(role)}
                className={`rounded-md px-2 py-1.5 text-xs font-medium capitalize transition-colors ${
                  persona === role
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      )}

      <nav aria-label="Main navigation" className="flex-1 space-y-1 p-3 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 md:hover:bg-slate-100 hover:text-slate-900"
              }`
            }
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-slate-200 bg-white shrink-0 sticky top-0 h-screen">
        {sidebarBody()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col bg-white shadow-2xl h-full">
            {sidebarBody(() => setMobileNavOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area (no cluttered top breadcrumb/Live API bar) */}
      <div className="flex flex-1 flex-col min-w-0">
        {masqueradeStudent && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-500 px-4 py-2 text-xs font-medium text-white shadow-sm">
            <div className="flex items-center gap-2 min-w-0">
              <Eye className="h-4 w-4 shrink-0" />
              <span className="truncate">
                Masquerade Active: <strong>{masqueradeStudent.name}</strong> (
                {masqueradeStudent.rollNumber}) — Sensitive actions disabled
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
            className="flex items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700 sm:px-6"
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

        <main className="relative flex-1 px-4 pb-6 pt-4 sm:px-6 sm:pb-8 sm:pt-5 lg:px-8 max-w-7xl w-full mx-auto min-w-0">
          {/* Minimal Floating Top Controls (Mobile hamburger left, Profile menu right — no header bar or border line) */}
          <div className="flex items-center justify-between md:justify-end mb-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 shadow-sm hover:bg-slate-50 shrink-0"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative z-30" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-label="Open profile menu"
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white shadow-sm ring-2 ring-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors"
              >
                {initials}
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl z-40"
                >
                  <div className="px-3 py-2.5 border-b border-slate-100">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {activeUserLabel}
                    </p>
                    <p className="truncate text-xs text-slate-500">{activeUserSubtitle}</p>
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
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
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
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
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
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 text-slate-500 ${dataLoading ? "animate-spin" : ""}`} />
                        Refresh data
                      </button>
                    )}
                  </div>

                  {!isMockMode && authUser && (
                    <div className="border-t border-slate-100 pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <Outlet />
        </main>
      </div>
    </div>
  );
};
