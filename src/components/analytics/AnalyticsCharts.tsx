import React, { useMemo, useState } from "react";
import { Clock, Flame, Globe, TrendingUp } from "lucide-react";
import type { AnalyticsOverviewResponse } from "@/lib/v2Api";

export function formatDuration(seconds: number | undefined): string {
  const s = Math.max(0, Math.round(seconds || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return `${h}h ${rm}m`;
}

// ---------------------------------------------------------------------------
// 1. Mixpanel-style Interactive DAU / Events / Logins Area & Line Chart
// ---------------------------------------------------------------------------
type TrendMetric = "dau" | "events" | "logins";

export const DauTrendChart: React.FC<{
  series: AnalyticsOverviewResponse["dailySeries"];
}> = ({ series }) => {
  const [metric, setMetric] = useState<TrendMetric>("dau");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = useMemo(() => {
    return series.map((d) => ({
      date: d.date,
      label: d.date.slice(5),
      dau: d.activeUsers,
      logins: d.logins,
      events: d.pageViews + d.clicks + d.activities,
      pageViews: d.pageViews,
      clicks: d.clicks,
      activities: d.activities,
    }));
  }, [series]);

  const maxVal = useMemo(() => {
    if (points.length === 0) return 1;
    return Math.max(1, ...points.map((p) => p[metric]));
  }, [points, metric]);

  const colorMap: Record<TrendMetric, { stroke: string; fill: string; pill: string; name: string }> = {
    dau: {
      stroke: "#4f46e5",
      fill: "rgba(79,70,229,0.14)",
      pill: "bg-indigo-600 text-white",
      name: "Daily Active Users",
    },
    events: {
      stroke: "#0ea5e9",
      fill: "rgba(14,165,233,0.14)",
      pill: "bg-sky-600 text-white",
      name: "Total Events",
    },
    logins: {
      stroke: "#10b981",
      fill: "rgba(16,185,129,0.14)",
      pill: "bg-emerald-600 text-white",
      name: "Logins",
    },
  };
  const cfg = colorMap[metric];

  // SVG coordinate system
  const W = 720;
  const H = 220;
  const padL = 40;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const coords = useMemo(() => {
    if (points.length === 0) return [];
    return points.map((p, i) => {
      const x =
        points.length === 1
          ? padL + chartW / 2
          : padL + (i / (points.length - 1)) * chartW;
      const y = padT + chartH - (p[metric] / maxVal) * chartH;
      return { x, y, ...p };
    });
  }, [points, metric, maxVal, chartW, chartH]);

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`
      : "";

  const activePoint = hoverIdx !== null ? coords[hoverIdx] : coords[coords.length - 1];

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    val: Math.round(maxVal * t),
    y: padT + chartH - chartH * t,
  }));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {cfg.name} Trend
            </h3>
            {activePoint && (
              <p className="text-[11px] text-slate-500">
                <span className="font-mono font-semibold text-slate-800">
                  {activePoint.date}
                </span>
                {" · "}
                <span className="font-semibold text-indigo-600">{activePoint.dau} DAU</span>
                {" · "}
                <span>{activePoint.logins} logins</span>
                {" · "}
                <span>{activePoint.events} events</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {(
            [
              { id: "dau", label: "DAU" },
              { id: "events", label: "Events" },
              { id: "logins", label: "Logins" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMetric(t.id)}
              className={`rounded-md px-3 py-1 text-[11px] font-semibold transition-colors ${
                metric === t.id ? colorMap[t.id].pill : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {points.length === 0 ? (
        <p className="py-14 text-center text-xs text-slate-400">
          No trend data yet for this range.
        </p>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-56 w-full min-w-[480px]"
            onMouseLeave={() => setHoverIdx(null)}
          >
            {/* Horizontal grid lines */}
            {yTicks.map((t, i) => (
              <g key={i}>
                <line
                  x1={padL}
                  y1={t.y}
                  x2={W - padR}
                  y2={t.y}
                  stroke="#f1f5f9"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={t.y + 3}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px]"
                >
                  {t.val}
                </text>
              </g>
            ))}

            {/* Area & Line */}
            <path d={areaPath} fill={cfg.fill} />
            <path
              d={linePath}
              fill="none"
              stroke={cfg.stroke}
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Hover Guide */}
            {hoverIdx !== null && coords[hoverIdx] && (
              <line
                x1={coords[hoverIdx].x}
                y1={padT}
                x2={coords[hoverIdx].x}
                y2={padT + chartH}
                stroke="#cbd5e1"
                strokeDasharray="3 3"
              />
            )}

            {/* Data Points + X Labels */}
            {coords.map((c, i) => {
              const isHovered = hoverIdx === i;
              const showLabel =
                coords.length <= 10 || i % Math.ceil(coords.length / 8) === 0 || i === coords.length - 1;
              return (
                <g key={c.date}>
                  {showLabel && (
                    <text
                      x={c.x}
                      y={H - 8}
                      textAnchor="middle"
                      className="fill-slate-400 font-mono text-[10px]"
                    >
                      {c.label}
                    </text>
                  )}
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isHovered ? 5.5 : 3.2}
                    fill={isHovered ? "#fff" : cfg.stroke}
                    stroke={cfg.stroke}
                    strokeWidth={isHovered ? 2.5 : 1}
                    className="transition-all"
                  />
                  {/* Larger invisible hit area for smooth hover */}
                  <rect
                    x={c.x - chartW / Math.max(1, coords.length * 2)}
                    y={padT}
                    width={chartW / Math.max(1, coords.length)}
                    height={chartH}
                    fill="transparent"
                    onMouseEnter={() => setHoverIdx(i)}
                    className="cursor-pointer"
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. Mixpanel-style Conversion Funnel
// ---------------------------------------------------------------------------
export const ConversionFunnelCard: React.FC<{
  steps: NonNullable<AnalyticsOverviewResponse["funnel"]>;
}> = ({ steps }) => {
  const firstUsers = Math.max(1, steps[0]?.users || 0);
  const overallConv =
    steps.length >= 2 && (steps[0]?.users || 0) > 0
      ? Math.round(((steps[steps.length - 1].users || 0) / firstUsers) * 100)
      : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">User Funnel</h3>
          <p className="text-[11px] text-slate-500">Step-to-step conversion & drop-off</p>
        </div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
          {overallConv}% overall
        </span>
      </div>

      <div className="space-y-3 flex-1">
        {steps.map((step, idx) => {
          const pctFromTop = Math.round((step.users / firstUsers) * 100);
          const prevUsers = idx > 0 ? Math.max(1, steps[idx - 1].users) : step.users;
          const stepConv = idx === 0 ? 100 : Math.round((step.users / prevUsers) * 100);
          const dropOff = idx === 0 ? 0 : Math.max(0, steps[idx - 1].users - step.users);

          return (
            <div key={step.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="flex items-center gap-2 font-medium text-slate-800 truncate">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono text-[10px] font-bold text-slate-600">
                    {idx + 1}
                  </span>
                  <span className="truncate">{step.label}</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-slate-700 font-semibold">
                  {step.users}{" "}
                  <span className="font-normal text-slate-400">({pctFromTop}%)</span>
                </span>
              </div>
              <div className="relative h-6 w-full overflow-hidden rounded-lg bg-slate-100">
                <div
                  className="h-full rounded-lg bg-gradient-to-r from-indigo-600 to-violet-500 transition-all duration-500"
                  style={{ width: `${Math.max(step.users > 0 ? 6 : 0, pctFromTop)}%` }}
                />
                {idx > 0 && (
                  <span className="absolute right-2 top-1 font-mono text-[10px] font-semibold text-slate-600">
                    {stepConv}% from prev · -{dropOff}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Time Spent & Stickiness Card (DAU / WAU / MAU + Duration Buckets)
// ---------------------------------------------------------------------------
export const TimeSpentCard: React.FC<{
  avgDurationSec: number;
  totalMinutes: number;
  dau: number;
  wau: number;
  mau: number;
  stickinessPct: number;
  buckets: NonNullable<AnalyticsOverviewResponse["durationBuckets"]>;
}> = ({ avgDurationSec, totalMinutes, dau, wau, mau, stickinessPct, buckets }) => {
  const maxSessions = Math.max(1, ...buckets.map((b) => b.sessions));
  const totalHours = (totalMinutes / 60).toFixed(1);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Time Spent & Stickiness</h3>
            <p className="text-[11px] text-slate-500">Session duration & retention pulse</p>
          </div>
        </div>
        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
          {stickinessPct}% DAU/MAU
        </span>
      </div>

      {/* Primary numbers */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="col-span-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Avg Session Time
          </p>
          <p className="mt-0.5 font-mono text-xl font-bold text-slate-900">
            {formatDuration(avgDurationSec)}
          </p>
          <p className="text-[10px] text-slate-400">{totalHours} total hrs logged</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-center">
          <p className="text-[10px] font-semibold text-slate-500">DAU</p>
          <p className="mt-0.5 font-mono text-lg font-bold text-indigo-600">{dau}</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-center">
          <p className="text-[10px] font-semibold text-slate-500">WAU</p>
          <p className="mt-0.5 font-mono text-lg font-bold text-sky-600">{wau}</p>
        </div>
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-center">
          <p className="text-[10px] font-semibold text-slate-500">MAU</p>
          <p className="mt-0.5 font-mono text-lg font-bold text-slate-800">{mau}</p>
        </div>
      </div>

      {/* Session duration distribution */}
      <div className="space-y-2 pt-1">
        <p className="text-[11px] font-semibold text-slate-600">Session Duration Breakdown</p>
        <div className="space-y-1.5">
          {buckets.map((b) => {
            const pct = Math.round((b.sessions / maxSessions) * 100);
            return (
              <div key={b.label} className="flex items-center gap-3 text-xs">
                <span className="w-12 shrink-0 font-mono text-[11px] font-medium text-slate-500">
                  {b.label}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${Math.max(b.sessions > 0 ? 4 : 0, pct)}%` }}
                  />
                </div>
                <span className="w-10 shrink-0 text-right font-mono text-[11px] font-semibold text-slate-700">
                  {b.sessions}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. Peak Activity by Hour (IST)
// ---------------------------------------------------------------------------
export const HourlyActivityCard: React.FC<{
  hourly: NonNullable<AnalyticsOverviewResponse["hourlyActivity"]>;
}> = ({ hourly }) => {
  const fullHours = useMemo(() => {
    const map = new Map<number, { events: number; users: number }>();
    hourly.forEach((h) => map.set(h.hour, { events: h.events, users: h.users }));
    return Array.from({ length: 24 }, (_, hour) => ({
      hour,
      events: map.get(hour)?.events || 0,
      users: map.get(hour)?.users || 0,
    }));
  }, [hourly]);

  const maxEvents = Math.max(1, ...fullHours.map((h) => h.events));
  const peak = fullHours.reduce((best, cur) => (cur.events > best.events ? cur : best), fullHours[0]);
  const formatHour = (h: number) => {
    if (h === 0) return "12a";
    if (h < 12) return `${h}a`;
    if (h === 12) return "12p";
    return `${h - 12}p`;
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Peak Hours (IST)</h3>
            <p className="text-[11px] text-slate-500">When learners & mentors are most active</p>
          </div>
        </div>
        {peak && peak.events > 0 && (
          <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-rose-700">
            Peak: {formatHour(peak.hour)}
          </span>
        )}
      </div>

      <div className="flex h-36 items-end gap-1 pt-2">
        {fullHours.map((h) => {
          const pct = Math.max(h.events > 0 ? 6 : 2, Math.round((h.events / maxEvents) * 100));
          const isPeak = peak && peak.events > 0 && h.hour === peak.hour;
          return (
            <div
              key={h.hour}
              className="group flex flex-1 flex-col items-center gap-1"
              title={`${formatHour(h.hour)}: ${h.events} events · ${h.users} users`}
            >
              <div className="flex h-28 w-full items-end rounded-sm bg-slate-50">
                <div
                  className={`w-full rounded-t-sm transition-all ${
                    isPeak ? "bg-rose-500" : h.events > 0 ? "bg-indigo-400 group-hover:bg-indigo-600" : "bg-slate-200"
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
              {h.hour % 4 === 0 && (
                <span className="font-mono text-[9px] text-slate-400">{formatHour(h.hour)}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. Top Pages / Routes Card
// ---------------------------------------------------------------------------
export const TopPagesCard: React.FC<{
  pages: NonNullable<AnalyticsOverviewResponse["topPages"]>;
}> = ({ pages }) => {
  const maxViews = Math.max(1, ...pages.map((p) => p.views));
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
          <Globe className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Top Pages</h3>
          <p className="text-[11px] text-slate-500">Most visited routes in the platform</p>
        </div>
      </div>

      {pages.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">No page views recorded yet.</p>
      ) : (
        <div className="space-y-2.5">
          {pages.map((p) => {
            const pct = Math.round((p.views / maxViews) * 100);
            return (
              <div key={p.path} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-mono text-[11px] font-medium text-slate-700">
                    {p.path}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-slate-500">
                    <strong className="text-slate-800">{p.views}</strong> views · {p.users}u
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-sky-500"
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
