import React from "react";
import { motion } from "framer-motion";

export const obsidianEase = [0.22, 1, 0.36, 1] as const;

export const BentoGrid: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <motion.div
    initial="hidden"
    animate="show"
    variants={{
      hidden: {},
      show: { transition: { staggerChildren: 0.045, delayChildren: 0.02 } },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const BentoItem: React.FC<{
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}> = ({ children, className = "", interactive = false }) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 12, scale: 0.988 },
      show: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: 0.38, ease: obsidianEase },
      },
    }}
    whileHover={interactive ? { y: -2, transition: { duration: 0.18, ease: obsidianEase } } : undefined}
    whileTap={interactive ? { scale: 0.99 } : undefined}
    className={`rounded-2xl bento-surface ${interactive ? "bento-surface-hover transition-colors duration-200" : ""} ${className}`}
  >
    {children}
  </motion.div>
);

export const PageTransition: React.FC<{
  children: React.ReactNode;
  routeKey: string;
}> = ({ children, routeKey }) => (
  <motion.div
    key={routeKey}
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.24, ease: obsidianEase }}
  >
    {children}
  </motion.div>
);

export const LivePulseDot: React.FC<{ className?: string }> = ({ className = "" }) => (
  <span className={`relative inline-flex h-2 w-2 ${className}`}>
    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C8F169] opacity-65" />
    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#C8F169]" />
  </span>
);

export const CarbonProgressBar: React.FC<{
  percent: number;
  tone?: "white" | "lime" | "champagne";
  className?: string;
}> = ({ percent, tone = "white", className = "" }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const barColor =
    tone === "champagne"
      ? "bg-[var(--accent)]"
      : tone === "lime"
      ? "bg-[#C8F169]"
      : "bg-[#F5F5F7]";
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-[#1F1F24] ${className}`}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.7, delay: 0.15, ease: obsidianEase }}
        className={`h-full rounded-full ${barColor}`}
      />
    </div>
  );
};

export const CarbonSparkline: React.FC<{
  values: number[];
  height?: number;
  stroke?: string;
}> = ({ values, height = 44, stroke = "#F5F5F7" }) => {
  const width = 160;
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - 6 - ((v - min) / range) * (height - 12);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const d = `M ${points.join(" L ")}`;
  const areaD = `${d} L ${width},${height} L 0,${height} Z`;
  const gradId = `spark-${stroke.replace("#", "")}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full overflow-visible"
      style={{ height }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.16" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradId})`} />
      <motion.path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.85, delay: 0.15, ease: obsidianEase }}
      />
    </svg>
  );
};
