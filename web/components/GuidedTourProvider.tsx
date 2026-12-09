"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import {
  completeGuidedTour,
  fetchUserProfile,
  resetGuidedTour,
} from "@/lib/api/profile";
import { getAuthUser, updateAuthUser } from "@/lib/auth-session";

const FORCE_TOUR_KEY = "everbond_force_guided_tour";

type GuidedTourContextValue = {
  /**
   * Starts the product tour when the backend flag is false,
   * or when a restart was requested from Settings.
   */
  runGuidedTourIfNeeded: () => Promise<void>;
  /** Reset the backend flag and mark that Discover should force-start the tour. */
  prepareGuidedTourRestart: () => Promise<void>;
};

const GuidedTourContext = createContext<GuidedTourContextValue | null>(null);

export function useGuidedTour() {
  const ctx = useContext(GuidedTourContext);
  if (!ctx) {
    throw new Error("useGuidedTour must be used within GuidedTourProvider");
  }
  return ctx;
}

export function useGuidedTourOptional() {
  return useContext(GuidedTourContext);
}

export function markForceGuidedTour(): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(FORCE_TOUR_KEY, "1");
}

function consumeForceGuidedTour(): boolean {
  if (typeof window === "undefined") return false;
  const forced = sessionStorage.getItem(FORCE_TOUR_KEY) === "1";
  if (forced) sessionStorage.removeItem(FORCE_TOUR_KEY);
  return forced;
}

function isMobileViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 767px)").matches;
}

function tourSelector(key: string): string {
  return isMobileViewport()
    ? `[data-tour-mobile="${key}"]`
    : `[data-tour-desktop="${key}"]`;
}

function buildSteps(): DriveStep[] {
  const mobile = isMobileViewport();
  const navSide = mobile ? "top" : "right";

  const steps: DriveStep[] = [
    {
      element: tourSelector("discover"),
      popover: {
        title: "Discover",
        description:
          "Swipe through nearby profiles here. Like, pass, or favorite to find your match.",
        side: navSide,
        align: "start",
      },
    },
    {
      element: "[data-tour='discover-stack']",
      popover: {
        title: "Your swipe deck",
        description:
          "Cards appear here. Swipe right to like, left to pass, or use the action buttons below.",
        side: mobile ? "bottom" : "left",
        align: "center",
      },
    },
    {
      element: tourSelector("events"),
      popover: {
        title: "Events",
        description:
          "Browse local events, mark Interested or Going, and connect with people attending the same ones.",
        side: navSide,
        align: "start",
      },
    },
    {
      element: tourSelector("likes"),
      popover: {
        title: "Likes",
        description:
          "See who you liked and who liked you — including people you met through events.",
        side: navSide,
        align: "start",
      },
    },
    {
      element: tourSelector("messages"),
      popover: {
        title: "Messages",
        description:
          "When you match, start chatting here. New messages show a badge on this tab.",
        side: navSide,
        align: "start",
      },
    },
    {
      element: tourSelector("notifications"),
      popover: {
        title: "Notifications",
        description:
          "Likes, matches, event updates, and more land here so you never miss a connection.",
        side: navSide,
        align: "start",
      },
    },
    {
      element: tourSelector("profile"),
      popover: {
        title: "Your profile",
        description:
          "Update photos, bio, and preferences anytime. A strong profile gets better matches.",
        side: navSide,
        align: "start",
      },
    },
  ];

  return steps.filter((step) => {
    if (!step.element || typeof step.element !== "string") return true;
    return Boolean(document.querySelector(step.element));
  });
}

async function persistTourComplete(): Promise<void> {
  try {
    await completeGuidedTour();
  } catch {
    updateAuthUser({ guidedTourCompleted: true });
  }
}

async function startDriverTour(): Promise<void> {
  await new Promise((r) => setTimeout(r, 450));

  const steps = buildSteps();
  if (!steps.length) {
    await persistTourComplete();
    return;
  }

  await new Promise<void>((resolve) => {
    const finish = () => {
      void persistTourComplete().finally(() => resolve());
    };

    const d = driver({
      showProgress: true,
      animate: true,
      allowClose: true,
      overlayOpacity: 0.55,
      stagePadding: 8,
      stageRadius: 14,
      nextBtnText: "Next",
      prevBtnText: "Back",
      doneBtnText: "Got it",
      progressText: "{{current}} of {{total}}",
      steps,
      onDestroyed: () => {
        finish();
      },
    });

    d.drive();
  });
}

export default function GuidedTourProvider({ children }: { children: ReactNode }) {
  const runningRef = useRef(false);

  const runGuidedTourIfNeeded = useCallback(async () => {
    if (typeof window === "undefined") return;
    if (runningRef.current) return;

    const session = getAuthUser();
    if (!session?.profileComplete) return;

    const force = consumeForceGuidedTour();
    if (!force && session.guidedTourCompleted) return;

    runningRef.current = true;
    try {
      if (!force) {
        let completed = false;
        try {
          const profile = await fetchUserProfile({ noCache: true });
          completed = Boolean(profile.guidedTourCompleted);
        } catch {
          completed = Boolean(getAuthUser()?.guidedTourCompleted);
        }

        if (completed) {
          updateAuthUser({ guidedTourCompleted: true });
          return;
        }
      }

      await startDriverTour();
    } finally {
      runningRef.current = false;
    }
  }, []);

  const prepareGuidedTourRestart = useCallback(async () => {
    await resetGuidedTour();
    markForceGuidedTour();
  }, []);

  const value = useMemo(
    () => ({ runGuidedTourIfNeeded, prepareGuidedTourRestart }),
    [runGuidedTourIfNeeded, prepareGuidedTourRestart],
  );

  return (
    <GuidedTourContext.Provider value={value}>
      {children}
    </GuidedTourContext.Provider>
  );
}
