# Task: Mentor Read-Only Telegram Log, Lecture Status/Time Fixes & Auto-Sync Cards

- **Date:** 2027-01-02
- **Branch:** `feat/mentor-telegram-log-and-lecture-fixes`

## Summary
- Added a read-only **Telegram / Admin** tab inside the Mentor `StudentMessageScreen` header switcher (`BatchInboxScreens.tsx`) keeping 1-to-1 Mentor Chat completely separate from Admin/Bot/Broadcast messages (`GET /api/v2/batches/:batchId/inbox/students/:studentId/telegram`).
- Scoped Student LMS Mentor Chat (`GET / POST / read`) strictly to `channel = 'MENTOR'` so students only see Mentor messages inside the LMS.
- Fixed newly scheduled lecture time bug (frontend now sends IST `scheduledAt` + `time`; backend no longer hardcodes `T12:00:00.000Z` / 5:30 PM IST).
- Fixed lecture `scheduled` vs `completed` status logic in `mapApiLecture` (completed when `videoUrl`, `hasTranscript`, synced Meet conference, or scheduled end time has passed; future unrecorded lectures stay `scheduled`).
- Removed manual **Add Video Link →** and **Add Transcript →** buttons from `LectureDetailsScreen` empty states since they auto-sync from Google Meet integration.

## Verification
- `unisole-engine`: `npm run typecheck` (`0`) & `npm run check:boundaries` (`0`, 25 routes checked).
- `unisole-lms-v2`: `npm run typecheck` (`0`) & `npm run build` (`0`).
