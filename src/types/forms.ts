export type FormFieldType =
  | "short_text"
  | "long_text"
  | "email"
  | "phone"
  | "number"
  | "url"
  | "radio"
  | "checkbox"
  | "dropdown"
  | "rating"
  | "linear_scale"
  | "date"
  | "time"
  | "section";

export type FormStatus = "draft" | "published" | "closed";

export type FormThemeAccent = "indigo" | "emerald" | "rose" | "amber" | "slate";

export type FormReviewStatus = "new" | "reviewed" | "shortlisted" | "flagged";

export type FormLogicOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "is_empty"
  | "is_not_empty";

export interface FormLogicRule {
  fieldId: string;
  operator: FormLogicOperator;
  value: string;
}

export interface FormVisibilityCondition {
  match: "all" | "any";
  rules: FormLogicRule[];
}

export interface FormOption {
  id: string;
  label: string;
  value: string;
}

export interface FormFieldValidation {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  minSelections?: number;
  maxSelections?: number;
  pattern?: string;
}

export interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  description?: string;
  placeholder?: string;
  required: boolean;
  options?: FormOption[];
  allowOther?: boolean;
  validation?: FormFieldValidation;
  // Scale / rating settings
  scaleMin?: number;
  scaleMax?: number;
  scaleMinLabel?: string;
  scaleMaxLabel?: string;
  // Conditional visibility (field-level — beyond Google Forms!)
  visibility?: FormVisibilityCondition;
  // Quiz scoring (when settings.quizMode is true)
  points?: number;
  correctAnswers?: string[];
  explanation?: string;
}

export interface FormSettings {
  theme: FormThemeAccent;
  showProgressBar: boolean;
  allowSaveResume: boolean;
  limitOnePerContact: boolean;
  responseCap: number | null;
  closeAt: string | null;
  closedMessage: string;
  quizMode: boolean;
  showQuizResults: boolean;
  thankYouTitle: string;
  thankYouMessage: string;
  redirectUrl: string;
  syncToLeads: boolean;
  webhookUrl: string;
  submitButtonLabel: string;
  collectUtm: boolean;
}

export interface FormSchema {
  version: number;
  questions: FormField[];
  settings: FormSettings;
}

export interface FormDefinition {
  id: string;
  slug: string;
  title: string;
  description: string;
  status: FormStatus;
  isActive: boolean;
  schema: FormSchema;
  responseCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FormResponseMetadata {
  reviewStatus?: FormReviewStatus;
  reviewNote?: string;
  durationMs?: number | null;
  score?: number | null;
  maxScore?: number | null;
  utm?: Record<string, string>;
  device?: string;
  userAgent?: string;
  source?: string;
}

export interface FormResponseItem {
  id: string;
  formId: string;
  userId?: string | null;
  leadId?: string | null;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  collegeName?: string | null;
  stream?: string | null;
  yearOfStudy?: string | null;
  answers: Record<string, any>;
  metadata: FormResponseMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface QuizQuestionResult {
  fieldId: string;
  label: string;
  earned: number;
  possible: number;
  isCorrect: boolean;
  submitted: any;
  correctAnswers: string[];
  explanation?: string;
}

export interface QuizSummaryResult {
  score: number;
  maxScore: number;
  percentage: number;
  questions: QuizQuestionResult[];
}

export interface FormTemplate {
  id: string;
  name: string;
  description: string;
  badge: string;
  accent: FormThemeAccent;
  title: string;
  formDescription: string;
  questions: FormField[];
  settings: Partial<FormSettings>;
}

export const DEFAULT_FORM_SETTINGS: FormSettings = {
  theme: "indigo",
  showProgressBar: true,
  allowSaveResume: true,
  limitOnePerContact: false,
  responseCap: null,
  closeAt: null,
  closedMessage: "This form is no longer accepting responses.",
  quizMode: false,
  showQuizResults: true,
  thankYouTitle: "Thank you for your response!",
  thankYouMessage: "Your submission has been recorded successfully.",
  redirectUrl: "",
  syncToLeads: true,
  webhookUrl: "",
  submitButtonLabel: "Submit",
  collectUtm: true,
};
