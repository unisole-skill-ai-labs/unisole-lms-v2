# Central Messaging System (Frontend-First, Backend-Verified Schema)

- **Status:** `awaiting-frontend-approval`
- **Phase:** Phase 1 (Frontend + Local JSON Mock Data — NO backend changes)
- **Route:** `/admin/telegram` (Admin only)
- **Schema Version:** `1.2.0`

## Backend Schema & API Verification (`unisole-engine`)
| Frontend Field | Backend Source |
|---|---|
| `studentId`, `studentName`, `phone`, `collegeName` | `public.users` (`id`, `name`, `phone`, `college_name`) |
| `telegramUserId`, `telegramChatId` | `public.users.telegram_user_id`, `public.users.telegram_chat_id` |
| `telegramHandle`, `telegramVerified` | `v2` API (`batches.ts`, `student.ts`, `comms.ts`) |
| `verification` object | Fits inside existing `public.users.metadata.telegramVerification` (`jsonb`) — **zero ALTER TABLE needed** |
| `messages[].id`, `batchId`, `studentId`, `senderUserId`, `senderRole`, `channel`, `text`, `sentAt`, `deliveredAt`, `readAt`, `status` | Mirrors `public.batch_messages` + `v2CommsRouter` (`src/routes/v2/comms.ts`) verbatim |
| `messages[].telegramMessageId`, `deliveryError` | Minimal Telegram-only extensions (for sync/retry) |
| `botUsername` | `modules/telegram-bot/src/index.ts` (raw username without `@`) |

## Minimal Cleanup Applied in v1.2.0
- Replaced `*Iso` suffixes with backend names (`sentAt`, `deliveredAt`, `readAt`, `lastMessageAt`, `verifiedAt`).
- Aligned `senderRole` to uppercase enum (`STUDENT` | `ADMIN` | `MENTOR` | `BOT`).
- Removed redundant fields: `direction`, `threadId`, `telegramLinkedAtIso`, duplicate `telegramUserId`/`telegramChatId`/`telegramHandle` inside `verification`, and `verification.status`.
- Kept 100% of frontend functionality intact.
