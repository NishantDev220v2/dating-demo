/** Client-side last-read timestamps for chat unread UI (no backend). */

import { messageHasContent } from "@/lib/chat-message-utils";
import { isSameUserId } from "@/lib/auth-session";

const STORAGE_PREFIX = "everbond_chat_last_read_";

/** Inbound messages older than this with no read cursor are treated as already seen. */
const STALE_INBOUND_MS = 60 * 60 * 1000;

export function chatReadStorageKey(userId: string, chatId: string): string {
  return `${STORAGE_PREFIX}${userId}_${chatId}`;
}

export function normalizeMessageTimestamp(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function getChatLastRead(userId: string, chatId: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem(chatReadStorageKey(userId, chatId));
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

export function setChatLastRead(
  userId: string,
  chatId: string,
  timestamp: number = Date.now(),
): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(chatReadStorageKey(userId, chatId), String(timestamp));
  } catch {
    /* ignore quota */
  }
}

/** Advance read cursor to at least `timestamp` (persists + returns new value). */
export function advanceChatLastRead(
  userId: string,
  chatId: string,
  timestamp: number,
): number {
  const next = Math.max(getChatLastRead(userId, chatId), timestamp);
  setChatLastRead(userId, chatId, next);
  return next;
}

type FirebaseMessage = {
  text?: string;
  imageUrl?: string;
  type?: "text" | "image" | "e2ee";
  senderId?: string;
  timestamp?: number;
  ct?: string;
};

/**
 * First-time sync for a chat with no stored read cursor: if the latest inbound
 * message is stale, mark the thread caught up so old history is not unread.
 */
export function ensureChatReadBaseline(
  userId: string,
  chatId: string,
  messages: Record<string, FirebaseMessage> | null | undefined,
  currentUserId: string,
): number {
  if (!userId || !chatId || !messages || !currentUserId) return 0;
  if (getChatLastRead(userId, chatId) > 0) return 0;

  let maxTs = 0;
  let latestInboundTs = 0;

  for (const key of Object.keys(messages)) {
    const entry = messages[key];
    if (!messageHasContent(entry) || !entry.senderId) continue;

    const ts = normalizeMessageTimestamp(entry.timestamp);
    if (ts > maxTs) maxTs = ts;

    if (!isSameUserId(entry.senderId, currentUserId) && ts > latestInboundTs) {
      latestInboundTs = ts;
    }
  }

  if (
    maxTs > 0 &&
    latestInboundTs > 0 &&
    Date.now() - latestInboundTs > STALE_INBOUND_MS
  ) {
    return advanceChatLastRead(userId, chatId, maxTs);
  }

  return 0;
}

export function countUnreadMessages(
  messages: Record<string, FirebaseMessage> | null | undefined,
  currentUserId: string,
  lastRead: number,
): number {
  if (!messages || !currentUserId) return 0;

  let count = 0;
  for (const key of Object.keys(messages)) {
    const entry = messages[key];
    if (!messageHasContent(entry) || !entry.senderId) continue;
    if (isSameUserId(entry.senderId, currentUserId)) continue;
    if (normalizeMessageTimestamp(entry.timestamp) > lastRead) count += 1;
  }
  return count;
}
