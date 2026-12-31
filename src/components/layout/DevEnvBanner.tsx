import React from "react";
import {
  DEV_ENV_CONFIGS,
  getDevEnvConfig,
  setDevEnvMode,
  type DevEnvMode,
} from "@/lib/devEnv";

const TONE_CLASSES: Record<
  "emerald" | "blue" | "amber" | "red",
  { bar: string; badge: string; activeBtn: string }
> = {
  emerald: {
    bar: "bg-emerald-950 text-emerald-50 border-emerald-700",
    badge: "bg-emerald-800/80 text-emerald-100 border-emerald-600",
    activeBtn: "bg-emerald-500 text-emerald-950 font-semibold",
  },
  blue: {
    bar: "bg-blue-950 text-blue-50 border-blue-700",
    badge: "bg-blue-800/80 text-blue-100 border-blue-600",
    activeBtn: "bg-blue-400 text-blue-950 font-semibold",
  },
  amber: {
    bar: "bg-amber-950 text-amber-50 border-amber-600",
    badge: "bg-amber-800/80 text-amber-100 border-amber-500",
    activeBtn: "bg-amber-400 text-amber-950 font-semibold",
  },
  red: {
    bar: "bg-red-950 text-red-50 border-red-600",
    badge: "bg-red-800/90 text-red-100 border-red-500 animate-pulse",
    activeBtn: "bg-red-500 text-white font-semibold",
  },
};

const MODES: DevEnvMode[] = ["json", "local", "staging", "production"];

/**
 * Local-dev-only banner & backend switcher.
 * Completely stripped from staging & production builds via `import.meta.env.DEV`.
 */
export const DevEnvBanner: React.FC = () => {
  if (!import.meta.env.DEV) return null;

  const current = getDevEnvConfig();
  const styles = TONE_CLASSES[current.tone];

  return (
    <div
      className={`sticky top-0 z-[9999] flex flex-wrap items-center justify-between gap-2 border-b px-3 py-1.5 text-xs ${styles.bar}`}
      role="status"
      aria-label="Local development environment status"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase border-white/25 bg-white/10">
          LOCAL DEV
        </span>
        <span className={`rounded border px-2 py-0.5 font-medium ${styles.badge}`}>
          Backend: {current.backendLabel}
        </span>
        <span className="rounded border border-white/20 bg-white/10 px-2 py-0.5 font-medium">
          DB: {current.dbLabel}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <span className="mr-1 text-[10px] opacity-75">Switch:</span>
        {MODES.map((mode) => {
          const cfg = DEV_ENV_CONFIGS[mode];
          const active = cfg.mode === current.mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => {
                if (!active) setDevEnvMode(mode);
              }}
              className={`rounded px-2 py-0.5 text-[11px] transition ${
                active
                  ? styles.activeBtn
                  : "bg-white/10 text-white/80 hover:bg-white/20"
              }`}
              title={`${cfg.backendLabel} · ${cfg.dbLabel}`}
            >
              {cfg.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
