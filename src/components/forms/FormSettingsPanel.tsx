import React from "react";
import { Award, Palette, ShieldCheck, Webhook } from "lucide-react";
import { THEME_STYLES } from "@/lib/formLogic";
import type { FormSettings, FormStatus, FormThemeAccent } from "@/types/forms";

interface FormSettingsPanelProps {
  status: FormStatus;
  settings: FormSettings;
  onChangeStatus: (status: FormStatus) => void;
  onChangeSettings: (patch: Partial<FormSettings>) => void;
}

export const FormSettingsPanel: React.FC<FormSettingsPanelProps> = ({
  status,
  settings,
  onChangeStatus,
  onChangeSettings,
}) => {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Publishing & Limits */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-slate-900">Access & Limits</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Status</label>
            <select
              value={status}
              onChange={(e) => onChangeStatus(e.target.value as FormStatus)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
            >
              <option value="draft">Draft (Hidden)</option>
              <option value="published">Published (Accepting Responses)</option>
              <option value="closed">Closed (Stopped)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Max Responses Cap
            </label>
            <input
              type="number"
              min={1}
              value={settings.responseCap ?? ""}
              onChange={(e) =>
                onChangeSettings({
                  responseCap: e.target.value ? Number(e.target.value) : null,
                })
              }
              placeholder="Unlimited"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Auto-Close Deadline
            </label>
            <input
              type="datetime-local"
              value={settings.closeAt ? settings.closeAt.slice(0, 16) : ""}
              onChange={(e) =>
                onChangeSettings({
                  closeAt: e.target.value ? new Date(e.target.value).toISOString() : null,
                })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
          {[
            {
              key: "limitOnePerContact" as const,
              title: "Limit 1 response per phone/email",
              desc: "Blocks duplicate submissions from the same contact.",
            },
            {
              key: "allowSaveResume" as const,
              title: "Auto-save partial progress",
              desc: "Respondents won't lose answers on tab refresh.",
            },
            {
              key: "showProgressBar" as const,
              title: "Show section progress bar",
              desc: "Displays progress across multi-section forms.",
            },
            {
              key: "syncToLeads" as const,
              title: "Sync contacts to CRM Leads",
              desc: "Auto-upserts phone/name into Unisole Leads.",
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3"
            >
              <div>
                <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                <p className="text-[11px] text-slate-500">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings[item.key])}
                onChange={(e) => onChangeSettings({ [item.key]: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded accent-indigo-600"
              />
            </label>
          ))}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Closed Form Message
          </label>
          <input
            type="text"
            value={settings.closedMessage}
            onChange={(e) => onChangeSettings({ closedMessage: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* Quiz Mode */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-emerald-600" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Quiz & Auto-Grading</h3>
              <p className="text-[11px] text-slate-500">
                Assign points & answer keys to questions and score automatically.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.quizMode}
            onChange={(e) => onChangeSettings({ quizMode: e.target.checked })}
            className="h-4 w-4 rounded accent-emerald-600"
          />
        </div>
        {settings.quizMode && (
          <label className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
            <input
              type="checkbox"
              checked={settings.showQuizResults}
              onChange={(e) => onChangeSettings({ showQuizResults: e.target.checked })}
              className="rounded accent-emerald-600"
            />
            Show instant score & answer explanations right after submission
          </label>
        )}
      </div>

      {/* Thank You & Theme */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-violet-600" />
          <h3 className="text-sm font-semibold text-slate-900">Theme & Confirmation Screen</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(THEME_STYLES) as FormThemeAccent[]).map((accent) => {
            const t = THEME_STYLES[accent];
            const active = settings.theme === accent;
            return (
              <button
                key={accent}
                type="button"
                onClick={() => onChangeSettings({ theme: accent })}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span className={`h-3 w-3 rounded-full ${t.swatch}`} />
                {t.name}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Thank-You Heading (supports {"{{name}}"})
            </label>
            <input
              type="text"
              value={settings.thankYouTitle}
              onChange={(e) => onChangeSettings({ thankYouTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Submit Button Label
            </label>
            <input
              type="text"
              value={settings.submitButtonLabel}
              onChange={(e) => onChangeSettings({ submitButtonLabel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Thank-You Message
          </label>
          <textarea
            rows={2}
            value={settings.thankYouMessage}
            onChange={(e) => onChangeSettings({ thankYouMessage: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Redirect URL after submit (optional)
          </label>
          <input
            type="url"
            value={settings.redirectUrl}
            onChange={(e) => onChangeSettings({ redirectUrl: e.target.value })}
            placeholder="https://unisole.org/thank-you"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* Webhook */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
        <div className="flex items-center gap-2">
          <Webhook className="h-4 w-4 text-amber-600" />
          <h3 className="text-sm font-semibold text-slate-900">Real-Time Webhook (Optional)</h3>
        </div>
        <p className="text-[11px] text-slate-500">
          Send a live JSON POST payload to Zapier, Make, n8n, or your server on every submission.
        </p>
        <input
          type="url"
          value={settings.webhookUrl}
          onChange={(e) => onChangeSettings({ webhookUrl: e.target.value })}
          placeholder="https://hooks.example.com/forms/..."
          className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs"
        />
      </div>
    </div>
  );
};
