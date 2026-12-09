import { fetchChatMatches } from "@/lib/api/chat";
import { isSameUserId } from "@/lib/hooks/use-current-user-id";
import {
  mapChatMatches,
  type MessageChat,
} from "@/lib/messages-mappers";

export function buildMessagesThreadPath(options: {
  userId?: string;
  chatId?: string;
}): string {
  const params = new URLSearchParams();
  if (options.chatId) {
    params.set("chatId", options.chatId);
  } else if (options.userId) {
    params.set("userId", options.userId);
  }
  const query = params.toString();
  return query ? `/messages?${query}` : "/messages";
}

/** Paginate chat matches until the thread for `userId` is found. */
export async function findChatMatchByUserId(
  userId: string,
): Promise<MessageChat | null> {
  if (!userId) return null;

  let page = 1;
  for (;;) {
    const data = await fetchChatMatches({ page, limit: 50 });
    const mapped = mapChatMatches(data.users ?? []);
    const match =
      mapped.find((chat) => isSameUserId(chat.userId, userId)) ?? null;
    if (match) return match;
    if (!data.pagination?.hasNextPage) break;
    page += 1;
  }

  return null;
}

export async function findChatMatchByChatId(
  chatId: string,
): Promise<MessageChat | null> {
  if (!chatId) return null;

  let page = 1;
  for (;;) {
    const data = await fetchChatMatches({ page, limit: 50 });
    const mapped = mapChatMatches(data.users ?? []);
    const match = mapped.find((chat) => chat.chatId === chatId) ?? null;
    if (match) return match;
    if (!data.pagination?.hasNextPage) break;
    page += 1;
  }

  return null;
}
