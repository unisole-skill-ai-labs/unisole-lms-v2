import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { API_BASE, TOKEN_STORAGE_KEY } from "@/lib/v2Api";

type ProbeStatus = "OK" | "FAIL" | "NOT_CONFIGURED";

interface ApiProbeResult {
  id: string;
  name: string;
  status: ProbeStatus;
  authMode: "OAUTH2" | "SERVICE_ACCOUNT_DWD" | "NONE";
  httpStatus?: number;
  latencyMs: number;
  summary: string;
  requiredScope: string;
  error?: string;
  fixHint?: string;
}

interface EnvVarStatus {
  name: string;
  set: boolean;
  preview: string;
  category: string;
  requiredFor: string;
}

interface ScopeStatus {
  scope: string;
  label: string;
  grantedInOAuth: boolean;
  neededFor: string;
}

interface AccessMatrixRow {
  capability: string;
  superAdminCanDo: boolean;
  currentAppStatus: "WORKING" | "MISSING_SCOPE" | "MISSING_SA_SETUP" | "ERROR";
  reason: string;
}

interface DiagnosticsReport {
  timestamp: string;
  sdk: { package: string; loaded: boolean };
  summary: {
    totalProbes: number;
    working: number;
    failing: number;
    notConfigured: number;
    activeAuthModes: string[];
  };
  authFlow: {
    currentOAuth2: {
      configured: boolean;
      email: string | null;
      grantedScopes: string[];
      expiresInSec: number | null;
      description: string;
    };
    serviceAccountDwd: {
      configured: boolean;
      saEmail: string | null;
      saClientId: string | null;
      adminImpersonationEmail: string | null;
      loadError: string | null;
      description: string;
    };
  };
  envVars: EnvVarStatus[];
  scopeChecklist: ScopeStatus[];
  probes: ApiProbeResult[];
  superAdminAccessMatrix: AccessMatrixRow[];
}

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token && token !== "mock-token") {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage errors
  }
  return headers;
}

function statusBadgeClass(status: string): string {
  if (status === "OK" || status === "WORKING") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (status === "FAIL" || status === "ERROR" || status === "MISSING_SCOPE") {
    return "bg-rose-50 text-rose-700 border-rose-200";
  }
  return "bg-amber-50 text-amber-700 border-amber-200";
}

const Badge: React.FC<{ value: string }> = ({ value }) => (
  <span
    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusBadgeClass(
      value
    )}`}
  >
    {value}
  </span>
);

export const AdminGoogleWorkspaceScreen: React.FC = () => {
  const [report, setReport] = useState<DiagnosticsReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [hostEmail, setHostEmail] = useState("");
  const [accessType, setAccessType] = useState<"OPEN" | "TRUSTED" | "RESTRICTED">("OPEN");
  const [autoRecord, setAutoRecord] = useState(true);
  const [autoTranscribe, setAutoTranscribe] = useState(true);
  const [testRunning, setTestRunning] = useState(false);
  const [testOutput, setTestOutput] = useState<string>(
    "Click a test button below to inspect the live response from unisole-engine..."
  );

  const loadDiagnostics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/google-workspace/diagnostics`, {
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || `HTTP ${res.status}`);
      }
      setReport(data as DiagnosticsReport);
    } catch (err: any) {
      setError(err?.message || "Failed to load diagnostics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDiagnostics();
  }, [loadDiagnostics]);

  const handleListUsers = async () => {
    setTestRunning(true);
    setTestOutput(`Calling GET ${API_BASE}/api/google-workspace/users ...`);
    try {
      const res = await fetch(`${API_BASE}/api/google-workspace/users`, {
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      setTestOutput(JSON.stringify(data, null, 2));
    } catch (err: any) {
      setTestOutput(`Error: ${err?.message || "Request failed"}`);
    } finally {
      setTestRunning(false);
    }
  };

  const handleCreateTestMeet = async () => {
    setTestRunning(true);
    setTestOutput(`Calling POST ${API_BASE}/api/google-workspace/test-meet ...`);
    try {
      const res = await fetch(`${API_BASE}/api/google-workspace/test-meet`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          hostEmail: hostEmail.trim() || undefined,
          accessType,
          autoRecord,
          autoTranscribe,
        }),
      });
      const data = await res.json();
      setTestOutput(JSON.stringify(data, null, 2));
    } catch (err: any) {
      setTestOutput(`Error: ${err?.message || "Request failed"}`);
    } finally {
      setTestRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Google Workspace Diagnostics</h1>
          <p className="text-xs text-slate-500">
            Backend: <code className="rounded bg-slate-100 px-1 py-0.5">{API_BASE}</code>
            {report && (
              <>
                {" "}
                · SDK: <code className="rounded bg-slate-100 px-1 py-0.5">{report.sdk.package}</code>
                {" "}
                · Active auth:{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5">
                  {report.summary.activeAuthModes.join(", ") || "NONE"}
                </code>
              </>
            )}
          </p>
        </div>
        <button
          onClick={() => void loadDiagnostics()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          {loading ? "Checking..." : "Refresh Diagnostics"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <strong>Failed to reach diagnostics API:</strong> {error}
          <div className="mt-1 text-rose-600">
            Make sure <code>unisole-engine</code> is running at <code>{API_BASE}</code>.
          </div>
        </div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Working APIs", value: report.summary.working, color: "text-emerald-600" },
              { label: "Failing APIs", value: report.summary.failing, color: "text-rose-600" },
              { label: "Not Configured", value: report.summary.notConfigured, color: "text-amber-600" },
              { label: "Total Checks", value: report.summary.totalProbes, color: "text-slate-900" },
            ].map((card) => (
              <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">{card.label}</div>
                <div className={`mt-1 text-2xl font-bold ${card.color}`}>{card.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Auth Flow #1 — OAuth2 Refresh Token</h2>
                <Badge value={report.authFlow.currentOAuth2.configured ? "OK" : "NOT_CONFIGURED"} />
              </div>
              <p className="text-xs text-slate-500">{report.authFlow.currentOAuth2.description}</p>
              <div className="text-xs text-slate-700">
                <strong>Account:</strong>{" "}
                <code className="rounded bg-slate-100 px-1">
                  {report.authFlow.currentOAuth2.email || "See Drive API probe below"}
                </code>
              </div>
              <div className="text-xs text-slate-700">
                <strong>Granted Scopes:</strong>
                <div className="mt-1 space-y-1">
                  {report.authFlow.currentOAuth2.grantedScopes.length > 0 ? (
                    report.authFlow.currentOAuth2.grantedScopes.map((s) => (
                      <div key={s}>
                        <code className="rounded bg-slate-100 px-1 text-[11px]">{s}</code>
                      </div>
                    ))
                  ) : (
                    <span className="text-slate-400">None</span>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Auth Flow #2 — Service Account + DWD</h2>
                <Badge value={report.authFlow.serviceAccountDwd.configured ? "OK" : "NOT_CONFIGURED"} />
              </div>
              <p className="text-xs text-slate-500">{report.authFlow.serviceAccountDwd.description}</p>
              <div className="text-xs text-slate-700">
                <strong>SA Email:</strong>{" "}
                <code className="rounded bg-slate-100 px-1">
                  {report.authFlow.serviceAccountDwd.saEmail || "—"}
                </code>
              </div>
              <div className="text-xs text-slate-700">
                <strong>Admin Impersonation:</strong>{" "}
                <code className="rounded bg-slate-100 px-1">
                  {report.authFlow.serviceAccountDwd.adminImpersonationEmail || "—"}
                </code>
              </div>
              {report.authFlow.serviceAccountDwd.loadError && (
                <div className="text-xs text-rose-600">
                  <strong>Load error:</strong> {report.authFlow.serviceAccountDwd.loadError}
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">
              Live API Probes
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-medium">API / Check</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Auth</th>
                  <th className="px-4 py-2 font-medium">Result / Fix Hint</th>
                  <th className="px-4 py-2 font-medium">ms</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.probes.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 align-top">
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      <code className="text-[11px] text-slate-400">{p.requiredScope}</code>
                    </td>
                    <td className="px-4 py-2.5 align-top">
                      <Badge value={p.status} />
                      {p.httpStatus && <div className="mt-0.5 text-[11px] text-slate-400">HTTP {p.httpStatus}</div>}
                    </td>
                    <td className="px-4 py-2.5 align-top">
                      <code className="text-[11px]">{p.authMode}</code>
                    </td>
                    <td className="px-4 py-2.5 align-top text-slate-700">
                      <div>{p.summary}</div>
                      {p.fixHint && (
                        <div className="mt-1 text-[11px] text-slate-500">
                          <strong>Fix:</strong> {p.fixHint}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 align-top text-slate-500">{p.latencyMs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">
              Super Admin Access Matrix
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Capability</th>
                  <th className="px-4 py-2 font-medium">Super Admin?</th>
                  <th className="px-4 py-2 font-medium">Current App Status</th>
                  <th className="px-4 py-2 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.superAdminAccessMatrix.map((r) => (
                  <tr key={r.capability}>
                    <td className="px-4 py-2.5 text-slate-800">{r.capability}</td>
                    <td className="px-4 py-2.5">
                      <Badge value={r.superAdminCanDo ? "OK" : "FAIL"} />
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge value={r.currentAppStatus} />
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{r.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">
                Environment Variables (Masked)
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Variable</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                    <th className="px-4 py-2 font-medium">Preview</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.envVars.map((e) => (
                    <tr key={e.name}>
                      <td className="px-4 py-2 align-top">
                        <code className="font-semibold text-slate-800">{e.name}</code>
                        <div className="text-[11px] text-slate-400">{e.requiredFor}</div>
                      </td>
                      <td className="px-4 py-2 align-top">
                        <Badge value={e.set ? "OK" : "NOT_CONFIGURED"} />
                      </td>
                      <td className="px-4 py-2 align-top">
                        <code className="text-[11px] text-slate-600">{e.preview}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">
                Scopes Checklist (OAuth2 vs Required)
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Scope</th>
                    <th className="px-4 py-2 font-medium">In OAuth2?</th>
                    <th className="px-4 py-2 font-medium">Needed For</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.scopeChecklist.map((s) => (
                    <tr key={s.scope}>
                      <td className="px-4 py-2 align-top">
                        <div className="font-semibold text-slate-800">{s.label}</div>
                        <code className="text-[11px] text-slate-400">{s.scope}</code>
                      </td>
                      <td className="px-4 py-2 align-top">
                        <Badge value={s.grantedInOAuth ? "OK" : "NOT_CONFIGURED"} />
                      </td>
                      <td className="px-4 py-2 align-top text-slate-600">{s.neededFor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">Interactive Tests</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void handleListUsers()}
            disabled={testRunning}
            className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
          >
            List Workspace Users (Admin SDK)
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={hostEmail}
            onChange={(e) => setHostEmail(e.target.value)}
            placeholder="Host email (optional, defaults to admin email)"
            className="min-w-[240px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
          <select
            value={accessType}
            onChange={(e) => setAccessType(e.target.value as "OPEN" | "TRUSTED" | "RESTRICTED")}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          >
            <option value="OPEN">OPEN (no knocking)</option>
            <option value="TRUSTED">TRUSTED</option>
            <option value="RESTRICTED">RESTRICTED</option>
          </select>
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={autoRecord}
              onChange={(e) => setAutoRecord(e.target.checked)}
            />
            Auto-Record
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={autoTranscribe}
              onChange={(e) => setAutoTranscribe(e.target.checked)}
            />
            Auto-Transcribe
          </label>
          <button
            onClick={() => void handleCreateTestMeet()}
            disabled={testRunning}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            Create Test Meet Space
          </button>
        </div>
        <pre className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-3 text-[11px] text-slate-100">
          {testOutput}
        </pre>
      </div>
    </div>
  );
};
