/**
 * Frontend-first contract verified against unisole-engine DB schema & APIs:
 * - public.users: id, name, phone, college_name, telegram_user_id, telegram_chat_id, telegram_username, metadata (jsonb)
 * - public.batch_messages: id, batch_id, student_id, sender_user_id, sender_role, channel, text, created_at, delivered_at, read_at
 * - src/routes/v2/comms.ts: sentAt, deliveredAt, readAt, status, senderRole, senderName, channel
 * - modules/telegram-bot/src/index.ts: telegram_user_id / telegram_chat_id uniqueness, botUsername
 */

export type TelegramSenderRole = "STUDENT" | "ADMIN" | "MENTOR" | "BOT";

export type TelegramMessageChannel = "ADMIN" | "TELEGRAM" | "MENTOR";

export type TelegramDeliveryStatus = "sent" | "delivered" | "read" | "failed";

export type TelegramVerificationMethod =
  | "deep_link"
  | "auto_phone_match"
  | "telegram_widget"
  | "manual_admin_override"
  | "unverified";

/**
 * Designed to persist inside existing public.users.metadata.telegramVerification (jsonb)
 * — requires zero ALTER TABLE migrations on public.users.
 */
export interface TelegramVerificationMetadata {
  method: TelegramVerificationMethod;
  /** Student's registered phone in public.users.phone */
  registeredPhone: string;
  /** Actual Telegram phone when different from registeredPhone */
  telegramPhone: string | null;
  verifiedAt: string | null;
  verifiedBy: string | null;
  reason: string | null;
  notes: string | null;
  phoneMismatchBypassed: boolean;
}

/**
 * Mirrors public.batch_messages + v2CommsRouter projection,
 * with minimal Telegram-specific fields (telegramMessageId, deliveryError).
 */
export interface TelegramMessageItem {
  id: string;
  batchId: string;
  studentId: string;
  senderUserId: string | null;
  senderRole: TelegramSenderRole;
  senderName: string;
  channel: TelegramMessageChannel;
  text: string;
  sentAt: string;
  deliveredAt: string | null;
  readAt: string | null;
  status: TelegramDeliveryStatus;
  /** Telegram Bot API message_id (for future sync/retry) */
  telegramMessageId: number | null;
  /** Telegram API failure reason (e.g. "403 Forbidden: bot was blocked by the user") */
  deliveryError: string | null;
}

/**
 * Mirrors v2 batch roster / student API shape + users.telegram_* columns
 * + users.metadata.telegramVerification.
 */
export interface TelegramLearnerThread {
  id: string;
  studentId: string;
  studentName: string;
  phone: string;
  rollNumber: string;
  collegeName: string;
  batchId: string;
  batchName: string;
  batchCode: string;
  mentorName: string;
  /** Derived from (telegramUserId && telegramChatId) in modules/telegram-bot */
  telegramVerified: boolean;
  /** public.users.telegram_user_id (unique per user) */
  telegramUserId: string | null;
  /** public.users.telegram_chat_id (used by bot.api.sendMessage) */
  telegramChatId: string | null;
  /** Formatted '@' + public.users.telegram_username (matches v2 API) */
  telegramHandle: string | null;
  /** True when user was created via Admin-only Add Test Learner flow */
  isTestLearner?: boolean;
  /** Stored in public.users.metadata.telegramVerification */
  verification: TelegramVerificationMetadata;
  unreadCount: number;
  lastMessageAt: string;
  messages: TelegramMessageItem[];
}

export interface TelegramInboxDataset {
  schemaVersion: string;
  description: string;
  botUsername: string;
  lastSyncedAt: string;
  threads: TelegramLearnerThread[];
}
