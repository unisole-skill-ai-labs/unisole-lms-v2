import React from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { AuthShowcase } from "@/components/auth/AuthShowcase";
import { MobileOtpForm } from "@/components/auth/MobileOtpForm";
import type { AuthUser } from "@/lib/v2Api";

interface LoginScreenProps {
  onSuccess: (user: AuthUser, token: string, refreshToken?: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess }) => {
  const location = useLocation();
  const redirectParam = new URLSearchParams(location.search).get("redirect");

  if (
    redirectParam &&
    (redirectParam.startsWith("/admin") ||
      redirectParam.startsWith("/mentors") ||
      redirectParam.startsWith("/batches"))
  ) {
    return (
      <Navigate to={`/admin/login?redirect=${encodeURIComponent(redirectParam)}`} replace />
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-[#FAFAFA] text-slate-900">
      {/* Left: Dark Editorial Hero Showcase */}
      <AuthShowcase variant="student" />

      {/* Right: Clean Auth Panel */}
      <div className="relative flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-12 overflow-y-auto">
        {/* Top Utility Bar */}
        <div className="flex items-center justify-between">
          <div className="flex lg:hidden items-center gap-2.5">
            <img
              src="https://res.cloudinary.com/hehmsemf/image/upload/f_auto,q_auto,w_64/v1785299421/Unisole_logo_new_mhqbma.png"
              alt="Unisole"
              className="h-7 w-7 rounded-lg object-contain"
            />
            <span className="font-bold text-sm tracking-tight text-slate-950">
              Unisole <span className="text-indigo-600">LMS v2</span>
            </span>
          </div>
          <a
            href="https://unisole.org"
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-950 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to unisole.org</span>
          </a>
        </div>

        {/* Centered OTP / Password Form */}
        <main className="my-auto py-8 flex flex-col items-center justify-center w-full">
          <div className="w-full max-w-[420px]">
            <MobileOtpForm onSuccess={onSuccess} />
          </div>
        </main>

        {/* Bottom Switcher */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-200/70 pt-4">
          <span>Are you a mentor, supervisor, or admin?</span>
          <Link
            to="/admin/login"
            className="font-semibold text-indigo-600 hover:underline"
          >
            Open Studio Login →
          </Link>
        </div>
      </div>
    </div>
  );
};
