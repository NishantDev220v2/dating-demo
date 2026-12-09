"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { get, onValue, push, ref, set } from "@/lib/firebase/rtdb";
import {
  getChatMessagePreview,
  messageHasContent,
  parseChatMessageEntry,
  type FirebaseChatMessage,
} from "@/lib/chat-message-utils";
import type { EncryptedImagePayload } from "@/lib/e2ee/media";
import {
  decryptChatBody,
  encryptChatBody,
  isE2eeEnvelope,
  type PeerKeyInput,
} from "@/lib/e2ee/envelope";
import { isE2eeChatEnabled } from "@/lib/e2ee/flag";
import { parsePeerPublicJwk } from "@/lib/e2ee/identity";
import { ensureE2eeIdentitySynced } from "@/lib/e2ee/sync";
import { ensureFirebaseAuth, getFirebaseDatabase } from "@/lib/firebase/client";
import { useCurrentUserId } from "@/lib/hooks/use-current-user-id";

export type ChatMessage = {
  id: string;
  text: string;
  type: "text" | "image";
  imageUrl?: string;
  encryptedImage?: EncryptedImagePayload;
  senderId: string;
  timestamp: number;
  encrypted?: boolean;
  pendingDecrypt?: boolean;
  decryptFailed?: boolean;
};

export type ChatMessagesState = {
  chatId: string | null;
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
};

export function useChatMessages(
  chatId: string | null,
  peerPublicKey?: string | null,
  peerKeyHistory?: PeerKeyInput[] | null,
) {
  const currentUserId = useCurrentUserId();
  const [state, setState] = useState<ChatMessagesState>({
    chatId: null,
    messages: [],
    loading: false,
    error: null,
  });

  const activeChatIdRef = useRef<string | null>(chatId);
  activeChatIdRef.current = chatId;

  useEffect(() => {
    if (!chatId) {
      setState({
        chatId: null,
        messages: [],
        loading: false,
        error: null,
      });
      return;
    }

    // Immediately flush out previous messages and set loading for the new chat
    setState({
      chatId,
      messages: [],
      loading: true,
      error: null,
    });

    let cancelled = false;
    let generation = 0;
    let identityReady = !isE2eeChatEnabled();
    let unsubscribe: (() => void) | null = null;

    if (isE2eeChatEnabled()) {
      void ensureE2eeIdentitySynced(currentUserId)
        .catch(() => undefined)
        .finally(() => {
          identityReady = true;
        });
    }

    void (async () => {
      try {
        // Ensure authenticated Firebase session before reading protected RTDB nodes
        await ensureFirebaseAuth(currentUserId);
      } catch (authErr) {
        if (!cancelled && activeChatIdRef.current === chatId) {
          setState({
            chatId,
            messages: [],
            loading: false,
            error: "Authentication failed",
          });
        }
        return;
      }

      if (cancelled || activeChatIdRef.current !== chatId) return;

      const db = getFirebaseDatabase();
      const messagesRef = ref(db, `chats/${chatId}/messages`);

      unsubscribe = onValue(
        messagesRef,
        (snapshot) => {
          const data = snapshot.val() as Record<string, FirebaseChatMessage> | null;
          const thisGeneration = ++generation;

          void (async () => {
            // Wait briefly for the one-time identity sync (do not re-sync per event).
            for (let i = 0; i < 50 && !identityReady && !cancelled; i += 1) {
              await new Promise((r) => setTimeout(r, 20));
            }

            if (cancelled || activeChatIdRef.current !== chatId) return;

            const loaded: ChatMessage[] = [];
            if (data) {
              for (const key of Object.keys(data)) {
                if (cancelled || activeChatIdRef.current !== chatId) return;
                const entry = data[key];
                if (isE2eeEnvelope(entry)) {
                  const body = await decryptChatBody(
                    chatId,
                    peerPublicKey,
                    entry,
                    peerKeyHistory,
                    currentUserId,
                  );
                  if (cancelled || activeChatIdRef.current !== chatId) return;
                  if (!body) {
                    loaded.push({
                      id: key,
                      text: "Unable to decrypt this message",
                      type: "text",
                      senderId: entry.senderId,
                      timestamp: entry.timestamp ?? 0,
                      encrypted: true,
                      decryptFailed: true,
                    });
                    continue;
                  }
                  if (body.t === "image") {
                    loaded.push({
                      id: key,
                      text: "",
                      type: "image",
                      encryptedImage: body,
                      senderId: entry.senderId,
                      timestamp: entry.timestamp ?? 0,
                      encrypted: true,
                    });
                  } else {
                    loaded.push({
                      id: key,
                      text: body.text,
                      type: "text",
                      senderId: entry.senderId,
                      timestamp: entry.timestamp ?? 0,
                      encrypted: true,
                    });
                  }
                  continue;
                }

                const parsed = parseChatMessageEntry(key, entry);
                if (parsed) loaded.push(parsed);
              }
              loaded.sort((a, b) => a.timestamp - b.timestamp);
            }

            if (!cancelled && activeChatIdRef.current === chatId && thisGeneration === generation) {
              setState({
                chatId,
                messages: loaded,
                loading: false,
                error: null,
              });
            }
          })();
        },
        (error) => {
          if (!cancelled && activeChatIdRef.current === chatId) {
            setState({
              chatId,
              messages: [],
              loading: false,
              error: error?.message || "Failed to load messages",
            });
          }
        },
      );
    })();

    return () => {
      cancelled = true;
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [chatId, peerPublicKey, peerKeyHistory, currentUserId]);

  const canEncrypt = Boolean(
    isE2eeChatEnabled() && chatId && parsePeerPublicJwk(peerPublicKey),
  );

  const sendMessage = useCallback(
    async (text: string, senderId: string) => {
      if (!chatId || !text.trim() || !senderId) return;
      await ensureFirebaseAuth(senderId);
      const db = getFirebaseDatabase();
      const messagesRef = ref(db, `chats/${chatId}/messages`);
      const newRef = push(messagesRef);

      if (canEncrypt && peerPublicKey) {
        const envelope = await encryptChatBody({
          chatId,
          peerPublicKey,
          senderId,
          body: { t: "text", text: text.trim() },
        });
        await set(newRef, envelope);
        return;
      }

      await set(newRef, {
        text: text.trim(),
        type: "text",
        senderId,
        timestamp: Date.now(),
      });
    },
    [canEncrypt, chatId, peerPublicKey],
  );

  const sendImageMessage = useCallback(
    async (
      image: { url: string } | EncryptedImagePayload,
      senderId: string,
    ) => {
      if (!chatId || !senderId) return;
      const db = getFirebaseDatabase();
      const messagesRef = ref(db, `chats/${chatId}/messages`);
      const newRef = push(messagesRef);

      if ("t" in image && image.t === "image") {
        if (!canEncrypt || !peerPublicKey) {
          throw new Error("Encrypted photo requires E2E for both users");
        }
        const envelope = await encryptChatBody({
          chatId,
          peerPublicKey,
          senderId,
          body: image,
        });
        await set(newRef, envelope);
        return;
      }

      const imageUrl = "url" in image ? image.url.trim() : "";
      if (!imageUrl) return;
      await set(newRef, {
        text: "",
        imageUrl,
        type: "image",
        senderId,
        timestamp: Date.now(),
      });
    },
    [canEncrypt, chatId, peerPublicKey],
  );

  return {
    messages: state.messages,
    loading: state.loading,
    error: state.error,
    loadedChatId: state.chatId,
    sendMessage,
    sendImageMessage,
    canEncrypt,
  };
}

/** One-time read for list preview sync (optional). */
export async function fetchLastChatMessage(
  chatId: string,
  peerPublicKey?: string | null,
  peerKeyHistory?: PeerKeyInput[] | null,
): Promise<{ text: string; timestamp: number } | null> {
  const db = getFirebaseDatabase();
  const messagesRef = ref(db, `chats/${chatId}/messages`);
  const snapshot = await get(messagesRef);
  const data = snapshot.val() as Record<string, FirebaseChatMessage> | null;
  if (!data) return null;

  const entries = Object.values(data).filter((m) => messageHasContent(m));
  if (!entries.length) return null;

  const latest = entries.reduce((a, b) =>
    (a.timestamp ?? 0) >= (b.timestamp ?? 0) ? a : b,
  );

  if (isE2eeEnvelope(latest)) {
    const body = await decryptChatBody(
      chatId,
      peerPublicKey,
      latest,
      peerKeyHistory,
    );
    if (!body) {
      return {
        text: "Encrypted message",
        timestamp: latest.timestamp ?? Date.now(),
      };
    }
    return {
      text: body.t === "image" ? "Photo" : body.text,
      timestamp: latest.timestamp ?? Date.now(),
    };
  }

  return {
    text: getChatMessagePreview(latest),
    timestamp: latest.timestamp ?? Date.now(),
  };
}
