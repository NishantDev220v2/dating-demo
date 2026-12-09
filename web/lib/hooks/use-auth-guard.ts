"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { buildAuthRedirectUrl } from "@/lib/auth-routes";
import {
  getAuthUser,
  getPostAuthPath,
  hasServerSession,
  syncAuthUserFromServer,
} from "@/lib/auth-session";

export type AuthGuardState = "checking" | "allowed" | "denied";

/** Redirects unauthenticated users to /auth; incomplete profiles to setup. */
export function useAuthGuard(options?: {
  requireProfileComplete?: boolean;
}): AuthGuardState {
  const router = useRouter();
  const pathname = usePathname();
  const requireProfileComplete = options?.requireProfileComplete ?? true;
  const [state, setState] = useState<AuthGuardState>("checking");

  useEffect(() => {
    let cancelled = false;
    setState("checking");

    void (async () => {
      try {
        const authenticated = await hasServerSession();
        if (cancelled) return;

        if (!authenticated) {
          setState("denied");
          router.replace(buildAuthRedirectUrl(pathname));
          return;
        }

        if (requireProfileComplete) {
          const user = getAuthUser() ?? (await syncAuthUserFromServer());
          if (user && !user.profileComplete) {
            setState("denied");
            router.replace(getPostAuthPath(user));
            return;
          }
        }

        setState("allowed");
      } catch {
        // Auth check failed — allow render so the page can show; any
        // protected API call will respond with 401 and redirect then.
        if (!cancelled) setState("allowed");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pathname, router, requireProfileComplete]);

  return state;
}
