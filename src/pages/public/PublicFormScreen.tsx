import React, { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import { FormRenderer } from "@/components/forms/FormRenderer";
import { useLmsStore } from "@/data/mockDb";
import { formsApi } from "@/lib/formsApi";
import type { FormDefinition } from "@/types/forms";

export const PublicFormScreen: React.FC = () => {
  const { slug = "" } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const { isMockMode } = useLmsStore();

  const [form, setForm] = useState<FormDefinition | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { prefill, utm } = useMemo(() => {
    const pre: Record<string, string> = {};
    const track: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      if (key.startsWith("utm_") || key === "src" || key === "ref") {
        track[key] = value;
      } else {
        pre[key] = value;
      }
    });
    return { prefill: pre, utm: track };
  }, [searchParams]);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    formsApi
      .getPublicForm(slug, isMockMode)
      .then((f) => setForm(f))
      .catch((err: any) => setError(err?.message || "Form not found."))
      .finally(() => setLoading(false));
  }, [slug, isMockMode]);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:py-12">
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading form...
        </div>
      ) : error || !form ? (
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-500">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">Form Unavailable</h1>
          <p className="text-sm text-slate-500">
            {error || "This form link may be invalid or no longer active."}
          </p>
        </div>
      ) : (
        <>
          <FormRenderer
            form={form}
            initialPrefill={prefill}
            utmParams={utm}
            onSubmit={async (payload) => {
              return formsApi.submitPublicForm(slug, payload, isMockMode);
            }}
          />
          <p className="mt-8 text-center text-[11px] text-slate-400">
            Powered by Unisole Forms
          </p>
        </>
      )}
    </div>
  );
};
