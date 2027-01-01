import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ExternalLink, RefreshCw } from "lucide-react";
import { USE_MOCK_DATA, v2Api } from "@/lib/v2Api";

const ENV_BOT_USERNAME = String(
  (import.meta as any).env?.VITE_TELEGRAM_BOT_USERNAME || ""
)
  .trim()
  .replace(/^@/, "");

const MOCK_DEFAULT_BOT_USERNAME = ENV_BOT_USERNAME || "unisole_nep_test_bot";

export interface TelegramBotStatus {
  botUsername: string;
  telegramUrl: string | null;
  linked: boolean;
  handle: string | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useTelegramBotStatus(options: {
  initialLinked: boolean;
  initialHandle?: string | null;
  masquerade?: boolean;
  onLinked?: (handle: string | null) => void;
}): TelegramBotStatus {
  const { initialLinked, initialHandle = null, masquerade = false, onLinked } = options;
  const [linked, setLinked] = useState(initialLinked);
  const [handle, setHandle] = useState<string | null>(initialHandle);
  const [botUsername, setBotUsername] = useState<string>(
    USE_MOCK_DATA ? MOCK_DEFAULT_BOT_USERNAME : ENV_BOT_USERNAME
  );
  const [deepLinkUrl, setDeepLinkUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(!USE_MOCK_DATA && !masquerade);
  const [error, setError] = useState<string | null>(null);
  const onLinkedRef = useRef(onLinked);
  const initialLinkedRef = useRef(initialLinked);

  useEffect(() => {
    onLinkedRef.current = onLinked;
  }, [onLinked]);

  useEffect(() => {
    initialLinkedRef.current = initialLinked;
    setLinked(initialLinked);
  }, [initialLinked]);

  useEffect(() => {
    setHandle(initialHandle);
  }, [initialHandle]);

  const fetchStatus = useCallback(async () => {
    if (USE_MOCK_DATA) {
      setBotUsername(MOCK_DEFAULT_BOT_USERNAME);
      setLoading(false);
      setError(null);
      return;
    }
    if (masquerade) {
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await v2Api.getTelegramMe();
      const cleanBot = String(res.botUsername || "").trim().replace(/^@/, "");
      if (cleanBot) setBotUsername(cleanBot);
      const isLinked = Boolean(res.telegramLinked);
      const cleanHandle = res.telegramUsername
        ? `@${res.telegramUsername.replace(/^@/, "")}`
        : null;
      setLinked(isLinked);
      setHandle(cleanHandle);
      if (!isLinked) {
        v2Api
          .createTelegramDeepLink()
          .then((dl) => {
            if (dl?.telegramUrl) setDeepLinkUrl(dl.telegramUrl);
          })
          .catch(() => {});
      } else {
        setDeepLinkUrl(null);
      }
      if (isLinked && !initialLinkedRef.current && onLinkedRef.current) {
        onLinkedRef.current(cleanHandle);
      }
    } catch {
      setError("Could not reach the Telegram service right now.");
    } finally {
      setLoading(false);
    }
  }, [masquerade]);

  useEffect(() => {
    let active = true;
    if (USE_MOCK_DATA || masquerade) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    v2Api
      .getTelegramMe()
      .then((res) => {
        if (!active) return;
        const cleanBot = String(res.botUsername || "").trim().replace(/^@/, "");
        if (cleanBot) setBotUsername(cleanBot);
        const isLinked = Boolean(res.telegramLinked);
        const cleanHandle = res.telegramUsername
          ? `@${res.telegramUsername.replace(/^@/, "")}`
          : null;
        setLinked(isLinked);
        setHandle(cleanHandle);
        if (!isLinked) {
          v2Api
            .createTelegramDeepLink()
            .then((dl) => {
              if (active && dl?.telegramUrl) setDeepLinkUrl(dl.telegramUrl);
            })
            .catch(() => {});
        }
        if (isLinked && !initialLinkedRef.current && onLinkedRef.current) {
          onLinkedRef.current(cleanHandle);
        }
      })
      .catch(() => {
        if (!active) return;
        setError("Could not reach the Telegram service right now.");
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [masquerade]);

  const telegramUrl = masquerade
    ? null
    : deepLinkUrl || (botUsername ? `https://t.me/${botUsername}?start=link` : null);

  return {
    botUsername,
    telegramUrl,
    linked,
    handle,
    loading,
    error,
    refresh: fetchStatus,
  };
}

interface TelegramConnectBannerProps {
  title?: string;
  phone?: string | null;
  masquerade?: boolean;
  status: TelegramBotStatus;
  showRefresh?: boolean;
  className?: string;
}

export const TelegramConnectBanner: React.FC<TelegramConnectBannerProps> = ({
  title = "Telegram not linked — you are missing important updates",
  phone,
  masquerade = false,
  status,
  showRefresh = false,
  className = "",
}) => {
  const { botUsername, telegramUrl, loading, error, refresh } = status;
  const displayPhone = phone?.trim();

  return (
    <div
      role="alert"
      className={`flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-amber-950 shadow-sm sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-amber-900">{title}</p>
          <p className="text-xs leading-relaxed text-amber-800">
            {masquerade ? (
              "Linking is disabled while previewing as a student."
            ) : (
              <>
                Connect{" "}
                {botUsername ? (
                  <strong className="font-semibold text-amber-950">@{botUsername}</strong>
                ) : (
                  "Telegram"
                )}{" "}
                to get live class links, announcements, and reminders directly via DM. Tap{" "}
                <strong className="font-semibold text-amber-950">Connect Telegram</strong> and press{" "}
                <strong className="font-semibold text-amber-950">Start</strong> — works even if your
                Telegram number is different from your registered number
                {displayPhone ? (
                  <>
                    {" "}
                    (<strong className="font-semibold text-amber-950">{displayPhone}</strong>)
                  </>
                ) : null}
                .
              </>
            )}
          </p>
          {error && !telegramUrl && !masquerade && (
            <p className="text-xs font-medium text-red-700">{error}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:pl-3">
        {masquerade ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-200/70 px-3.5 py-2 text-xs font-semibold text-amber-900 opacity-75">
            <ExternalLink className="h-3.5 w-3.5" />
            Disabled in Masquerade
          </span>
        ) : telegramUrl ? (
          <a
            href={telegramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Connect Telegram
          </a>
        ) : loading ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-200/70 px-3.5 py-2 text-xs font-semibold text-amber-900">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            Loading link...
          </span>
        ) : (
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        )}

        {showRefresh && !masquerade && !USE_MOCK_DATA && telegramUrl && (
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Check Status
          </button>
        )}
      </div>
    </div>
  );
};
