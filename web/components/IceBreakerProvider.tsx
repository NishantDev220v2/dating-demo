"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import IceBreakerGameModal from "@/components/IceBreakerGameModal";
import IceBreakerModal from "@/components/IceBreakerModal";
import { dismissIceBreaker } from "@/lib/api/ice-breaker";
import { fetchUserProfile } from "@/lib/api/profile";
import { getAuthUser } from "@/lib/auth-session";
import {
  consumeIceBreakerGameOpen,
  hideIceBreakerModalForSession,
  isIceBreakerModalHidden,
} from "@/lib/ice-breaker-utils";
import { toastSuccess } from "@/lib/toast";

type IceBreakerContextValue = {
  showGameIcon: boolean;
  openGame: () => void;
  /** Call from Discover on mount — first-time intro (mobile Home parity) */
  requestIntroIfEligible: () => void;
};

const IceBreakerContext = createContext<IceBreakerContextValue | null>(null);

export function useIceBreaker() {
  const ctx = useContext(IceBreakerContext);
  if (!ctx) {
    throw new Error("useIceBreaker must be used within IceBreakerProvider");
  }
  return ctx;
}

export function useIceBreakerOptional() {
  return useContext(IceBreakerContext);
}

export default function IceBreakerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [hasProfilePhoto, setHasProfilePhoto] = useState(false);
  const [hasVisitedIceBreaker, setHasVisitedIceBreaker] = useState(true);
  const [hasPlayedIceBreaker, setHasPlayedIceBreaker] = useState(true);
  const [promptOpen, setPromptOpen] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const refreshFlags = useCallback(async () => {
    const session = getAuthUser();
    if (!session) return;

    try {
      const profile = await fetchUserProfile();
      const photo =
        profile.profilePicture?.url ?? profile.pictures?.[0]?.url ?? "";
      setHasProfilePhoto(Boolean(photo));
      setHasVisitedIceBreaker(profile.hasVisitedIceBreaker ?? false);
      setHasPlayedIceBreaker(profile.hasPlayedIceBreaker ?? false);
    } catch {
      setHasProfilePhoto(false);
      setHasVisitedIceBreaker(session.hasVisitedIceBreaker ?? true);
      setHasPlayedIceBreaker(session.hasPlayedIceBreaker ?? true);
    }
  }, []);

  useEffect(() => {
    setHydrated(true);
    if (!getAuthUser()) return;

    void (async () => {
      await refreshFlags();
      if (consumeIceBreakerGameOpen()) {
        setGameOpen(true);
        setPromptOpen(false);
      }
    })();
  }, [refreshFlags]);

  const openGame = useCallback(() => {
    hideIceBreakerModalForSession();
    setPromptOpen(false);
    setGameOpen(true);
  }, []);

  const requestIntroIfEligible = useCallback(() => {
    if (!hydrated) return;
    if (!getAuthUser()) return;
    if (gameOpen) return;
    if (isIceBreakerModalHidden()) return;
    if (!hasProfilePhoto) return;
    if (hasVisitedIceBreaker) return;
    setPromptOpen(true);
  }, [gameOpen, hasProfilePhoto, hasVisitedIceBreaker, hydrated]);

  const handleDismissPrompt = async () => {
    setDismissing(true);
    try {
      await dismissIceBreaker();
      hideIceBreakerModalForSession();
      setHasVisitedIceBreaker(true);
      setPromptOpen(false);
    } catch {
      /* ignore — user closed overlay */
      setPromptOpen(false);
    } finally {
      setDismissing(false);
    }
  };

  const handleComplete = useCallback(() => {
    setGameOpen(false);
    setHasVisitedIceBreaker(true);
    setHasPlayedIceBreaker(true);
    toastSuccess("Your answers have been submitted successfully!");
  }, []);

  const showGameIcon = hydrated && !hasPlayedIceBreaker;

  const showPrompt =
    promptOpen &&
    !gameOpen &&
    hasProfilePhoto &&
    !hasVisitedIceBreaker &&
    !isIceBreakerModalHidden();

  const value = useMemo(
    () => ({
      showGameIcon,
      openGame,
      requestIntroIfEligible,
    }),
    [openGame, requestIntroIfEligible, showGameIcon],
  );

  return (
    <IceBreakerContext.Provider value={value}>
      {children}

      {showPrompt ? (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-overlay p-4 backdrop-blur-sm"
          role="presentation"
        >
          <IceBreakerModal
            onClose={() => void handleDismissPrompt()}
            onStartGame={openGame}
            dismissing={dismissing}
          />
        </div>
      ) : null}

      <IceBreakerGameModal
        open={gameOpen}
        onClose={() => setGameOpen(false)}
        onComplete={handleComplete}
      />
    </IceBreakerContext.Provider>
  );
}
