export type DevEnvMode = "json" | "local" | "staging" | "production";

export interface DevEnvConfig {
  mode: DevEnvMode;
  label: string;
  backendLabel: string;
  dbLabel: string;
  apiBaseUrl: string;
  useMock: boolean;
  tone: "emerald" | "blue" | "amber" | "red";
}

export const DEV_ENV_STORAGE_KEY = "unisole_dev_env_mode";

export const DEV_ENV_CONFIGS: Record<DevEnvMode, DevEnvConfig> = {
  json: {
    mode: "json",
    label: "JSON",
    backendLabel: "JSON Mock (Backend OFF)",
    dbLabel: "No DB (JSON only)",
    apiBaseUrl: "http://localhost:3000",
    useMock: true,
    tone: "emerald",
  },
  local: {
    mode: "local",
    label: "Local",
    backendLabel: "Local Backend",
    dbLabel: "Local DB",
    apiBaseUrl: "http://localhost:3000",
    useMock: false,
    tone: "blue",
  },
  staging: {
    mode: "staging",
    label: "Staging",
    backendLabel: "Staging Backend",
    dbLabel: "Staging DB",
    apiBaseUrl: "https://stg.engine.unisole.org",
    useMock: false,
    tone: "amber",
  },
  production: {
    mode: "production",
    label: "Prod",
    backendLabel: "Production Backend",
    dbLabel: "Production DB",
    apiBaseUrl: "https://api.unisole.org",
    useMock: false,
    tone: "red",
  },
};

export function getDevEnvMode(): DevEnvMode {
  if (!import.meta.env.DEV || typeof window === "undefined") {
    return "json";
  }
  const saved = window.localStorage.getItem(DEV_ENV_STORAGE_KEY);
  if (saved && saved in DEV_ENV_CONFIGS) {
    return saved as DevEnvMode;
  }
  // Default is always JSON mock — normal backend stays OFF by default
  return "json";
}

export function getDevEnvConfig(): DevEnvConfig {
  return DEV_ENV_CONFIGS[getDevEnvMode()];
}

export function setDevEnvMode(mode: DevEnvMode): void {
  if (!import.meta.env.DEV || typeof window === "undefined") return;
  window.localStorage.setItem(DEV_ENV_STORAGE_KEY, mode);
  window.location.reload();
}
