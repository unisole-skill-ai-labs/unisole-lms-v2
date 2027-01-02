import { API_BASE, USE_MOCK_DATA, getStoredToken } from "@/lib/v2Api";

export type AnalyticsCategory =
  | "auth"
  | "navigation"
  | "click"
  | "learning"
  | "communication"
  | "admin"
  | "system"
  | "engagement";

interface QueuedEvent {
  id: string;
  eventName: string;
  eventCategory: AnalyticsCategory;
  routePath: string | null;
  targetLabel?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  batchId?: string | null;
  metadata?: Record<string, unknown>;
  occurredAt: string;
}

const SESSION_KEY = "unisole_analytics_session_id";
const FLUSH_INTERVAL_MS = 5000;
const FLUSH_BATCH_SIZE = 20;
const MAX_QUEUE_SIZE = 100;

let queue: QueuedEvent[] = [];
let flushTimer: number | null = null;
let installed = false;
let lastClickAt = 0;
let lastPagePath = "";
let entryPathCaptured: string | null = null;

function randomId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

export function getAnalyticsSessionId(): string {
  if (typeof window === "undefined") return randomId("sess");
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const next = randomId("sess");
    window.sessionStorage.setItem(SESSION_KEY, next);
    return next;
  } catch {
    return randomId("sess");
  }
}

export function resetAnalyticsSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage errors
  }
  entryPathCaptured = null;
}

function getBatchIdFromPath(path: string): string | null {
  const m = path.match(/^\/batches\/([^/?#]+)/);
  if (!m || m[1] === "new") return null;
  return decodeURIComponent(m[1]);
}

function buildSessionPayload(batchId?: string | null) {
  if (typeof window === "undefined") {
    return { id: getAnalyticsSessionId() };
  }
  if (!entryPathCaptured) {
    entryPathCaptured = window.location.pathname;
  }
  let timezone: string | null = null;
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    timezone = null;
  }
  return {
    id: getAnalyticsSessionId(),
    screenSize: `${window.innerWidth}x${window.innerHeight}`,
    language: navigator.language || null,
    timezone,
    entryPath: entryPathCaptured,
    batchId: batchId || getBatchIdFromPath(window.location.pathname),
  };
}

export function flushAnalytics(useKeepalive = false): void {
  if (USE_MOCK_DATA || typeof window === "undefined" || queue.length === 0) {
    return;
  }
  const token = getStoredToken();
  if (!token) {
    // Drop unauthenticated queue to avoid leaking across users
    queue = [];
    return;
  }

  const batch = queue.splice(0, 50);
  const lastBatchId =
    [...batch].reverse().find((e) => e.batchId)?.batchId ||
    getBatchIdFromPath(window.location.pathname);

  const payload = JSON.stringify({
    session: buildSessionPayload(lastBatchId),
    events: batch,
  });

  try {
    void fetch(`${API_BASE}/api/v2/analytics/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: payload,
      keepalive: useKeepalive,
    }).catch(() => {
      // Fire-and-forget: never disrupt user flows
    });
  } catch {
    // ignore network errors
  }
}

function scheduleFlush(): void {
  if (flushTimer !== null || typeof window === "undefined") return;
  flushTimer = window.setTimeout(() => {
    flushTimer = null;
    flushAnalytics(false);
  }, FLUSH_INTERVAL_MS);
}

export function trackEvent(
  eventName: string,
  options?: {
    category?: AnalyticsCategory;
    routePath?: string;
    targetLabel?: string;
    entityType?: string;
    entityId?: string;
    batchId?: string | null;
    metadata?: Record<string, unknown>;
    immediate?: boolean;
  }
): void {
  if (USE_MOCK_DATA || typeof window === "undefined") return;
  const routePath = options?.routePath ?? window.location.pathname;
  const item: QueuedEvent = {
    id: randomId("evt"),
    eventName,
    eventCategory: options?.category || "engagement",
    routePath,
    targetLabel: options?.targetLabel || null,
    entityType: options?.entityType || null,
    entityId: options?.entityId || null,
    batchId: options?.batchId ?? getBatchIdFromPath(routePath),
    metadata: options?.metadata,
    occurredAt: new Date().toISOString(),
  };

  if (queue.length >= MAX_QUEUE_SIZE) {
    queue.shift();
  }
  queue.push(item);

  if (options?.immediate || queue.length >= FLUSH_BATCH_SIZE) {
    if (flushTimer !== null) {
      window.clearTimeout(flushTimer);
      flushTimer = null;
    }
    flushAnalytics(false);
  } else {
    scheduleFlush();
  }
}

export function trackPageView(pathname: string): void {
  if (!pathname || pathname === lastPagePath) return;
  lastPagePath = pathname;
  trackEvent("page_view", {
    category: "navigation",
    routePath: pathname,
    batchId: getBatchIdFromPath(pathname),
  });
}

export function trackLogin(portal: "student" | "staff", role: string): void {
  resetAnalyticsSession();
  trackEvent("login_success", {
    category: "auth",
    metadata: { portal, role },
    immediate: true,
  });
}

function getClickableLabel(el: HTMLElement): string | null {
  const explicit = el.getAttribute("data-track");
  if (explicit) return explicit.slice(0, 100);
  const aria = el.getAttribute("aria-label");
  if (aria) return aria.trim().slice(0, 80);
  const rawTxt =
    typeof el.innerText === "string" && el.innerText.trim()
      ? el.innerText
      : el.textContent || "";
  const txt = rawTxt.trim().replace(/\s+/g, " ");
  if (txt) return txt.slice(0, 80);
  return null;
}

export function installAnalyticsListeners(): () => void {
  if (installed || typeof window === "undefined") return () => {};
  installed = true;

  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") {
      flushAnalytics(true);
    }
  };
  const onPageHide = () => flushAnalytics(true);

  const onClick = (ev: MouseEvent) => {
    const now = Date.now();
    // Light throttle so rapid double-clicks don't spam the queue
    if (now - lastClickAt < 250) return;
    const rawTarget = ev.target as HTMLElement | null;
    if (!rawTarget) return;
    const el = rawTarget.closest("[data-track], button, a[href]") as HTMLElement | null;
    if (!el) return;
    const label = getClickableLabel(el);
    if (!label) return;
    lastClickAt = now;
    const explicit = el.getAttribute("data-track");
    const href = el instanceof HTMLAnchorElement ? el.getAttribute("href") : null;
    trackEvent(explicit ? `click_${explicit.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 50)}` : "ui_click", {
      category: "click",
      targetLabel: label,
      metadata: href ? { href: href.slice(0, 160) } : undefined,
    });
  };

  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", onPageHide);
  document.addEventListener("click", onClick, true);

  return () => {
    installed = false;
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", onPageHide);
    document.removeEventListener("click", onClick, true);
    if (flushTimer !== null) {
      window.clearTimeout(flushTimer);
      flushTimer = null;
    }
  };
}
