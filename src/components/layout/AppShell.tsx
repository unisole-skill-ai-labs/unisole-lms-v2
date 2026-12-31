import React from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  ClipboardCheck,
  Eye,
  GraduationCap,
  LayoutDashboard,
  Layers,
  LogOut,
  MessageSquare,
  Radio,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useLmsStore } from "@/data/mockDb";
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
    apiBaseUrl,
    authUser,
    dataLoading,
    apiError,
    clearApiError,
    logout,
    refreshLiveData,
  } = useLmsStore();
  const navigate = useNavigate();
  const location = useLocation();

  const masqueradeStudent = masqueradeStudentId
    ? students.find((s) => s.id === masqueradeStudentId)
    : null;
  const currentStudent = students.find((s) => s.id === activeStudentId) || students[0];
  const currentMentor = mentors.find((m) => m.id === activeMentorId) || mentors[0];

  const handleRoleSwitch = (role: PersonaRole) => {
    if (masqueradeStudentId && role !== "student") {
      exitMasquerade();
    }
    setPersona(role);
    if (role === "admin") navigate("/");
    if (role === "mentor") navigate("/batches");
    if (role === "student") navigate("/student");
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

  const activeUserLabel =
    !isMockMode && authUser && !masqueradeStudent
      ? authUser.name || authUser.phone || authUser.email || (persona === "admin" ? "Unisole Admin" : persona === "mentor" ? "Mentor" : "Student")
      : persona === "admin"
      ? "Unisole Admin"
      : persona === "mentor"
      ? currentMentor?.name || "Mentor"
      : currentStudent?.name || "Student";

  const activeUserSubtitle =
    !isMockMode && authUser && !masqueradeStudent
      ? persona === "student" && String(authUser.role || "").toUpperCase() !== "STUDENT"
        ? "student view"
        : Array.isArray(authUser.metadata?.roles) &&
          authUser.metadata.roles.map((r) => String(r).toUpperCase()).includes("FACULTY_SUPERVISOR")
        ? "supervisor"
        : String(authUser.role || persona).replace(/_/g, " ").toLowerCase()
      : `${persona} view`;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white shadow-sm">
            U
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-slate-900">Unisole LMS v2</p>
            <p className="text-[11px] text-slate-500">
              {isMockMode ? "Local Frontend Preview" : `${persona.charAt(0).toUpperCase() + persona.slice(1)} Portal`}
            </p>
          </div>
        </div>

        {/* Persona Switcher (Mock Preview Mode only — Live API uses strict RBAC from authUser.role) */}
        {isMockMode && (
          <div className="border-b border-slate-100 p-3">
            <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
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

        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
              {activeUserLabel.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900">{activeUserLabel}</p>
              <p className="text-[11px] capitalize text-slate-500">{activeUserSubtitle}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {masqueradeStudent && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-500 px-4 py-2 text-xs font-medium text-white shadow-sm">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4" />
              <span>
                Masquerade Learner Active: Viewing as <strong>{masqueradeStudent.name}</strong> (
                {masqueradeStudent.rollNumber}) — Sensitive actions disabled &amp; audit logged
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                exitMasquerade();
                navigate(`/batches/${masqueradeStudent.batchId}/students/${masqueradeStudent.id}`);
              }}
              className="inline-flex items-center gap-1 rounded-md bg-white/20 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/30"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit Masquerade
            </button>
          </div>
        )}

        <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Unisole LMS v2</span>
            <span>/</span>
            <span className="truncate font-mono text-[11px] text-slate-500">
              {location.pathname}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isMockMode ? (
              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                Local Mock Mode
              </span>
            ) : (
              <>
                <span
                  title={apiBaseUrl}
                  className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700"
                >
                  Live API
                </span>
                <button
                  type="button"
                  onClick={() => void refreshLiveData()}
                  disabled={dataLoading}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3 w-3 ${dataLoading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
                {authUser && (
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <LogOut className="h-3 w-3" />
                    Sign out
                  </button>
                )}
              </>
            )}
          </div>
        </header>

        {apiError && (
          <div className="flex items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700 sm:px-6">
            <span>{apiError}</span>
            <button
              type="button"
              onClick={clearApiError}
              className="rounded p-0.5 hover:bg-red-100"
              aria-label="Dismiss error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

