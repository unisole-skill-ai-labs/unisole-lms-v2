# Existing Backend Repo — Drop-In Live Context & Sync Kit

Since **Unisole LMS v2** uses **two separate repositories** (this Frontend repo + the **existing Backend repo**), drop these exact files into the **existing backend repo** so both repos stay **100% alive and synchronized automatically**.

## 1. Files to Add in the Backend Repo
```text
<existing-backend-repo>/
├── AGENTS.md                              # Lean backend AI constitution (<=100 lines)
├── CLAUDE.md                              # Thin pointer -> AGENTS.md
├── GEMINI.md                              # Thin pointer -> AGENTS.md
├── memory-bank/
│   ├── activeContext.md                   # Shared backend sprint state
│   ├── systemPatterns.md                  # Auth, RBAC, DB, error envelope rules
│   └── tasks/                             # Per-branch/PR task notes
├── docs/
│   ├── adr/                               # Backend architectural decisions
│   ├── architecture/
│   │   ├── overview.md                    # Domain boundaries & module map
│   │   └── erd.mmd                        # Mermaid database ERD
│   └── contracts/
│       ├── openapi.yaml                   # CANONICAL API contract (source of truth!)
│       └── backend-summary.md             # Short (<120 lines) AI briefing on auth/roles/errors/gotchas
└── .github/
    ├── pull_request_template.md
    ├── CODEOWNERS
    └── workflows/
        ├── context-guard.yml              # Blocks backend PRs without context/contract updates
        └── publish-contract.yml           # Auto-dispatches contract changes to unisole-lms-v2!
```

## 2. Backend `publish-contract.yml` (Template)
Save as `.github/workflows/publish-contract.yml` in the **existing backend repo**:

```yaml
name: Publish API Contract to Frontend Repo

on:
  push:
    branches: [main]
    paths:
      - "docs/contracts/openapi.yaml"
      - "docs/contracts/backend-summary.md"

jobs:
  dispatch-to-frontend:
    runs-on: ubuntu-latest
    steps:
      - name: Notify unisole-lms-v2 Frontend Repo
        uses: peter-evans/repository-dispatch@v3
        with:
          token: ${{ secrets.CROSS_REPO_PAT }}
          repository: ${{ vars.FRONTEND_REPO }} # unisole-skill-ai-labs/unisole-lms-v2
          event-type: backend-contract-updated
          client-payload: |
            {
              "commit_sha": "${{ github.sha }}",
              "run_id": "${{ github.run_id }}"
            }
```

## 3. GitHub Secrets & Variables Required
| Repo | Type | Name | Value |
| :--- | :--- | :--- | :--- |
| Backend | Secret | `CROSS_REPO_PAT` | Fine-grained PAT (Contents: read, repo dispatch write) |
| Backend | Variable | `FRONTEND_REPO` | `unisole-skill-ai-labs/unisole-lms-v2` |
| Frontend (`unisole-lms-v2`) | Secret | `CROSS_REPO_PAT` | Fine-grained PAT (Contents: read on backend repo) |
| Frontend (`unisole-lms-v2`) | Variable | `BACKEND_REPO` | `unisole-skill-ai-labs/<existing-backend-repo>` |

## 4. What `docs/contracts/backend-summary.md` Should Contain (Keep <120 lines)
- Base URL patterns (local / staging / prod)
- Auth mechanism (JWT/OTP/password, header format, refresh flow, RBAC roles)
- **Impersonation / Masquerade** contract (start/stop endpoints, actor claim, disabled actions, audit logs)
- Standard error envelope & pagination format
- Date/timezone convention (e.g., ISO UTC storage vs IST display)
- Recent breaking changes (latest 5)
