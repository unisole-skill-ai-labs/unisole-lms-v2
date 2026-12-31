# Task: Mentor Portal Design Parity & Backend Integration

**Status:** `done`
**Date:** 2026-12-31

## What Changed
1. **Mentor Portal Design Parity (PC + Android `390x844`)**
   - Aligned Mentor screens (`BatchesListScreen`, `BatchInfoScreens`, `BatchLecturesScreens`, `BatchMaterialsScreens`, `BatchStudentsScreens`, `BatchAssignmentsScreens`, `BatchLogbooksScreens`, `BatchInboxScreens`) with Student Portal MVP (`bento-surface`, `BentoGrid`/`BentoItem`, `AnimatedProgressBar`, pill filters with counts, inline `VideoPlayer` & `ResourcePreviewer`).
   - Redesigned Mentor Inbox Hub & 1-to-1 chat thread (read receipts, unread badges, pinned composer, mobile keyboard-safe bottom nav hiding).
   - Added Mentor notification bell (with fallback batch summary items for lazy loading) and combined-batches dashboard on **My Batches** (batch list shown above stats on phone, search/status filters hidden for mentors, sidebar reveals batch items only after selecting a batch).
2. **Mentor & Admin Workflow Upgrades**
   - Added **Edit Mentor** (`/mentors/:mentorId/edit`) and fixed **Remove Mentor** async flow + `ADMIN_ROLES` parity.
   - Separated live `classLink` (`lessons.meeting_link`) from post-class recording `videoUrl` (`lessons.video_url`), added inline edit/remove for video link & transcript, removed `Document` chip (PDF fallback), added `Submitted | Not Submitted` toggle with **Notify All** broadcast and back-link preservation, and added In-App + Telegram templates on **Schedule New Lecture** & **Create New Assignment**.
   - Merged student `Att`, `Score`, and `Logbook` metrics into **Batch Students List** and hid student phone numbers from mentors both in UI and server-side.
   - Removed all remaining `isMockMode || persona === "admin"` RBAC bypasses and enabled **Sign out** in JSON mock mode.
3. **Backend Alignment (`unisole-engine` `feat/mentor-portal-backend`, `drizzle/0016_mentor_portal_backend.sql`)**
   - Added `lessons.meeting_link`, `lessons.scheduled_at`, `batch_messages.delivered_at/read_at`, `lesson_assignment_submissions.marks`, and `notices.channel` (mirrored in `src/db/init.ts`).
   - Wired `v2Api.ts`, `v2Mappers.ts`, and `mockDb.tsx` (using refs to avoid React 18 batching bugs on `markThreadRead` / `markBroadcastRead` and enriched batch counts for lazy-loaded **Pending Actions**).
   - Fixed double-wrapped `{ entry: { entry, summary } }` on logbook create/verify and `NOT_REVIEWED` count on `/api/v2/admin/overview`.

## Verification
- `unisole-lms-v2`: `VITE_USE_MOCK=false npm run build` passed (`DevEnvBanner` stripped).
- `unisole-engine`: `npm run check:boundaries && npm run build` passed.
- 10/10 merged production API/DB tests passed.

## Follow-Up (2026-12-31)
- Restored direct **Connect Telegram** button for every unlinked student via shared `src/components/common/TelegramConnectBanner.tsx` across `StudentDashboardScreen`, `StudentProfileSettingsScreen` (banner + inline badge action), and `TelegramVerificationScreen`, replacing the static `"contact your mentor"` notices.
- Live builds fetch `botUsername` from `GET /api/telegram-bot/me` with no hardcoded test bot flash; JSON mock mode falls back to `VITE_TELEGRAM_BOT_USERNAME` or `unisole_nep_test_bot`.
- Fixed `verifyStudentTelegram` in `src/data/mockDb.tsx` so empty Telegram usernames don't render as `"@"`.
- Verified `VITE_USE_MOCK=false npm run build` passed cleanly (`0` errors).
