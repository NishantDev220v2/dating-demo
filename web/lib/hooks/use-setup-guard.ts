"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { buildAuthRedirectUrl } from "@/lib/auth-routes";
import {
  getAuthUser,
  getSetupPathForStep,
  getSetupStepFromPath,
  hasServerSession,
} from "@/lib/auth-session";
import {
  isSkippedSetupPath,
  normalizeSetupStep,
} from "@/lib/setup-steps";
import type { AuthGuardState } from "@/lib/hooks/use-auth-guard";

/** Requires auth; blocks skipping ahead, allows current and earlier setup steps. */
export function useSetupGuard(): AuthGuardState {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<AuthGuardState>("checking");

  useEffect(() => {
    let cancelled = false;
    setState("checking");

    void (async () => {
      const authenticated = await hasServerSession();
      if (cancelled) return;

      if (!authenticated) {
        setState("denied");
        router.replace(buildAuthRedirectUrl(pathname));
        return;
      }

      const user = getAuthUser();
      if (user?.profileComplete) {
        setState("denied");
        router.replace("/discover");
        return;
      }

      if (isSkippedSetupPath(pathname)) {
        setState("denied");
        router.replace("/auth/setup/step4");
        return;
      }

      const incompleteStep = normalizeSetupStep(
        user?.incompleteProfileStep ?? 1,
      );
      const currentStep = normalizeSetupStep(getSetupStepFromPath(pathname));

      // Allow revisiting earlier steps (Go Back); block skipping ahead.
      if (currentStep > incompleteStep) {
        setState("denied");
        router.replace(getSetupPathForStep(incompleteStep));
        return;
      }

      setState("allowed");
    })();

    return () => {
      cancelled = true;
    };
  }, [pathname, router]);

  return state;
}
