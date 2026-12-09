"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { fetchUserProfile } from "@/lib/api/profile";
import { DEFAULT_AUTHENTICATED_PATH } from "@/lib/auth-routes";
import {
  getAuthUser,
  getPostAuthPath,
  hasServerSession,
  syncAuthUserFromServer,
} from "@/lib/auth-session";

/**
 * On /auth entry: send finished profiles to the app;
 * keep incomplete profiles on /auth so the user can choose to resume or switch accounts.
 */
export function useAuthEntryRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [checking, setChecking] = useState(true);
  const [resumeSetupPath, setResumeSetupPath] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      setChecking(true);
      setResumeSetupPath(null);

      try {
        const authenticated = await hasServerSession();
        if (cancelled) return;

        if (!authenticated) {
          setChecking(false);
          return;
        }

        let user = getAuthUser();
        if (!user) {
          user = await syncAuthUserFromServer();
        }

        // Check if profile is complete
        let isComplete = Boolean(user?.profileComplete);
        try {
          const profile = await fetchUserProfile();
          if (typeof profile.profileComplete === "boolean") {
            isComplete = profile.profileComplete;
          }
        } catch {
          // fallback to user in storage
        }

        if (isComplete) {
          const redirectParam = searchParams.get("redirect");
          const destination =
            redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")
              ? redirectParam
              : DEFAULT_AUTHENTICATED_PATH;
          router.replace(destination);
          return;
        }

        // Profile is incomplete: allow user to see /auth methods or resume setup
        if (user) {
          setResumeSetupPath(getPostAuthPath(user));
        } else {
          setResumeSetupPath("/auth/setup");
        }
      } catch {
        // Auth check failed — fall through and show the auth form
      }

      if (!cancelled) setChecking(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [router, searchParams]);

  return { checking, resumeSetupPath };
}
