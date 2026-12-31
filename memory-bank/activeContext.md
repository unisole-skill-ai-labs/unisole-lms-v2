# Active Context — Unisole LMS v2 (Frontend Repo)

> **Scope rule:** Keep this file strictly for **shared sprint focus, current state, and open team decisions**.
> For individual features/PRs, create `memory-bank/tasks/<ticket-or-slug>.md` to avoid Git merge conflicts.

**Last updated:** 2026-12-31

## Central Theme
**Always-Alive AI Context Across 2 Repos:** Every developer and AI agent (frontend or backend) must always have fresh, accurate, synced context — enforced via AI rituals, local scripts, PR gates, automated cross-repo contract PRs, and weekly staleness audits.

## Architecture Pivot (Updated 2026-12-30)
- **Two Separate Repos (NOT a monorepo):**
  1. **Frontend Repo (`unisole-lms-v2` — this repo):** New v2 UI/UX.
  2. **Existing Backend Repo (separate):** Reused backend API, DB, auth, and business logic.
- Recorded in [../docs/adr/0003-two-repo-live-context-sync.md](../docs/adr/0003-two-repo-live-context-sync.md).

## Where Things Stand Right Now
- **tldraw Wireframe Board ("Sys Design"):** https://www.tldraw.com/f/BGtTkxjvn7t2CHXpugLGk
  - Restored cleanly to **`703` shapes** (`cluster:1pffxbc`, bounds `x:100, y:55, w:11231, h:17545`).
  - Admin/Mentor tree on left, Student/Learner Portal side-by-side on right, including user-added **`masquarde leraner`** arrow (`Student Profile Screen` → `Student Dashboard Screen`).
  - Earlier red legacy-LMS additions (332 shapes) were intentionally removed — v2 UI stays focused on our own design.
- **Frontend Remote Repo:** https://github.com/unisole-skill-ai-labs/unisole-lms-v2
- **Live Context & Sync Infrastructure:**
  - `AGENTS.md` (auto-stamped backend contract block), thin tool pointers, `memory-bank/`, `docs/contracts/`, `docs/architecture/`, `scripts/check-context-sync.{ps1,sh}`, and GitHub Actions (`architecture-guard.yml`, `consume-backend-contract.yml`, `context-staleness-audit.yml`) are all ready.
  - Drop-in backend setup kit is ready at `docs/guides/backend-repo-setup.md`.
- **Frontend-First Rule & Local Dev Switcher (Added 2026-12-31):**
  - Strict AI rule `.agents/rules/frontend-first-mock-json.md` (linked from `AGENTS.md`) locks Phase 1 to **Frontend + Local JSON Mock only** (NO backend edits until explicit frontend approval).
  - Local-only `DevEnvBanner` (`src/components/layout/DevEnvBanner.tsx`, `src/lib/devEnv.ts`) gives one-click switching between `JSON` (default, backend OFF), `Local`, `Staging`, and `Prod` — strictly gated by `import.meta.env.DEV` so production/staging builds stay clean.
  - Details recorded in `memory-bank/tasks/frontend-first-dev-env-switcher.md`.

## Open Decisions (Need Team Input)
1. **Exact existing backend repo:** `unisole-skill-ai-labs/unisole-engine` (confirmed; audited existing services & routes).
2. **Frontend tech stack:** Locked via `ADR-0004` (React 18 + TypeScript + Vite + Tailwind + React Router v6).
3. **First backend `openapi.yaml` + `backend-summary.md`:** To be published from `unisole-engine` alongside additive `/api/v2/*` facade routes.
4. **Diagram tool final choice** (`Mermaid` + `D2` recommended; optional `Structurizr C4` later).
5. **Program-conditional feature rules** (deferred until core v2 design is locked).
6. **Remote GitHub repos & branch protection** (enable required checks `Context & Architecture Guard` + `CODEOWNERS`).

## Immediate Next Steps
1. Approve the **Non-Breaking `/api/v2/*` Backend Integration Plan** (reusing existing `unisole-engine` services + adding only missing tables/endpoints: `batch_messages`, `mentor_ratings`, `/api/v2/*` router).
2. Publish `openapi.yaml` + `backend-summary.md` from `unisole-engine` → `unisole-lms-v2/docs/contracts/`.
3. Wire `unisole-lms-v2` API client phase-by-phase behind `VITE_USE_MOCK` toggle (Auth/Masquerade → Mentors → Batches/Students → Lectures/Materials → Assignments/Logbooks → Inbox/Broadcasts → Student Portal).
