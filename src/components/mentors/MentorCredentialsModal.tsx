import React, { useState } from "react";
import { Check, Copy, KeyRound, ShieldAlert, X } from "lucide-react";
import type { MentorCredentials } from "@/types/lms";

interface MentorCredentialsModalProps {
  mentorName: string;
  credentials: MentorCredentials;
  onClose: () => void;
}

export const MentorCredentialsModal: React.FC<MentorCredentialsModalProps> = ({
  mentorName,
  credentials,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const portalUrl =
    typeof window !== "undefined" ? `${window.location.origin}/admin/login` : "/admin/login";
  const primaryId = credentials.email || credentials.username;
  const shareText = [
    `Hello ${mentorName},`,
    `Your Unisole LMS v2 mentor login is ready:`,
    ``,
    `Portal: ${portalUrl}`,
    `Login ID: ${primaryId}`,
    credentials.email && credentials.username ? `Username: ${credentials.username}` : "",
    `Temporary Password: ${credentials.tempPassword}`,
    ``,
    `Please sign in and set your own password on first login.`,
  ]
    .filter((ln, idx, arr) => ln !== "" || (arr[idx - 1] !== "" && idx > 0))
    .join("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = shareText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mentor-creds-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <KeyRound className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h2 id="mentor-creds-title" className="truncate text-base font-semibold text-slate-900">
                {credentials.isReset ? "Password Reset" : "Mentor Login Created"}
              </h2>
              <p className="truncate text-xs text-slate-500">{mentorName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close credentials popup"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              Shown <strong>once</strong>. Save or share it now — the mentor will be forced to set a
              new password on first login.
            </span>
          </div>

          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-slate-500">Portal</span>
              <span className="font-mono text-slate-800 truncate">{portalUrl}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-slate-500">Login ID</span>
              <span className="font-mono font-semibold text-slate-900 select-all">{primaryId}</span>
            </div>
            {credentials.email && credentials.username && (
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-slate-500">Username</span>
                <span className="font-mono text-slate-800 select-all">{credentials.username}</span>
              </div>
            )}
            {credentials.phone && (
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-slate-500">Phone Login</span>
                <span className="font-mono text-slate-800 select-all">{credentials.phone}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-2.5">
              <span className="font-medium text-slate-500">Temp Password</span>
              <span className="rounded bg-white px-2 py-1 font-mono text-sm font-bold tracking-wide text-indigo-700 ring-1 ring-indigo-200 select-all">
                {credentials.tempPassword}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied!" : "Copy Credentials"}
          </button>
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
