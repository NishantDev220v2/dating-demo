import type { MessageChat } from "@/lib/messages-mappers";
import type { NotificationItem } from "@/lib/notifications-mappers";
import { sortNotifications } from "@/lib/notifications-mappers";

/** Live unread chats shown on the notifications page (not stored in the notification API). */
export function buildMessageNotifications(
  chats: MessageChat[],
  unreadByChatId: Record<string, number>,
): NotificationItem[] {
  return sortNotifications(
    chats
      .filter((chat) => (unreadByChatId[chat.chatId] ?? 0) > 0)
      .map((chat) => {
        const count = unreadByChatId[chat.chatId] ?? 0;
        return {
          id: `chat:${chat.chatId}`,
          source: "chat" as const,
          type: "message" as const,
          title:
            count === 1
              ? `New message from ${chat.name}`
              : `${count} new messages from ${chat.name}`,
          description: chat.message,
          time: chat.time,
          createdAtMs: chat.lastMessageAt > 0 ? chat.lastMessageAt : undefined,
          image: chat.image,
          unread: true,
          eventType: "NEW_MESSAGE" as const,
          chatId: chat.chatId,
          fromUserId: chat.userId,
        };
      }),
  );
}

export function isChatNotification(item: NotificationItem): boolean {
  return item.source === "chat" || item.id.startsWith("chat:");
}

export function mergeNotificationItems(
  apiItems: NotificationItem[],
  messageItems: NotificationItem[],
): NotificationItem[] {
  const liveChatIds = new Set(
    messageItems.map((item) => item.chatId).filter(Boolean),
  );

  const dedupedApi = apiItems.filter(
    (item) =>
      item.eventType !== "NEW_MESSAGE" ||
      !item.chatId ||
      !liveChatIds.has(item.chatId),
  );

  return sortNotifications([...messageItems, ...dedupedApi]);
}
