# AGENTS.md — Unisole LMS v2 (Frontend Repo)

> **Instruction budget:** Keep under **100 lines**. Enforced by `.github/workflows/architecture-guard.yml`.
> **Architecture:** **2-Repo Setup** — this repo is the **v2 Frontend**. Backend lives in the **existing backend repo** (reused). Never guess backend endpoints.

## 1. Commands
- Install / Dev / Build / Typecheck: `npm install` · `npm run dev` (port `5175`) · `npm run build` · `npm run typecheck`
- Generate API client types: `TBD` (from `docs/contracts/openapi.yaml`)
- Local context check: `./scripts/check-context-sync.ps1` (Windows) or `./scripts/check-context-sync.sh`

## 2. Active Backend Contract (Auto-Synced — Do Not Hand-Edit)
<!-- BACKEND_CONTRACT_SYNC:START -->
- **Source Repo:** `unisole-skill-ai-labs/unisole-engine`
- **Synced Commit:** `a4698dc`
- **Last Synced:** `2026-12-31T12:22:47Z`
- **Contract Files:** `docs/contracts/openapi.yaml` (missing in backend repo) · `docs/contracts/backend-summary.md` · `docs/contracts/sync-status.json`
<!-- BACKEND_CONTRACT_SYNC:END -->

## 3. Session Start Checklist (Every Task — Mandatory)
1. Read `memory-bank/activeContext.md` + your branch task file `memory-bank/tasks/<ticket-slug>.md`.
2. Read `memory-bank/systemPatterns.md` (core UX principles — never violate silently).
3. Read `docs/contracts/backend-summary.md` & `docs/contracts/openapi.yaml` before touching any API call or type.
4. Read the relevant `docs/architecture/` file & `docs/adr/` records if changing screens, routes, or flows.

## 4. Boundaries (Always / Ask First / Never)

### Always
- **STRICT Frontend-First (Local JSON First):** Define frontend-driven local JSON mock data under `src/data/` first, complete all UI/flows on it, and get **explicit approval** before any backend work. See `.agents/rules/frontend-first-mock-json.md`.
- **Zero Schema & Flow Drift:** Keep `src/data/` mock JSON & `src/types/` strictly in sync with `docs/contracts/` and real backend flows (incl. Login/Auth — no auto-login bypass).
- Keep context **alive on every change**: update `memory-bank/tasks/<ticket-slug>.md` (and `docs/architecture/` for any screen/route/flow change) **in the same commit/PR**.
- Use generated types from `docs/contracts/openapi.yaml` — never hand-write backend DTOs.
- Follow list-first → detail patterns and lean MVP forms (`memory-bank/systemPatterns.md`).
- Record lasting architectural choices as a new immutable ADR in `docs/adr/`.
- Log repeated AI mistakes as 1 line under **Gotchas** below instead of repeating them in chat.

### Ask First
- Adding dependencies, changing framework/build tools, or altering auth/RBAC/impersonation flows.
- Changing expected backend contract behavior (coordinate PR in backend repo first!).
- Defining **program-conditional** rules or editing `AGENTS.md` / `.github/` CI gates.

### Never
- **NEVER edit backend (`unisole-engine`) or wire live APIs during frontend design** — strictly complete & approve the local-JSON frontend first.
- Invent or assume backend endpoints not present in `docs/contracts/openapi.yaml`.
- Edit `docs/contracts/openapi.yaml` or `sync-status.json` manually (auto-synced via PR from backend repo).
- Commit secrets, tokens, `.env` files, or raw `.tldr` JSON dumps.
- Rewrite accepted ADRs in `docs/adr/` — supersede them with a new ADR.

## 5. Gotchas (Distilled Lessons)
- **Single source of truth for mentor↔batch assignment:** Only under `Mentor Management`, never duplicated in `Batches`.
- **Impersonation / Masquerade:** `Student Profile Screen` → `Masquerade Learner` → `Student Dashboard Screen`. Keep exit banner, disabled destructive actions, and backend audit logs explicit (`403 IMPERSONATION_ACTION_BLOCKED`).
- **`mentorId` vs `users.id`:** `internship_batches.mentor_id` references `users.id` (not `mentors.id`); `/api/v2/mentors` uses `users.id`.
- **Submissions FK:** `lesson_assignment_submissions.assignment_id` references `lessons.id` (not `course_assignments.id`).
- **Keep `activeContext.md` conflict-free:** Put branch progress in `memory-bank/tasks/<ticket-slug>.md`, never in `activeContext.md`.

## 6. Session End Checklist (Every Change — Mandatory)
- Update `memory-bank/tasks/<ticket-slug>.md` (and `memory-bank/activeContext.md` if shared sprint state changed).
- Run `./scripts/check-context-sync.ps1` (or `.sh`) before pushing and complete `.github/pull_request_template.md`.
