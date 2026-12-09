import type { ApiNotification, NotificationEventType } from "@/lib/api/notifications";
import { EVENT_NOTIFICATION_TYPES } from "@/lib/api/notifications";

export type NotificationUiType = "match" | "like" | "message" | "update" | "verified" | "event";

export type NotificationItem = {
  id: string;
  type: NotificationUiType;
  title: string;
  description: string;
  time: string;
  image?: string;
  unread: boolean;
  eventType: NotificationEventType;
  chatId?: string;
  fromUserId?: string;
  eventId?: string;
  /** `chat` = live unread thread; `api` = backend notification record */
  source?: "api" | "chat";
  /** Sort key — unix ms */
  createdAtMs?: number;
};

function formatRelativeTime(iso?: string): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffMs = Date.now() - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
}

function senderName(n: ApiNotification): string {
  const user = n.data?.user;
  if (user?.fullName?.trim()) return user.fullName.trim();
  const combined = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();
  if (combined) return combined;
  if (n.data?.senderName?.trim()) return n.data.senderName.trim();
  if (n.title?.trim() && n.title.trim() !== "Duple Match" && n.title.trim() !== "New Message") {
    return n.title.trim();
  }
  if (n.eventType === "NEW_MESSAGE" && n.message) {
    const match = n.message.match(/^([^:]+):/);
    if (match?.[1]?.trim()) return match[1].trim();
  }
  return "Someone";
}

function resolveUserImageUrl(n: ApiNotification): string | undefined {
  const user = n.data?.user;
  if (user) {
    if (typeof user.profilePicture === "string" && user.profilePicture.trim()) {
      return user.profilePicture.trim();
    }
    if (
      user.profilePicture &&
      typeof user.profilePicture === "object" &&
      "url" in user.profilePicture &&
      user.profilePicture.url?.trim()
    ) {
      return user.profilePicture.url.trim();
    }
    const firstPic = user.pictures?.[0];
    if (firstPic && typeof firstPic === "object" && "url" in firstPic && firstPic.url?.trim()) {
      return firstPic.url.trim();
    }
  }
  if (typeof n.data?.userImage === "string" && n.data.userImage.trim()) {
    return n.data.userImage.trim();
  }
  if (typeof n.userImage === "string" && n.userImage.trim()) {
    return n.userImage.trim();
  }
  return undefined;
}

function resolveEventImageUrl(n: ApiNotification): string | undefined {
  const event = n.data?.event;
  if (event?.coverImage?.trim()) return event.coverImage.trim();
  if (typeof n.data?.eventImage === "string" && n.data.eventImage.trim()) {
    return n.data.eventImage.trim();
  }
  if (typeof n.data?.eventCoverImage === "string" && n.data.eventCoverImage.trim()) {
    return n.data.eventCoverImage.trim();
  }
  if (typeof n.eventImage === "string" && n.eventImage.trim()) {
    return n.eventImage.trim();
  }
  return undefined;
}

function primaryImage(n: ApiNotification): string | undefined {
  const userImg = resolveUserImageUrl(n);
  const eventImg = resolveEventImageUrl(n);

  if (EVENT_NOTIFICATION_TYPES.includes(n.eventType)) {
    if (n.eventType === "EVENT_CONNECTION") {
      return userImg || eventImg || n.image || n.data?.image;
    }
    return eventImg || userImg || n.image || n.data?.image;
  }

  return userImg || eventImg || n.image || n.data?.image;
}

function titleForEvent(n: ApiNotification): string {
  const name = senderName(n);
  switch (n.eventType) {
    case "MATCH":
      return `You matched with ${name}!`;
    case "CRUSH":
      return `${name} crushed on you`;
    case "FAVORITE":
      return `${name} favorited you`;
    case "NEW_MESSAGE":
      return `New message from ${name}`;
    case "REJECT":
      return "Profile update";
    case "EVENT_CONNECTION":
      return n.message?.trim()
        || (n.data?.eventName
          ? `${name} liked you at ${n.data.eventName}`
          : `${name} liked you from an event`);
    case "EVENT_NEARBY":
    case "EVENT_APPROACHING":
    case "EVENT_UPDATED":
    case "EVENT_MATCH":
      return n.message?.trim() || n.data?.eventName || n.data?.event?.name || "Event notification";
    default:
      return n.message?.trim() || "Notification";
  }
}

function normalizeNotificationText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[!?.,]/g, "")
    .replace(/\s+/g, " ");
}

function descriptionForNotification(n: ApiNotification): string {
  const message = n.message?.trim() ?? "";
  if (!message) return "";

  const title = titleForEvent(n);
  return normalizeNotificationText(message) === normalizeNotificationText(title)
    ? ""
    : message;
}

function uiTypeForEvent(eventType: NotificationEventType): NotificationUiType {
  switch (eventType) {
    case "MATCH":
      return "match";
    case "CRUSH":
    case "FAVORITE":
    case "EVENT_CONNECTION":
      return "like";
    case "NEW_MESSAGE":
      return "message";
    case "EVENT_NEARBY":
    case "EVENT_APPROACHING":
    case "EVENT_UPDATED":
    case "EVENT_MATCH":
      return "event";
    default:
      return "update";
  }
}

function isUnread(n: ApiNotification): boolean {
  if (typeof n.isRead === "boolean") return !n.isRead;
  if (typeof n.readStatus === "boolean") return !n.readStatus;
  return true;
}

function normalizeNotificationUserId(
  data?: ApiNotification["data"],
): string | undefined {
  if (!data) return undefined;

  const fromUserId = data.fromUserId;
  if (typeof fromUserId === "string" && fromUserId.trim()) {
    return fromUserId.trim();
  }
  if (fromUserId && typeof fromUserId === "object") {
    const id = (fromUserId as { _id?: unknown; id?: unknown })._id
      ?? (fromUserId as { id?: unknown }).id;
    if (id != null && String(id).trim()) return String(id).trim();
  }

  const user = data.user;
  if (user?._id) return String(user._id);
  if (user?.id) return String(user.id);

  return undefined;
}

function normalizeNotificationEventId(
  data?: ApiNotification["data"],
): string | undefined {
  if (!data) return undefined;

  const eventId = data.eventId;
  if (typeof eventId === "string" && eventId.trim()) return eventId.trim();
  if (eventId != null) return String(eventId);

  const deeplink = data.deeplink;
  if (typeof deeplink === "string") {
    const match = deeplink.match(/^events\/([^/]+)/);
    if (match?.[1]) return match[1];
  }

  return undefined;
}

function normalizeNotificationChatId(
  data?: ApiNotification["data"],
): string | undefined {
  const chatId = data?.chatId;
  if (typeof chatId === "string" && chatId.trim()) return chatId.trim();
  if (chatId != null) return String(chatId);
  return undefined;
}

export function mapNotification(n: ApiNotification): NotificationItem {
  const createdAtMs = n.createdAt ? new Date(n.createdAt).getTime() : undefined;
  return {
    id: n._id,
    source: "api",
    type: uiTypeForEvent(n.eventType),
    title: titleForEvent(n),
    description: descriptionForNotification(n),
    time: formatRelativeTime(n.createdAt),
    createdAtMs: Number.isFinite(createdAtMs) ? createdAtMs : undefined,
    image: primaryImage(n),
    unread: isUnread(n),
    eventType: n.eventType,
    chatId: normalizeNotificationChatId(n.data),
    fromUserId: normalizeNotificationUserId(n.data),
    eventId: normalizeNotificationEventId(n.data),
  };
}

export function mapNotifications(list: ApiNotification[]): NotificationItem[] {
  return sortNotifications(list.map(mapNotification));
}

/** Unread first, then newest by timestamp. */
export function sortNotifications(items: NotificationItem[]): NotificationItem[] {
  return [...items].sort((a, b) => {
    if (a.unread !== b.unread) {
      return a.unread ? -1 : 1;
    }
    const byTime = (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0);
    if (byTime !== 0) return byTime;
    return a.id.localeCompare(b.id);
  });
}

export type NotificationFilter = "All" | "Matches" | "Likes" | "Event Updates";

export function filterNotifications(
  items: NotificationItem[],
  filter: NotificationFilter,
): NotificationItem[] {
  if (filter === "All") return items;
  if (filter === "Matches") {
    return items.filter((n) => n.eventType === "MATCH");
  }
  if (filter === "Likes") {
    return items.filter((n) => n.eventType === "CRUSH" || n.eventType === "FAVORITE");
  }
  return items.filter(
    (n) =>
      n.eventType === "REJECT" ||
      EVENT_NOTIFICATION_TYPES.includes(n.eventType) ||
      (n.type === "update" && n.eventType !== "NEW_MESSAGE"),
  );
}
