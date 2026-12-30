import React from "react";
import { ArrowLeft, Layers } from "lucide-react";
import { Link } from "react-router-dom";

export const ComingSoonScreen: React.FC<{
  screenName: string;
  taskNumber: number;
  backTo?: string;
}> = ({ screenName, taskNumber, backTo = "/" }) => (
  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
      <Layers className="h-6 w-6" />
    </div>
    <h2 className="mt-4 text-lg font-semibold text-slate-900">{screenName}</h2>
    <p className="mt-1 text-sm text-slate-500">
      Scheduled for <strong>Task {taskNumber}</strong> in our incremental build plan.
    </p>
    <Link
      to={backTo}
      className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      Back to Dashboard
    </Link>
  </div>
);

