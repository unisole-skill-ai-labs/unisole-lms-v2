import { API_BASE, getStoredToken } from "@/lib/v2Api";
import { MOCK_FORM_RESPONSES, MOCK_FORMS } from "@/data/formTemplates";
import {
  DEFAULT_FORM_SETTINGS,
  type FormDefinition,
  type FormResponseItem,
  type FormReviewStatus,
  type FormSchema,
  type FormStatus,
  type QuizSummaryResult,
} from "@/types/forms";

const MOCK_STORAGE_FORMS = "unisole_forms_mock_v1";
const MOCK_STORAGE_RESPS = "unisole_forms_resps_mock_v1";

function loadMockForms(): FormDefinition[] {
  try {
    const raw = localStorage.getItem(MOCK_STORAGE_FORMS);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return MOCK_FORMS;
}

function saveMockForms(forms: FormDefinition[]) {
  try {
    localStorage.setItem(MOCK_STORAGE_FORMS, JSON.stringify(forms));
  } catch {
    // ignore
  }
}

function loadMockResponses(): Record<string, FormResponseItem[]> {
  try {
    const raw = localStorage.getItem(MOCK_STORAGE_RESPS);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return MOCK_FORM_RESPONSES;
}

function saveMockResponses(map: Record<string, FormResponseItem[]>) {
  try {
    localStorage.setItem(MOCK_STORAGE_RESPS, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function normalizeForm(raw: any): FormDefinition {
  const schemaObj = (raw?.schema || {}) as Partial<FormSchema>;
  const settings = {
    ...DEFAULT_FORM_SETTINGS,
    ...(schemaObj.settings || {}),
    ...(raw?.metadata?.theme ? { theme: raw.metadata.theme } : {}),
  };
  const status: FormStatus =
    raw?.status ||
    raw?.metadata?.status ||
    (raw?.isActive === false ? "closed" : "published");

  return {
    id: String(raw?.id || ""),
    slug: String(raw?.slug || ""),
    title: String(raw?.title || "Untitled Form"),
    description: String(raw?.description || ""),
    status,
    isActive: Boolean(raw?.isActive ?? status === "published"),
    schema: {
      version: Number(schemaObj.version || 2),
      questions: Array.isArray(schemaObj.questions) ? schemaObj.questions : [],
      settings,
    },
    responseCount: Number(raw?.responseCount ?? raw?._count?.responses ?? 0),
    createdAt: raw?.createdAt || new Date().toISOString(),
    updatedAt: raw?.updatedAt || new Date().toISOString(),
  };
}

async function formsRequest<T>(
  path: string,
  init: RequestInit = {},
  auth = true
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((init.headers as Record<string, string>) || {}),
  };
  if (auth) {
    const token = getStoredToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const resp = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });
  const text = await resp.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { message: text };
  }
  if (!resp.ok) {
    throw new Error(json?.error || json?.message || `Request failed (${resp.status})`);
  }
  return json as T;
}

export const formsApi = {
  async listForms(isMock: boolean): Promise<FormDefinition[]> {
    if (isMock) {
      const forms = loadMockForms();
      const resps = loadMockResponses();
      return forms.map((f) => ({
        ...f,
        responseCount: (resps[f.slug] || []).length,
      }));
    }
    const res = await formsRequest<{ forms: any[] }>("/api/v2/forms");
    return (res.forms || []).map(normalizeForm);
  },

  async getForm(slug: string, isMock: boolean): Promise<FormDefinition> {
    if (isMock) {
      const forms = loadMockForms();
      const found = forms.find((f) => f.slug === slug);
      if (!found) throw new Error(`Form '${slug}' not found.`);
      const resps = loadMockResponses();
      return { ...found, responseCount: (resps[slug] || []).length };
    }
    const res = await formsRequest<{ form: any }>(
      `/api/v2/forms/${encodeURIComponent(slug)}`
    );
    return normalizeForm(res.form);
  },

  async createForm(
    payload: {
      title: string;
      slug?: string;
      description?: string;
      status?: FormStatus;
      schema: FormSchema;
    },
    isMock: boolean
  ): Promise<FormDefinition> {
    if (isMock) {
      const forms = loadMockForms();
      const now = new Date().toISOString();
      const baseSlug = (payload.slug || payload.title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 64) || `form-${Date.now().toString(36)}`;
      let slug = baseSlug;
      let i = 1;
      while (forms.some((f) => f.slug === slug)) {
        slug = `${baseSlug}-${i++}`;
      }
      const created: FormDefinition = {
        id: `form_${Date.now().toString(36)}`,
        slug,
        title: payload.title,
        description: payload.description || "",
        status: payload.status || "draft",
        isActive: payload.status === "published",
        schema: payload.schema,
        responseCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      saveMockForms([created, ...forms]);
      return created;
    }
    const res = await formsRequest<{ form: any }>("/api/v2/forms", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return normalizeForm(res.form);
  },

  async updateForm(
    slug: string,
    payload: Partial<{
      title: string;
      description: string;
      status: FormStatus;
      isActive: boolean;
      schema: FormSchema;
    }>,
    isMock: boolean
  ): Promise<FormDefinition> {
    if (isMock) {
      const forms = loadMockForms();
      const idx = forms.findIndex((f) => f.slug === slug);
      if (idx === -1) throw new Error(`Form '${slug}' not found.`);
      const status = payload.status || forms[idx].status;
      const updated: FormDefinition = {
        ...forms[idx],
        ...payload,
        status,
        isActive: payload.isActive ?? status === "published",
        updatedAt: new Date().toISOString(),
      };
      forms[idx] = updated;
      saveMockForms(forms);
      return updated;
    }
    const res = await formsRequest<{ form: any }>(
      `/api/v2/forms/${encodeURIComponent(slug)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
    return normalizeForm(res.form);
  },

  async deleteForm(slug: string, isMock: boolean): Promise<void> {
    if (isMock) {
      const forms = loadMockForms().filter((f) => f.slug !== slug);
      saveMockForms(forms);
      const resps = loadMockResponses();
      delete resps[slug];
      saveMockResponses(resps);
      return;
    }
    await formsRequest(`/api/v2/forms/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
  },

  async listResponses(
    slug: string,
    params: { q?: string; reviewStatus?: string; limit?: number; offset?: number },
    isMock: boolean
  ): Promise<{ responses: FormResponseItem[]; total: number }> {
    if (isMock) {
      const all = loadMockResponses()[slug] || [];
      let list = [...all];
      if (params.reviewStatus && params.reviewStatus !== "all") {
        list = list.filter(
          (r) => (r.metadata?.reviewStatus || "new") === params.reviewStatus
        );
      }
      if (params.q?.trim()) {
        const ql = params.q.trim().toLowerCase();
        list = list.filter((r) => JSON.stringify(r).toLowerCase().includes(ql));
      }
      return { responses: list, total: list.length };
    }
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.reviewStatus && params.reviewStatus !== "all") {
      qs.set("reviewStatus", params.reviewStatus);
    }
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.offset) qs.set("offset", String(params.offset));
    return formsRequest<{ responses: FormResponseItem[]; total: number }>(
      `/api/v2/forms/${encodeURIComponent(slug)}/responses?${qs.toString()}`
    );
  },

  async updateResponse(
    slug: string,
    responseId: string,
    patch: {
      answers?: Record<string, any>;
      reviewStatus?: FormReviewStatus;
      reviewNote?: string;
    },
    isMock: boolean
  ): Promise<FormResponseItem> {
    if (isMock) {
      const map = loadMockResponses();
      const list = map[slug] || [];
      const idx = list.findIndex((r) => r.id === responseId);
      if (idx === -1) throw new Error("Response not found.");
      const prev = list[idx];
      const next: FormResponseItem = {
        ...prev,
        answers: patch.answers ? { ...prev.answers, ...patch.answers } : prev.answers,
        metadata: {
          ...prev.metadata,
          ...(patch.reviewStatus !== undefined ? { reviewStatus: patch.reviewStatus } : {}),
          ...(patch.reviewNote !== undefined ? { reviewNote: patch.reviewNote } : {}),
        },
        updatedAt: new Date().toISOString(),
      };
      list[idx] = next;
      map[slug] = list;
      saveMockResponses(map);
      return next;
    }
    const res = await formsRequest<{ response: FormResponseItem }>(
      `/api/v2/forms/${encodeURIComponent(slug)}/responses/${encodeURIComponent(responseId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(patch),
      }
    );
    return res.response;
  },

  async deleteResponses(
    slug: string,
    responseIds: string[],
    isMock: boolean
  ): Promise<{ deletedCount: number }> {
    if (isMock) {
      const map = loadMockResponses();
      const prev = map[slug] || [];
      const idSet = new Set(responseIds);
      const next = prev.filter((r) => !idSet.has(r.id));
      map[slug] = next;
      saveMockResponses(map);
      return { deletedCount: prev.length - next.length };
    }
    return formsRequest<{ deletedCount: number }>(
      `/api/v2/forms/${encodeURIComponent(slug)}/responses`,
      {
        method: "DELETE",
        body: JSON.stringify({ responseIds }),
      }
    );
  },

  // Public (unauthenticated) endpoints
  async getPublicForm(slug: string, isMock: boolean): Promise<FormDefinition> {
    if (isMock) {
      const form = loadMockForms().find((f) => f.slug === slug);
      if (!form) throw new Error("This form does not exist.");
      return form;
    }
    const res = await formsRequest<{ form: any }>(
      `/api/v2/forms/public/${encodeURIComponent(slug)}`,
      {},
      false
    );
    return normalizeForm(res.form);
  },

  async submitPublicForm(
    slug: string,
    payload: {
      answers: Record<string, any>;
      durationMs?: number;
      utm?: Record<string, string>;
      device?: string;
    },
    isMock: boolean
  ): Promise<{ responseId: string; quizResult?: QuizSummaryResult | null }> {
    if (isMock) {
      const map = loadMockResponses();
      const list = map[slug] || [];
      const now = new Date().toISOString();
      const newResp: FormResponseItem = {
        id: `resp_${Date.now().toString(36)}`,
        formId: slug,
        name: payload.answers.full_name || payload.answers.name || payload.answers.student_name || null,
        phone: payload.answers.phone || payload.answers.whatsapp || null,
        email: payload.answers.email || payload.answers.student_email || null,
        collegeName: payload.answers.college || null,
        stream: payload.answers.stream || null,
        yearOfStudy: payload.answers.year || null,
        answers: payload.answers,
        metadata: {
          reviewStatus: "new",
          durationMs: payload.durationMs || null,
          utm: payload.utm || {},
          device: payload.device || "desktop",
        },
        createdAt: now,
        updatedAt: now,
      };
      map[slug] = [newResp, ...list];
      saveMockResponses(map);
      return { responseId: newResp.id };
    }
    return formsRequest<{ responseId: string; quizResult?: QuizSummaryResult | null }>(
      `/api/v2/forms/public/${encodeURIComponent(slug)}/responses`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      false
    );
  },
};
