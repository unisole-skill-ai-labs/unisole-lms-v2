import React, { useEffect, useState } from "react";

/**
 * Delayed page-shaped skeleton fallback.
 * Only appears if a view takes more than 150ms to load, avoiding flash on fast networks.
 */
export const PageSkeletonFallback: React.FC = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShow(true), 150);
    return () => clearTimeout(timer);
  }, []);

  if (!show) return null;

  return (
    <div className="w-full max-w-5xl mx-auto py-4 space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-44 rounded-xl bg-slate-200/70 animate-pulse" />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
        <div className="flex justify-between items-center">
          <div className="h-4 w-32 rounded-md bg-slate-200/70 animate-pulse" />
          <div className="h-4 w-20 rounded-md bg-slate-200/70 animate-pulse" />
        </div>
        <div className="h-6 w-2/3 rounded-lg bg-slate-200/70 animate-pulse" />
        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full w-1/3 rounded-full bg-slate-200" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="h-32 rounded-2xl border border-slate-200 bg-white p-5 space-y-3 animate-pulse">
          <div className="h-3.5 w-24 rounded-md bg-slate-200/70" />
          <div className="h-10 w-full rounded-xl bg-slate-100" />
        </div>
        <div className="h-32 rounded-2xl border border-slate-200 bg-white p-5 space-y-3 animate-pulse">
          <div className="h-3.5 w-24 rounded-md bg-slate-200/70" />
          <div className="h-10 w-full rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
};

export default PageSkeletonFallback;
