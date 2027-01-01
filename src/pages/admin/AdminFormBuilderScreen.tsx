import React, { useCallback, useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  Eye,
  FileSpreadsheet,
  Loader2,
  Redo2,
  Save,
  Settings,
  Share2,
  Undo2,
  Wrench,
  X,
} from "lucide-react";
import { BackLink, StatusBadge } from "@/components/ui/Primitives";
import { FormBuilderCanvas } from "@/components/forms/FormBuilderCanvas";
import { FormRenderer } from "@/components/forms/FormRenderer";
import { FormResponsesView } from "@/components/forms/FormResponsesView";
import { FormSettingsPanel } from "@/components/forms/FormSettingsPanel";
import { FormShareModal } from "@/components/forms/FormShareModal";
import { useLmsStore } from "@/data/mockDb";
import { formsApi } from "@/lib/formsApi";
import type {
  FormDefinition,
  FormField,
  FormResponseItem,
  FormReviewStatus,
  FormSettings,
  FormStatus,
} from "@/types/forms";

type BuilderTab = "questions" | "responses" | "settings";

export const AdminFormBuilderScreen: React.FC = () => {
  const { slug = "" } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isMockMode } = useLmsStore();

  const initialTab = (searchParams.get("tab") as BuilderTab) || "questions";
  const [tab, setTab] = useState<BuilderTab>(
    ["questions", "responses", "settings"].includes(initialTab) ? initialTab : "questions"
  );

  const [form, setForm] = useState<FormDefinition | null>(null);
  const [undoStack, setUndoStack] = useState<FormDefinition[]>([]);
  const [redoStack, setRedoStack] = useState<FormDefinition[]>([]);
  const [dirty, setDirty] = useState(false);

  const [responses, setResponses] = useState<FormResponseItem[]>([]);
  const [responsesLoading, setResponsesLoading] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showShare, setShowShare] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  };

  const loadForm = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const f = await formsApi.getForm(slug, isMockMode);
      setForm(f);
      setUndoStack([]);
      setRedoStack([]);
      setDirty(false);
    } catch (err: any) {
      setError(err?.message || "Failed to load form.");
    } finally {
      setLoading(false);
    }
  }, [slug, isMockMode]);

  const loadResponses = useCallback(
    async (silent = false) => {
      if (!slug) return;
      if (!silent) setResponsesLoading(true);
      try {
        const res = await formsApi.listResponses(slug, { limit: 500 }, isMockMode);
        setResponses(res.responses || []);
        setLastSyncedAt(new Date());
      } catch {
        // non-fatal on background poll
      } finally {
        if (!silent) setResponsesLoading(false);
      }
    },
    [slug, isMockMode]
  );

  useEffect(() => {
    void loadForm();
    void loadResponses();
  }, [loadForm, loadResponses]);

  // Auto-refresh responses silently every 30s while on the Sheet tab
  useEffect(() => {
    if (tab !== "responses" || isMockMode) return;
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadResponses(true);
    }, 30 * 1000);
    return () => window.clearInterval(t);
  }, [tab, isMockMode, loadResponses]);

  const mutateForm = (updater: (prev: FormDefinition) => FormDefinition) => {
    setForm((prev) => {
      if (!prev) return prev;
      setUndoStack((s) => [...s.slice(-24), prev]);
      setRedoStack([]);
      setDirty(true);
      return updater(prev);
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || !form) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s, form]);
    setForm(previous);
    setDirty(true);
  };

  const handleRedo = () => {
    if (redoStack.length === 0 || !form) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s, form]);
    setForm(next);
    setDirty(true);
  };

  const handleSave = useCallback(async () => {
    if (!form) return;
    setSaving(true);
    try {
      const updated = await formsApi.updateForm(
        form.slug,
        {
          title: form.title,
          description: form.description,
          status: form.status,
          isActive: form.status === "published",
          schema: form.schema,
        },
        isMockMode
      );
      setForm(updated);
      setDirty(false);
      showToast("Form saved.");
    } catch (err: any) {
      showToast(err?.message || "Failed to save form.");
    } finally {
      setSaving(false);
    }
  }, [form, isMockMode]);

  // Ctrl/Cmd + S shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty) void handleSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, handleSave]);

  const handleTabChange = (next: BuilderTab) => {
    setTab(next);
    const p = new URLSearchParams(searchParams);
    p.set("tab", next);
    setSearchParams(p, { replace: true });
    if (next === "responses") void loadResponses(true);
  };

  const handleUpdateResponse = async (
    responseId: string,
    patch: {
      answers?: Record<string, any>;
      reviewStatus?: FormReviewStatus;
      reviewNote?: string;
    }
  ) => {
    try {
      const updated = await formsApi.updateResponse(slug, responseId, patch, isMockMode);
      setResponses((prev) => prev.map((r) => (r.id === responseId ? updated : r)));
      showToast("Updated cell.");
    } catch (err: any) {
      showToast(err?.message || "Failed to update response.");
    }
  };

  const handleDeleteResponses = async (responseIds: string[]) => {
    if (!window.confirm(`Delete ${responseIds.length} selected response(s)?`)) return;
    try {
      await formsApi.deleteResponses(slug, responseIds, isMockMode);
      const idSet = new Set(responseIds);
      setResponses((prev) => prev.filter((r) => !idSet.has(r.id)));
      showToast(`Deleted ${responseIds.length} response(s).`);
    } catch (err: any) {
      showToast(err?.message || "Failed to delete responses.");
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-slate-500">Loading form workspace...</div>
    );
  }

  if (error || !form) {
    return (
      <div className="space-y-4">
        <BackLink to="/admin/forms" label="Back to Forms" />
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error || "Form not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <BackLink to="/admin/forms" label="All Forms" />
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="truncate text-xl font-bold text-slate-900">{form.title}</h1>
            <StatusBadge
              label={form.status}
              tone={
                form.status === "published"
                  ? "success"
                  : form.status === "draft"
                  ? "warning"
                  : "neutral"
              }
            />
            {dirty && (
              <span className="text-[11px] font-medium text-amber-600">Unsaved changes</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
            title="Undo"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
            title="Redo"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => setShowShare(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save
          </button>
        </div>
      </div>

      {/* Main Workspace Tabs */}
      <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm w-fit">
        {[
          { id: "questions" as const, label: "Questions", icon: Wrench },
          {
            id: "responses" as const,
            label: `Responses (${responses.length})`,
            icon: FileSpreadsheet,
          },
          { id: "settings" as const, label: "Settings", icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleTabChange(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                tab === t.id
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      {tab === "questions" && (
        <FormBuilderCanvas
          title={form.title}
          description={form.description}
          questions={form.schema.questions}
          settings={form.schema.settings}
          onChangeMeta={(patch) => mutateForm((f) => ({ ...f, ...patch }))}
          onChangeQuestions={(next: FormField[]) =>
            mutateForm((f) => ({
              ...f,
              schema: { ...f.schema, questions: next },
            }))
          }
        />
      )}

      {tab === "responses" && (
        <FormResponsesView
          form={form}
          responses={responses}
          loading={responsesLoading}
          lastSyncedAt={lastSyncedAt}
          onUpdateResponse={handleUpdateResponse}
          onDeleteResponses={handleDeleteResponses}
        />
      )}

      {tab === "settings" && (
        <FormSettingsPanel
          status={form.status}
          settings={form.schema.settings}
          onChangeStatus={(status: FormStatus) =>
            mutateForm((f) => ({ ...f, status, isActive: status === "published" }))
          }
          onChangeSettings={(patch: Partial<FormSettings>) =>
            mutateForm((f) => ({
              ...f,
              schema: {
                ...f.schema,
                settings: { ...f.schema.settings, ...patch },
              },
            }))
          }
        />
      )}

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-100/95 p-4 sm:p-8">
          <div className="mx-auto max-w-2xl mb-4 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Interactive Preview
            </span>
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              Close Preview
            </button>
          </div>
          <FormRenderer form={form} previewMode />
        </div>
      )}

      {/* Share & Prefill Modal */}
      {showShare && <FormShareModal form={form} onClose={() => setShowShare(false)} />}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
};
