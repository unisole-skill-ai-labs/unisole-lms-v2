import React from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { obsidianEase } from "./Motion";

export const BackLink: React.FC<{ to: string; label: string }> = ({ to, label }) => (
  <Link
    to={to}
    className="group mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#222226] bg-[#111114] px-3 py-1 text-xs font-medium text-[#8E8E93] transition-colors hover:border-[#34343B] hover:text-[#F5F5F7]"
  >
    <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
    {label}
  </Link>
);

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col gap-3 border-b border-[#1E1E23] pb-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <h1 className="text-2xl font-semibold tracking-tight text-[#F5F5F7] sm:text-[28px] sm:leading-tight">
        {title}
      </h1>
      {subtitle && <p className="mt-1.5 text-sm text-[#8E8E93]">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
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
    blue: "border-[#26262C] bg-[#17171B] text-[#E4E4E7]",
    green: "border-[#26262C] bg-[#17171B] text-[#E4E4E7]",
    violet: "border-[#26262C] bg-[#17171B] text-[#D4D4D8]",
    orange: "border-[#26262C] bg-[#17171B] text-[#D4D4D8]",
  };
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: obsidianEase }}
      className="rounded-2xl bento-surface bento-surface-hover p-5 transition-colors duration-200"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#8E8E93]">
            {label}
          </p>
          <p className="mt-2.5 font-mono text-2xl font-semibold tracking-tight text-[#F5F5F7] tabular-nums">
            {value}
          </p>
          {hint && <p className="mt-1.5 text-xs text-[#6E6E76]">{hint}</p>}
        </div>
        <div className={`rounded-xl border p-2.5 shrink-0 ${accentMap[accent]}`}>{icon}</div>
      </div>
    </motion.div>
  );
};

export const StatusBadge: React.FC<{
  label: string;
  tone?: "neutral" | "success" | "warning" | "info" | "violet" | "lime";
}> = ({ label, tone = "neutral" }) => {
  const tones = {
    neutral: "bg-[#18181C] text-[#B4B4BC] border-[#26262C]",
    success: "bg-[#18181C] text-[#E4E4E7] border-[#2E2E36]",
    warning: "bg-[#18181C] text-[#D4D4D8] border-[#2E2E36]",
    info: "bg-[#1D1D22] text-[#E4E4E7] border-[#303038]",
    violet: "bg-[#1C1C21] text-[#D4D4D8] border-[#2E2E36]",
    lime: "bg-[#18181C] text-[#E4E4E7] border-[#2E2E36]",
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tones[tone]}`}
    >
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
    blue: "border-[#26262C] bg-[#17171B] text-[#E4E4E7]",
    green: "border-[#26262C] bg-[#17171B] text-[#E4E4E7]",
    violet: "border-[#26262C] bg-[#17171B] text-[#D4D4D8]",
    orange: "border-[#26262C] bg-[#17171B] text-[#D4D4D8]",
  };
  return (
    <Link
      to={to}
      className="group flex h-full items-start justify-between gap-4 rounded-2xl bento-surface bento-surface-hover p-5 transition-all duration-200 active:scale-[0.99]"
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div className={`rounded-xl border p-2.5 shrink-0 transition-transform duration-200 group-hover:scale-105 ${iconColors[accent]}`}>
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-semibold tracking-tight text-[#F5F5F7]">
            {title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#8E8E93]">{description}</p>
          <p className="mt-3 font-mono text-[11px] font-medium text-[#6E6E76]">{meta}</p>
        </div>
      </div>
      <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-[#5C5C63] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#F5F5F7]" />
    </Link>
  );
};
