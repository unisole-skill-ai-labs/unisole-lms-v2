# Unisole LMS v2 — Frontend Repository

AI-native, multi-developer **Frontend** repository for **Unisole LMS v2**, connected via **automated live contract & context sync** to the **existing backend repository**.

> **Central Theme:** Every AI coding session (across every developer and every tool) has **fresh, accurate, always-alive context** — enforced by local hooks, PR templates, automated cross-repo contract PRs, CI gates, and weekly staleness audits.

## Two-Repo Architecture

| Repo | Role | Source of Truth |
| :--- | :--- | :--- |
| **`unisole-lms-v2` (this repo)** | New v2 Frontend UI + UX flows | Screens map, UI patterns, consumed API snapshot |
| **Existing Backend Repo (separate)** | Reused API, DB, Auth, Business Logic | `openapi.yaml`, `backend-summary.md`, DB ERD |

**How they stay alive together:**
1. When backend code/routes change and merge to `main`, the backend repo's CI validates & dispatches `backend-contract-updated` (`repository_dispatch`).
2. This repo's [consume-backend-contract.yml](./.github/workflows/consume-backend-contract.yml) downloads the updated `openapi.yaml` + `backend-summary.md`, refreshes the `## Active Backend Contract` block in `AGENTS.md`, regenerates TS types, and **opens an automated PR**.
3. Every developer PR here is gated by [architecture-guard.yml](./.github/workflows/architecture-guard.yml) to guarantee context/docs stay updated alongside code.

## Start Here

| Audience | Read First |
| :--- | :--- |
| **AI Coding Agents** (Cursor, Claude Code, Antigravity, Copilot, Codex, Windsurf, Aider) | [AGENTS.md](./AGENTS.md) |
| **Human Developers** | [docs/guides/multi-dev-ai-workflow.md](./docs/guides/multi-dev-ai-workflow.md) |
| **Setting up the Backend Repo** | [docs/guides/backend-repo-setup.md](./docs/guides/backend-repo-setup.md) |
| **Synced Backend API Contract** | [docs/contracts/README.md](./docs/contracts/README.md) |
| **Current Sprint / Handoff State** | [memory-bank/activeContext.md](./memory-bank/activeContext.md) |
| **Frontend & Integration Architecture** | [docs/architecture/README.md](./docs/architecture/README.md) |
| **Decision History (ADRs)** | [docs/adr/](./docs/adr/) |

## Repository Layout

```text
unisole-lms-v2/
├── AGENTS.md                        # Lean root constitution for ALL AI tools (auto-stamped with backend SHA)
├── CLAUDE.md                        # Thin pointer -> AGENTS.md
├── GEMINI.md                        # Thin pointer -> AGENTS.md
├── .agents/rules/                   # Always-on/trigger rules for Antigravity & compatible tools
├── .github/
│   ├── copilot-instructions.md      # Thin pointer -> AGENTS.md
│   ├── CODEOWNERS                   # Ownership for AGENTS.md, contracts, ADRs, architecture
│   ├── pull_request_template.md     # Enforces context, contract & architecture updates per PR
│   └── workflows/
│       ├── architecture-guard.yml       # Hard CI gate: AGENTS budget + living context + arch sync
│       ├── consume-backend-contract.yml # Auto-PR receiver for backend OpenAPI/context updates
│       └── context-staleness-audit.yml  # Weekly audit flagging stale task notes / outdated backend sync
├── scripts/
│   ├── check-context-sync.ps1       # Local Windows pre-commit/pre-push context check
│   └── check-context-sync.sh        # Local macOS/Linux pre-commit/pre-push context check
├── memory-bank/                     # Shared living memory
│   ├── productContext.md            # Personas, UX goals, legacy scope boundary
│   ├── systemPatterns.md            # Design principles & tldraw conventions
│   ├── techContext.md               # Two-repo stack & tooling setup
│   ├── activeContext.md             # Shared sprint focus & open decisions
│   ├── progress.md                  # Milestone log
│   └── tasks/                       # Per-branch/ticket context notes (zero merge conflicts)
└── docs/
    ├── adr/                         # Immutable Architecture Decision Records (MADR)
    ├── contracts/                   # Read-only AUTO-SYNCED snapshot from backend repo
    │   ├── README.md
    │   ├── sync-status.json
    │   ├── backend-summary.md       # Distilled backend routes/auth/gotchas (created on first sync)
    │   └── openapi.yaml             # Canonical API spec (created on first sync)
    ├── architecture/
    │   ├── README.md
    │   ├── tldraw-sync.md           # Live tldraw board baseline (703 shapes)
    │   ├── backend-integration.md   # Cross-repo integration map (FE <-> Existing Backend)
    │   ├── frontend/screens-map.md  # 72-screen inventory + Mermaid navigation flow
    │   └── flows/                   # Sequence diagrams (.mmd / .d2)
    └── guides/
        ├── multi-dev-ai-workflow.md # Daily multi-dev AI ritual
        ├── diagram-enforcement.md   # Living diagram + CI enforcement guide
        └── backend-repo-setup.md    # Drop-in kit for the existing backend repo
```

## Live Wireframe Board
- **tldraw ("Sys Design"):** https://www.tldraw.com/f/BGtTkxjvn7t2CHXpugLGk
