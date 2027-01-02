# Google Workspace & Meet Integration Architecture (LMS V2)

## Overview
Unisole LMS V2 connects to the **Google Workspace Business Standard** organization (`unisole.org`) through `unisole-engine` using the official `googleapis` SDK and a **Service Account with Domain-Wide Delegation (DWD)**.

Legacy LMS Google Drive OAuth2 credentials (`GOOGLE_OAUTH_*`, `GDRIVE_ROOT_FOLDER_ID`) are completely isolated and untouched.

## End-to-End Flow

```text
Schedule New Lecture (/batches/:batchId/lectures/new)
  └─> POST /api/v2/batches/:batchId/lectures/generate-meet (auto on form open)
        └─> Meet API v2 (accessType: OPEN, autoRecord: ON, autoTranscribe: ON)
  └─> POST /api/v2/batches/:batchId/lectures (reuses pre-generated meetMeta)
        └─> Saved in lessons.meeting_link + lessons.lesson_resources (GOOGLE_MEET_META)

Join Live Class (/batches/:batchId/lectures/:lectureId)
  └─> Opens Google Meet link immediately in new tab
  └─> Fires POST /api/v2/batches/:batchId/lectures/:lectureId/trigger-bot (3-min cooldown)
        └─> Playwright Host-Trigger Bot joins silently for 15s (mic/cam OFF), triggers
            native Google Recording + Transcription, and leaves automatically.
        └─> Gracefully degrades if Chrome/profile is not installed on the API host.

Post-Class Sync & Diagnostics
  └─> POST /api/v2/batches/:batchId/lectures/:lectureId/sync-meet
        └─> Pulls conferenceRecords → recording MP4, Docs transcript & attendance
  └─> /admin/google-workspace (Admin-only)
        └─> Live API probes (7/7), Super Admin access matrix, bot login health check
```

## Key Frontend Files
- `src/pages/admin/AdminGoogleWorkspaceScreen.tsx` — Admin diagnostics & bot login status card
- `src/pages/batches/BatchLecturesScreens.tsx` — Pre-generated Meet link (`Edit` override, hidden host selector), auto-trigger on `Join Live Class`, Meet artifacts card
- `src/lib/v2Api.ts` — `generateLectureMeet`, `syncLectureMeet`, `triggerLectureBot`
- `src/components/lms/VideoPlayer.tsx` — Streams Google Drive recordings through `/api/google-workspace/stream/:fileId` inside the native `<video>` player (zero Drive UI, pop-out, or external link)
- `src/pages/batches/BatchLecturesScreens.tsx` — Hides raw Drive recording URLs beneath `VideoPlayer` and header actions
- `src/index.css` — Exempts `.animate-spin` from `prefers-reduced-motion` so loading spinners always rotate
