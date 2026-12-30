# Backend v2 Integration — Additive `/api/v2/*` & Frontend Client

- **Date:** 2026-12-30
- **Status:** Backend `/api/v2/*` implemented & verified; frontend `v2Api.ts` client ready behind `VITE_USE_MOCK`.

## What Was Built
- `unisole-engine`:
  - `drizzle/0013_v2_inbox_and_ratings.sql` + `src/db/schema.ts` + `src/db/init.ts`: `batch_messages` and `mentor_ratings` tables.
  - `src/routes/v2/{index,mentors,batches,operations,comms,student}.ts` mounted at `/api/v2`.
  - `src/tests/v2-contract.test.ts` verifying route mounts and RBAC/impersonation guards.
- `unisole-lms-v2`:
  - `docs/contracts/backend-summary.md` & `AGENTS.md` updated with verified FK/module gotchas.
  - `src/lib/v2Api.ts` expanded with auth, mentors, batches, students, inbox, broadcasts, student portal, and masquerade (`{ userId }` payload fix for `POST /api/auth/impersonate`).
  - `src/lib/v2Mappers.ts` maps live backend responses to UI types.
  - `src/pages/auth/LoginScreen.tsx` added (Admin Login + Mentor/Student OTP).
  - `src/data/mockDb.tsx` wired to live `v2Api` behind `VITE_USE_MOCK=false`, with masquerade token backup/restore and optimistic mutations.
  - `src/App.tsx` gates routes behind `LoginScreen` in live mode; `AppShell.tsx` shows Live API badge, Refresh, Sign out, and dismissible API error banner.

