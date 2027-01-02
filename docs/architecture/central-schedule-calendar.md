# Central Schedule & Calendar Architecture (LMS V2)

## Overview
Provides a single source of truth for recurring batch schedules, single-date exceptions, mentor overlap detection, audit history, and Google Meet linking across **Admin** (`/admin/calendar`), **Mentor** (`/batches/schedule`), and **Student** (`/student/schedule`).

## Backend API (`unisole-engine` — `/api/v2/schedule`)
Backed by three idempotent PostgreSQL tables created on startup in `src/db/init.ts`:
- `batch_schedule_series` (1 row per `internship_batches` row; keeps `internship_batches.schedule_text` in sync)
- `batch_schedule_exceptions` (single-date rescheduled or cancelled overrides)
- `batch_schedule_history` (audit log of schedule edits)

Endpoints:
- `GET /api/v2/schedule` — role-scoped series, exceptions, history, and computed `conflicts`
- `PATCH /api/v2/schedule/:batchId/series` — update recurring days/time/status & sync `schedule_text`
- `POST /api/v2/schedule/:batchId/exceptions` — upsert single-date override
- `DELETE /api/v2/schedule/:batchId/exceptions/:exceptionId` — revert override
- `POST /api/v2/schedule/:batchId/link-meet` — create & link Google Meet space via `google-workspace.service.ts`

## Frontend Integration (`unisole-lms-v2`)
- `src/pages/schedule/CentralScheduleScreen.tsx` — uses `/api/v2/schedule` in live modes (`Local`, `Staging`, `Production`) and falls back to `localStorage` only in `Mock JSON` mode.
- `src/lib/v2Api.ts` — `getSchedule`, `updateScheduleSeries`, `upsertScheduleException`, `deleteScheduleException`, `linkScheduleMeet`.
- `src/types/schedule.ts` — adds optional `meetingLink` to `ScheduleSeries`.
