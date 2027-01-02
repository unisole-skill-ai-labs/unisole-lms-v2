# Task: Central Schedule & Calendar (Phase 1 — Frontend + Local JSON)

- **Status:** `awaiting-frontend-approval`
- **Date:** 2027-01-02
- **Phase Rule:** Strict Frontend-First (`unisole-engine` NOT touched; local JSON + `localStorage` only).

## Problem
Free-text `schedule_text` on `/batches` and individual `lectures.scheduled_at` timestamps were disconnected, creating stale/conflicting timings across Admin, Mentor, and Student views (e.g., Ajay Mokta showing two batches at 6:00 PM IST).

## Local JSON Schema & Files
- **Types:** `src/types/schedule.ts` (`ScheduleSeries`, `ScheduleSessionException`, `ScheduleHistoryEntry`, `ScheduleConflict`)
- **Mock JSON Seed:** `src/data/mockSchedule.json` (real 16 active batches & 13 real mentors from `live.unisole.org`; placeholders `Course Manager` & `LMS Mentor` excluded)
- **Local Store & Helpers:** `src/data/scheduleStore.ts` (`loadScheduleSeries`, `saveScheduleSeries`, `resetScheduleSeries`, `detectMentorConflicts`, `getBatchScheduleLabel`)
- **Screen:** `src/pages/schedule/CentralScheduleScreen.tsx`

## Routes Added
- Admin: `/admin/calendar`
- Mentor: `/batches/schedule`
- Student: `/student/schedule`

## Key UX Decisions
- **Zero heavy dropdowns:** Status pills (`All`, `Overlaps`, `Rescheduled`, `Timing TBD`, `Cancelled`) + Mentor toggle chips.
- **3 Views:** `Unified Week` (desktop default), `Batch Snippets (16)` (mini `M T W T F S` card per batch), `Agenda` (mobile & student default).
- **Visible changes:** Rescheduled shows old→new time, cancelled stays visible with reason, unconfirmed slots use dashed border (`Timing TBD`), same-mentor overlaps highlight in red.
- **Google Meet:** Reserved `meetingHookStatus` slot (`Phase 2 Hook`) — no live API wired yet.

## Gate Before Phase 2
- Awaiting explicit frontend UI + JSON schema approval before mapping to `unisole-engine`.
