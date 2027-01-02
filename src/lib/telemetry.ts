import { getAnalyticsSessionId } from "@/lib/analytics";

export type TelemetryErrorSource =
  | "error_boundary"
  | "chunk_load"
  | "window_error"
  | "unhandled_rejection"
  | "api_error"
  | "console_error";

export type TelemetrySeverity = "fatal" | "error" | "warning";

interface QueuedApiLog {
  id: string;
  sessionId: string;
  batchId: string | null;
  method: string;
  endpoint: string;
  queryParams: string | null;
  routePath: string | null;
  statusCode: number;
  durationMs: number;
  errorMessage: string | null;
  requestBody: unknown;
  responseBody: unknown;
  occurredAt: string;
}

interface QueuedErrorEvent {
  id: string;
  sessionId: string;
  batchId: string | null;
  source: TelemetryErrorSource;
  severity: TelemetrySeverity;
  errorName: string;
  message: string;
  stack: string | null;
  componentStack: string | null;
  routePath: string | null;
  screenSize: string | null;
  metadata?: Record<string, unknown>;
  occurredAt: string;
}

const SENSITIVE_KEY_RE =
  /(password|passwd|secret|token|authorization|cookie|otp|apikey|api_key|credential|card|cvv|pin|refresh_token|access_token|bearer)/i;

const TOKEN_STORAGE_KEY = "unisole_token";
const API_FLUSH_MS = 4000;
const ERR_FLUSH_MS = 1800;
const MAX_API_QUEUE = 80;
const MAX_ERR_QUEUE = 40;

let apiQueue: QueuedApiLog[] = [];
let errQueue: QueuedErrorEvent[] = [];
let apiFlushTimer: number | null = null;
let errFlushTimer: number | null = null;
let listenersInstalled = false;
let telemetryBaseUrl = "";
let telemetryMockMode = true;

export function configureTelemetry(config: { apiBase: string; useMock: boolean }): void {
  telemetryBaseUrl = config.apiBase.replace(/\/+$/, "");
  telemetryMockMode = config.useMock;
}

function randomId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

function getBatchIdFromPath(path: string): string | null {
  const m = path.match(/^\/batches\/([^/?#]+)/);
  if (!m || m[1] === "new") return null;
  return decodeURIComponent(m[1]);
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function redactClientValue(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === "boolean" || typeof value === "number") {
    return Number.isNaN(value) ? null : value;
  }
  if (typeof value === "string") {
    return value.length > 400 ? `${value.slice(0, 400)}…` : value;
  }
  if (depth >= 4) return "[MAX_DEPTH]";
  if (Array.isArray(value)) {
    const sliced = value.slice(0, 20).map((item) => redactClientValue(item, depth + 1));
    if (value.length > 20) sliced.push(`… [${value.length - 20} more]`);
    return sliced;
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    const entries = Object.entries(value as Record<string, unknown>).slice(0, 35);
    for (const [k, v] of entries) {
      out[k] = SENSITIVE_KEY_RE.test(k) ? "[REDACTED]" : redactClientValue(v, depth + 1);
    }
    return out;
  }
  return String(value).slice(0, 300);
}

function parseSafeBody(raw: unknown): unknown {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      return redactClientValue(JSON.parse(trimmed));
    } catch {
      return trimmed.slice(0, 400);
    }
  }
  if (typeof raw === "object") {
    return redactClientValue(raw);
  }
  return String(raw).slice(0, 300);
}

function flushApiLogs(useKeepalive = false): void {
  if (telemetryMockMode || !telemetryBaseUrl || typeof window === "undefined" || apiQueue.length === 0) {
    return;
  }
  const token = getToken();
  if (!token) {
    apiQueue = [];
    return;
  }
  const batch = apiQueue.splice(0, 35);
  try {
    void fetch(`${telemetryBaseUrl}/api/v2/analytics/telemetry/api-logs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ logs: batch }),
      keepalive: useKeepalive,
    }).catch(() => {
      // Never disrupt user flows
    });
  } catch {
    // ignore
  }
}

function flushErrors(useKeepalive = false): void {
  if (telemetryMockMode || !telemetryBaseUrl || typeof window === "undefined" || errQueue.length === 0) {
    return;
  }
  const token = getToken();
  if (!token) {
    errQueue = [];
    return;
  }
  const batch = errQueue.splice(0, 20);
  try {
    void fetch(`${telemetryBaseUrl}/api/v2/analytics/telemetry/errors`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ errors: batch }),
      keepalive: useKeepalive,
    }).catch(() => {
      // ignore
    });
  } catch {
    // ignore
  }
}

function scheduleApiFlush(): void {
  if (apiFlushTimer !== null || typeof window === "undefined") return;
  apiFlushTimer = window.setTimeout(() => {
    apiFlushTimer = null;
    flushApiLogs(false);
  }, API_FLUSH_MS);
}

function scheduleErrorFlush(): void {
  if (errFlushTimer !== null || typeof window === "undefined") return;
  errFlushTimer = window.setTimeout(() => {
    errFlushTimer = null;
    flushErrors(false);
  }, ERR_FLUSH_MS);
}

export function recordApiCall(entry: {
  method: string;
  rawPath: string;
  statusCode: number;
  durationMs: number;
  requestBody?: unknown;
  responseBody?: unknown;
  errorMessage?: string | null;
}): void {
  if (telemetryMockMode || typeof window === "undefined") return;
  // Strictly skip analytics/telemetry endpoints to prevent infinite loops
  if (entry.rawPath.includes("/api/v2/analytics/")) return;

  const [endpointPart, queryPart] = entry.rawPath.split("?");
  const routePath = window.location.pathname;
  const item: QueuedApiLog = {
    id: randomId("api"),
    sessionId: getAnalyticsSessionId(),
    batchId: getBatchIdFromPath(routePath),
    method: (entry.method || "GET").toUpperCase(),
    endpoint: endpointPart || "/unknown",
    queryParams: queryPart || null,
    routePath,
    statusCode: entry.statusCode,
    durationMs: Math.max(0, Math.round(entry.durationMs)),
    errorMessage: entry.errorMessage ? entry.errorMessage.slice(0, 400) : null,
    requestBody: parseSafeBody(entry.requestBody),
    responseBody: parseSafeBody(entry.responseBody),
    occurredAt: new Date().toISOString(),
  };

  if (apiQueue.length >= MAX_API_QUEUE) apiQueue.shift();
  apiQueue.push(item);

  // Flush immediately on server errors / network errors or when batch fills
  if (entry.statusCode === 0 || entry.statusCode >= 500 || apiQueue.length >= 12) {
    if (apiFlushTimer !== null) {
      window.clearTimeout(apiFlushTimer);
      apiFlushTimer = null;
    }
    flushApiLogs(false);
  } else {
    scheduleApiFlush();
  }
}

export function reportError(input: {
  source: TelemetryErrorSource;
  severity?: TelemetrySeverity;
  error?: unknown;
  errorName?: string;
  message?: string;
  stack?: string | null;
  componentStack?: string | null;
  metadata?: Record<string, unknown>;
  immediate?: boolean;
}): string {
  const id = randomId("err");
  if (telemetryMockMode || typeof window === "undefined") return id;

  const errObj = input.error instanceof Error ? input.error : null;
  const errorName = input.errorName || errObj?.name || "Error";
  const message =
    input.message ||
    errObj?.message ||
    (typeof input.error === "string" ? input.error : "Unexpected error");
  const stack = input.stack ?? errObj?.stack ?? null;
  const routePath = window.location.pathname;

  const event: QueuedErrorEvent = {
    id,
    sessionId: getAnalyticsSessionId(),
    batchId: getBatchIdFromPath(routePath),
    source: input.source,
    severity:
      input.severity ||
      (input.source === "error_boundary" || input.source === "chunk_load" ? "fatal" : "error"),
    errorName: errorName.slice(0, 120),
    message: String(message).slice(0, 1800),
    stack: stack ? String(stack).slice(0, 7500) : null,
    componentStack: input.componentStack ? String(input.componentStack).slice(0, 3800) : null,
    routePath,
    screenSize: `${window.innerWidth}x${window.innerHeight}`,
    metadata: input.metadata
      ? (redactClientValue(input.metadata) as Record<string, unknown>)
      : undefined,
    occurredAt: new Date().toISOString(),
  };

  if (errQueue.length >= MAX_ERR_QUEUE) errQueue.shift();
  errQueue.push(event);

  if (
    input.immediate ||
    event.severity === "fatal" ||
    input.source === "error_boundary" ||
    input.source === "chunk_load"
  ) {
    if (errFlushTimer !== null) {
      window.clearTimeout(errFlushTimer);
      errFlushTimer = null;
    }
    flushErrors(false);
  } else {
    scheduleErrorFlush();
  }

  return id;
}

export function installGlobalErrorListeners(): () => void {
  if (listenersInstalled || typeof window === "undefined") return () => {};
  listenersInstalled = true;

  const onWindowError = (event: ErrorEvent) => {
    // Ignore cross-origin script noise with no useful details
    if (!event.message && !event.error) return;
    const msg = event.message || event.error?.message || "Script error";
    const isChunk =
      msg.includes("Failed to fetch dynamically imported module") ||
      msg.includes("Loading chunk") ||
      msg.includes("Importing a module script failed");
    reportError({
      source: isChunk ? "chunk_load" : "window_error",
      severity: isChunk ? "fatal" : "error",
      error: event.error,
      message: msg,
      metadata: {
        filename: event.filename || null,
        lineno: event.lineno || null,
        colno: event.colno || null,
      },
    });
  };

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    // Skip duplicate logging for our own already-recorded API errors
    if (reason && typeof reason === "object" && (reason as any).__telemetryLogged) {
      return;
    }
    const msg =
      reason instanceof Error
        ? reason.message
        : typeof reason === "string"
        ? reason
        : "Unhandled promise rejection";
    const isChunk =
      msg.includes("Failed to fetch dynamically imported module") ||
      msg.includes("Loading chunk");
    reportError({
      source: isChunk ? "chunk_load" : "unhandled_rejection",
      severity: isChunk ? "fatal" : "error",
      error: reason instanceof Error ? reason : undefined,
      message: msg,
    });
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") {
      flushApiLogs(true);
      flushErrors(true);
    }
  };
  const onPageHide = () => {
    flushApiLogs(true);
    flushErrors(true);
  };

  window.addEventListener("error", onWindowError);
  window.addEventListener("unhandledrejection", onUnhandledRejection);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", onPageHide);

  return () => {
    listenersInstalled = false;
    window.removeEventListener("error", onWindowError);
    window.removeEventListener("unhandledrejection", onUnhandledRejection);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", onPageHide);
    if (apiFlushTimer !== null) {
      window.clearTimeout(apiFlushTimer);
      apiFlushTimer = null;
    }
    if (errFlushTimer !== null) {
      window.clearTimeout(errFlushTimer);
      errFlushTimer = null;
    }
  };
}
