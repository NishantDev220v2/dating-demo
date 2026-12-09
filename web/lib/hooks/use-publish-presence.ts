"use client";

import { useEffect } from "react";
import { onDisconnect, onValue, ref, set } from "@/lib/firebase/rtdb";
import { ensureFirebaseAuth, getFirebaseDatabase } from "@/lib/firebase/client";
import { presenceRefPath, type UserPresence } from "@/lib/presence";
import { useCurrentUserId } from "@/lib/hooks/use-current-user-id";

const HEARTBEAT_MS = 45_000;

function writePresence(userId: string, online: boolean) {
  const db = getFirebaseDatabase();
  const presenceRef = ref(db, presenceRefPath(userId));
  const payload: UserPresence = {
    online,
    lastSeen: Date.now(),
  };
  return set(presenceRef, payload);
}

/** Publishes the signed-in user's online state to Firebase (call once in app shell). */
export function usePublishPresence() {
  const userId = useCurrentUserId();

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    let unsubConnected: (() => void) | null = null;
    let heartbeatId: ReturnType<typeof setInterval> | null = null;
    let onVisibilityHandler: (() => void) | null = null;

    void (async () => {
      await ensureFirebaseAuth(userId);
      if (cancelled) return;

      const db = getFirebaseDatabase();
      const presenceRef = ref(db, presenceRefPath(userId));
      const connectedRef = ref(db, ".info/connected");

      const goOnline = () => {
        const payload: UserPresence = { online: true, lastSeen: Date.now() };
        void onDisconnect(presenceRef).set({
          online: false,
          lastSeen: Date.now(),
        });
        void set(presenceRef, payload);
      };

      const goOffline = () => {
        void set(presenceRef, { online: false, lastSeen: Date.now() });
      };

      unsubConnected = onValue(connectedRef, (snap) => {
        if (snap.val() === true) {
          goOnline();
        }
      });

      onVisibilityHandler = () => {
        if (document.visibilityState === "visible") {
          goOnline();
        } else {
          goOffline();
        }
      };

      document.addEventListener("visibilitychange", onVisibilityHandler);
      heartbeatId = setInterval(() => {
        if (document.visibilityState === "visible") {
          void writePresence(userId, true);
        }
      }, HEARTBEAT_MS);
    })();

    return () => {
      cancelled = true;
      if (unsubConnected) unsubConnected();
      if (onVisibilityHandler) {
        document.removeEventListener("visibilitychange", onVisibilityHandler);
      }
      if (heartbeatId) clearInterval(heartbeatId);
      void writePresence(userId, false);
    };
  }, [userId]);
}
