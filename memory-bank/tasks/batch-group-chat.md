# Task: Batch Group Chat, Moderation Rules & Student Chat UX

- **Date:** 2027-01-02
- **Branch:** `feat/batch-group-chat`

## Summary
- Added **Batch Group Chat** (`public.batch_group_messages`) so mentors and all students in a batch can chat in one shared room (no phone numbers or emails exposed — display name & role only).
- **Backend (`unisole-engine`):**
  - `GET / POST /api/v2/batches/:batchId/group-chat` (assigned Mentor can post; Admin is read-only)
  - `DELETE /api/v2/batches/:batchId/group-chat/:messageId` (Mentor & Admin can delete any message anytime)
  - `GET / POST / DELETE /api/v2/student/group-chat` (students can delete only their own messages within **5 minutes** of sending)
- **Frontend (`unisole-lms-v2`):**
  - Added reusable `BatchGroupChatPanel.tsx` with full-width alignment, inline error banner, 10s auto-refresh polling, hover Delete button, and 5-minute student delete window.
  - Added prominent **`1-to-1 Chats | Group Chat`** toggle inside Mentor `InboxScreen` (with `Not Linked` badge on unlinked students in `StudentMessageScreen`).
  - Removed Group Chat tile from `BatchInfoScreen` for Mentors (kept read-only for Admins).
  - Renamed Student Portal `"Mentor Chat"` nav/card to **`Chat`** with a prominent **`Mentor Chat | Group Chat`** toggle above the chat panel.

## Verification
- `unisole-engine`: `npm run typecheck` (`0`) & `npm run check:boundaries` (`0`, 26 routes checked).
- `unisole-lms-v2`: `npm run build` (`tsc --noEmit && vite build`, `0`).
- Live verified in Chrome with zero console errors.
