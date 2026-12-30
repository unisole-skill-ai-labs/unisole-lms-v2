# Tech Context — Unisole LMS v2 (Frontend Repo)

## Repository Architecture
- **2-Repo Setup (see ADR-0003):**
  - **This repo (`unisole-lms-v2`):** New v2 Frontend UI & UX.
  - **Existing Backend Repo (separate):** Reused backend API, database, auth, and business logic.

## Frontend Stack (TBD)
- **Framework / Build Tool:** `TBD`
- **Styling / UI System:** `TBD`
- **State & Data Fetching:** `TBD`
- **API Client Codegen:** `TBD` (must generate from `docs/contracts/openapi.yaml`)
- **Package Manager:** `TBD`
- **Testing & Linting:** `TBD`

## Cross-Repo Sync Stack
- **API Contract Source of Truth:** `docs/contracts/openapi.yaml` (owned by backend repo, auto-synced here via `repository_dispatch` → Auto-PR)
- **AI Briefing Snapshot:** `docs/contracts/backend-summary.md` (short summary of auth, roles, errors, impersonation, breaking changes)
- **Sync Metadata:** `docs/contracts/sync-status.json` + auto-stamped block in `AGENTS.md`
- **Local Context Check:** `scripts/check-context-sync.ps1` / `scripts/check-context-sync.sh`
- **CI Gates:** `architecture-guard.yml`, `consume-backend-contract.yml`, `context-staleness-audit.yml`

## Multi-Developer AI Tooling
All AI tools share **`/AGENTS.md`** as the single source of truth:
- Cursor, Codex, Windsurf, Zed, Aider → read `AGENTS.md` natively
- Antigravity → reads `AGENTS.md` + `GEMINI.md` + `.agents/rules/*.md`
- Claude Code → reads `CLAUDE.md` (thin pointer to `AGENTS.md`)
- GitHub Copilot → reads `.github/copilot-instructions.md` (thin pointer to `AGENTS.md`)
