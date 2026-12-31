import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  ClipboardCheck,
  Eye,
  GraduationCap,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useLmsStore } from "@/data/mockDb";
import { isSupervisorUser } from "@/lib/v2Mappers";
import { obsidianEase, PageTransition } from "@/components/ui/Motion";
import type { PersonaRole } from "@/types/lms";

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
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") return "dark";
    return localStorage.getItem("unisole_theme") === "light" ? "light" : "dark";
  });
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(theme);
    localStorage.setItem("unisole_theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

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
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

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
    { to: "/", label: "Overview", shortLabel: "Home", icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: "/mentors", label: "Mentors", shortLabel: "Mentors", icon: <UserCheck className="h-4 w-4" /> },
    { to: "/batches", label: "Batches", shortLabel: "Batches", icon: <Layers className="h-4 w-4" /> },
  ];

  const activeMentorBatchId = batches[0]?.id;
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
    { to: "/student", label: "Overview", shortLabel: "Home", icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: "/student/lectures", label: "Live & Lectures", shortLabel: "Lectures", icon: <BookOpen className="h-4 w-4" /> },
    { to: "/student/materials", label: "Study Material", shortLabel: "Library", icon: <Layers className="h-4 w-4" /> },
    { to: "/student/assignments", label: "Assignments", shortLabel: "Tasks", icon: <ClipboardCheck className="h-4 w-4" /> },
    { to: "/student/logbook", label: "Daily Logbook", shortLabel: "Logbook", icon: <GraduationCap className="h-4 w-4" /> },
    { to: "/student/performance", label: "Performance", shortLabel: "Stats", icon: <Users className="h-4 w-4" /> },
    { to: "/student/chat", label: "Mentor Chat", shortLabel: "Chat", icon: <MessageSquare className="h-4 w-4" /> },
    { to: "/student/announcements", label: "Announcements", shortLabel: "Updates", icon: <Radio className="h-4 w-4" /> },
    { to: "/student/profile", label: "Profile & Telegram", shortLabel: "Profile", icon: <ShieldCheck className="h-4 w-4" /> },
  ];

  const navItems = persona === "admin" ? adminNav : persona === "mentor" ? mentorNav : studentNav;
  const mobileBottomItems = navItems.slice(0, 5);

  const portalLabel = isMockMode
    ? ""
    : isSupervisor
    ? "Supervisor"
    : `${persona.charAt(0).toUpperCase() + persona.slice(1)}`;

  const activeUserLabel =
    !isMockMode && authUser && !masqueradeStudent
      ? authUser.name || authUser.phone || authUser.email || "Unisole User"
      : persona === "admin"
      ? "Unisole Admin"
      : persona === "mentor"
      ? currentMentor?.name || "Mentor"
      : currentStudent?.name || "Student";

  const activeUserEmail =
    !isMockMode && authUser && !masqueradeStudent
      ? authUser.email || authUser.phone || ""
      : "";

  const activeUserSubtitle = `${persona.charAt(0).toUpperCase() + persona.slice(1)} View`;

  const initials =
    activeUserLabel
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "U";

  const filteredCmdItems = navItems.filter((item) =>
    item.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  const sidebarBody = (onNavigate?: () => void) => (
    <>
      <div className="flex h-16 items-center justify-between gap-2.5 border-b border-[#1E1E23] px-5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2C2C34] bg-[#16161A] p-1 shrink-0">
            <img
              src="https://res.cloudinary.com/hehmsemf/image/upload/f_auto,q_auto,w_64/v1785299421/Unisole_logo_new_mhqbma.png"
              alt="Unisole"
              className="h-full w-full rounded object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold tracking-tight text-[#F5F5F7]">
              Unisole LMS
            </p>
            {portalLabel && (
              <p className="truncate text-[10px] font-mono uppercase tracking-wider text-[#6E6E76]">
                {portalLabel}
              </p>
            )}
          </div>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[#8E8E93] hover:bg-[#1A1A1F] hover:text-[#F5F5F7] md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isMockMode && (
        <div className="border-b border-[#1E1E23] p-3">
          <p className="px-2 pb-1.5 text-[10px] font-mono uppercase tracking-widest text-[#5C5C63]">
            View Mode
          </p>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#222226] bg-[#0A0A0B] p-1">
            {(["admin", "mentor", "student"] as PersonaRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleRoleSwitch(role)}
                className={`relative rounded-lg px-2 py-1.5 text-[11px] font-medium capitalize transition-colors ${
                  persona === role ? "text-[#0A0A0B]" : "text-[#8E8E93] hover:text-[#F5F5F7]"
                }`}
              >
                {persona === role && (
                  <motion.span
                    layoutId={onNavigate ? "mobileRolePill" : "desktopRolePill"}
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-[#F5F5F7]"
                  />
                )}
                <span className="relative z-10">{role}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <nav aria-label="Main navigation" className="flex-1 space-y-0.5 p-3 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors outline-none ${
                isActive ? "text-[#F5F5F7]" : "text-[#8E8E93] hover:text-[#F5F5F7] hover:bg-[#151519]"
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId={onNavigate ? "mobileActiveNav" : "desktopActiveNav"}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl border border-[#2C2C34] bg-[#16161A] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  />
                )}
                <span className={`relative z-10 transition-colors ${isActive ? "text-[var(--accent)]" : "text-[#6E6E76]"}`}>
                  {item.icon}
                </span>
                <span className="relative z-10 truncate">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  );

  return (
    <div className="obsidian-scope min-h-screen flex bg-[#0A0A0B] text-[#F5F5F7]">
      {/* Desktop Obsidian Left Rail */}
      <aside className="hidden md:flex md:w-[248px] md:flex-col border-r border-[#1E1E23] bg-[#0E0E11] shrink-0 sticky top-0 h-screen">
        {sidebarBody()}
      </aside>

      {/* Mobile Animated Slide-Over Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.28, ease: obsidianEase }}
              className="relative z-10 flex w-72 max-w-[84vw] flex-col border-r border-[#222226] bg-[#0E0E11] shadow-2xl h-full"
            >
              {sidebarBody(() => setMobileNavOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {masqueradeStudent && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/25 bg-amber-400/10 px-4 py-2 text-xs font-medium text-amber-200">
            <div className="flex items-center gap-2 min-w-0">
              <Eye className="h-4 w-4 shrink-0" />
              <span className="truncate">
                Viewing as <strong>{masqueradeStudent.name}</strong> ({masqueradeStudent.rollNumber})
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                const dest = exitMasquerade();
                if (!isMockMode) window.location.assign(dest);
                else navigate(dest, { replace: true });
              }}
              className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-400/25 shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 border-b border-rose-400/25 bg-rose-400/10 px-4 py-2 text-xs text-rose-200"
          >
            <span>{apiError}</span>
            <button
              type="button"
              onClick={clearApiError}
              className="rounded p-0.5 hover:bg-rose-400/20 shrink-0"
              aria-label="Dismiss error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Sleek Sticky Command Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#1A1A1F] obsidian-glass px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex md:hidden items-center justify-center rounded-xl border border-[#24242A] bg-[#141418] p-2 text-[#E4E4E7] active:scale-95 transition-transform"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setCmdQuery("");
                setCmdOpen(true);
              }}
              className="hidden sm:flex items-center gap-2.5 rounded-xl border border-[#222226] bg-[#111114] px-3 py-1.5 text-xs text-[#6E6E76] transition-colors hover:border-[#34343B] hover:text-[#B4B4BC] w-64"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Search pages or jump…</span>
              <kbd className="ml-auto rounded border border-[#28282F] bg-[#17171B] px-1.5 py-0.5 font-mono text-[10px] text-[#8E8E93]">
                ⌘K
              </kbd>
            </button>

            <span className="inline-flex sm:hidden text-[13px] font-semibold tracking-tight text-[#F5F5F7] truncate">
              Unisole LMS
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Light Mode" : "Dark Mode"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#24242A] bg-[#111114] text-[#D4D4D8] transition-all hover:border-[#3A3A44] hover:text-[#F5F5F7] active:scale-95"
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>

            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-label="Open profile menu"
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#32323A] bg-[#19191E] font-mono text-[11px] font-semibold text-[#F5F5F7] transition-all hover:border-[#52525B] active:scale-95"
              >
                {initials}
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: obsidianEase }}
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#26262C] bg-[#111114] p-1.5 shadow-2xl z-40"
                  >
                    <div className="border-b border-[#1E1E23] px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-[#F5F5F7]">
                        {activeUserLabel}
                      </p>
                      <p className="truncate text-[11px] text-[#8E8E93]">{activeUserSubtitle}</p>
                      {activeUserEmail && (
                        <p className="mt-0.5 truncate text-[11px] text-[#5C5C63]">
                          {activeUserEmail}
                        </p>
                      )}
                    </div>

                    {isMockMode && (
                      <div className="border-b border-[#1E1E23] p-1.5">
                        <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0A0A0B] p-1">
                          {(["admin", "mentor", "student"] as PersonaRole[]).map((role) => (
                            <button
                              key={role}
                              type="button"
                              onClick={() => handleRoleSwitch(role)}
                              className={`rounded-md py-1 text-[11px] font-medium capitalize transition-colors ${
                                persona === role
                                  ? "bg-[#F5F5F7] text-[#0A0A0B]"
                                  : "text-[#8E8E93] hover:text-[#F5F5F7]"
                              }`}
                            >
                              {role}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="py-1">
                      {persona === "student" && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            navigate("/student/profile");
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#D4D4D8] hover:bg-[#1A1A1F]"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-[#8E8E93]" />
                          Profile &amp; Telegram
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
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#D4D4D8] hover:bg-[#1A1A1F] disabled:opacity-60"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 text-[#8E8E93] ${dataLoading ? "animate-spin" : ""}`} />
                          Refresh data
                        </button>
                      )}
                    </div>

                    {!isMockMode && authUser && (
                      <div className="border-t border-[#1E1E23] pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-300 hover:bg-rose-400/10"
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

        {/* Page Body with Smooth Route Transition */}
        <main className="relative flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pb-10 sm:pt-6 lg:px-8 max-w-7xl w-full mx-auto min-w-0">
          <PageTransition routeKey={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>

      {/* Mobile Floating Obsidian Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-[#1E1E23] obsidian-glass pb-safe"
      >
        <div className="grid grid-flow-col auto-cols-fr px-2 pt-1.5 pb-1">
          {mobileBottomItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition-colors"
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="bottomNavGlow"
                      transition={{ type: "spring", stiffness: 450, damping: 35 }}
                      className="absolute top-0 h-0.5 w-6 rounded-full bg-[var(--accent)]"
                    />
                  )}
                  <span className={isActive ? "text-[#F5F5F7]" : "text-[#6E6E76]"}>
                    {item.icon}
                  </span>
                  <span className={isActive ? "text-[#F5F5F7]" : "text-[#6E6E76]"}>
                    {item.shortLabel || item.label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Command Palette (⌘K) */}
      <AnimatePresence>
        {cmdOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setCmdOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: obsidianEase }}
              className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[#2C2C34] bg-[#111114] shadow-2xl"
            >
              <div className="flex items-center gap-2.5 border-b border-[#1E1E23] px-4 py-3">
                <Search className="h-4 w-4 text-[#6E6E76]" />
                <input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Jump to page…"
                  className="w-full bg-transparent text-sm text-[#F5F5F7] placeholder-[#5C5C63] focus:outline-none focus:ring-0 focus:shadow-none border-none p-0"
                />
                <kbd className="rounded border border-[#28282F] px-1.5 py-0.5 font-mono text-[10px] text-[#6E6E76]">
                  ESC
                </kbd>
              </div>
              <div className="max-h-72 overflow-y-auto p-1.5">
                {filteredCmdItems.length === 0 ? (
                  <p className="p-4 text-center text-xs text-[#6E6E76]">No matching pages.</p>
                ) : (
                  filteredCmdItems.map((item) => (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        navigate(item.to);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm text-[#D4D4D8] transition-colors hover:bg-[#19191E] hover:text-[#F5F5F7]"
                    >
                      <span className="text-[#8E8E93]">{item.icon}</span>
                      <span>{item.label}</span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
