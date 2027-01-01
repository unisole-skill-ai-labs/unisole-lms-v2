import React, { useState } from "react";
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckSquare,
  ChevronDown,
  Clock,
  Copy,
  GitBranch,
  Hash,
  Link2,
  ListChecks,
  Mail,
  Phone,
  Plus,
  SeparatorHorizontal,
  SlidersHorizontal,
  Star,
  Trash2,
  Type,
  Award,
  X,
} from "lucide-react";
import { THEME_STYLES, createFieldId } from "@/lib/formLogic";
import type {
  FormField,
  FormFieldType,
  FormLogicOperator,
  FormSettings,
} from "@/types/forms";

interface FormBuilderCanvasProps {
  title: string;
  description: string;
  questions: FormField[];
  settings: FormSettings;
  onChangeMeta: (patch: { title?: string; description?: string }) => void;
  onChangeQuestions: (next: FormField[]) => void;
}

const FIELD_TYPES: Array<{
  type: FormFieldType;
  label: string;
  icon: React.FC<{ className?: string }>;
  group: string;
}> = [
  { type: "short_text", label: "Short Text", icon: Type, group: "Text" },
  { type: "long_text", label: "Paragraph", icon: AlignLeft, group: "Text" },
  { type: "email", label: "Email", icon: Mail, group: "Text" },
  { type: "phone", label: "Phone", icon: Phone, group: "Text" },
  { type: "number", label: "Number", icon: Hash, group: "Text" },
  { type: "url", label: "Website URL", icon: Link2, group: "Text" },
  { type: "radio", label: "Single Choice", icon: ListChecks, group: "Choice" },
  { type: "checkbox", label: "Checkboxes", icon: CheckSquare, group: "Choice" },
  { type: "dropdown", label: "Dropdown", icon: ChevronDown, group: "Choice" },
  { type: "rating", label: "Star Rating", icon: Star, group: "Scale" },
  { type: "linear_scale", label: "Linear Scale", icon: SlidersHorizontal, group: "Scale" },
  { type: "date", label: "Date", icon: Calendar, group: "Date" },
  { type: "time", label: "Time", icon: Clock, group: "Date" },
  { type: "section", label: "Section Break", icon: SeparatorHorizontal, group: "Layout" },
];

const CHOICE_TYPES: FormFieldType[] = ["radio", "checkbox", "dropdown"];

const LOGIC_OPERATORS: Array<{ value: FormLogicOperator; label: string }> = [
  { value: "equals", label: "equals" },
  { value: "not_equals", label: "does not equal" },
  { value: "contains", label: "contains" },
  { value: "is_empty", label: "is empty" },
  { value: "is_not_empty", label: "is not empty" },
];

function createDefaultField(type: FormFieldType): FormField {
  const base: FormField = {
    id: createFieldId(type === "section" ? "sec" : "q"),
    type,
    label:
      type === "section"
        ? "New Section"
        : FIELD_TYPES.find((t) => t.type === type)?.label || "Question",
    required: false,
  };
  if (CHOICE_TYPES.includes(type)) {
    base.options = [
      { id: createFieldId("opt"), label: "Option 1", value: "Option 1" },
      { id: createFieldId("opt"), label: "Option 2", value: "Option 2" },
    ];
  }
  if (type === "rating") base.scaleMax = 5;
  if (type === "linear_scale") {
    base.scaleMin = 0;
    base.scaleMax = 10;
    base.scaleMinLabel = "Low";
    base.scaleMaxLabel = "High";
  }
  return base;
}

export const FormBuilderCanvas: React.FC<FormBuilderCanvasProps> = ({
  title,
  description,
  questions,
  settings,
  onChangeMeta,
  onChangeQuestions,
}) => {
  const [activeId, setActiveId] = useState<string | null>(questions[0]?.id || null);
  const [expandedPanel, setExpandedPanel] = useState<Record<string, "logic" | "quiz" | "validation" | null>>({});
  const theme = THEME_STYLES[settings.theme] || THEME_STYLES.indigo;

  const updateField = (id: string, patch: Partial<FormField>) => {
    onChangeQuestions(questions.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  };

  const addField = (type: FormFieldType) => {
    const newField = createDefaultField(type);
    const idx = activeId ? questions.findIndex((q) => q.id === activeId) : -1;
    const next = [...questions];
    if (idx >= 0) next.splice(idx + 1, 0, newField);
    else next.push(newField);
    onChangeQuestions(next);
    setActiveId(newField.id);
  };

  const moveField = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChangeQuestions(next);
  };

  const duplicateField = (field: FormField, index: number) => {
    const copy: FormField = {
      ...JSON.parse(JSON.stringify(field)),
      id: createFieldId(field.type === "section" ? "sec" : "q"),
      label: `${field.label} (Copy)`,
    };
    const next = [...questions];
    next.splice(index + 1, 0, copy);
    onChangeQuestions(next);
    setActiveId(copy.id);
  };

  const deleteField = (id: string) => {
    const next = questions.filter((q) => q.id !== id);
    onChangeQuestions(next);
    if (activeId === id) setActiveId(next[0]?.id || null);
  };

  const toggleSubPanel = (id: string, panel: "logic" | "quiz" | "validation") => {
    setExpandedPanel((prev) => ({
      ...prev,
      [id]: prev[id] === panel ? null : panel,
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Main Form Canvas */}
      <div className="space-y-4 lg:col-span-9">
        {/* Form Header Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className={`h-2.5 bg-gradient-to-r ${theme.headerBar}`} />
          <div className="space-y-2.5 p-6">
            <input
              type="text"
              value={title}
              onChange={(e) => onChangeMeta({ title: e.target.value })}
              placeholder="Form Title"
              className="w-full border-b border-transparent pb-1 text-2xl font-bold tracking-tight text-slate-900 placeholder:text-slate-300 focus:border-slate-300 focus:outline-none"
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => onChangeMeta({ description: e.target.value })}
              placeholder="Add a helpful description for respondents... (supports {{field_id}} piping)"
              className="w-full resize-none border-b border-transparent text-sm text-slate-600 placeholder:text-slate-400 focus:border-slate-300 focus:outline-none"
            />
          </div>
        </div>

        {/* Question Blocks */}
        {questions.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">No questions yet</p>
            <p className="text-xs text-slate-500">
              Pick any field type from the right panel to start building your form.
            </p>
          </div>
        ) : (
          questions.map((field, index) => {
            const isActive = activeId === field.id;
            const panel = expandedPanel[field.id] || null;
            const priorFields = questions
              .slice(0, index)
              .filter((q) => q.type !== "section");
            const rules = field.visibility?.rules || [];

            return (
              <div
                key={field.id}
                onClick={() => setActiveId(field.id)}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition-all cursor-pointer ${
                  isActive
                    ? `border-l-4 border-indigo-500 ring-1 ring-indigo-100`
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                {/* Top row: Label + Field Type selector */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500">
                        {field.type === "section" ? "SECTION" : `Q${index + 1}`}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {field.id}
                      </span>
                      {rules.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 border border-violet-200 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                          <GitBranch className="h-2.5 w-2.5" />
                          {rules.length} rule{rules.length > 1 ? "s" : ""}
                        </span>
                      )}
                      {settings.quizMode && field.points ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          <Award className="h-2.5 w-2.5" />
                          {field.points} pt{field.points > 1 ? "s" : ""}
                        </span>
                      ) : null}
                    </div>
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateField(field.id, { label: e.target.value })}
                      placeholder={field.type === "section" ? "Section title..." : "Question text..."}
                      className="w-full rounded-lg border border-transparent bg-slate-50/70 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-slate-300 focus:bg-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={field.description || ""}
                      onChange={(e) => updateField(field.id, { description: e.target.value })}
                      placeholder="Optional helper text..."
                      className="w-full rounded-lg border border-transparent px-3 py-1 text-xs text-slate-500 focus:border-slate-200 focus:bg-slate-50 focus:outline-none"
                    />
                  </div>

                  <select
                    value={field.type}
                    onChange={(e) => {
                      const nextType = e.target.value as FormFieldType;
                      const patch: Partial<FormField> = { type: nextType };
                      if (CHOICE_TYPES.includes(nextType) && !field.options?.length) {
                        patch.options = [
                          { id: createFieldId("opt"), label: "Option 1", value: "Option 1" },
                          { id: createFieldId("opt"), label: "Option 2", value: "Option 2" },
                        ];
                      }
                      if (nextType === "rating" && !field.scaleMax) patch.scaleMax = 5;
                      if (nextType === "linear_scale") {
                        patch.scaleMin = field.scaleMin ?? 0;
                        patch.scaleMax = field.scaleMax ?? 10;
                      }
                      updateField(field.id, patch);
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 sm:w-44"
                  >
                    {FIELD_TYPES.map((t) => (
                      <option key={t.type} value={t.type}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Options Editor for Choice Types */}
                {CHOICE_TYPES.includes(field.type) && (
                  <div className="mt-4 space-y-2 pl-1">
                    {(field.options || []).map((opt, optIdx) => (
                      <div key={opt.id} className="flex items-center gap-2">
                        <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300" />
                        <input
                          type="text"
                          value={opt.label}
                          onChange={(e) => {
                            const nextOpts = (field.options || []).map((o) =>
                              o.id === opt.id
                                ? { ...o, label: e.target.value, value: e.target.value }
                                : o
                            );
                            updateField(field.id, { options: nextOpts });
                          }}
                          className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const nextOpts = (field.options || []).filter((_, i) => i !== optIdx);
                            updateField(field.id, { options: nextOpts });
                          }}
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                          title="Remove option"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const label = `Option ${(field.options?.length || 0) + 1}`;
                          updateField(field.id, {
                            options: [
                              ...(field.options || []),
                              { id: createFieldId("opt"), label, value: label },
                            ],
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-indigo-400 hover:text-indigo-600"
                      >
                        <Plus className="h-3 w-3" />
                        Add option
                      </button>
                      {field.type !== "dropdown" && (
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                          <input
                            type="checkbox"
                            checked={Boolean(field.allowOther)}
                            onChange={(e) => updateField(field.id, { allowOther: e.target.checked })}
                            className="rounded accent-indigo-600"
                          />
                          Allow &ldquo;Other&rdquo; option
                        </label>
                      )}
                    </div>
                  </div>
                )}

                {/* Scale Settings */}
                {field.type === "linear_scale" && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold text-slate-500">Min</label>
                      <input
                        type="number"
                        value={field.scaleMin ?? 0}
                        onChange={(e) => updateField(field.id, { scaleMin: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold text-slate-500">Max</label>
                      <input
                        type="number"
                        value={field.scaleMax ?? 10}
                        onChange={(e) => updateField(field.id, { scaleMax: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold text-slate-500">Min Label</label>
                      <input
                        type="text"
                        value={field.scaleMinLabel || ""}
                        onChange={(e) => updateField(field.id, { scaleMinLabel: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold text-slate-500">Max Label</label>
                      <input
                        type="text"
                        value={field.scaleMaxLabel || ""}
                        onChange={(e) => updateField(field.id, { scaleMaxLabel: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                )}

                {/* Text placeholder preview */}
                {["short_text", "long_text", "email", "phone", "number", "url"].includes(field.type) && (
                  <div className="mt-3">
                    <input
                      type="text"
                      value={field.placeholder || ""}
                      onChange={(e) => updateField(field.id, { placeholder: e.target.value })}
                      placeholder="Placeholder text shown inside input..."
                      className="w-full rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-500 focus:border-slate-300 focus:outline-none"
                    />
                  </div>
                )}

                {/* Expandable Sub-Panel: Conditional Logic */}
                {panel === "logic" && (
                  <div className="mt-4 rounded-xl border border-violet-200 bg-violet-50/50 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-violet-900">
                        Show this question only when:
                      </p>
                      <select
                        value={field.visibility?.match || "all"}
                        onChange={(e) =>
                          updateField(field.id, {
                            visibility: {
                              match: e.target.value as "all" | "any",
                              rules,
                            },
                          })
                        }
                        className="rounded-md border border-violet-200 bg-white px-2 py-1 text-[11px] font-semibold text-violet-800"
                      >
                        <option value="all">ALL rules match (AND)</option>
                        <option value="any">ANY rule matches (OR)</option>
                      </select>
                    </div>
                    {priorFields.length === 0 ? (
                      <p className="text-xs text-violet-700">
                        Add a question above this one to create conditional logic.
                      </p>
                    ) : (
                      <>
                        {rules.map((r, rIdx) => (
                          <div key={rIdx} className="flex flex-wrap items-center gap-2">
                            <select
                              value={r.fieldId}
                              onChange={(e) => {
                                const next = [...rules];
                                next[rIdx] = { ...r, fieldId: e.target.value };
                                updateField(field.id, {
                                  visibility: { match: field.visibility?.match || "all", rules: next },
                                });
                              }}
                              className="rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-xs max-w-[200px]"
                            >
                              {priorFields.map((pf) => (
                                <option key={pf.id} value={pf.id}>
                                  {pf.label}
                                </option>
                              ))}
                            </select>
                            <select
                              value={r.operator}
                              onChange={(e) => {
                                const next = [...rules];
                                next[rIdx] = { ...r, operator: e.target.value as FormLogicOperator };
                                updateField(field.id, {
                                  visibility: { match: field.visibility?.match || "all", rules: next },
                                });
                              }}
                              className="rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-xs"
                            >
                              {LOGIC_OPERATORS.map((op) => (
                                <option key={op.value} value={op.value}>
                                  {op.label}
                                </option>
                              ))}
                            </select>
                            {!["is_empty", "is_not_empty"].includes(r.operator) && (
                              <input
                                type="text"
                                value={r.value}
                                onChange={(e) => {
                                  const next = [...rules];
                                  next[rIdx] = { ...r, value: e.target.value };
                                  updateField(field.id, {
                                    visibility: { match: field.visibility?.match || "all", rules: next },
                                  });
                                }}
                                placeholder="Value..."
                                className="flex-1 min-w-[120px] rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-xs"
                              />
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                const next = rules.filter((_, i) => i !== rIdx);
                                updateField(field.id, {
                                  visibility: { match: field.visibility?.match || "all", rules: next },
                                });
                              }}
                              className="rounded-md p-1 text-violet-500 hover:bg-violet-100"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateField(field.id, {
                              visibility: {
                                match: field.visibility?.match || "all",
                                rules: [
                                  ...rules,
                                  { fieldId: priorFields[0].id, operator: "equals", value: "" },
                                ],
                              },
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-white border border-violet-200 px-2.5 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-100"
                        >
                          <Plus className="h-3 w-3" />
                          Add rule
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* Expandable Sub-Panel: Quiz Answer Key */}
                {panel === "quiz" && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="text-xs font-semibold text-emerald-900">Points:</label>
                      <input
                        type="number"
                        min={0}
                        value={field.points ?? 1}
                        onChange={(e) => updateField(field.id, { points: Number(e.target.value) })}
                        className="w-20 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs"
                      />
                    </div>
                    {CHOICE_TYPES.includes(field.type) ? (
                      <div className="space-y-1">
                        <p className="text-[11px] font-medium text-emerald-800">
                          Select correct answer(s):
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {(field.options || []).map((opt) => {
                            const list = field.correctAnswers || [];
                            const selected = list.includes(opt.value);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  const next =
                                    field.type === "checkbox"
                                      ? selected
                                        ? list.filter((x) => x !== opt.value)
                                        : [...list, opt.value]
                                      : [opt.value];
                                  updateField(field.id, { correctAnswers: next });
                                }}
                                className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                                  selected
                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                    : "border-emerald-200 bg-white text-emerald-800"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={(field.correctAnswers || []).join(", ")}
                        onChange={(e) =>
                          updateField(field.id, {
                            correctAnswers: e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="Exact correct answer(s), comma separated"
                        className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs"
                      />
                    )}
                    <input
                      type="text"
                      value={field.explanation || ""}
                      onChange={(e) => updateField(field.id, { explanation: e.target.value })}
                      placeholder="Optional explanation shown after submission..."
                      className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                )}

                {/* Block Action Footer */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {field.type !== "section" && (
                      <>
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) => updateField(field.id, { required: e.target.checked })}
                            className="rounded accent-indigo-600"
                          />
                          Required
                        </label>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSubPanel(field.id, "logic");
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                            panel === "logic" || rules.length > 0
                              ? "bg-violet-50 text-violet-700"
                              : "text-slate-500 hover:bg-slate-100"
                          }`}
                        >
                          <GitBranch className="h-3 w-3" />
                          Logic
                        </button>
                        {settings.quizMode && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSubPanel(field.id, "quiz");
                            }}
                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                              panel === "quiz" || (field.points || 0) > 0
                                ? "bg-emerald-50 text-emerald-700"
                                : "text-slate-500 hover:bg-slate-100"
                            }`}
                          >
                            <Award className="h-3 w-3" />
                            Answer Key
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveField(index, -1);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === questions.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveField(index, 1);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateField(field, index);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      title="Duplicate"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteField(field.id);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Right Sidebar: Field Palette */}
      <aside className="lg:col-span-3">
        <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Add Block
            </h3>
            <span className="text-[10px] text-slate-400">{questions.length} blocks</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
            {FIELD_TYPES.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.type}
                  type="button"
                  onClick={() => addField(t.type)}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
};
