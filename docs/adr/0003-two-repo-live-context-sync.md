# ADR-0003: Two-Repo Architecture & Always-Alive Cross-Repo Context Sync

- **Status:** Accepted
- **Date:** 2026-12-30
- **Authors:** Unisole Team
- **Supersedes:** Monorepo layout assumption in `README.md` / `apps/*` from initial scaffold

## Context
Instead of building a brand-new backend inside a monorepo, **Unisole LMS v2** will use **two separate repositories**:
1. **Frontend Repo (`unisole-lms-v2`):** New v2 UI, UX flows, and design system.
2. **Existing Backend Repo:** Reused backend API, database, auth, and business logic.

In a two-repo setup where ~99% of coding is AI-driven across multiple developers, the #1 failure mode is **cross-repo blindness and stale context**: frontend AI agents hallucinate API endpoints, miss backend breaking changes, and developers forget to update Markdown context files.

## Decision
Keep **two repositories**, linked by a **fully automated, CI-enforced Living Context Loop**:
1. **Both repos maintain identical governance:** Lean `AGENTS.md`, `memory-bank/` (with conflict-free `tasks/`), `docs/adr/`, `docs/architecture/`, PR template, `CODEOWNERS`, local check scripts, and CI context guards.
2. **Automated Cross-Repo Contract Push (`repository_dispatch` → Auto-PR):**
   - Backend repo is the **sole source of truth** for `openapi.yaml` and a concise `backend-summary.md` (endpoints, auth rules, error envelope, key gotchas).
   - Every merge to backend `main` touching API/schema/context dispatches `backend-contract-updated` to this frontend repo.
   - Frontend repo's `consume-backend-contract.yml` fetches the snapshot, updates `docs/contracts/` + the `## Active Backend Contract` block in `AGENTS.md`, and opens a **reviewable PR** automatically.
3. **Always-Alive Enforcement (4 Layers):**
   - **AI Layer:** Mandatory Session Start & End rituals in `AGENTS.md` + `.agents/rules/`.
   - **Local Layer:** `scripts/check-context-sync.{ps1,sh}` run pre-commit/pre-push.
   - **PR/CI Layer:** `architecture-guard.yml` blocks code PRs that don't touch living context/docs/architecture (unless justified via `skip-context` / `skip-arch`).
   - **Scheduled Audit Layer:** Weekly `context-staleness-audit.yml` flags abandoned task files (>14 days) and stale backend contract syncs.

## Alternatives Considered
- **Monorepo (`apps/web` + `apps/api`):** Great for atomic commits, but rejected because we are reusing the existing backend repository separately.
- **Manual copy-paste of API docs between repos:** Rejected — guaranteed drift within days under multi-dev AI velocity.
- **Git submodule for docs:** Viable, but harder for developers and AI agents to keep checked out at the exact commit across Windows/macOS; auto-PR contract snapshots give cleaner visibility and CI checks.

## Consequences
- **Positive:** Zero backend rewrites; frontend AI always sees exact live API contracts & commit SHA; context stays alive automatically without relying on human memory.
- **Negative / Trade-offs:** Cross-repo features require coordinated PRs (backend contract merge first → auto-sync PR in frontend → frontend feature PR). Requires a GitHub PAT/App token (`CROSS_REPO_PAT`) stored as a repo secret for `repository_dispatch`.
- **Required updates:** Remove obsolete `apps/web/AGENTS.md` and `apps/api/AGENTS.md` placeholders; set up the starter kit from `docs/guides/backend-repo-setup.md` inside the existing backend repo.
