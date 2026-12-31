import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Phone,
  RotateCcw,
  Sparkles,
  User,
} from "lucide-react";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { v2Api, type AuthUser } from "@/lib/v2Api";

type AuthStep = "PHONE" | "OTP" | "PROFILE_SETUP" | "CHANGE_PASSWORD";

interface MobileOtpFormProps {
  onSuccess: (user: AuthUser, token: string, refreshToken?: string) => void;
}

const DEFAULT_COLLEGES = [
  { id: "dtu", name: "Delhi Technological University (DTU)" },
  { id: "iitd", name: "Indian Institute of Technology Delhi (IITD)" },
  { id: "nsut", name: "Netaji Subhas University of Technology (NSUT)" },
  { id: "iiitd", name: "Indraprastha Institute of Information Technology Delhi (IIITD)" },
  { id: "nit", name: "National Institute of Technology (NIT)" },
  { id: "au", name: "Anna University" },
  { id: "other", name: "Other University / College" },
];

const DEFAULT_BRANCHES = [
  { id: "cse", name: "Computer Science & Engineering (CSE)" },
  { id: "it", name: "Information Technology (IT)" },
  { id: "aiml", name: "Artificial Intelligence & Machine Learning (AIML)" },
  { id: "ds", name: "Data Science & Big Data Analytics" },
  { id: "ece", name: "Electronics & Communication Engineering (ECE)" },
  { id: "eee", name: "Electrical & Electronics Engineering (EEE)" },
  { id: "mech", name: "Mechanical Engineering (MECH)" },
  { id: "civil", name: "Civil Engineering (CIVIL)" },
  { id: "cs", name: "Cyber Security & Digital Forensics" },
  { id: "bca_mca", name: "Computer Applications (BCA / MCA)" },
  { id: "bba_mba", name: "Management & Business Studies (BBA / MBA)" },
  { id: "other", name: "Other / Multidisciplinary" },
];

export const MobileOtpForm: React.FC<MobileOtpFormProps> = ({ onSuccess }) => {
  const [step, setStep] = useState<AuthStep>("PHONE");
  const [authMode, setAuthMode] = useState<"OTP" | "PASSWORD">("OTP");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mustChangeToken, setMustChangeToken] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [deliveryChannel, setDeliveryChannel] = useState<"WHATSAPP" | "SMS">("WHATSAPP");
  const [otpSendFailedChannel, setOtpSendFailedChannel] = useState<"WHATSAPP" | "SMS" | null>(null);
  const [name, setName] = useState("");
  const [selectedCollege, setSelectedCollege] = useState("");
  const [customCollege, setCustomCollege] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("");
  const [customBranch, setCustomBranch] = useState("");

  const [serverColleges, setServerColleges] = useState<any[]>([]);
  const [serverBranches, setServerBranches] = useState<any[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(false);
  const [passwordLoginEnabled, setPasswordLoginEnabled] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const isRoadshowMode = String((import.meta as any).env?.VITE_ROADSHOW_MODE ?? "false") === "true";

  useEffect(() => {
    let active = true;
    v2Api
      .getAuthMethods()
      .then((m) => {
        if (active && m?.passwordLoginEnabled) {
          setPasswordLoginEnabled(true);
        }
      })
      .catch(() => {});
    v2Api
      .getColleges()
      .then((list) => {
        if (active && Array.isArray(list)) setServerColleges(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const selectedCollegeObj = serverColleges.find(
    (c: any) => c.name === selectedCollege || c.id === selectedCollege
  );

  const isCustomCollege =
    selectedCollege === "other" || selectedCollege === "Other University / College";

  useEffect(() => {
    if (!selectedCollege || isCustomCollege || !selectedCollegeObj?.id) {
      setServerBranches([]);
      setBranchesLoading(false);
      return;
    }
    const controller = new AbortController();
    let active = true;
    setBranchesLoading(true);
    setServerBranches([]);
    v2Api
      .getBranches(selectedCollegeObj.id, controller.signal)
      .then((list) => {
        if (!active) return;
        setServerBranches(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setServerBranches([]);
      })
      .finally(() => {
        if (active) setBranchesLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedCollege, isCustomCollege, selectedCollegeObj?.id]);

  const collegeOptions = serverColleges.length > 0 ? serverColleges : DEFAULT_COLLEGES;

  const branchOptions = React.useMemo(() => {
    const raw = serverBranches.length > 0 ? serverBranches : isCustomCollege ? DEFAULT_BRANCHES : [];
    const seen = new Set<string>();
    const deduped: any[] = [];
    for (const b of raw) {
      const label = String(b?.name || "").trim();
      if (!label) continue;
      const lower = label.toLowerCase();
      if (lower === "other" || lower === "others" || lower.startsWith("other / multidisciplinary")) {
        continue;
      }
      if (seen.has(lower)) continue;
      seen.add(lower);
      deduped.push(b);
    }
    return deduped;
  }, [serverBranches, isCustomCollege]);

  const resetRegistrationFields = () => {
    setOtp("");
    setName("");
    setSelectedCollege("");
    setCustomCollege("");
    setSelectedBranch("");
    setCustomBranch("");
    setServerBranches([]);
    setErrorMsg("");
  };

  const completeAuth = (res: any) => {
    const token = res?.token || res?.accessToken;
    if (!token) throw new Error("No auth token returned by server.");
    onSuccess(res.user, token, res.refreshToken);
  };

  const requestOtp = async (cleanPhone: string, targetChannel: "WHATSAPP" | "SMS") => {
    setErrorMsg("");
    setIsLoading(true);
    try {
      const otpRes = await v2Api.sendOtp({ phone: cleanPhone, channel: targetChannel });
      if (otpRes?.success === false) {
        setOtpSendFailedChannel(targetChannel);
        setErrorMsg(
          otpRes?.message ||
            "We could not send the code right now. Try again, use password login, or contact support."
        );
        return false;
      }
      setOtpSendFailedChannel(null);
      setDeliveryChannel(targetChannel);
      setStep("OTP");
      return true;
    } catch (err: any) {
      setOtpSendFailedChannel(targetChannel);
      setErrorMsg(err?.message || "Failed to send verification code. Please try again.");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number");
      return;
    }
    if (!password) {
      setErrorMsg("Please enter your password");
      return;
    }

    setIsLoading(true);
    try {
      const response = await v2Api.passwordLogin({ phone: cleanPhone, password });
      if (response?.mustChangePassword) {
        setMustChangeToken(response.token || response.accessToken || null);
        setPassword("");
        setStep("CHANGE_PASSWORD");
        return;
      }
      completeAuth(response);
    } catch (err: any) {
      if (err?.status === 401 && err?.code !== "TEMP_PASSWORD_EXPIRED") {
        setErrorMsg(
          "Wrong phone number or password. You can also log in with the code, or ask your coordinator for a password."
        );
      } else {
        setErrorMsg(
          err?.message ||
            "Wrong phone number or password. You can also log in with the code, or ask your coordinator for a password."
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number");
      return;
    }

    setIsLoading(true);
    try {
      const checkRes = await v2Api.checkUser({ phone: cleanPhone });

      if (isRoadshowMode) {
        if (checkRes.exists && checkRes.user) {
          const response = await v2Api.login({ phone: cleanPhone });
          completeAuth(response);
        } else {
          setStep("PROFILE_SETUP");
        }
        return;
      }

      if (!checkRes.exists || !checkRes.user) {
        setStep("PROFILE_SETUP");
        return;
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Unable to verify mobile number. Please try again.");
      return;
    } finally {
      setIsLoading(false);
    }

    await requestOtp(cleanPhone, "WHATSAPP");
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number");
      setStep("PHONE");
      return;
    }
    if (!name.trim()) {
      setErrorMsg("Please enter your full name");
      return;
    }

    const effectiveCollege =
      selectedCollege === "other" || selectedCollege === "Other University / College"
        ? customCollege.trim()
        : selectedCollege.trim();
    if (!effectiveCollege) {
      setErrorMsg("Please select or enter your college / university");
      return;
    }

    const effectiveBranch =
      selectedBranch === "other" || selectedBranch === "Other / Multidisciplinary"
        ? customBranch.trim()
        : selectedBranch.trim();
    if (!effectiveBranch) {
      setErrorMsg("Please select or enter your branch / field of study");
      return;
    }

    if (isRoadshowMode) {
      setIsLoading(true);
      try {
        const response = await v2Api.login({
          phone: cleanPhone,
          name: name.trim(),
          collegeName: effectiveCollege,
          collegeId: selectedCollegeObj?.id || undefined,
          branch: effectiveBranch,
        });
        completeAuth(response);
      } catch (err: any) {
        setErrorMsg(err?.message || "Failed to complete registration. Please try again.");
      } finally {
        setIsLoading(false);
      }
      return;
    }

    await requestOtp(cleanPhone, "WHATSAPP");
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanOtp = otp.trim();
    if (!cleanOtp) {
      setErrorMsg("Please enter the verification code");
      return;
    }

    const cleanPhone = phone.replace(/\D/g, "");
    const effectiveCollege =
      selectedCollege === "other" || selectedCollege === "Other University / College"
        ? customCollege.trim()
        : selectedCollege.trim();
    const effectiveBranch =
      selectedBranch === "other" || selectedBranch === "Other / Multidisciplinary"
        ? customBranch.trim()
        : selectedBranch.trim();

    setIsLoading(true);
    try {
      const response = await v2Api.verifyOtp({
        phone: cleanPhone,
        otp: cleanOtp,
        name: name ? name.trim() : undefined,
        collegeName: effectiveCollege || undefined,
        collegeId: selectedCollegeObj?.id || undefined,
        branch: effectiveBranch || undefined,
      });
      completeAuth(response);
    } catch (err: any) {
      setErrorMsg(
        err?.message || "Invalid or expired verification code. Please check and try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-md w-full min-w-0 mx-auto overflow-hidden shadow-xl border border-slate-200/80 rounded-3xl bg-white">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 mb-3 shadow-inner">
          {step === "PROFILE_SETUP" ? (
            <GraduationCap className="w-6 h-6" />
          ) : (
            <Phone className="w-6 h-6" />
          )}
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          {step === "PROFILE_SETUP" ? "Complete Registration" : "Login / Register"}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {step === "PROFILE_SETUP"
            ? "Enter your details to create your Unisole LMS account"
            : "Enter your 10-digit mobile number to access your portal"}
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 space-y-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          {otpSendFailedChannel && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => void requestOtp(phone.replace(/\D/g, ""), "WHATSAPP")}
                disabled={isLoading}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold transition-colors disabled:opacity-50"
              >
                Try again
              </button>
              {passwordLoginEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("PASSWORD");
                    setStep("PHONE");
                    setErrorMsg("");
                    setOtpSendFailedChannel(null);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-indigo-300 bg-white text-indigo-700 hover:bg-indigo-50 text-[11px] font-bold transition-colors"
                >
                  Login with Password
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {step === "PHONE" && passwordLoginEnabled && (
        <div
          className="grid grid-cols-2 gap-1.5 p-1 mb-4 rounded-xl bg-slate-100 border border-slate-200/70"
          role="tablist"
          aria-label="Login method"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authMode === "OTP"}
            onClick={() => {
              setAuthMode("OTP");
              setErrorMsg("");
            }}
            className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-bold transition-all ${
              authMode === "OTP"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Code (WhatsApp / SMS)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authMode === "PASSWORD"}
            onClick={() => {
              setAuthMode("PASSWORD");
              setErrorMsg("");
              setOtpSendFailedChannel(null);
            }}
            className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-bold transition-all ${
              authMode === "PASSWORD"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Password
          </button>
        </div>
      )}

      {step === "PHONE" && authMode === "PASSWORD" && passwordLoginEnabled && (
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label htmlFor="student-login-phone-pw" className="block text-xs font-bold text-slate-700 mb-1.5">
              Mobile Number <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 flex items-center gap-1 border-r border-slate-200 pr-2 font-mono">
                +91
              </div>
              <input
                id="student-login-phone-pw"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                maxLength={10}
                required
                className="w-full pl-16 pr-4 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono font-bold"
              />
            </div>
          </div>

          <div>
            <label htmlFor="student-login-password" className="block text-xs font-bold text-slate-700 mb-1.5">
              Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                id="student-login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3.5 pr-11 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5">
              No password set? Ask your admin to set one, or use the OTP code.
            </p>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-colors disabled:opacity-60"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Sign in with Password</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {step === "PHONE" && (authMode === "OTP" || !passwordLoginEnabled) && (
        <form onSubmit={handlePhoneSubmit} className="space-y-4">
          <div>
            <label htmlFor="student-login-phone-otp" className="block text-xs font-bold text-slate-700 mb-1.5">
              Mobile Number <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 flex items-center gap-1 border-r border-slate-200 pr-2 font-mono">
                +91
              </div>
              <input
                id="student-login-phone-otp"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                maxLength={10}
                required
                autoFocus
                className="w-full pl-16 pr-4 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono font-bold"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              New or existing learner — enter mobile number to start instantly.
            </p>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-colors disabled:opacity-60"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>{isRoadshowMode ? "Continue to Start" : "Get OTP Code"}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-slate-500 pt-1">
            {isRoadshowMode
              ? "Direct instant authentication enabled."
              : "A 4-digit verification code will be sent."}
          </p>
        </form>
      )}

      {step === "OTP" && (
        <form onSubmit={handleOtpSubmit} className="space-y-4">
          <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-indigo-900 font-medium">
              <Phone className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>
                Mobile: <strong>+91 {phone}</strong>
              </span>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700">
                {deliveryChannel === "WHATSAPP" ? "WhatsApp" : "SMS"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep("PHONE");
                resetRegistrationFields();
              }}
              className="px-2 text-[11px] text-indigo-600 hover:underline font-semibold"
            >
              Change
            </button>
          </div>

          <div>
            <label htmlFor="student-otp-code" className="block text-xs font-bold text-slate-700 mb-1.5">
              Verification Code <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="student-otp-code"
                name="otp"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                placeholder="Enter code (e.g. 1234)"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                maxLength={6}
                required
                autoFocus
                className="w-full pl-10 pr-4 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono font-bold tracking-widest text-center"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Enter the verification code sent to your {deliveryChannel === "WHATSAPP" ? "WhatsApp" : "SMS"}.
            </p>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-colors disabled:opacity-60"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Verify &amp; Continue</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="flex items-center justify-center pt-1 text-xs">
            <button
              type="button"
              onClick={() => void requestOtp(phone.replace(/\D/g, ""), "WHATSAPP")}
              disabled={isLoading}
              className="px-3 py-1.5 text-slate-500 hover:text-indigo-600 flex items-center gap-1 font-medium transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Resend Code</span>
            </button>
          </div>
        </form>
      )}

      {step === "PROFILE_SETUP" && (
        <form onSubmit={handleProfileSubmit} className="space-y-3.5">
          <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-indigo-900 font-medium">
              <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>
                Learner Mobile: <strong>+91 {phone}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep("PHONE");
                resetRegistrationFields();
              }}
              className="px-2 text-[11px] text-indigo-600 hover:underline font-semibold"
            >
              Change
            </button>
          </div>

          <div>
            <label htmlFor="student-reg-name" className="block text-xs font-bold text-slate-700 mb-1">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="student-reg-name"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                autoFocus
                placeholder="e.g. Alex Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="space-y-1 min-w-0">
            <label htmlFor="student-reg-college" className="block text-xs font-bold text-slate-700">
              College / University <span className="text-rose-500">*</span>
            </label>
            <div className="relative min-w-0 max-w-full">
              <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="student-reg-college"
                name="college"
                value={selectedCollege}
                onChange={(e) => {
                  setSelectedCollege(e.target.value);
                  setSelectedBranch("");
                  setCustomBranch("");
                  setServerBranches([]);
                }}
                required
                className="w-full max-w-full min-w-0 truncate pl-10 pr-9 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 appearance-none"
              >
                <option value="">-- Select Your College / University --</option>
                {collegeOptions.map((c: any) => {
                  const hasDistinctShort =
                    c.shortName &&
                    String(c.shortName).trim().toLowerCase() !== String(c.name).trim().toLowerCase();
                  return (
                    <option key={c.id || c.slug || c.name} value={c.name}>
                      {c.name}
                      {hasDistinctShort ? ` (${c.shortName})` : ""}
                    </option>
                  );
                })}
                <option value="other">Other University / College (Specify below)</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {isCustomCollege && (
              <input
                id="student-reg-custom-college"
                name="customCollege"
                type="text"
                required
                placeholder="Enter your college name"
                value={customCollege}
                onChange={(e) => setCustomCollege(e.target.value)}
                className="mt-2 w-full px-3.5 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            )}
          </div>

          <div className="space-y-1 min-w-0">
            <label htmlFor="student-reg-branch" className="block text-xs font-bold text-slate-700">
              Branch / Specialization <span className="text-rose-500">*</span>
            </label>
            <div className="relative min-w-0 max-w-full">
              <BookOpen className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="student-reg-branch"
                name="branch"
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                disabled={!selectedCollege || branchesLoading}
                required
                className="w-full max-w-full min-w-0 truncate pl-10 pr-9 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 appearance-none disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <option value="">
                  {!selectedCollege
                    ? "-- Select College First --"
                    : branchesLoading
                    ? "Loading branches..."
                    : "-- Select Your Academic Branch --"}
                </option>
                {branchOptions.map((b: any) => {
                  const hasDistinctCode =
                    b.code &&
                    String(b.code).trim().toLowerCase() !== String(b.name).trim().toLowerCase();
                  return (
                    <option key={b.id || b.code || b.name} value={b.name}>
                      {b.name}
                      {hasDistinctCode ? ` (${b.code})` : ""}
                    </option>
                  );
                })}
                {selectedCollege && !branchesLoading && (
                  <option value="other">Other / Multidisciplinary (Specify below)</option>
                )}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {(selectedBranch === "other" || selectedBranch === "Other / Multidisciplinary") && (
              <input
                id="student-reg-custom-branch"
                name="customBranch"
                type="text"
                required
                placeholder="e.g. Chemical, Biotechnology, etc."
                value={customBranch}
                onChange={(e) => setCustomBranch(e.target.value)}
                className="mt-2 w-full px-3.5 py-2.5 min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition-colors disabled:opacity-60"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>{isRoadshowMode ? "Start Learning Now" : "Continue to Verification"}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {step === "CHANGE_PASSWORD" && (
        <ChangePasswordForm
          requireCurrentPassword={false}
          isLoading={isLoading}
          title="Change Temporary Password"
          subtitle="For your security, please set a personal password before continuing."
          onSubmit={async ({ newPassword }) => {
            setIsLoading(true);
            try {
              const res = await v2Api.changePassword({ newPassword }, mustChangeToken || undefined);
              setMustChangeToken(null);
              completeAuth(res);
            } finally {
              setIsLoading(false);
            }
          }}
        />
      )}
    </div>
  );
};
