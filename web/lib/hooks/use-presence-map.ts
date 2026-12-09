"use client";

import { useEffect, useMemo, useState } from "react";
import { onValue, ref } from "@/lib/firebase/rtdb";
import { ensureFirebaseAuth, getFirebaseDatabase } from "@/lib/firebase/client";
import {
  isUserOnline,
  presenceRefPath,
  type UserPresence,
} from "@/lib/presence";
import { useCurrentUserId } from "@/lib/hooks/use-current-user-id";

function stableUserIdsKey(ids: string[]): string {
  return [...new Set(ids.filter(Boolean))].sort().join(",");
}

/**
 * Subscribes to /presence/{userId} for a set of users.
 * Returns a map of userId → isOnline (recomputed when presence updates).
 */
export function usePresenceMap(userIds: string[]): Record<string, boolean> {
  const currentUserId = useCurrentUserId();
  const key = stableUserIdsKey(userIds);
  const ids = useMemo(() => {
    if (!key) return [];
    return key.split(",").filter(Boolean);
  }, [key]);

  const [presenceByUser, setPresenceByUser] = useState<
    Record<string, UserPresence | null>
  >({});

  useEffect(() => {
    if (ids.length === 0) {
      setPresenceByUser({});
      return;
    }

    let cancelled = false;
    let unsubs: (() => void)[] = [];

    void (async () => {
      await ensureFirebaseAuth(currentUserId);
      if (cancelled) return;

      const db = getFirebaseDatabase();
      unsubs = ids.map((userId) => {
        const presenceRef = ref(db, presenceRefPath(userId));
        return onValue(presenceRef, (snapshot) => {
          const value = snapshot.val() as UserPresence | null;
          setPresenceByUser((prev) => {
            const next = { ...prev, [userId]: value };
            return next;
          });
        });
      });
    })();

    return () => {
      cancelled = true;
      for (const unsub of unsubs) unsub();
    };
  }, [ids, currentUserId]);

  return useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const userId of ids) {
      map[userId] = isUserOnline(presenceByUser[userId]);
    }
    return map;
  }, [ids, presenceByUser]);
}
