import { buildMessagesThreadPath } from "@/lib/messages-navigation";
import type { NotificationItem } from "@/lib/notifications-mappers";

function userProfilePath(userId: string): string {
  return `/users/${encodeURIComponent(userId)}`;
}

function eventDetailPath(eventId: string): string {
  return `/events/${encodeURIComponent(eventId)}`;
}

function eventMatchesPath(eventId: string): string {
  return `/events/${encodeURIComponent(eventId)}/matches`;
}

/** In-app destination when a notification row or action is activated. */
export function getNotificationHref(item: NotificationItem): string | null {
  switch (item.eventType) {
    case "NEW_MESSAGE":
      return buildMessagesThreadPath({
        chatId: item.chatId,
        userId: item.fromUserId,
      });
    case "MATCH":
      if (item.chatId || item.fromUserId) {
        return buildMessagesThreadPath({
          chatId: item.chatId,
          userId: item.fromUserId,
        });
      }
      return "/messages";
    case "CRUSH":
      return item.fromUserId ? userProfilePath(item.fromUserId) : "/likes";
    case "FAVORITE":
      return item.fromUserId ? userProfilePath(item.fromUserId) : "/standouts";
    case "REJECT":
      return null;
    case "EVENT_NEARBY":
    case "EVENT_APPROACHING":
    case "EVENT_UPDATED":
      return item.eventId ? eventDetailPath(item.eventId) : "/events";
    case "EVENT_MATCH":
    case "EVENT_CONNECTION":
      return item.eventId ? eventMatchesPath(item.eventId) : "/events";
    default:
      return item.fromUserId ? userProfilePath(item.fromUserId) : null;
  }
}

export function getNotificationActionLabel(item: NotificationItem): string | null {
  switch (item.eventType) {
    case "CRUSH":
    case "FAVORITE":
      return "View Profile";
    case "MATCH":
      return "Message Now";
    case "NEW_MESSAGE":
      return "Open Chat";
    case "EVENT_NEARBY":
    case "EVENT_APPROACHING":
    case "EVENT_UPDATED":
      return "View event";
    case "EVENT_MATCH":
    case "EVENT_CONNECTION":
      return "View matches";
    default:
      return null;
  }
}
