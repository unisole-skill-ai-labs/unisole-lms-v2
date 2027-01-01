import type {
  FormField,
  FormLogicRule,
  FormResponseItem,
  FormThemeAccent,
  QuizQuestionResult,
  QuizSummaryResult,
} from "@/types/forms";

export const THEME_STYLES: Record<
  FormThemeAccent,
  {
    name: string;
    swatch: string;
    headerBar: string;
    button: string;
    ring: string;
    softBg: string;
    softText: string;
    softBorder: string;
  }
> = {
  indigo: {
    name: "Indigo",
    swatch: "bg-indigo-600",
    headerBar: "from-indigo-600 to-violet-600",
    button: "bg-indigo-600 hover:bg-indigo-700 text-white",
    ring: "focus:border-indigo-500 focus:ring-indigo-100",
    softBg: "bg-indigo-50",
    softText: "text-indigo-700",
    softBorder: "border-indigo-200",
  },
  emerald: {
    name: "Emerald",
    swatch: "bg-emerald-600",
    headerBar: "from-emerald-600 to-teal-600",
    button: "bg-emerald-600 hover:bg-emerald-700 text-white",
    ring: "focus:border-emerald-500 focus:ring-emerald-100",
    softBg: "bg-emerald-50",
    softText: "text-emerald-700",
    softBorder: "border-emerald-200",
  },
  rose: {
    name: "Rose",
    swatch: "bg-rose-600",
    headerBar: "from-rose-600 to-pink-600",
    button: "bg-rose-600 hover:bg-rose-700 text-white",
    ring: "focus:border-rose-500 focus:ring-rose-100",
    softBg: "bg-rose-50",
    softText: "text-rose-700",
    softBorder: "border-rose-200",
  },
  amber: {
    name: "Amber",
    swatch: "bg-amber-500",
    headerBar: "from-amber-500 to-orange-500",
    button: "bg-amber-600 hover:bg-amber-700 text-white",
    ring: "focus:border-amber-500 focus:ring-amber-100",
    softBg: "bg-amber-50",
    softText: "text-amber-700",
    softBorder: "border-amber-200",
  },
  slate: {
    name: "Slate",
    swatch: "bg-slate-800",
    headerBar: "from-slate-800 to-slate-700",
    button: "bg-slate-900 hover:bg-slate-800 text-white",
    ring: "focus:border-slate-500 focus:ring-slate-200",
    softBg: "bg-slate-100",
    softText: "text-slate-700",
    softBorder: "border-slate-300",
  },
};

export function createFieldId(prefix = "q"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function slugifyFormTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function isValueEmpty(val: any): boolean {
  if (val === undefined || val === null) return true;
  if (typeof val === "string") return val.trim().length === 0;
  if (Array.isArray(val)) return val.length === 0;
  return false;
}

export function evaluateLogicRule(
  rule: FormLogicRule,
  answers: Record<string, any>
): boolean {
  const raw = answers[rule.fieldId];
  const target = String(rule.value ?? "").trim().toLowerCase();

  switch (rule.operator) {
    case "is_empty":
      return isValueEmpty(raw);
    case "is_not_empty":
      return !isValueEmpty(raw);
    case "equals": {
      if (Array.isArray(raw)) {
        return raw.some((item) => String(item).trim().toLowerCase() === target);
      }
      return String(raw ?? "").trim().toLowerCase() === target;
    }
    case "not_equals": {
      if (Array.isArray(raw)) {
        return !raw.some((item) => String(item).trim().toLowerCase() === target);
      }
      return String(raw ?? "").trim().toLowerCase() !== target;
    }
    case "contains": {
      if (Array.isArray(raw)) {
        return raw.some((item) => String(item).toLowerCase().includes(target));
      }
      return String(raw ?? "").toLowerCase().includes(target);
    }
    default:
      return true;
  }
}

export function isFieldVisible(
  field: FormField,
  answers: Record<string, any>
): boolean {
  const rules = field.visibility?.rules || [];
  if (rules.length === 0) return true;
  if (field.visibility?.match === "any") {
    return rules.some((r) => evaluateLogicRule(r, answers));
  }
  return rules.every((r) => evaluateLogicRule(r, answers));
}

export function getVisibleFields(
  questions: FormField[],
  answers: Record<string, any>
): FormField[] {
  return questions.filter((q) => isFieldVisible(q, answers));
}

export interface FormSectionPage {
  id: string;
  title?: string;
  description?: string;
  fields: FormField[];
}

export function splitIntoSections(
  questions: FormField[],
  answers: Record<string, any>
): FormSectionPage[] {
  const pages: FormSectionPage[] = [];
  let current: FormSectionPage = { id: "page_0", fields: [] };

  for (const field of questions) {
    if (!isFieldVisible(field, answers)) continue;
    if (field.type === "section") {
      if (current.fields.length > 0) {
        pages.push(current);
      }
      current = {
        id: field.id,
        title: field.label,
        description: field.description,
        fields: [],
      };
    } else {
      current.fields.push(field);
    }
  }

  // Only keep the final section if it actually has visible questions (or if no pages exist yet)
  if (current.fields.length > 0 || pages.length === 0) {
    pages.push(current);
  }
  return pages;
}

export function interpolatePiping(
  text: string | undefined,
  answers: Record<string, any>,
  questions?: FormField[]
): string {
  if (!text) return "";
  return text.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_match, rawKey) => {
    const key = String(rawKey).trim();
    if (answers[key] !== undefined && !isValueEmpty(answers[key])) {
      return formatAnswerDisplay(answers[key]);
    }
    const lower = key.toLowerCase();
    // Friendly lookup by common names or field labels
    if (questions) {
      const matched = questions.find(
        (q) =>
          q.id.toLowerCase() === lower ||
          q.label.toLowerCase() === lower ||
          q.label.toLowerCase().includes(lower)
      );
      if (matched && !isValueEmpty(answers[matched.id])) {
        return formatAnswerDisplay(answers[matched.id]);
      }
    }
    if (lower === "name") {
      const nameVal = answers.name || answers.full_name;
      if (!isValueEmpty(nameVal)) return String(nameVal);
    }
    return "";
  });
}

export function formatAnswerDisplay(val: any): string {
  if (val === undefined || val === null || val === "") return "";
  if (Array.isArray(val)) return val.map((v) => String(v)).join(", ");
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

export function validateFieldValue(
  field: FormField,
  value: any
): string | null {
  if (field.type === "section") return null;
  const empty = isValueEmpty(value);

  if (field.required && empty) {
    return "This field is required.";
  }
  if (empty) return null;

  const v = field.validation || {};

  if (field.type === "email") {
    const s = String(value).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) {
      return "Please enter a valid email address.";
    }
  }

  if (field.type === "phone") {
    const digits = String(value).replace(/\D/g, "");
    if (!/^\d{10}$/.test(digits) && !(digits.length === 12 && digits.startsWith("91"))) {
      return "Please enter a valid 10-digit mobile number.";
    }
  }

  if (field.type === "url") {
    const s = String(value).trim();
    try {
      const u = new URL(s.startsWith("http") ? s : `https://${s}`);
      if (!u.hostname.includes(".")) throw new Error("bad host");
    } catch {
      return "Please enter a valid URL.";
    }
  }

  if (field.type === "number") {
    const num = Number(value);
    if (Number.isNaN(num)) return "Please enter a valid number.";
    if (v.min !== undefined && num < v.min) return `Value must be at least ${v.min}.`;
    if (v.max !== undefined && num > v.max) return `Value must be at most ${v.max}.`;
  }

  if (field.type === "short_text" || field.type === "long_text") {
    const len = String(value).trim().length;
    if (v.minLength !== undefined && len < v.minLength) {
      return `Enter at least ${v.minLength} characters.`;
    }
    if (v.maxLength !== undefined && len > v.maxLength) {
      return `Maximum ${v.maxLength} characters allowed.`;
    }
    if (v.pattern) {
      try {
        const rx = new RegExp(v.pattern);
        if (!rx.test(String(value))) return "Input does not match the required format.";
      } catch {
        // Ignore invalid admin regex
      }
    }
  }

  if (field.type === "checkbox" && Array.isArray(value)) {
    if (v.minSelections !== undefined && value.length < v.minSelections) {
      return `Select at least ${v.minSelections} option(s).`;
    }
    if (v.maxSelections !== undefined && value.length > v.maxSelections) {
      return `Select at most ${v.maxSelections} option(s).`;
    }
  }

  return null;
}

export function calculateQuizScore(
  questions: FormField[],
  answers: Record<string, any>
): QuizSummaryResult {
  const results: QuizQuestionResult[] = [];
  let score = 0;
  let maxScore = 0;

  for (const q of questions) {
    if (q.type === "section") continue;
    const pts = Number(q.points || 0);
    const correct = Array.isArray(q.correctAnswers)
      ? q.correctAnswers.map((c) => String(c).trim().toLowerCase()).filter(Boolean)
      : [];
    if (pts <= 0 || correct.length === 0) continue;

    maxScore += pts;
    const raw = answers[q.id];
    let isCorrect = false;

    if (q.type === "checkbox" && Array.isArray(raw)) {
      const submittedNorm = raw.map((x) => String(x).trim().toLowerCase()).sort();
      const correctNorm = [...correct].sort();
      isCorrect =
        submittedNorm.length === correctNorm.length &&
        submittedNorm.every((v, i) => v === correctNorm[i]);
    } else if (!isValueEmpty(raw)) {
      isCorrect = correct.includes(String(raw).trim().toLowerCase());
    }

    const earned = isCorrect ? pts : 0;
    score += earned;
    results.push({
      fieldId: q.id,
      label: q.label,
      earned,
      possible: pts,
      isCorrect,
      submitted: raw,
      correctAnswers: q.correctAnswers || [],
      explanation: q.explanation,
    });
  }

  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  return { score, maxScore, percentage, questions: results };
}

export function escapeCsvCell(val: any): string {
  const str = formatAnswerDisplay(val);
  // Protect Excel against formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function downloadResponsesCsv(
  formTitle: string,
  questions: FormField[],
  responses: FormResponseItem[],
  includeQuizScore: boolean
): void {
  const dataFields = questions.filter((q) => q.type !== "section");
  const headers = [
    "Submitted At",
    "Status",
    "Name",
    "Phone",
    "Email",
    "College",
    ...(includeQuizScore ? ["Score"] : []),
    ...dataFields.map((q) => q.label || q.id),
    "Duration (s)",
    "UTM Source",
  ];

  const rows = responses.map((r) => [
    new Date(r.createdAt).toLocaleString("en-IN"),
    r.metadata?.reviewStatus || "new",
    r.name || "",
    r.phone || "",
    r.email || "",
    r.collegeName || "",
    ...(includeQuizScore
      ? [
          r.metadata?.maxScore
            ? `${r.metadata.score ?? 0}/${r.metadata.maxScore}`
            : "",
        ]
      : []),
    ...dataFields.map((q) => formatAnswerDisplay(r.answers?.[q.id])),
    r.metadata?.durationMs ? Math.round(r.metadata.durationMs / 1000) : "",
    r.metadata?.utm?.utm_source || r.metadata?.utm?.src || "",
  ]);

  const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slugifyFormTitle(formTitle) || "form"}-responses.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadResponsesJson(
  formTitle: string,
  responses: FormResponseItem[]
): void {
  const blob = new Blob([JSON.stringify(responses, null, 2)], {
    type: "application/json;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slugifyFormTitle(formTitle) || "form"}-responses.json`;
  a.click();
  URL.revokeObjectURL(url);
}
