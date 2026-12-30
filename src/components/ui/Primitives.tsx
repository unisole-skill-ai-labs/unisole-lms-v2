import React from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

export const BackLink: React.FC<{ to: string; label: string }> = ({ to, label }) => (
  <Link
    to={to}
    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-3"
  >
    <ArrowLeft className="h-3.5 w-3.5" />
    {label}
  </Link>
);

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  accent?: "blue" | "green" | "violet" | "orange";
}> = ({ label, value, hint, icon, accent = "blue" }) => {
  const accentMap = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    green: "bg-emerald-50 text-emerald-600 border-emerald-100",
    violet: "bg-violet-50 text-violet-600 border-violet-100",
    orange: "bg-amber-50 text-amber-600 border-amber-100",
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <div className={`rounded-lg border p-2.5 ${accentMap[accent]}`}>{icon}</div>
      </div>
    </div>
  );
};

export const StatusBadge: React.FC<{
  label: string;
  tone?: "neutral" | "success" | "warning" | "info" | "violet";
}> = ({ label, tone = "neutral" }) => {
  const tones = {
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    warning: "bg-amber-50 text-amber-700 border-amber-200",
    info: "bg-blue-50 text-blue-700 border-blue-200",
    violet: "bg-violet-50 text-violet-700 border-violet-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {label}
    </span>
  );
};

export const EntityNavCard: React.FC<{
  to: string;
  title: string;
  description: string;
  meta: string;
  icon: React.ReactNode;
  accent?: "blue" | "green" | "violet" | "orange";
}> = ({ to, title, description, meta, icon, accent = "blue" }) => {
  const iconColors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    violet: "bg-violet-50 text-violet-600",
    orange: "bg-amber-50 text-amber-600",
  };
  return (
    <Link
      to={to}
      className="group flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
    >
      <div className="flex items-start gap-4">
        <div className={`rounded-xl p-3 ${iconColors[accent]}`}>{icon}</div>
        <div>
          <h3 className="text-base font-semibold text-slate-900 group-hover:text-blue-700">
            {title}
          </h3>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
          <p className="mt-2.5 text-xs font-medium text-slate-500">{meta}</p>
        </div>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
    </Link>
  );
};

