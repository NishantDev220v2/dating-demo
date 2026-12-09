"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { onValue, ref } from "@/lib/firebase/rtdb";
import { fetchChatMatches } from "@/lib/api/discover";
import type { FirebaseChatMessage } from "@/lib/chat-message-utils";
import {
  advanceChatLastRead,
  countUnreadMessages,
  ensureChatReadBaseline,
  getChatLastRead,
} from "@/lib/chat-read-state";
import { ensureFirebaseAuth, getFirebaseDatabase } from "@/lib/firebase/client";
import { useCurrentUserId } from "@/lib/hooks/use-current-user-id";
import { emitSidebarRefresh, subscribeSidebarRefresh } from "@/lib/sidebar-refresh-bus";
import { toastSuccess } from "@/lib/toast";

const CHAT_LIST_LIMIT = 30;

type UnreadMessagesContextValue = {
  totalUnread: number;
  unreadByChatId: Record<string, number>;
  getUnreadForChat: (chatId: string) => number;
  markChatRead: (chatId: string, upToTimestamp?: number) => void;
  refreshChats: () => void;
};

const UnreadMessagesContext = createContext<UnreadMessagesContextValue | null>(
  null,
);

const noopContext: UnreadMessagesContextValue = {
  totalUnread: 0,
  unreadByChatId: {},
  getUnreadForChat: () => 0,
  markChatRead: () => {},
  refreshChats: () => {},
};

export function UnreadMessagesProvider({ children }: { children: ReactNode }) {
  const currentUserId = useCurrentUserId();
  const [chatIds, setChatIds] = useState<string[]>([]);
  const [unreadByChatId, setUnreadByChatId] = useState<Record<string, number>>(
    {},
  );
  const prevTotalRef = useRef(0);
  const initialTotalSetRef = useRef(false);
  const hydrationCompleteRef = useRef(false);
  const hydratedChatsRef = useRef<Set<string>>(new Set());
  /** In-memory read cursor so Firebase listeners see marks before localStorage re-read. */
  const lastReadRef = useRef<Record<string, number>>({});
  const messagesSnapshotRef = useRef<
    Record<string, Record<string, FirebaseChatMessage> | null>
  >({});

  const refreshChats = useCallback(async () => {
    if (!currentUserId) {
      setChatIds([]);
      setUnreadByChatId({});
      return;
    }

    try {
      const data = await fetchChatMatches({ page: 1, limit: CHAT_LIST_LIMIT });
      const ids = (data.users ?? [])
        .map((u) => u.chatId)
        .filter((id): id is string => Boolean(id));
      const nextIds = [...new Set(ids)];
      setChatIds((prev) => {
        if (
          prev.length === nextIds.length &&
          prev.every((id, idx) => id === nextIds[idx])
        ) {
          return prev;
        }
        return nextIds;
      });
    } catch {
      setChatIds([]);
    }
  }, [currentUserId]);

  useEffect(() => {
    void refreshChats();
  }, [refreshChats]);

  useEffect(() => {
    hydratedChatsRef.current = new Set();
    hydrationCompleteRef.current = false;
    initialTotalSetRef.current = false;
    prevTotalRef.current = 0;
  }, [currentUserId, chatIds.join("|")]);

  useEffect(() => {
    if (!currentUserId || chatIds.length === 0) {
      setUnreadByChatId({});
      hydratedChatsRef.current = new Set();
      hydrationCompleteRef.current = true;
      return;
    }

    let cancelled = false;
    let unsubs: (() => void)[] = [];

    void (async () => {
      await ensureFirebaseAuth(currentUserId);
      if (cancelled) return;

      const db = getFirebaseDatabase();
      for (const chatId of chatIds) {
        const stored = getChatLastRead(currentUserId, chatId);
        if (stored > (lastReadRef.current[chatId] ?? 0)) {
          lastReadRef.current[chatId] = stored;
        }
      }

      const recomputeChat = (chatId: string) => {
        const data = messagesSnapshotRef.current[chatId];
        const baseline = ensureChatReadBaseline(
          currentUserId,
          chatId,
          data,
          currentUserId,
        );
        if (baseline > 0) {
          lastReadRef.current[chatId] = baseline;
        }

        const lastRead =
          lastReadRef.current[chatId] ??
          getChatLastRead(currentUserId, chatId);
        const count = countUnreadMessages(data, currentUserId, lastRead);
        setUnreadByChatId((prev) => {
          if (prev[chatId] === count) return prev;
          return { ...prev, [chatId]: count };
        });
      };

      unsubs = chatIds.map((chatId) => {
        const messagesRef = ref(db, `chats/${chatId}/messages`);
        return onValue(messagesRef, (snapshot) => {
          messagesSnapshotRef.current[chatId] = snapshot.val() as Record<
            string,
            FirebaseChatMessage
          > | null;
          recomputeChat(chatId);

          hydratedChatsRef.current.add(chatId);
          if (
            !hydrationCompleteRef.current &&
            hydratedChatsRef.current.size >= chatIds.length
          ) {
            hydrationCompleteRef.current = true;
          }
        });
      });
    })();

    return () => {
      cancelled = true;
      for (const unsub of unsubs) unsub();
    };
  }, [currentUserId, chatIds]);

  const totalUnread = useMemo(
    () => Object.values(unreadByChatId).reduce((sum, n) => sum + n, 0),
    [unreadByChatId],
  );

  useEffect(() => {
    if (!hydrationCompleteRef.current) return;

    if (!initialTotalSetRef.current) {
      prevTotalRef.current = totalUnread;
      initialTotalSetRef.current = true;
      return;
    }

    if (totalUnread > prevTotalRef.current) {
      const delta = totalUnread - prevTotalRef.current;
      const onMessages =
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/messages");

      if (delta > 0 && !onMessages) {
        toastSuccess(
          delta === 1 ? "New message" : `${delta} new messages`,
        );
      }
      emitSidebarRefresh();
    }

    prevTotalRef.current = totalUnread;
  }, [totalUnread]);

  const markChatRead = useCallback(
    (chatId: string, upToTimestamp?: number) => {
      if (!currentUserId || !chatId) return;

      const upTo =
        upToTimestamp ??
        (() => {
          const data = messagesSnapshotRef.current[chatId];
          if (!data) return Date.now();
          let maxTs = 0;
          for (const key of Object.keys(data)) {
            const ts = data[key]?.timestamp ?? 0;
            if (ts > maxTs) maxTs = ts;
          }
          return maxTs || Date.now();
        })();

      const next = advanceChatLastRead(currentUserId, chatId, upTo);
      lastReadRef.current[chatId] = next;

      const data = messagesSnapshotRef.current[chatId];
      const count = countUnreadMessages(data, currentUserId, next);
      setUnreadByChatId((prev) => {
        if (prev[chatId] === count) return prev;
        return { ...prev, [chatId]: count };
      });

      emitSidebarRefresh();
    },
    [currentUserId],
  );

  const getUnreadForChat = useCallback(
    (chatId: string) => unreadByChatId[chatId] ?? 0,
    [unreadByChatId],
  );

  const value = useMemo(
    () => ({
      totalUnread,
      unreadByChatId,
      getUnreadForChat,
      markChatRead,
      refreshChats,
    }),
    [totalUnread, unreadByChatId, getUnreadForChat, markChatRead, refreshChats],
  );

  return (
    <UnreadMessagesContext.Provider value={value}>
      {children}
    </UnreadMessagesContext.Provider>
  );
}

export function useUnreadMessages(): UnreadMessagesContextValue {
  return useContext(UnreadMessagesContext) ?? noopContext;
}
