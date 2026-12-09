"use client";

import { useEffect } from "react";
import { isE2eeChatEnabled } from "@/lib/e2ee/flag";
import {
  ensureE2eeIdentitySynced,
  repairE2eeIdentityAcrossBrowsers,
} from "@/lib/e2ee/sync";
import { useCurrentUserId } from "@/lib/hooks/use-current-user-id";

declare global {
  interface Window {
    __everbondRepairE2ee?: () => Promise<unknown>;
  }
}

/**
 * Restores ECDH identity from encrypted server backup when IndexedDB is empty,
 * then publishes the public JWK + refreshes the backup.
 */
export default function E2eePublisher() {
  const userId = useCurrentUserId();

  useEffect(() => {
    if (!userId || !isE2eeChatEnabled()) return;
    let cancelled = false;

    window.__everbondRepairE2ee = async () => {
      const identity = await repairE2eeIdentityAcrossBrowsers(userId);
      console.info(
        "[Duple Match] E2E identity repaired. keyId=",
        identity.keyId,
        "— now open other browsers for this account (they will restore from backup).",
      );
      return identity;
    };

    void (async () => {
      try {
        await ensureE2eeIdentitySynced(userId);
        if (cancelled) return;
      } catch (err) {
        console.warn("Failed to sync E2E identity", err);
      }
    })();

    return () => {
      cancelled = true;
      if (window.__everbondRepairE2ee) {
        delete window.__everbondRepairE2ee;
      }
    };
  }, [userId]);

  return null;
}
