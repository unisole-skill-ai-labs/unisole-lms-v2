# Task: Google Workspace & Meet Integration (LMS V2)

## Summary
- Isolated Google Workspace Business Standard integration (`unisole.org`) from legacy LMS OAuth2.
- Added `/admin/google-workspace` diagnostics + **Host-Trigger Bot Login Status** check card (`LIVE` / `EXPIRED` / `NO_PROFILE`).
- Updated **Schedule New Lecture** to pre-generate an `OPEN` Google Meet link on form load (with `Edit` override; host account selector hidden).
- Wired `Join Live Class` to silently auto-trigger the Playwright Host-Trigger Bot in the background (3-minute cooldown per lecture); removed manual `Trigger Host Bot` and `Sync Google Meet` buttons from the lecture header.
- Fixed `prefers-reduced-motion` rule in `src/index.css` so `.animate-spin` loaders animate smoothly.
- Replaced Google Drive `/preview` iframe in `src/components/lms/VideoPlayer.tsx` with native `<video>` streaming through `GET /api/google-workspace/stream/:fileId` (HTTP Range support, zero Drive branding/pop-out/Open in Drive button, `controlsList="nodownload"`).
- Removed external Drive recording links from `BatchLecturesScreens.tsx` (header, artifacts card, and raw URL below `VideoPlayer`).
- Backend (`unisole-engine`) auto-syncs finished Meet recordings/transcripts every 3 min (`meet-sync-worker.service.ts`) and grants view-only (`anyone`/`reader`) sharing automatically via DWD `drive` scope.

## Backend Endpoints Used (`unisole-engine`)
- `GET /api/google-workspace/diagnostics`
- `GET /api/google-workspace/users`
- `GET /api/google-workspace/bot-status`
- `POST /api/google-workspace/bot-check`
- `POST /api/v2/batches/:batchId/lectures/generate-meet`
- `POST /api/v2/batches/:batchId/lectures/:lectureId/sync-meet`
- `POST /api/v2/batches/:batchId/lectures/:lectureId/trigger-bot`

## Proven Operational Note
- Native Google Meet auto-recording and auto-transcription require an internal `unisole.org` host account to join briefly; once triggered, recording continues even after the host leaves while other participants remain.
- Local bot profile (`C:/secrets/gws-bot-profile`) is never committed to Git.
