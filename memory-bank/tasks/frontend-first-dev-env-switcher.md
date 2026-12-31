# Task: Frontend-First Rule & Local Dev Environment Switcher

**Status:** `done`
**Date:** 2026-12-31

## What Changed
1. **Strict Frontend-First, Local-JSON-First AI Rule**
   - Added `.agents/rules/frontend-first-mock-json.md` enforcing Phase 1 (NO backend edits, local JSON mock data in `src/data/` first, complete UI/flows on mock JSON, explicit approval gate) before Phase 2 (backend alignment).
   - Linked the rule in root `AGENTS.md` under **Always** and **Never** (keeping `AGENTS.md` at 56 lines, well under the 100-line budget).

2. **Local-Only Dev Environment Banner & Backend Switcher**
   - Added `src/lib/devEnv.ts` with 4 modes: `json` (**default**, backend OFF, No DB), `local`, `staging`, `production`. Selection persists in `localStorage` (`unisole_dev_env_mode`).
   - Added `src/components/layout/DevEnvBanner.tsx` showing `LOCAL DEV` badge, active Backend, active DB, and one-click switcher buttons (`JSON | Local | Staging | Prod`).
   - Wired `src/lib/v2Api.ts` to read `getDevEnvConfig()` only when `import.meta.env.DEV` is true.
   - Mounted `{import.meta.env.DEV && <DevEnvBanner />}` in `src/App.tsx` so Vite completely strips it from staging/production builds.
   - Added `src/vite-env.d.ts` (`/// <reference types="vite/client" />`) for `import.meta.env` TypeScript types.

3. **Backend Contract Sync Status (Partial)**
   - Updated `docs/contracts/sync-status.json` and `AGENTS.md` `BACKEND_CONTRACT_SYNC` block to `unisole-skill-ai-labs/unisole-engine` commit `a4698dc` (`status: "partial-sync"`, since `docs/contracts/openapi.yaml` does not yet exist in `unisole-engine`).

4. **Zero Schema & Flow Drift Guard + Auth Parity Fix**
   - Added Zero Schema & Flow Drift rule to `.agents/rules/frontend-first-mock-json.md` and `AGENTS.md`.
   - Added drift warning check in `scripts/check-context-sync.sh` when `docs/contracts/` changes without `src/data/` or `src/types/`.
   - Fixed auto-login & role-guard bypass in `src/App.tsx` (`if (!isMockMode && !authUser)` → `if (!authUser)`, removed `if (isMockMode) return children;` in `RoleRoute`).

## Deferred Follow-Up (Agreed for Later)
- **Root cause of Login Page drift (local vs Staging/Prod):** `LoginScreen` calls `GET /api/auth/methods` (`AuthMethodsResponse.passwordLoginEnabled`). Staging/Prod return `passwordLoginEnabled: true`; local/mock currently lacks that response so password login is hidden.
- **Planned Solution:**
  1. Move mocking to the API layer (`mockHandlers` map in `src/lib/v2Api.ts`, or MSW later) so UI components never branch on `isMockMode`.
  2. Store sanitized response fixtures under `src/data/mocks/*.json` (starting with `auth-methods.json`: `{ "passwordLoginEnabled": true, "otpEnabled": true }`).
  3. Eventually add `npm run sync:mocks` + `openapi-typescript` so mock JSON fixtures are type-checked against `docs/contracts/openapi.yaml`.

## Verification
- `npm run build` (`tsc --noEmit && vite build`) → Passed (`dist/` built cleanly).
- `./scripts/check-context-sync.sh` → `OK: Context sync check passed.`
