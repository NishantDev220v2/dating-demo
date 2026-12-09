"use client";

import { useEffect, useState } from "react";
import {
  getAuthUser,
  isSameUserId,
  syncAuthUserFromServer,
} from "@/lib/auth-session";

/**
 * Current user id for Firebase chat ownership checks.
 * Re-syncs from the HttpOnly session when sessionStorage was cleared (new tab).
 */
export function useCurrentUserId(): string {
  const [userId, setUserId] = useState(() => getAuthUser()?.id ?? "");

  useEffect(() => {
    let cancelled = false;

    const apply = (id: string) => {
      if (!cancelled) setUserId(id);
    };

    const local = getAuthUser()?.id;
    if (local) {
      apply(local);
      return;
    }

    void (async () => {
      const user = await syncAuthUserFromServer();
      apply(user?.id ?? "");
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return userId;
}

export { isSameUserId };
