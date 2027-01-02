# Task: Central Schedule & Calendar (Phase 1 + Phase 2 Live DB)

- **Status:** `staging-merged-prod-pr-open`
- **Date:** 2027-01-02

## Summary
- Phase 1 UI (`Unified Week`, `Batch Snippets`, `Agenda`, filters, conflict highlighting, edit drawer) wired directly to real PostgreSQL via `unisole-engine` `/api/v2/schedule`.
- Keeps `Mock JSON` mode working seamlessly with `localStorage` fallback.
- Auto-syncs edits back to `internship_batches.schedule_text` for legacy compatibility.
- Wired `Link Meet` / `Join Meet` directly to `POST /api/v2/schedule/:batchId/link-meet` using `google-workspace.service.ts`.

## Key Files
- `src/pages/schedule/CentralScheduleScreen.tsx`
- `src/lib/v2Api.ts`
- `src/types/schedule.ts`
- `src/data/scheduleStore.ts`
- `src/data/mockSchedule.json`
- `docs/architecture/central-schedule-calendar.md`
