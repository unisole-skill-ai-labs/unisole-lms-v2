import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  User,
  Users,
} from "lucide-react";
import { AuthShowcase } from "@/components/auth/AuthShowcase";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { v2Api, type AuthUser } from "@/lib/v2Api";
import { resolveUserPersona } from "@/lib/v2Mappers";

interface MentorLoginScreenProps {
  onSuccess: (user: AuthUser, token: string, refreshToken?: string) => void;
}

export const MentorLoginScreen: React.FC<MentorLoginScreenProps> = ({ onSuccess }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [pendingChange, setPendingChange] = useState<{
    user: AuthUser;
    token: string;
    refreshToken?: string;
  } | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Mentor ID, email, or mobile number and password are required.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await v2Api.adminLogin({
        username: username.trim(),
        password,
      });
      const token = response.token || response.accessToken;
      if (!token) throw new Error("No auth token returned by server.");
      const persona = resolveUserPersona(response.user);
      if (persona === "student") {
        throw new Error(
          "This is a Student account. Please use Student Login (/login) to sign in with OTP."
        );
      }
      if (persona === "admin") {
        throw new Error(
          "This is an Admin account. Please use Admin Login (/admin/login) to sign in."
        );
      }
      if (persona !== "mentor") {
        throw new Error(
          "This account is not authorized for Mentor Login."
        );
      }
      if (response.mustChangePassword || (response.user as any)?.mustChangePassword) {
        setPendingChange({ user: response.user, token, refreshToken: response.refreshToken });
        return;
      }
      onSuccess(response.user, token, response.refreshToken);
    } catch (err: any) {
      setError(err?.message || "Invalid mentor credentials or unauthorized account.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleForcedPasswordChange = async (values: { newPassword: string }) => {
    if (!pendingChange) return;
    setIsLoading(true);
    try {
      const res = await v2Api.changePassword(
        { newPassword: values.newPassword },
        pendingChange.token
      );
      const nextToken = res.token || res.accessToken || pendingChange.token;
      onSuccess(
        res.user || pendingChange.user,
        nextToken,
        res.refreshToken || pendingChange.refreshToken
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-[#FAFAFA] text-slate-900">
      {/* Left: Mentor Showcase */}
      <AuthShowcase variant="mentor" />

      {/* Right: Mentor Sign-In Panel */}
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
              Unisole <span className="text-teal-600">Mentor Login</span>
            </span>
          </div>
        </div>

        {/* Centered Mentor Auth Card */}
        <main className="my-auto py-8 w-full max-w-[380px] mx-auto space-y-6">
          {pendingChange ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <ChangePasswordForm
                requireCurrentPassword={false}
                isLoading={isLoading}
                title="Set Your New Password"
                subtitle={`Welcome ${pendingChange.user.name || ""}. Please replace your temporary password before continuing.`}
                onSubmit={handleForcedPasswordChange}
                onCancel={() => {
                  setPendingChange(null);
                  setPassword("");
                }}
              />
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200/70">
                  <Users className="h-3.5 w-3.5" />
                  <span>Mentor Portal</span>
                </div>
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.025em] text-slate-950">
                  Mentor Login
                </h1>
                <p className="text-sm text-slate-500">
                  Sign in with your mentor ID, email, or mobile number and password to manage your batches and reviews.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-medium border border-red-200 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="mentor-login-username"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Mentor ID, Email, or Phone
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="mentor-login-username"
                      name="username"
                      type="text"
                      autoComplete="username"
                      aria-invalid={Boolean(error)}
                      required
                      autoFocus
                      placeholder="Enter mentor ID, email, or phone"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className={`w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm rounded-xl border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                        error
                          ? "border-red-300 focus:ring-red-500/20 focus:border-red-500"
                          : "border-slate-200 focus:ring-teal-500/20 focus:border-teal-500"
                      }`}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="mentor-login-password"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="mentor-login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      aria-invalid={Boolean(error)}
                      required
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`w-full pl-10 pr-11 py-2.5 min-h-[44px] text-sm rounded-xl border bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                        error
                          ? "border-red-300 focus:ring-red-500/20 focus:border-red-500"
                          : "border-slate-200 focus:ring-teal-500/20 focus:border-teal-500"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full mt-2 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-teal-500/20 transition-colors disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign in as Mentor</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </main>

        {/* Bottom Footnote */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-200/70 pt-4">
          <span>Unisole Skill AI Labs</span>
          <span className="font-mono text-[10px]">Mentor Access</span>
        </div>
      </div>
    </div>
  );
};
