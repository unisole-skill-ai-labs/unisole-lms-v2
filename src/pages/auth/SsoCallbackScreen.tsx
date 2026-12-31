import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useLmsStore } from "@/data/mockDb";
import { homePathForPersona } from "@/lib/v2Mappers";
import { v2Api } from "@/lib/v2Api";

const STAFF_ROLES = new Set([
  "SUPER_ADMIN",
  "ADMIN",
  "MENTOR",
  "MEMBER",
  "SALES",
  "COURSE_MANAGER",
  "PROGRAM_MANAGER",
]);

export const SsoCallbackScreen: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { handleLoginSuccess } = useLmsStore();
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const params = new URLSearchParams(location.search);
    const code = (params.get("code") || "").trim();
    const rawNext = (params.get("next") || "").trim();

    if (!code) {
      navigate("/login", { replace: true });
      return;
    }

    (async () => {
      try {
        const res = await v2Api.exchangeSsoCode(code);
        const token = res.token || res.accessToken;
        if (!token || !res.user) {
          throw new Error("Invalid SSO response from server.");
        }

        const roleUpper = String(res.user.role || "").toUpperCase();
        const isStaff = STAFF_ROLES.has(roleUpper);
        const portal: "student" | "staff" = isStaff ? "staff" : "student";
        handleLoginSuccess(res.user, token, res.refreshToken, portal);

        const defaultHome = isStaff
          ? homePathForPersona(roleUpper === "MENTOR" ? "mentor" : "admin")
          : "/student";

        const isSafeNext =
          rawNext.startsWith("/") &&
          !rawNext.startsWith("//") &&
          !rawNext.startsWith("/sso") &&
          (rawNext.startsWith("/student") || rawNext.startsWith("/admin") || rawNext.startsWith("/batches") || rawNext.startsWith("/mentors"));

        navigate(isSafeNext ? rawNext : defaultHome, { replace: true });
      } catch (err: any) {
        setError(err?.message || "Single sign-on link expired or invalid. Please log in again.");
      }
    })();
  }, [handleLoginSuccess, location.search, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm space-y-4">
          <h1 className="text-base font-semibold text-slate-900">Could not sign you in</h1>
          <p className="text-xs text-slate-600">{error}</p>
          <button
            type="button"
            onClick={() => navigate("/login", { replace: true })}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3 text-sm text-slate-600">
      <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
      <span>Signing you into Unisole LMS...</span>
    </div>
  );
};
