---
description: Enforces keeping AI context, cross-repo backend contract checks, and living architecture diagrams updated on every change.
---

# Always-Alive Context & Architecture Rule

1. **Before coding:** Read `memory-bank/activeContext.md`, your `memory-bank/tasks/<slug>.md`, `memory-bank/systemPatterns.md`, and `docs/contracts/backend-summary.md` + `docs/contracts/openapi.yaml` (never guess backend endpoints).
2. **During every change:**
   - Update `memory-bank/tasks/<slug>.md` with current state, decisions, and next step.
   - If screens, routes, flows, or backend integration change, update `docs/architecture/` (`.mmd`, `.d2`, or `.md`) in the **same changeset**.
   - If you hit a recurring mistake, add 1 line under **Gotchas** in `AGENTS.md` (keeping root `AGENTS.md` ≤100 lines).
   - Never manually edit `docs/contracts/` — those arrive via auto-PR from the backend repo.
3. **Before finishing:** Remind the developer to run `./scripts/check-context-sync.ps1` (or `.sh`) and confirm whether the live tldraw wireframe needs a milestone update.
