# Tech Context — Unisole LMS v2 (Frontend Repo)

## Repository Architecture
- **2-Repo Setup (see ADR-0003):**
  - **This repo (`unisole-lms-v2`):** New v2 Frontend UI & UX.
  - **Existing Backend Repo (separate):** Reused backend API, database, auth, and business logic.

## Frontend Stack (Locked via ADR-0004)
- **Framework / Build Tool:** React 18 + TypeScript 5.6 (strict) + Vite 5 (`npm run dev` on port `5175`)
- **Styling / UI System:** Tailwind CSS 3 + Lucide React Icons
- **Routing & State:** React Router v6 + Typed Context Mock Store (`src/data/mockDb.ts`, to be swapped with OpenAPI client)
- **API Client Codegen:** `TBD` (will generate from `docs/contracts/openapi.yaml` once backend contract syncs)
- **Package Manager:** `npm`
- **Typecheck & Build:** `npm run typecheck` (`tsc --noEmit`), `npm run build` (`tsc --noEmit && vite build`)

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
