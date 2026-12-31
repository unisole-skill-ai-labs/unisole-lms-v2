import React from "react";
import { AuthShowcase } from "@/components/auth/AuthShowcase";
import { MobileOtpForm } from "@/components/auth/MobileOtpForm";
import type { AuthUser } from "@/lib/v2Api";

interface LoginScreenProps {
  onSuccess: (user: AuthUser, token: string, refreshToken?: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess }) => {
  return (
    <div className="min-h-screen w-full flex bg-[#FAFAFA] text-slate-900">
      {/* Left: Student Showcase */}
      <AuthShowcase variant="student" />

      {/* Right: Clean Student OTP Auth Panel */}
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
              Unisole <span className="text-indigo-600">Student Login</span>
            </span>
          </div>
        </div>

        {/* Centered Student OTP Form */}
        <main className="my-auto py-8 flex flex-col items-center justify-center w-full">
          <div className="w-full max-w-[420px]">
            <MobileOtpForm onSuccess={onSuccess} />
          </div>
        </main>

        {/* Bottom Footnote (No links to Mentor or Admin login) */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-200/70 pt-4">
          <span>Unisole Student Learning Portal</span>
          <span className="font-mono text-[10px]">OTP Verified</span>
        </div>
      </div>
    </div>
  );
};
