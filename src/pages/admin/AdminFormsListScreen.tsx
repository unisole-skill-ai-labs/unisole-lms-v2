import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Check,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader, StatCard, StatusBadge } from "@/components/ui/Primitives";
import { FORM_TEMPLATES } from "@/data/formTemplates";
import { useLmsStore } from "@/data/mockDb";
import { formsApi } from "@/lib/formsApi";
import { THEME_STYLES } from "@/lib/formLogic";
import {
  DEFAULT_FORM_SETTINGS,
  type FormDefinition,
  type FormStatus,
  type FormTemplate,
} from "@/types/forms";

export const AdminFormsListScreen: React.FC = () => {
  const { isMockMode } = useLmsStore();
  const navigate = useNavigate();

  const [forms, setForms] = useState<FormDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | FormStatus>("all");
  const [showTemplates, setShowTemplates] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadForms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await formsApi.listForms(isMockMode);
      setForms(list);
    } catch (err: any) {
      setError(err?.message || "Failed to load forms.");
    } finally {
      setLoading(false);
    }
  }, [isMockMode]);

  useEffect(() => {
    void loadForms();
  }, [loadForms]);

  const handleCreateFromTemplate = async (tpl: FormTemplate) => {
    setCreating(true);
    setError(null);
    try {
      const created = await formsApi.createForm(
        {
          title: tpl.title,
          description: tpl.formDescription,
          status: "draft",
          schema: {
            version: 2,
            questions: JSON.parse(JSON.stringify(tpl.questions)),
            settings: {
              ...DEFAULT_FORM_SETTINGS,
              ...tpl.settings,
            },
          },
        },
        isMockMode
      );
      setShowTemplates(false);
      navigate(`/admin/forms/${created.slug}`);
    } catch (err: any) {
      setError(err?.message || "Failed to create form.");
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async (form: FormDefinition) => {
    try {
      const created = await formsApi.createForm(
        {
          title: `${form.title} (Copy)`,
          description: form.description,
          status: "draft",
          schema: JSON.parse(JSON.stringify(form.schema)),
        },
        isMockMode
      );
      setForms((prev) => [created, ...prev]);
    } catch (err: any) {
      setError(err?.message || "Failed to duplicate form.");
    }
  };

  const handleToggleStatus = async (form: FormDefinition) => {
    const nextStatus: FormStatus = form.status === "published" ? "closed" : "published";
    try {
      const updated = await formsApi.updateForm(
        form.slug,
        { status: nextStatus, isActive: nextStatus === "published" },
        isMockMode
      );
      setForms((prev) => prev.map((f) => (f.slug === form.slug ? updated : f)));
    } catch (err: any) {
      setError(err?.message || "Failed to update status.");
    }
  };

  const handleDelete = async (form: FormDefinition) => {
    if (!window.confirm(`Delete "${form.title}" and all its responses?`)) return;
    try {
      await formsApi.deleteForm(form.slug, isMockMode);
      setForms((prev) => prev.filter((f) => f.slug !== form.slug));
    } catch (err: any) {
      setError(err?.message || "Failed to delete form.");
    }
  };

  const copyLink = (slug: string) => {
    const url = `${window.location.origin}/f/${slug}`;
    void navigator.clipboard?.writeText(url);
    setCopiedSlug(slug);
    window.setTimeout(() => setCopiedSlug(null), 1800);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return forms.filter((f) => {
      if (statusFilter !== "all" && f.status !== statusFilter) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.slug.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q)
      );
    });
  }, [forms, search, statusFilter]);

  const totalResponses = useMemo(
    () => forms.reduce((acc, f) => acc + (f.responseCount || 0), 0),
    [forms]
  );
  const liveForms = useMemo(
    () => forms.filter((f) => f.status === "published").length,
    [forms]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Forms"
        actions={
          <button
            type="button"
            onClick={() => setShowTemplates(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Form
          </button>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Forms"
          value={forms.length}
          hint={`${forms.filter((f) => f.status === "draft").length} drafts`}
          icon={<FileText className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Live Forms"
          value={liveForms}
          hint="Currently accepting responses"
          icon={<Sparkles className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Total Responses"
          value={totalResponses}
          hint="Viewable in live Sheets grid"
          icon={<FileSpreadsheet className="h-5 w-5" />}
          accent="violet"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search forms by title or slug..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {(["all", "published", "draft", "closed"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                statusFilter === s
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Forms Grid */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading forms...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700">No forms found</p>
          <p className="text-xs text-slate-500">
            Create a form from scratch or pick a ready-made template.
          </p>
          <button
            type="button"
            onClick={() => setShowTemplates(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Create First Form
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((form) => {
            const theme = THEME_STYLES[form.schema.settings.theme] || THEME_STYLES.indigo;
            return (
              <div
                key={form.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                <div className={`h-1.5 bg-gradient-to-r ${theme.headerBar}`} />
                <div className="flex flex-1 flex-col p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/admin/forms/${form.slug}`}
                      className="text-sm font-semibold text-slate-900 hover:text-indigo-600 line-clamp-2"
                    >
                      {form.title}
                    </Link>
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
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2 flex-1">
                    {form.description || `/${form.slug}`}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span className="font-mono font-semibold text-slate-700">
                      {form.responseCount} response{form.responseCount === 1 ? "" : "s"}
                    </span>
                    <span>{form.schema.questions.length} blocks</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 gap-2">
                  <div className="flex items-center gap-1.5">
                    <Link
                      to={`/admin/forms/${form.slug}`}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </Link>
                    <Link
                      to={`/admin/forms/${form.slug}?tab=responses`}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      Sheet
                    </Link>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => copyLink(form.slug)}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                      title="Copy public form link"
                    >
                      {copiedSlug === form.slug ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <a
                      href={`/f/${form.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                      title="Open public form"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(form)}
                      className="rounded-md px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-white"
                      title={form.status === "published" ? "Close form" : "Publish form"}
                    >
                      {form.status === "published" ? "Close" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(form)}
                      className="rounded-md px-1.5 py-1 text-[10px] font-semibold text-slate-500 hover:bg-white"
                      title="Duplicate form"
                    >
                      Dup
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(form)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete form"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Template Picker Modal */}
      {showTemplates && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Create a New Form</h2>
                <p className="text-xs text-slate-500">Pick a template or start blank</p>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplates(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2">
              {FORM_TEMPLATES.map((tpl) => {
                const t = THEME_STYLES[tpl.accent];
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    disabled={creating}
                    onClick={() => handleCreateFromTemplate(tpl)}
                    className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition-all hover:border-indigo-400 hover:shadow-md disabled:opacity-50"
                  >
                    <div className={`h-2 bg-gradient-to-r ${t.headerBar}`} />
                    <div className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">{tpl.name}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {tpl.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{tpl.description}</p>
                      <p className="pt-1 text-[10px] font-mono text-slate-400">
                        {tpl.questions.length} blocks included
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
