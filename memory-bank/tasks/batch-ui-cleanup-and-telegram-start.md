# Task: Batch UI Cleanup, Material Delete, Lecture Date/Time Edit & Telegram Not-Linked Status

- **Date:** 2027-01-02
- **Branch:** `feat/batch-ui-cleanup-and-telegram-start`

## Summary
- Added **Not linked** amber delivery pill on Mentor `StudentMessageScreen` (`Telegram / Admin` read-only tab) when a Telegram-targeted broadcast is shown for an unlinked student (`deliveryError: 'Not linked'`).
- Added **Delete** button (with confirmation prompt & loading state) on `StudyMaterialListScreen` wired to existing `DELETE /api/v2/batches/:batchId/materials/:materialId`.
- Removed `Size / Duration` input from `UploadStudyMaterialScreen` (file size still computed silently when picking a file).
- Removed timing/schedule from `BatchesListScreen` cards and removed both batch ID (`batch.code`) and timing (`batch.schedule`) from `BatchInfoScreen` header subtitle.
- Added inline **Edit Date & Time** (and duration) form on `LectureDetailsScreen` persisting IST `+05:30` via `PATCH /api/v2/batches/:batchId/lectures/:lectureId`.

## Verification
- `unisole-engine`: `npm run typecheck` (`0`) & `npm run check:boundaries` (`0`).
- `unisole-lms-v2`: `npm run typecheck` (`0`) & `npm run build` (`0`).
