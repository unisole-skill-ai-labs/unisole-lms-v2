---
description: STRICT Frontend-First, Local-JSON-First development workflow for Unisole LMS v2. Blocks backend edits until frontend UI and data structures are explicitly approved.
---

# STRICT Rule: Frontend-First, Local-JSON-First Development

> **Why this exists:** Small team, no dedicated frontend designer, AI-driven development. Every feature MUST be finalized visually and structurally in the frontend with local JSON mock data **before** touching the backend.

## Phase 1: Frontend Design & Build (DEFAULT — STRICTLY ENFORCED)

Whenever anyone asks to build, redesign, or update a screen/feature in `unisole-lms-v2`:

1. **NO Backend Changes (Hard Stop)**
   - Do **NOT** edit `unisole-engine`, backend routes, DB schemas, migrations, or backend contract files (`docs/contracts/*`).
   - If the user asks to modify both frontend and backend in the same task before frontend approval, **STOP**, remind them of this rule, and offer to complete **Phase 1 (Frontend + Local JSON)** first.

2. **Define Local JSON Data Structure First**
   - Before writing UI components, design the ideal data structure **from the frontend's perspective** as local JSON mock data under `src/data/` (with matching TypeScript interfaces in `src/types/`).
   - Keep the JSON shape clean, realistic, and representative of all UI states (empty, populated, error/edge cases).

3. **Complete Frontend Against Local JSON Only**
   - Build all screens, lists, forms, modals, and interactions purely using that local JSON data (via mock toggle / local state).
   - Do **NOT** wire live backend API calls or guess backend endpoints during this phase.

4. **Record & Gate for Approval**
   - Update `memory-bank/tasks/<ticket-slug>.md` with the JSON schema path and mark status as **`awaiting-frontend-approval`**.
   - **STOP and ask for explicit frontend approval** before moving to Phase 2.

## Phase 2: Backend Mapping (ONLY After Explicit Frontend Approval)

Only proceed when the user explicitly confirms the frontend UI and JSON structure are approved:
1. Share the finalized JSON structure / TypeScript types as the target contract for `unisole-engine`.
2. Coordinate backend changes and `openapi.yaml` / `backend-summary.md` updates in `unisole-engine`.
3. Wire live API calls in `unisole-lms-v2` behind the `VITE_USE_MOCK` / `DevEnvBanner` toggle.

## Zero Schema & Flow Drift Rule (ALWAYS Enforced)

1. **No silent drift between Backend (Prod/Staging DB + API) and Frontend JSON (`src/data/`):**
   - Whenever `docs/contracts/*` (`openapi.yaml`, `backend-summary.md`) or backend DB/API shapes change, the corresponding TypeScript types (`src/types/`) and mock JSON (`src/data/`) **MUST be updated in the same commit/PR**.
   - Never leave frontend mock data using outdated fields, fake shapes, or shortcuts that don't exist in the backend.
2. **Auth & Flow Parity:**
   - Mock JSON mode **MUST mirror real backend flows** (e.g., Auth/Login screen, logout, role guards, masquerade guard) — never bypass login or silently auto-login in mock mode in a way that hides real UX flows.

