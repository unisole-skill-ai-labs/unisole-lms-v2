import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Star,
  XCircle,
} from "lucide-react";
import {
  THEME_STYLES,
  calculateQuizScore,
  interpolatePiping,
  isFieldVisible,
  splitIntoSections,
  validateFieldValue,
} from "@/lib/formLogic";
import type { FormDefinition, FormField, QuizSummaryResult } from "@/types/forms";

interface FormRendererProps {
  form: FormDefinition;
  initialPrefill?: Record<string, string>;
  utmParams?: Record<string, string>;
  previewMode?: boolean;
  onSubmit?: (payload: {
    answers: Record<string, any>;
    durationMs: number;
    utm: Record<string, string>;
    device: string;
  }) => Promise<{ quizResult?: QuizSummaryResult | null } | void>;
}

function detectDevice(): string {
  const w = typeof window !== "undefined" ? window.innerWidth : 1200;
  if (w < 640) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

export const FormRenderer: React.FC<FormRendererProps> = ({
  form,
  initialPrefill = {},
  utmParams = {},
  previewMode = false,
  onSubmit,
}) => {
  const { settings, questions } = form.schema;
  const theme = THEME_STYLES[settings.theme] || THEME_STYLES.indigo;
  const draftKey = `unisole_form_draft_${form.slug}`;

  const [answers, setAnswers] = useState<Record<string, any>>(() => {
    let saved: Record<string, any> = {};
    if (!previewMode && settings.allowSaveResume) {
      try {
        const raw = localStorage.getItem(draftKey);
        if (raw) saved = JSON.parse(raw);
      } catch {
        // ignore
      }
    }
    return { ...saved, ...initialPrefill };
  });

  const [otherText, setOtherText] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pageIdx, setPageIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizSummaryResult | null>(null);
  const [redirectCountdown, setRedirectCountdown] = useState<number | null>(null);
  const startedAtRef = useRef<number>(Date.now());

  const pages = useMemo(
    () => splitIntoSections(questions, answers),
    [questions, answers]
  );

  const safePageIdx = Math.min(pageIdx, Math.max(0, pages.length - 1));
  const currentPage = pages[safePageIdx] || { id: "empty", fields: [] };
  const isLastPage = safePageIdx >= pages.length - 1;
  const progressPct =
    pages.length > 0 ? Math.round(((safePageIdx + 1) / pages.length) * 100) : 100;

  // Auto-save partial progress to localStorage
  useEffect(() => {
    if (previewMode || !settings.allowSaveResume || submitted) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(answers));
    } catch {
      // ignore
    }
  }, [answers, draftKey, previewMode, settings.allowSaveResume, submitted]);

  // Redirect countdown after submit
  useEffect(() => {
    if (redirectCountdown === null || !settings.redirectUrl) return;
    if (redirectCountdown <= 0) {
      window.location.href = settings.redirectUrl;
      return;
    }
    const t = window.setTimeout(() => setRedirectCountdown((c) => (c ?? 1) - 1), 1000);
    return () => window.clearTimeout(t);
  }, [redirectCountdown, settings.redirectUrl]);

  const setFieldValue = (fieldId: string, val: any) => {
    setAnswers((prev) => ({ ...prev, [fieldId]: val }));
    if (errors[fieldId]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  };

  const validateFields = (fields: FormField[]): boolean => {
    const nextErrors: Record<string, string> = {};
    for (const f of fields) {
      const err = validateFieldValue(f, answers[f.id]);
      if (err) nextErrors[f.id] = err;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateFields(currentPage.fields)) return;
    setPageIdx((i) => Math.min(pages.length - 1, i + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBack = () => {
    setPageIdx((i) => Math.max(0, i - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLastPage) {
      handleNext();
      return;
    }
    if (!validateFields(currentPage.fields)) return;

    // Strip answers belonging to currently hidden fields (clean data integrity!)
    const visibleIds = new Set(
      questions.filter((q) => q.type !== "section" && isFieldVisible(q, answers)).map((q) => q.id)
    );
    const cleanedAnswers: Record<string, any> = {};
    for (const [k, v] of Object.entries(answers)) {
      if (visibleIds.has(k)) cleanedAnswers[k] = v;
    }
    const durationMs = Math.max(500, Date.now() - startedAtRef.current);

    setSubmitting(true);
    setSubmitError(null);
    try {
      let returnedQuiz: QuizSummaryResult | null = null;
      if (previewMode) {
        if (settings.quizMode) {
          returnedQuiz = calculateQuizScore(questions, cleanedAnswers);
        }
      } else if (onSubmit) {
        const res = await onSubmit({
          answers: cleanedAnswers,
          durationMs,
          utm: utmParams,
          device: detectDevice(),
        });
        returnedQuiz = res?.quizResult || null;
        if (!returnedQuiz && settings.quizMode) {
          returnedQuiz = calculateQuizScore(questions, cleanedAnswers);
        }
        try {
          localStorage.removeItem(draftKey);
        } catch {
          // ignore
        }
      }
      setQuizResult(returnedQuiz);
      setSubmitted(true);
      if (!previewMode && settings.redirectUrl && /^https?:\/\//i.test(settings.redirectUrl)) {
        setRedirectCountdown(5);
      }
    } catch (err: any) {
      setSubmitError(err?.message || "Failed to submit form. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setAnswers({ ...initialPrefill });
    setErrors({});
    setPageIdx(0);
    setSubmitted(false);
    setQuizResult(null);
    setRedirectCountdown(null);
    startedAtRef.current = Date.now();
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // ignore
    }
  };

  // Closed / cap / deadline guard (public only)
  const isClosed =
    !previewMode &&
    (form.status === "closed" ||
      !form.isActive ||
      (settings.responseCap !== null &&
        settings.responseCap > 0 &&
        form.responseCount >= settings.responseCap) ||
      (Boolean(settings.closeAt) && new Date(settings.closeAt!).getTime() <= Date.now()));

  if (isClosed) {
    return (
      <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className={`h-2.5 bg-gradient-to-r ${theme.headerBar}`} />
        <div className="p-8 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">{form.title}</h1>
          <p className="text-sm text-slate-600">
            {settings.closedMessage || "This form is no longer accepting responses."}
          </p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className={`h-2.5 bg-gradient-to-r ${theme.headerBar}`} />
          <div className="p-8 space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              {interpolatePiping(settings.thankYouTitle, answers, questions) ||
                "Thank you for your response!"}
            </h2>
            <p className="text-sm text-slate-600">
              {interpolatePiping(settings.thankYouMessage, answers, questions) ||
                "Your submission has been recorded."}
            </p>
            {previewMode && (
              <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                Preview mode — response was not saved
              </span>
            )}
            {redirectCountdown !== null && (
              <p className="text-xs text-slate-500">
                Redirecting in {redirectCountdown}s...{" "}
                <a href={settings.redirectUrl} className="underline text-indigo-600">
                  Go now
                </a>
              </p>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Submit another response
              </button>
            </div>
          </div>
        </div>

        {settings.quizMode && settings.showQuizResults && quizResult && quizResult.maxScore > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Your Quiz Score</h3>
                <p className="text-xs text-slate-500">Auto-graded instantly</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold font-mono text-slate-900">
                  {quizResult.score}/{quizResult.maxScore}
                </p>
                <p className="text-xs font-semibold text-emerald-600">
                  {quizResult.percentage}%
                </p>
              </div>
            </div>
            <div className="space-y-3">
              {quizResult.questions.map((q) => (
                <div
                  key={q.fieldId}
                  className={`rounded-xl border p-3.5 ${
                    q.isCorrect
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-rose-200 bg-rose-50/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 flex items-center gap-2">
                      {q.isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                      )}
                      {q.label}
                    </p>
                    <span className="shrink-0 font-mono text-xs font-semibold text-slate-700">
                      {q.earned}/{q.possible}
                    </span>
                  </div>
                  {!q.isCorrect && (
                    <p className="mt-1.5 pl-6 text-xs text-slate-600">
                      Correct answer:{" "}
                      <span className="font-semibold text-slate-900">
                        {q.correctAnswers.join(", ")}
                      </span>
                    </p>
                  )}
                  {q.explanation && (
                    <p className="mt-1 pl-6 text-xs text-slate-500">{q.explanation}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-4">
      {/* Header Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className={`h-2.5 bg-gradient-to-r ${theme.headerBar}`} />
        <div className="p-6 space-y-2">
          {previewMode && (
            <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
              Live Preview
            </span>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {interpolatePiping(form.title, answers, questions) || form.title}
          </h1>
          {form.description && (
            <p className="text-sm text-slate-600 whitespace-pre-wrap">
              {interpolatePiping(form.description, answers, questions)}
            </p>
          )}
          {settings.showProgressBar && pages.length > 1 && (
            <div className="pt-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>
                  Section {safePageIdx + 1} of {pages.length}
                </span>
                <span>{progressPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${theme.swatch}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Section Title Card (if section break) */}
      {currentPage.title && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            {interpolatePiping(currentPage.title, answers, questions)}
          </h2>
          {currentPage.description && (
            <p className="mt-1 text-sm text-slate-500">
              {interpolatePiping(currentPage.description, answers, questions)}
            </p>
          )}
        </div>
      )}

      {/* Question Cards */}
      {currentPage.fields.map((field) => {
        const val = answers[field.id];
        const err = errors[field.id];
        const label = interpolatePiping(field.label, answers, questions) || field.label;

        return (
          <div
            key={field.id}
            className={`rounded-2xl border bg-white p-5 shadow-sm transition-colors ${
              err ? "border-rose-300 ring-2 ring-rose-50" : "border-slate-200"
            }`}
          >
            <div className="mb-3 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <label className="text-sm font-semibold text-slate-900">
                  {label}
                  {field.required && <span className="ml-1 text-rose-500">*</span>}
                </label>
                {settings.quizMode && field.points ? (
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    {field.points} pt{field.points > 1 ? "s" : ""}
                  </span>
                ) : null}
              </div>
              {field.description && (
                <p className="text-xs text-slate-500">
                  {interpolatePiping(field.description, answers, questions)}
                </p>
              )}
            </div>

            {/* Inputs by field type */}
            {(field.type === "short_text" ||
              field.type === "email" ||
              field.type === "phone" ||
              field.type === "url" ||
              field.type === "number" ||
              field.type === "date" ||
              field.type === "time") && (
              <input
                type={
                  field.type === "phone"
                    ? "tel"
                    : field.type === "short_text"
                    ? "text"
                    : field.type
                }
                value={val ?? ""}
                onChange={(e) => setFieldValue(field.id, e.target.value)}
                placeholder={field.placeholder || "Your answer"}
                className={`w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${theme.ring}`}
              />
            )}

            {field.type === "long_text" && (
              <textarea
                rows={4}
                value={val ?? ""}
                onChange={(e) => setFieldValue(field.id, e.target.value)}
                placeholder={field.placeholder || "Write your answer..."}
                className={`w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${theme.ring}`}
              />
            )}

            {field.type === "dropdown" && (
              <select
                value={val ?? ""}
                onChange={(e) => setFieldValue(field.id, e.target.value)}
                className={`w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 ${theme.ring}`}
              >
                <option value="">Choose an option...</option>
                {(field.options || []).map((opt) => (
                  <option key={opt.id} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}

            {field.type === "radio" && (
              <div className="space-y-2">
                {(field.options || []).map((opt) => {
                  const selected = val === opt.value;
                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                        selected
                          ? `${theme.softBorder} ${theme.softBg} ${theme.softText} font-medium`
                          : "border-slate-200 hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name={field.id}
                        checked={selected}
                        onChange={() => setFieldValue(field.id, opt.value)}
                        className="h-4 w-4 accent-indigo-600"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
                {field.allowOther && (
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2">
                    <input
                      type="radio"
                      name={field.id}
                      checked={Boolean(otherText[field.id]) && val === otherText[field.id]}
                      onChange={() => setFieldValue(field.id, otherText[field.id] || "Other")}
                      className="h-4 w-4 accent-indigo-600"
                    />
                    <input
                      type="text"
                      value={otherText[field.id] || ""}
                      onChange={(e) => {
                        setOtherText((p) => ({ ...p, [field.id]: e.target.value }));
                        setFieldValue(field.id, e.target.value);
                      }}
                      placeholder="Other (specify)..."
                      className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {field.type === "checkbox" && (
              <div className="space-y-2">
                {(field.options || []).map((opt) => {
                  const arr: string[] = Array.isArray(val) ? val : [];
                  const checked = arr.includes(opt.value);
                  const toggle = () => {
                    const next = checked
                      ? arr.filter((x) => x !== opt.value)
                      : [...arr, opt.value];
                    setFieldValue(field.id, next);
                  };
                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                        checked
                          ? `${theme.softBorder} ${theme.softBg} ${theme.softText} font-medium`
                          : "border-slate-200 hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={toggle}
                        className="h-4 w-4 rounded accent-indigo-600"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
                {field.allowOther && (
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2">
                    <span className="text-xs font-medium text-slate-500">Other:</span>
                    <input
                      type="text"
                      value={otherText[field.id] || ""}
                      onChange={(e) => {
                        const prevOther = otherText[field.id] || "";
                        const nextVal = e.target.value;
                        setOtherText((p) => ({ ...p, [field.id]: nextVal }));
                        const arr: string[] = Array.isArray(val) ? val : [];
                        const filtered = arr.filter((x) => x !== prevOther);
                        setFieldValue(
                          field.id,
                          nextVal.trim() ? [...filtered, nextVal] : filtered
                        );
                      }}
                      placeholder="Add custom answer..."
                      className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {field.type === "rating" && (
              <div className="flex items-center gap-2">
                {Array.from({ length: field.scaleMax || 5 }, (_, i) => i + 1).map((n) => {
                  const active = Number(val || 0) >= n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setFieldValue(field.id, n)}
                      className="rounded-lg p-1.5 transition-transform hover:scale-110"
                      aria-label={`Rate ${n}`}
                    >
                      <Star
                        className={`h-7 w-7 ${
                          active ? "fill-amber-400 text-amber-400" : "text-slate-300"
                        }`}
                      />
                    </button>
                  );
                })}
                {val ? (
                  <span className="ml-2 text-xs font-semibold text-slate-500">
                    {val} / {field.scaleMax || 5}
                  </span>
                ) : null}
              </div>
            )}

            {field.type === "linear_scale" && (() => {
              const min = field.scaleMin ?? 0;
              const max = field.scaleMax ?? 10;
              const nums = Array.from({ length: Math.max(2, max - min + 1) }, (_, i) => min + i);
              return (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {nums.map((n) => {
                      const active = Number(val) === n && val !== "" && val !== undefined;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setFieldValue(field.id, n)}
                          className={`h-10 min-w-[38px] rounded-xl border text-sm font-semibold transition-colors ${
                            active
                              ? `${theme.button} border-transparent shadow-sm`
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                  {(field.scaleMinLabel || field.scaleMaxLabel) && (
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{field.scaleMinLabel}</span>
                      <span>{field.scaleMaxLabel}</span>
                    </div>
                  )}
                </div>
              );
            })()}

            {err && (
              <p className="mt-2 flex items-center gap-1 text-xs font-medium text-rose-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {err}
              </p>
            )}
          </div>
        );
      })}

      {submitError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {submitError}
        </div>
      )}

      {/* Navigation / Submit Bar */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2">
          {safePageIdx > 0 && (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={submitting}
          className={`inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold shadow-sm transition-colors disabled:opacity-60 ${theme.button}`}
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isLastPage ? settings.submitButtonLabel || "Submit" : "Next"}
          {!isLastPage && <ArrowRight className="h-4 w-4" />}
        </button>
      </div>
    </form>
  );
};
