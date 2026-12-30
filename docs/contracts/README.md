# Synced Backend Contracts (`docs/contracts/`)

> **READ-ONLY IN THIS REPO.** Do not hand-edit files in this folder.
> Updates arrive automatically via Pull Request from `.github/workflows/consume-backend-contract.yml` whenever the existing backend repo merges API/contract changes to `main`.

## Files Expected After First Sync
| File | Purpose |
| :--- | :--- |
| `openapi.yaml` | Canonical machine-readable API spec (routes, request/response schemas, auth, errors). Used to generate frontend TS types. |
| `backend-summary.md` | Short (<120 lines) human + AI-readable briefing: auth/token mechanics, error format, pagination, roles, impersonation endpoint behavior, recent breaking changes. |
| `sync-status.json` | Metadata tracking exact backend repo, commit SHA, and sync timestamp. |

## Rule for AI Agents
- **Always** read `docs/contracts/backend-summary.md` and `docs/contracts/openapi.yaml` before writing or modifying any API integration code.
- If a required backend endpoint is **missing** or **mismatched**, **STOP** and note the needed backend change — do **not** invent endpoints or fake DTOs.
- To trigger a manual sync before the backend repo workflow is wired up, run **Actions → Consume Backend Contract Sync → Run workflow** (after configuring `BACKEND_REPO` & `CROSS_REPO_PAT` secrets).
