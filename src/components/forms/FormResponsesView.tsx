import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDownUp,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns,
  Download,
  FileJson,
  Search,
  Star,
  Table2,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  downloadResponsesCsv,
  downloadResponsesJson,
  formatAnswerDisplay,
} from "@/lib/formLogic";
import type {
  FormDefinition,
  FormResponseItem,
  FormReviewStatus,
} from "@/types/forms";

interface FormResponsesViewProps {
  form: FormDefinition;
  responses: FormResponseItem[];
  loading: boolean;
  lastSyncedAt: Date | null;
  onUpdateResponse: (
    responseId: string,
    patch: {
      answers?: Record<string, any>;
      reviewStatus?: FormReviewStatus;
      reviewNote?: string;
    }
  ) => Promise<void>;
  onDeleteResponses: (responseIds: string[]) => Promise<void>;
}

const REVIEW_BADGE: Record<FormReviewStatus, { label: string; cls: string }> = {
  new: { label: "New", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  reviewed: { label: "Reviewed", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  shortlisted: { label: "Shortlisted", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  flagged: { label: "Flagged", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};

export const FormResponsesView: React.FC<FormResponsesViewProps> = ({
  form,
  responses,
  loading,
  lastSyncedAt,
  onUpdateResponse,
  onDeleteResponses,
}) => {
  const [subView, setSubView] = useState<"sheet" | "summary" | "individual">("sheet");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | FormReviewStatus>("all");
  const [sortKey, setSortKey] = useState<string>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [compact, setCompact] = useState(true);
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const [showColMenu, setShowColMenu] = useState(false);

  // Selection & inline editing
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingCell, setEditingCell] = useState<{ rowId: string; fieldId: string } | null>(null);
  const [editValue, setEditValue] = useState("");
  const [inspectorId, setInspectorId] = useState<string | null>(null);
  const [individualIdx, setIndividualIdx] = useState(0);

  const dataFields = useMemo(
    () => form.schema.questions.filter((q) => q.type !== "section"),
    [form.schema.questions]
  );

  const visibleFields = useMemo(
    () => dataFields.filter((f) => !hiddenCols.has(f.id)),
    [dataFields, hiddenCols]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = responses.filter((r) => {
      if (statusFilter !== "all" && (r.metadata?.reviewStatus || "new") !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(r.name || "").toLowerCase().includes(q) ||
        String(r.phone || "").toLowerCase().includes(q) ||
        String(r.email || "").toLowerCase().includes(q) ||
        JSON.stringify(r.answers || {}).toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const av =
        sortKey === "createdAt"
          ? new Date(a.createdAt).getTime()
          : sortKey === "status"
          ? a.metadata?.reviewStatus || "new"
          : sortKey === "score"
          ? Number(a.metadata?.score ?? -1)
          : formatAnswerDisplay(a.answers?.[sortKey]);
      const bv =
        sortKey === "createdAt"
          ? new Date(b.createdAt).getTime()
          : sortKey === "status"
          ? b.metadata?.reviewStatus || "new"
          : sortKey === "score"
          ? Number(b.metadata?.score ?? -1)
          : formatAnswerDisplay(b.answers?.[sortKey]);
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [responses, search, statusFilter, sortKey, sortDir]);

  const inspectorRow = useMemo(
    () => responses.find((r) => r.id === inspectorId) || null,
    [responses, inspectorId]
  );

  const individualRow = filtered[Math.min(individualIdx, Math.max(0, filtered.length - 1))] || null;

  useEffect(() => {
    if (individualIdx >= filtered.length && filtered.length > 0) {
      setIndividualIdx(filtered.length - 1);
    }
  }, [filtered.length, individualIdx]);

  const toggleSort = (key: string) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const commitCellEdit = async () => {
    if (!editingCell) return;
    const { rowId, fieldId } = editingCell;
    setEditingCell(null);
    await onUpdateResponse(rowId, { answers: { [fieldId]: editValue } });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map((r) => r.id)));
  };

  const avgDurationSec = useMemo(() => {
    const valid = responses
      .map((r) => r.metadata?.durationMs)
      .filter((d): d is number => typeof d === "number" && d > 0);
    if (valid.length === 0) return null;
    return Math.round(valid.reduce((a, b) => a + b, 0) / valid.length / 1000);
  }, [responses]);

  const todayCount = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return responses.filter((r) => String(r.createdAt).slice(0, 10) === today).length;
  }, [responses]);

  const avgQuizPct = useMemo(() => {
    const scored = responses.filter(
      (r) => typeof r.metadata?.maxScore === "number" && (r.metadata?.maxScore || 0) > 0
    );
    if (scored.length === 0) return null;
    const sum = scored.reduce(
      (acc, r) => acc + ((r.metadata?.score || 0) / (r.metadata?.maxScore || 1)) * 100,
      0
    );
    return Math.round(sum / scored.length);
  }, [responses]);

  return (
    <div className="space-y-4">
      {/* Top KPI + Sub-view Switcher */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-[11px] font-medium text-slate-500">Total Responses</p>
          <p className="mt-0.5 font-mono text-xl font-bold text-slate-900">{responses.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-[11px] font-medium text-slate-500">Today</p>
          <p className="mt-0.5 font-mono text-xl font-bold text-emerald-600">{todayCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-[11px] font-medium text-slate-500">Avg Completion</p>
          <p className="mt-0.5 font-mono text-xl font-bold text-slate-900">
            {avgDurationSec !== null ? `${avgDurationSec}s` : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-[11px] font-medium text-slate-500">
            {form.schema.settings.quizMode ? "Avg Quiz Score" : "Shortlisted"}
          </p>
          <p className="mt-0.5 font-mono text-xl font-bold text-indigo-600">
            {form.schema.settings.quizMode
              ? avgQuizPct !== null
                ? `${avgQuizPct}%`
                : "—"
              : responses.filter((r) => r.metadata?.reviewStatus === "shortlisted").length}
          </p>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {[
              { id: "sheet", label: "Sheet", icon: Table2 },
              { id: "summary", label: "Summary", icon: BarChart3 },
              { id: "individual", label: "Individual", icon: User },
            ].map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSubView(v.id as any)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    subView === v.id
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {v.label}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search answers..."
              className="w-48 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:bg-white focus:outline-none sm:w-56"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All statuses</option>
            <option value="new">New</option>
            <option value="reviewed">Reviewed</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="flagged">Flagged</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lastSyncedAt && (
            <span className="hidden items-center gap-1 text-[11px] text-slate-400 sm:inline-flex">
              <Clock className="h-3 w-3" />
              {lastSyncedAt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}

          {subView === "sheet" && (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowColMenu((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Columns className="h-3.5 w-3.5" />
                  Columns
                </button>
                {showColMenu && (
                  <div className="absolute right-0 top-full z-30 mt-1 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl space-y-1 max-h-64 overflow-y-auto">
                    {dataFields.map((f) => {
                      const visible = !hiddenCols.has(f.id);
                      return (
                        <label
                          key={f.id}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          <input
                            type="checkbox"
                            checked={visible}
                            onChange={() => {
                              const next = new Set(hiddenCols);
                              if (visible) next.add(f.id);
                              else next.delete(f.id);
                              setHiddenCols(next);
                            }}
                            className="rounded accent-indigo-600"
                          />
                          <span className="truncate">{f.label}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setCompact((c) => !c)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {compact ? "Compact" : "Roomy"}
              </button>
            </>
          )}

          {selectedIds.size > 0 && (
            <button
              type="button"
              onClick={async () => {
                await onDeleteResponses(Array.from(selectedIds));
                setSelectedIds(new Set());
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete ({selectedIds.size})
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              downloadResponsesCsv(
                form.title,
                form.schema.questions,
                filtered,
                form.schema.settings.quizMode
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => downloadResponsesJson(form.title, filtered)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            title="Export JSON"
          >
            <FileJson className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading responses...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center space-y-1.5">
          <p className="text-sm font-semibold text-slate-700">No responses yet</p>
          <p className="text-xs text-slate-500">
            Share the form link — every new submission will appear here in real time.
          </p>
        </div>
      ) : subView === "sheet" ? (
        /* INTERACTIVE SPREADSHEET GRID */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto max-h-[62vh]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <tr className="border-b border-slate-200">
                  <th className="sticky left-0 z-20 w-12 border-r border-slate-200 bg-slate-50 px-2.5 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === filtered.length && filtered.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded accent-indigo-600"
                    />
                  </th>
                  <th
                    onClick={() => toggleSort("createdAt")}
                    className="cursor-pointer whitespace-nowrap border-r border-slate-200 px-3 py-2.5 hover:bg-slate-100"
                  >
                    <span className="inline-flex items-center gap-1">
                      Submitted <ArrowDownUp className="h-3 w-3 text-slate-400" />
                    </span>
                  </th>
                  <th
                    onClick={() => toggleSort("status")}
                    className="cursor-pointer whitespace-nowrap border-r border-slate-200 px-3 py-2.5 hover:bg-slate-100"
                  >
                    Status
                  </th>
                  {form.schema.settings.quizMode && (
                    <th
                      onClick={() => toggleSort("score")}
                      className="cursor-pointer whitespace-nowrap border-r border-slate-200 px-3 py-2.5 hover:bg-slate-100"
                    >
                      Score
                    </th>
                  )}
                  {visibleFields.map((f) => (
                    <th
                      key={f.id}
                      onClick={() => toggleSort(f.id)}
                      className="min-w-[160px] max-w-[260px] cursor-pointer truncate border-r border-slate-200 px-3 py-2.5 hover:bg-slate-100"
                      title={f.label}
                    >
                      <span className="inline-flex items-center gap-1">
                        <span className="truncate max-w-[200px]">{f.label}</span>
                        <ArrowDownUp className="h-3 w-3 shrink-0 text-slate-300" />
                      </span>
                    </th>
                  ))}
                  <th className="whitespace-nowrap px-3 py-2.5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((row, idx) => {
                  const status: FormReviewStatus = row.metadata?.reviewStatus || "new";
                  const padY = compact ? "py-1.5" : "py-3";
                  return (
                    <tr key={row.id} className="group hover:bg-indigo-50/30">
                      <td
                        className={`sticky left-0 z-10 border-r border-slate-100 bg-white group-hover:bg-indigo-50/40 px-2.5 ${padY} text-center`}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(row.id)}
                            onChange={() => {
                              const next = new Set(selectedIds);
                              if (next.has(row.id)) next.delete(row.id);
                              else next.add(row.id);
                              setSelectedIds(next);
                            }}
                            className="rounded accent-indigo-600"
                          />
                          <button
                            type="button"
                            onClick={() => setInspectorId(row.id)}
                            className="font-mono text-[10px] text-slate-400 hover:text-indigo-600"
                            title="Inspect row"
                          >
                            {idx + 1}
                          </button>
                        </div>
                      </td>
                      <td
                        onClick={() => setInspectorId(row.id)}
                        className={`cursor-pointer whitespace-nowrap border-r border-slate-100 px-3 ${padY} font-mono text-[11px] text-slate-500`}
                      >
                        {new Date(row.createdAt).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className={`border-r border-slate-100 px-2.5 ${padY}`}>
                        <select
                          value={status}
                          onChange={(e) =>
                            void onUpdateResponse(row.id, {
                              reviewStatus: e.target.value as FormReviewStatus,
                            })
                          }
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold focus:outline-none ${REVIEW_BADGE[status].cls}`}
                        >
                          <option value="new">New</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="flagged">Flagged</option>
                        </select>
                      </td>
                      {form.schema.settings.quizMode && (
                        <td className={`whitespace-nowrap border-r border-slate-100 px-3 ${padY} font-mono font-semibold text-slate-800`}>
                          {row.metadata?.maxScore
                            ? `${row.metadata.score ?? 0}/${row.metadata.maxScore}`
                            : "—"}
                        </td>
                      )}
                      {visibleFields.map((f) => {
                        const isEditing =
                          editingCell?.rowId === row.id && editingCell?.fieldId === f.id;
                        const display = formatAnswerDisplay(row.answers?.[f.id]);
                        return (
                          <td
                            key={f.id}
                            onDoubleClick={() => {
                              setEditingCell({ rowId: row.id, fieldId: f.id });
                              setEditValue(display);
                            }}
                            title="Double-click to edit cell"
                            className={`max-w-[260px] truncate border-r border-slate-100 px-3 ${padY} text-slate-700`}
                          >
                            {isEditing ? (
                              <input
                                autoFocus
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={() => void commitCellEdit()}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") void commitCellEdit();
                                  if (e.key === "Escape") setEditingCell(null);
                                }}
                                className="w-full rounded border border-indigo-400 bg-white px-2 py-0.5 text-xs focus:outline-none"
                              />
                            ) : (
                              display || <span className="text-slate-300">—</span>
                            )}
                          </td>
                        );
                      })}
                      <td className={`whitespace-nowrap px-3 ${padY} text-[11px] text-slate-400`}>
                        {row.metadata?.utm?.utm_source || row.metadata?.utm?.src || "direct"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500">
            <span>
              Showing {filtered.length} of {responses.length} rows · Double-click any cell to edit inline
            </span>
          </div>
        </div>
      ) : subView === "summary" ? (
        /* AUTO-GENERATED QUESTION CHARTS */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {dataFields.map((field) => {
            const values = filtered
              .map((r) => r.answers?.[field.id])
              .filter((v) => v !== undefined && v !== null && v !== "");

            if (["radio", "checkbox", "dropdown"].includes(field.type)) {
              const counts = new Map<string, number>();
              values.forEach((v) => {
                if (Array.isArray(v)) v.forEach((x) => counts.set(String(x), (counts.get(String(x)) || 0) + 1));
                else counts.set(String(v), (counts.get(String(v)) || 0) + 1);
              });
              const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
              const max = Math.max(1, ...entries.map((e) => e[1]));
              return (
                <div key={field.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">{field.label}</h4>
                    <p className="text-[11px] text-slate-500">{values.length} responses</p>
                  </div>
                  <div className="space-y-2">
                    {entries.length === 0 ? (
                      <p className="text-xs text-slate-400">No answers yet.</p>
                    ) : (
                      entries.map(([label, count]) => {
                        const pct = Math.round((count / Math.max(1, values.length)) * 100);
                        return (
                          <div key={label} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="truncate font-medium text-slate-700">{label}</span>
                              <span className="font-mono text-slate-500">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-indigo-500"
                                style={{ width: `${Math.round((count / max) * 100)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            }

            if (field.type === "rating" || field.type === "linear_scale") {
              const nums = values.map(Number).filter((n) => !Number.isNaN(n));
              const avg = nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : "—";
              return (
                <div key={field.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
                  <h4 className="text-sm font-semibold text-slate-900">{field.label}</h4>
                  <div className="flex items-center gap-2 pt-2">
                    <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
                    <span className="font-mono text-3xl font-bold text-slate-900">{avg}</span>
                    <span className="text-xs text-slate-500">
                      avg across {nums.length} responses
                    </span>
                  </div>
                </div>
              );
            }

            return (
              <div key={field.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2.5">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">{field.label}</h4>
                  <p className="text-[11px] text-slate-500">{values.length} responses</p>
                </div>
                <div className="max-h-40 space-y-1.5 overflow-y-auto">
                  {values.slice(0, 8).map((v, i) => (
                    <p key={i} className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
                      {formatAnswerDisplay(v)}
                    </p>
                  ))}
                  {values.length === 0 && <p className="text-xs text-slate-400">No answers yet.</p>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* INDIVIDUAL VIEWER */
        individualRow && (
          <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={individualIdx <= 0}
                  onClick={() => setIndividualIdx((i) => Math.max(0, i - 1))}
                  className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-mono text-xs font-semibold text-slate-700">
                  {individualIdx + 1} / {filtered.length}
                </span>
                <button
                  type="button"
                  disabled={individualIdx >= filtered.length - 1}
                  onClick={() => setIndividualIdx((i) => Math.min(filtered.length - 1, i + 1))}
                  className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <span className="text-xs text-slate-500">
                {new Date(individualRow.createdAt).toLocaleString("en-IN")}
              </span>
            </div>
            <div className="space-y-3">
              {dataFields.map((f) => (
                <div key={f.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                  <p className="text-[11px] font-semibold text-slate-500">{f.label}</p>
                  <p className="mt-0.5 text-sm text-slate-900">
                    {formatAnswerDisplay(individualRow.answers?.[f.id]) || "—"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {/* Row Inspector Drawer */}
      {inspectorRow && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {inspectorRow.name || "Response Details"}
                </h3>
                <p className="text-xs text-slate-500">
                  {new Date(inspectorRow.createdAt).toLocaleString("en-IN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectorId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="text-xs font-semibold text-slate-600">Review Status</span>
                <select
                  value={inspectorRow.metadata?.reviewStatus || "new"}
                  onChange={(e) =>
                    void onUpdateResponse(inspectorRow.id, {
                      reviewStatus: e.target.value as FormReviewStatus,
                    })
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold"
                >
                  <option value="new">New</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="flagged">Flagged</option>
                </select>
              </div>
              <div className="space-y-2.5">
                {dataFields.map((f) => (
                  <div key={f.id} className="rounded-xl border border-slate-100 p-3">
                    <p className="text-[11px] font-semibold text-slate-500">{f.label}</p>
                    <p className="mt-1 text-sm text-slate-900 whitespace-pre-wrap">
                      {formatAnswerDisplay(inspectorRow.answers?.[f.id]) || "—"}
                    </p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-[11px] text-slate-500 space-y-1">
                <p>Device: {inspectorRow.metadata?.device || "—"}</p>
                <p>
                  Duration:{" "}
                  {inspectorRow.metadata?.durationMs
                    ? `${Math.round(inspectorRow.metadata.durationMs / 1000)}s`
                    : "—"}
                </p>
                <p>
                  Source:{" "}
                  {inspectorRow.metadata?.utm?.utm_source ||
                    inspectorRow.metadata?.utm?.src ||
                    "direct"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
