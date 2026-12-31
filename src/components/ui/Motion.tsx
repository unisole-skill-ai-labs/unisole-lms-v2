import React from "react";
import { motion } from "framer-motion";

export const smoothEase = [0.22, 1, 0.36, 1] as const;

export const BentoGrid: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <motion.div
    initial="hidden"
    animate="show"
    variants={{
      hidden: {},
      show: { transition: { staggerChildren: 0.04, delayChildren: 0.02 } },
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
      hidden: { opacity: 0, y: 10, scale: 0.99 },
      show: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: 0.32, ease: smoothEase },
      },
    }}
    whileHover={
      interactive ? { y: -2, transition: { duration: 0.16, ease: smoothEase } } : undefined
    }
    whileTap={interactive ? { scale: 0.99 } : undefined}
    className={`rounded-2xl bento-surface ${
      interactive ? "bento-surface-hover transition-colors duration-200" : ""
    } ${className}`}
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
    initial={{ opacity: 0, y: 6 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.22, ease: smoothEase }}
  >
    {children}
  </motion.div>
);

export const LivePulseDot: React.FC<{ className?: string }> = ({ className = "" }) => (
  <span className={`relative inline-flex h-2 w-2 ${className}`}>
    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
  </span>
);

export const AnimatedProgressBar: React.FC<{
  percent: number;
  tone?: "indigo" | "emerald" | "violet" | "amber";
  className?: string;
}> = ({ percent, tone = "indigo", className = "" }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const barColor =
    tone === "emerald"
      ? "bg-emerald-500"
      : tone === "violet"
      ? "bg-violet-600"
      : tone === "amber"
      ? "bg-amber-500"
      : "bg-indigo-600";
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-slate-100 ${className}`}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.65, delay: 0.1, ease: smoothEase }}
        className={`h-full rounded-full ${barColor}`}
      />
    </div>
  );
};
