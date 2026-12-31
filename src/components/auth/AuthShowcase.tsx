import React from "react";
import { ArrowUpRight, CheckCircle2, Sparkles } from "lucide-react";

interface AuthShowcaseProps {
  variant?: "student" | "admin" | "mentor";
}

/**
 * Full-bleed dark editorial showcase panel for split-screen
 * Student Login (OTP), Mentor Login, and Admin Login.
 */
export const AuthShowcase: React.FC<AuthShowcaseProps> = ({ variant = "student" }) => {
  const isAdmin = variant === "admin";
  const isMentor = variant === "mentor";
  const isStaff = isAdmin || isMentor;
  const bars = [36, 48, 42, 60, 54, 72, 66, 84, 78, 92, 86, 100];

  const badgeText = isAdmin ? "ADMIN" : isMentor ? "MENTOR" : "STUDENT";
  const statusText = isAdmin
    ? "Admin Control Center"
    : isMentor
    ? "Mentor Workspace"
    : "Student Learning Portal";
  const eyebrowText = isAdmin
    ? "Built for platform administrators & academic ops"
    : isMentor
    ? "Built for mentors, reviewers & cohort guides"
    : "Industry-aligned AI & Engineering pathways";

  return (
    <div className="relative hidden lg:flex lg:w-[52%] xl:w-[55%] flex-col justify-between overflow-hidden bg-[#09090B] text-slate-50 p-10 xl:p-14 border-r border-zinc-800/80 select-none">
      {/* Ambient Radial Mesh Gradients */}
      <div
        className="pointer-events-none absolute -top-32 -left-24 h-[520px] w-[520px] rounded-full opacity-35 blur-[110px]"
        style={{
          background: isAdmin
            ? "radial-gradient(circle, #6366f1 0%, transparent 70%)"
            : isMentor
            ? "radial-gradient(circle, #0d9488 0%, transparent 70%)"
            : "radial-gradient(circle, #4f46e5 0%, transparent 70%)",
        }}
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-24 h-[480px] w-[480px] rounded-full opacity-25 blur-[110px]"
        style={{
          background: isAdmin
            ? "radial-gradient(circle, #06b6d4 0%, transparent 70%)"
            : isMentor
            ? "radial-gradient(circle, #10b981 0%, transparent 70%)"
            : "radial-gradient(circle, #8b5cf6 0%, transparent 70%)",
        }}
      />

      {/* Crisp Subtle Dot Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Top Brand Mark */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15 backdrop-blur-md">
            <img
              src="https://res.cloudinary.com/hehmsemf/image/upload/f_auto,q_auto,w_64/v1785299421/Unisole_logo_new_mhqbma.png"
              alt="Unisole"
              className="h-5 w-5 rounded object-contain"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-base font-bold tracking-tight text-white">Unisole</span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wider ring-1 ${
                isMentor
                  ? "bg-teal-500/20 text-teal-300 ring-teal-400/30"
                  : "bg-indigo-500/20 text-indigo-300 ring-indigo-400/30"
              }`}
            >
              {badgeText}
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-[11px] font-medium text-zinc-300 ring-1 ring-white/10 backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          {statusText}
        </span>
      </div>

      {/* Center Editorial Headline + Floating Product Card */}
      <div className="relative z-10 my-auto py-8 space-y-8 max-w-xl">
        <div className="space-y-4">
          <div
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              isMentor ? "text-teal-300" : "text-indigo-300"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{eyebrowText}</span>
          </div>
          <h2 className="text-4xl xl:text-[44px] font-bold tracking-[-0.03em] leading-[1.08] text-white">
            {isAdmin ? (
              <>
                Manage your LMS with
                <br />
                <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-cyan-200 bg-clip-text text-transparent">
                  total clarity &amp; control.
                </span>
              </>
            ) : isMentor ? (
              <>
                Guide every cohort
                <br />
                <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-cyan-200 bg-clip-text text-transparent">
                  with real impact.
                </span>
              </>
            ) : (
              <>
                Welcome to your
                <br />
                <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-white bg-clip-text text-transparent">
                  learning journey.
                </span>
              </>
            )}
          </h2>
          <p className="text-sm leading-relaxed text-zinc-400 max-w-md">
            {isAdmin
              ? "Oversee batches, mentors, students, live attendance, and platform operations from the Admin Control Center."
              : isMentor
              ? "Review student assignments and daily logbooks, run live sessions, and track your assigned batches effortlessly."
              : "Structured weekly modules, hands-on projects, live mentor sessions, daily logbooks, and instant updates — all in one place."}
          </p>
        </div>

        {/* Floating Glass Preview Card */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl shadow-2xl shadow-black/50 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                {isStaff ? "Live Workspace Snapshot" : "Your Learning Snapshot"}
              </p>
              <p className="text-sm font-semibold text-white mt-0.5">
                {isAdmin
                  ? "Platform Health & Operations"
                  : isMentor
                  ? "Cohort Reviews & Attendance"
                  : "AI Agent Engineering Track"}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/20 tabular-nums">
              <ArrowUpRight className="h-3 w-3" />
              {isStaff ? "+18.4%" : "78% Done"}
            </span>
          </div>

          <div className="flex items-end gap-1.5 h-12 pt-1">
            {bars.map((h, i) => (
              <div
                key={i}
                style={{ height: `${h}%` }}
                className={`flex-1 rounded-sm transition-all duration-500 ${
                  i >= 9
                    ? isMentor
                      ? "bg-gradient-to-t from-teal-600 to-emerald-300"
                      : "bg-gradient-to-t from-indigo-600 to-indigo-300"
                    : "bg-white/15"
                }`}
              />
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/10">
            {(isAdmin
              ? [
                  { k: "Active Learners", v: "1,240+" },
                  { k: "Avg. Review Time", v: "< 4 hrs" },
                  { k: "Verified Certs", v: "100% QR" },
                ]
              : isMentor
              ? [
                  { k: "Active Batches", v: "Live" },
                  { k: "Student Reviews", v: "1-on-1" },
                  { k: "Attendance", v: "Real-time" },
                ]
              : [
                  { k: "Active Modules", v: "12 Weeks" },
                  { k: "Mentor Reviews", v: "1-on-1" },
                  { k: "Certificate", v: "QR Verified" },
                ]
            ).map((item) => (
              <div key={item.k}>
                <div className="text-base font-semibold text-white tabular-nums tracking-tight">
                  {item.v}
                </div>
                <div className="text-[11px] text-zinc-400">{item.k}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Trust Line */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400 border-t border-white/10 pt-5">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            End-to-end verified
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            Unisole Skill AI Labs
          </span>
        </div>
        <span className="text-zinc-500">© 2026</span>
      </div>
    </div>
  );
};
