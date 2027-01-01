import React, { useMemo, useState } from "react";
import { Check, Code2, Copy, ExternalLink, Link2, Sparkles, X } from "lucide-react";
import type { FormDefinition } from "@/types/forms";

interface FormShareModalProps {
  form: FormDefinition;
  onClose: () => void;
}

export const FormShareModal: React.FC<FormShareModalProps> = ({ form, onClose }) => {
  const [tab, setTab] = useState<"link" | "prefill" | "embed">("link");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [prefillValues, setPrefillValues] = useState<Record<string, string>>({});
  const [utmSource, setUtmSource] = useState("telegram");

  const baseUrl = useMemo(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://lms.unisole.org";
    return `${origin}/f/${form.slug}`;
  }, [form.slug]);

  const prefillUrl = useMemo(() => {
    const params = new URLSearchParams();
    Object.entries(prefillValues).forEach(([k, v]) => {
      if (v.trim()) params.set(k, v.trim());
    });
    if (utmSource.trim()) params.set("utm_source", utmSource.trim());
    const qs = params.toString();
    return qs ? `${baseUrl}?${qs}` : baseUrl;
  }, [baseUrl, prefillValues, utmSource]);

  const iframeCode = `<iframe src="${baseUrl}" width="100%" height="720" style="border:0;border-radius:16px;" title="${form.title}"></iframe>`;

  const copy = (text: string, key: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const prefillableFields = form.schema.questions.filter(
    (q) => q.type !== "section" && ["short_text", "email", "phone", "number", "dropdown", "radio"].includes(q.type)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Share & Prefill Form</h2>
            <p className="text-xs text-slate-500 truncate max-w-md">{form.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1 border-b border-slate-100 bg-slate-50/70 px-5 py-2">
          {[
            { id: "link", label: "Public Link", icon: Link2 },
            { id: "prefill", label: "Dynamic Prefill URL", icon: Sparkles },
            { id: "embed", label: "Embed", icon: Code2 },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as any)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  tab === t.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="p-5 space-y-4">
          {tab === "link" && (
            <div className="space-y-3">
              {form.status !== "published" && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                  This form is currently <strong>{form.status}</strong>. Switch status to{" "}
                  <strong>Published</strong> in Settings so respondents can submit it.
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={baseUrl}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => copy(baseUrl, "base")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {copiedKey === "base" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "base" ? "Copied" : "Copy"}
                </button>
              </div>
              <a
                href={`/f/${form.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open public form in new tab
              </a>
            </div>
          )}

          {tab === "prefill" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Pre-fill answers & track source automatically via URL query parameters.
              </p>
              <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    UTM Source (hidden tracking tag)
                  </label>
                  <input
                    value={utmSource}
                    onChange={(e) => setUtmSource(e.target.value)}
                    placeholder="telegram / whatsapp / email"
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                </div>
                {prefillableFields.map((f) => (
                  <div key={f.id}>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      {f.label} <span className="font-mono text-slate-400">({f.id})</span>
                    </label>
                    <input
                      value={prefillValues[f.id] || ""}
                      onChange={(e) =>
                        setPrefillValues((p) => ({ ...p, [f.id]: e.target.value }))
                      }
                      placeholder={`Value for ${f.label}...`}
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  readOnly
                  value={prefillUrl}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => copy(prefillUrl, "prefill")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {copiedKey === "prefill" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "prefill" ? "Copied" : "Copy URL"}
                </button>
              </div>
            </div>
          )}

          {tab === "embed" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Paste this iframe snippet into any website, landing page, or LMS lesson.
              </p>
              <textarea
                readOnly
                rows={4}
                value={iframeCode}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-700"
              />
              <button
                type="button"
                onClick={() => copy(iframeCode, "embed")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {copiedKey === "embed" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === "embed" ? "Copied snippet" : "Copy embed code"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
