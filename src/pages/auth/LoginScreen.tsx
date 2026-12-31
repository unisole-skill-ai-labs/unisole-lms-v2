import React from "react";
import { motion } from "framer-motion";
import { AuthShowcase } from "@/components/auth/AuthShowcase";
import { MobileOtpForm } from "@/components/auth/MobileOtpForm";
import { smoothEase } from "@/components/ui/Motion";
import type { AuthUser } from "@/lib/v2Api";

interface LoginScreenProps {
  onSuccess: (user: AuthUser, token: string, refreshToken?: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess }) => {
  return (
    <div className="min-h-screen w-full flex bg-slate-50 text-slate-900">
      {/* Left: Student Showcase */}
      <AuthShowcase variant="student" />

      {/* Right: Clean Light-First Student OTP Auth Panel */}
      <div className="relative flex-1 flex flex-col justify-between overflow-y-auto">
        {/* Subtle ambient tint matching portal harmony */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-indigo-100/60 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 rounded-full bg-violet-100/50 blur-3xl"
        />

        {/* Mobile Frosted Glass Header */}
        <header className="glass-bar sticky top-0 z-20 flex lg:hidden h-14 items-center justify-between px-5">
          <div className="flex items-center gap-2.5">
            <img
              src="https://res.cloudinary.com/hehmsemf/image/upload/f_auto,q_auto,w_64/v1785299421/Unisole_logo_new_mhqbma.png"
              alt="Unisole"
              className="h-7 w-7 rounded-lg object-contain"
            />
            <span className="font-semibold text-sm tracking-tight text-slate-900">
              Unisole <span className="text-indigo-600">LMS</span>
            </span>
          </div>
          <span className="rounded-full border border-indigo-200/70 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-700">
            Student Portal
          </span>
        </header>

        {/* Centered Student OTP Form */}
        <main className="relative z-10 my-auto px-5 py-8 sm:px-10 lg:px-12 flex flex-col items-center justify-center w-full">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, ease: smoothEase }}
            className="w-full max-w-[420px]"
          >
            <MobileOtpForm onSuccess={onSuccess} />
          </motion.div>
        </main>

        {/* Bottom Footnote (No links to Mentor or Admin login) */}
        <footer className="relative z-10 flex items-center justify-between px-6 sm:px-10 lg:px-12 py-4 text-[11px] text-slate-500 border-t border-slate-200/70">
          <span>Unisole Student Learning Portal</span>
          <span className="font-mono text-[10px] text-slate-400">OTP Verified</span>
        </footer>
      </div>
    </div>
  );
};
