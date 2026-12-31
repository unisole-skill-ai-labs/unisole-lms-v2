import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { BackLink, PageHeader } from "@/components/ui/Primitives";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { useLmsStore } from "@/data/mockDb";
import { homePathForPersona } from "@/lib/v2Mappers";
import { setStoredRefreshToken, setStoredToken, v2Api } from "@/lib/v2Api";

export const ChangePasswordScreen: React.FC = () => {
  const { authUser, persona, isMockMode, handleLoginSuccess } = useLmsStore();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const backTo = homePathForPersona(persona);

  const handleSubmit = async (values: { currentPassword?: string; newPassword: string }) => {
    setSaving(true);
    try {
      if (!isMockMode) {
        const res = await v2Api.changePassword({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        });
        const nextToken = res.token || res.accessToken;
        if (nextToken) {
          setStoredToken(nextToken);
          if (res.refreshToken) setStoredRefreshToken(res.refreshToken);
          handleLoginSuccess(
            res.user || authUser!,
            nextToken,
            res.refreshToken,
            persona === "student" ? "student" : "staff"
          );
        }
      }
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-md space-y-6">
      <BackLink to={backTo} label="Back to Dashboard" />
      <PageHeader
        title="Change Password"
        subtitle={
          authUser?.email || authUser?.phone || authUser?.name
            ? `Update password for ${authUser.email || authUser.phone || authUser.name}.`
            : "Update your account password."
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {saved ? (
          <div className="space-y-3 text-center py-4">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <p className="text-sm font-semibold text-slate-900">Password updated successfully</p>
            <p className="text-xs text-slate-500">
              Use your new password the next time you sign in.
            </p>
            <button
              type="button"
              onClick={() => setSaved(false)}
              className="mt-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Change Again
            </button>
          </div>
        ) : (
          <ChangePasswordForm
            requireCurrentPassword
            isLoading={saving}
            title="Update your password"
            subtitle="Enter your current password and choose a new secure password."
            onSubmit={handleSubmit}
          />
        )}
      </div>
    </div>
  );
};
