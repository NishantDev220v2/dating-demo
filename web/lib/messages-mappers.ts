import type { ChatMatchUser } from "@/lib/api/discover";
import { getChatMessagePreview } from "@/lib/chat-message-utils";

export type MessageChat = {
  userId: string;
  chatId: string;
  name: string;
  message: string;
  time: string;
  /** Unix ms — used to sort conversations newest first. */
  lastMessageAt: number;
  unread?: number;
  online: boolean;
  image: string;
  e2eePublicKey?: string | null;
  e2eeKeyId?: string | null;
  e2eePublicKeyHistory?: Array<{
    keyId?: string | null;
    publicKey?: string | null;
    retiredAt?: string | null;
  }> | null;
  matchedAt?: number;
  chatExpiresAt?: number;
  canChat?: boolean;
  isChatExpired?: boolean;
};

/** Newest conversation first, deduplicated by chatId/userId. */
export function sortChatsByRecent(chats: MessageChat[]): MessageChat[] {
  const seen = new Set<string>();
  const uniqueChats: MessageChat[] = [];

  for (const chat of chats) {
    const key = chat.chatId || chat.userId;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    uniqueChats.push(chat);
  }

  return uniqueChats.sort(
    (a, b) => (b.lastMessageAt ?? 0) - (a.lastMessageAt ?? 0),
  );
}

function formatRelativeTime(timestamp?: number): string {
  if (!timestamp) return "";
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function displayName(user: ChatMatchUser): string {
  return (
    user.fullName?.trim() ||
    `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() ||
    "Match"
  );
}

function resolveMatchUserId(user: ChatMatchUser): string {
  const raw = user.id ?? user._id;
  if (raw == null) return "";
  if (typeof raw === "object" && raw !== null && "$oid" in (raw as object)) {
    return String((raw as { $oid: string }).$oid).trim();
  }
  return String(raw).trim();
}

function primaryImage(user: ChatMatchUser): string {
  if (user.profilePicture?.url) return user.profilePicture.url;
  if (user.pictures?.[0]?.url) return user.pictures[0].url;
  return "/images/discoverypage.png";
}

export function mapChatMatchToMessageChat(user: ChatMatchUser): MessageChat | null {
  const userId = resolveMatchUserId(user);
  const chatId = user.chatId;
  if (!userId || !chatId) return null;

  const lastText = user.lastMessage
    ? getChatMessagePreview({
        text: user.lastMessage.text ?? user.lastMessage.message,
        imageUrl: user.lastMessage.imageUrl,
        type: user.lastMessage.type,
      }) || "Start a conversation"
    : "Start a conversation";

  return {
    userId,
    chatId,
    name: displayName(user),
    message: lastText,
    time: formatRelativeTime(user.lastMessage?.timestamp),
    lastMessageAt: user.lastMessage?.timestamp ?? 0,
    image: primaryImage(user),
    online: false,
    e2eePublicKey: user.e2eePublicKey ?? null,
    e2eeKeyId: user.e2eeKeyId ?? null,
    e2eePublicKeyHistory: user.e2eePublicKeyHistory ?? null,
    matchedAt: user.matchedAt,
    chatExpiresAt: user.chatExpiresAt,
    canChat: user.canChat,
    isChatExpired: user.isChatExpired,
  };
}

export function mapChatMatches(users: ChatMatchUser[]): MessageChat[] {
  return users
    .map(mapChatMatchToMessageChat)
    .filter((c): c is MessageChat => c != null);
}

export function formatMessageTime(timestamp: number): string {
  if (!timestamp) return "";
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}
