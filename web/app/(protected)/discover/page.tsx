"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Heart,
  Search,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import PresenceDot from "@/components/chat/PresenceDot";
import { useIceBreaker } from "@/components/IceBreakerProvider";
import { useGuidedTour } from "@/components/GuidedTourProvider";
import DiscoverSwipeStack, {
  type DiscoverProfile,
  type DiscoverSwipeStackHandle,
  type SwipeDirection,
} from "@/components/DiscoverSwipeStack";
import { appShell } from "@/lib/app-shell";
import {
  addInteraction,
  fetchChatMatches,
  searchDiscoveryUsers,
} from "@/lib/api/discover";
import {
  fetchCrushOnMe,
  fetchFavorites,
  fetchMyCrushes,
} from "@/lib/api/likes";
import { toastApiError, toastSuccess, toastUpgradePrompt } from "@/lib/toast";
import {
  mapChatMatchToPreviewWithSync,
  sortChatPreviewsByRecent,
  mapDiscoveryUsers,
  mapDiscoveryUserToProfile,
  type DiscoverChatPreview,
} from "@/lib/discover-mappers";
import { fetchLastChatMessage } from "@/lib/hooks/use-chat-messages";
import { usePresenceMap } from "@/lib/hooks/use-presence-map";
import { useUnreadMessages } from "@/lib/hooks/use-unread-messages";
import {
  getBrowserCoordinates,
  LOCATION_UPDATED_EVENT,
} from "@/lib/hooks/use-sync-location";
import { syncUserLocation } from "@/lib/api/profile";
const cardSizeClass =
  "w-[min(100%,20rem)] min-[380px]:w-[min(100%,22rem)] sm:w-[min(100%,23rem)] " +
  "h-[min(calc(100dvh-15.5rem),32rem)] min-[380px]:h-[min(calc(100dvh-15rem),33.5rem)] sm:h-[min(calc(100dvh-14.5rem),35rem)] " +
  "md:w-[min(100%,24rem)] md:flex-1 md:h-auto md:max-h-[min(calc(100dvh-8rem),54rem)] " +
  "lg:max-h-[min(calc(100dvh-7.5rem),58rem)] xl:max-h-[min(calc(100dvh-7rem),62rem)]";

const actions = [
  { icon: X, label: "Pass", color: "hover:text-red-500" },
  { icon: Star, label: "Favourite", color: "hover:text-amber-500" },
] as const;

export default function DiscoverPage() {
  const router = useRouter();
  const { getUnreadForChat } = useUnreadMessages();
  const { requestIntroIfEligible } = useIceBreaker();
  const { runGuidedTourIfNeeded } = useGuidedTour();
  const swipeStackRef = useRef<DiscoverSwipeStackHandle>(null);

  const [profiles, setProfiles] = useState<DiscoverProfile[]>([]);
  const [chats, setChats] = useState<DiscoverChatPreview[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const fallbackProfilesRef = useRef<DiscoverProfile[]>([]);

  const presenceMap = usePresenceMap(
    useMemo(() => chats.map((c) => c.id), [chats]),
  );

  const loadFallbackProfiles = useCallback(async (): Promise<DiscoverProfile[]> => {
    try {
      const [favsRes, crushesRes] = await Promise.all([
        fetchFavorites({ limit: 50 }).catch(() => ({ users: [] })),
        fetchMyCrushes({ limit: 50 }).catch(() => ({ users: [] })),
      ]);

      const list: DiscoverProfile[] = [];
      const seen = new Set<string>();

      for (const user of favsRes.users ?? []) {
        const id = user.id ?? user._id;
        if (id && !seen.has(String(id))) {
          seen.add(String(id));
          const p = mapDiscoveryUserToProfile(user, 1, { tag: "Favourite" });
          if (p) list.push(p);
        }
      }

      for (const user of crushesRes.users ?? []) {
        const id = user.id ?? user._id;
        if (id && !seen.has(String(id))) {
          seen.add(String(id));
          const p = mapDiscoveryUserToProfile(user, 1, { tag: "Liked" });
          if (p) list.push(p);
        }
      }

      if (list.length === 0) {
        const crushOnMeRes = await fetchCrushOnMe({ limit: 50 }).catch(() => ({ users: [] }));
        for (const user of crushOnMeRes.users ?? []) {
          const id = user.id ?? user._id;
          if (id && !seen.has(String(id))) {
            seen.add(String(id));
            const p = mapDiscoveryUserToProfile(user, 1, { tag: "Crush" });
            if (p) list.push(p);
          }
        }
      }

      let finalProfiles = list;
      if (list.length === 1) {
        finalProfiles = [
          { ...list[0], instanceId: `${list[0].id}-1` },
          { ...list[0], instanceId: `${list[0].id}-2` },
        ];
      } else if (list.length > 1) {
        finalProfiles = list.map((p, idx) => ({
          ...p,
          instanceId: `${p.id}-${idx}`,
        }));
      }

      fallbackProfilesRef.current = finalProfiles;
      return finalProfiles;
    } catch {
      return [];
    }
  }, []);

  const loadProfiles = useCallback(async () => {
    setLoadingProfiles(true);
    setLoadFailed(false);
    try {
      const data = await searchDiscoveryUsers({
        limit: 30,
      });
      const discoveryProfiles = mapDiscoveryUsers(data.users ?? [], data.priority ?? 1);
      if (discoveryProfiles.length > 0) {
        setProfiles(discoveryProfiles);
        setIsFallback(false);
      } else {
        const fallback = await loadFallbackProfiles();
        if (fallback.length > 0) {
          setProfiles(fallback);
          setIsFallback(true);
        } else {
          setProfiles([]);
          setIsFallback(false);
        }
      }
    } catch (e) {
      const fallback = await loadFallbackProfiles();
      if (fallback.length > 0) {
        setProfiles(fallback);
        setIsFallback(true);
      } else {
        setProfiles([]);
        setLoadFailed(true);
        toastApiError(e, "Could not load profiles. Please try again.");
      }
    } finally {
      setLoadingProfiles(false);
    }
  }, [loadFallbackProfiles]);

  const handleDepleted = useCallback(async () => {
    try {
      const data = await searchDiscoveryUsers({ limit: 30 });
      const fresh = mapDiscoveryUsers(data.users ?? [], data.priority ?? 1);
      if (fresh.length > 0) {
        setProfiles(fresh);
        setIsFallback(false);
        return;
      }
    } catch {
      // Ignore
    }

    if (fallbackProfilesRef.current.length > 0) {
      setProfiles(
        fallbackProfilesRef.current.map((p, i) => ({
          ...p,
          instanceId: `${p.id}-${Date.now()}-${i}`,
        })),
      );
      setIsFallback(true);
    } else {
      const fallback = await loadFallbackProfiles();
      if (fallback.length > 0) {
        setProfiles(fallback);
        setIsFallback(true);
      }
    }
  }, [loadFallbackProfiles]);

  const loadChats = useCallback(async () => {
    setLoadingChats(true);
    try {
      const data = await fetchChatMatches({ limit: 8 });
      const synced = await Promise.all(
        (data.users ?? []).map((user) =>
          mapChatMatchToPreviewWithSync(user, fetchLastChatMessage),
        ),
      );
      setChats(sortChatPreviewsByRecent(synced));
    } catch {
      setChats([]);
    } finally {
      setLoadingChats(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initAndLoad = async () => {
      try {
        // Fast 2.5s GPS sync before initial discovery candidates query
        const coords = await getBrowserCoordinates(2500);
        if (!cancelled && coords) {
          await syncUserLocation(coords).catch(() => {});
        }
      } catch {
        // Continue loading profiles using last known database location
      }
      if (!cancelled) {
        void loadProfiles();
      }
    };

    void initAndLoad();
    void loadChats();

    // Silently refresh feed if location updates after initial load (e.g. late GPS arrival)
    const onLocationUpdated = () => {
      if (!cancelled) {
        void loadProfiles();
      }
    };

    window.addEventListener(LOCATION_UPDATED_EVENT, onLocationUpdated);

    return () => {
      cancelled = true;
      window.removeEventListener(LOCATION_UPDATED_EVENT, onLocationUpdated);
    };
  }, [loadProfiles, loadChats]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await runGuidedTourIfNeeded();
      if (!cancelled) requestIntroIfEligible();
    })();
    return () => {
      cancelled = true;
    };
  }, [runGuidedTourIfNeeded, requestIntroIfEligible]);

  const [isInteracting, setIsInteracting] = useState(false);

  const handleSwipe = useCallback(
    async (direction: SwipeDirection, profile: DiscoverProfile): Promise<boolean> => {
      const interactionType =
        direction === "left"
          ? "reject"
          : direction === "right"
            ? "crush"
            : "favorite";
      try {
        await addInteraction(interactionType, profile.id);
        return true;
      } catch (e: unknown) {
        const msg = String(
          (e as { response?: { data?: { message?: string } } })?.response?.data?.message ||
            (e as { message?: string })?.message ||
            "",
        );
        if (
          msg.toLowerCase().includes("already") ||
          msg.toLowerCase().includes("cannot be added")
        ) {
          return true;
        }

        const isLimitError =
          msg.toLowerCase().includes("limit") ||
          msg.toLowerCase().includes("upgrade to") ||
          (e as { status?: number })?.status === 403;

        if (isLimitError) {
          toastUpgradePrompt({
            type: direction === "up" ? "favorite" : "like",
            message: msg || undefined,
            onUpgrade: () => router.push("/premium"),
          });
        } else {
          const message =
            direction === "up"
              ? "Could not favorite this profile."
              : "Could not save your choice. Please try again.";
          toastApiError(e, message);
        }

        // Return false to prevent removing the card and keep the same profile displayed
        return false;
      }
    },
    [router],
  );

  const triggerAction = useCallback(
    async (action: "pass" | "favourite" | "like") => {
      if (isInteracting || loadingProfiles || profiles.length === 0) return;
      setIsInteracting(true);
      try {
        if (action === "pass") {
          await swipeStackRef.current?.swipe("left");
        } else if (action === "favourite") {
          await swipeStackRef.current?.swipe("up");
        } else if (action === "like") {
          await swipeStackRef.current?.swipe("right");
        }
      } finally {
        setIsInteracting(false);
      }
    },
    [isInteracting, loadingProfiles, profiles.length],
  );

  return (
    <div className="app-shell text-text-primary relative bg-page-bg">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-pink-200/20 blur-3xl dark:bg-pink-900/10" />
        <div className="absolute -bottom-32 -right-32 h-[420px] w-[420px] rounded-full bg-rose-300/15 blur-3xl dark:bg-rose-950/15" />

        <img
          src="/images/discover-page-decor.svg"
          alt=""
          width={520}
          height={420}
          decoding="async"
          className="absolute left-[4%] top-[14%] w-[min(52vw,420px)] max-w-none select-none opacity-80 dark:opacity-20"
          aria-hidden
        />
        <img
          src="/images/discover-page-decor.svg"
          alt=""
          width={520}
          height={420}
          decoding="async"
          className="absolute bottom-[12%] right-[2%] w-[min(44vw,360px)] max-w-none scale-x-[-1] select-none opacity-60 dark:opacity-20"
          aria-hidden
        />
      </div>

      <div className={`${appShell.layout} max-md:flex-col`}>
        <AppSidebar />

        <main className={`${appShell.main} relative`}>
          <div
            className="flex min-h-0 flex-1 flex-col items-center justify-end overflow-visible px-4
            pt-2 pb-[calc(5.75rem+env(safe-area-inset-bottom))]
            md:px-0 md:pt-2 md:pb-5"
          >
            <div
              data-tour="discover-stack"
              className="relative z-20 flex w-full max-w-[420px] flex-1 flex-col items-center justify-end gap-2 min-h-0 max-md:pb-0 md:max-w-[400px] md:justify-center md:gap-0 md:pb-12"
            >
              {isFallback && profiles.length > 0 && !loadingProfiles && (
                <div className="mb-2 flex items-center gap-1.5 rounded-full border border-primary-rose/30 bg-surface/90 px-3.5 py-1 text-[11px] font-bold text-primary-rose shadow-sm backdrop-blur-md">
                  <Sparkles size={13} className="text-primary-rose" />
                  <span>Showing your liked &amp; favourite profiles</span>
                </div>
              )}

              {loadingProfiles ? (
                <div
                  className={`flex items-center justify-center rounded-[20px] border border-border bg-surface/80 text-sm text-text-secondary md:rounded-[24px] ${cardSizeClass}`}
                >
                  Loading profiles…
                </div>
              ) : loadFailed && profiles.length === 0 ? (
                <div
                  className={`flex flex-col items-center justify-center gap-3 rounded-[20px] border border-border bg-surface/90 px-6 text-center md:rounded-[24px] ${cardSizeClass}`}
                >
                  <p className="text-sm font-medium text-text-secondary">
                    Could not load profiles.
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadProfiles()}
                    className="rounded-full bg-brand-gradient px-5 py-2 text-xs font-bold text-white"
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <DiscoverSwipeStack
                  ref={swipeStackRef}
                  profiles={profiles}
                  cardClassName={cardSizeClass}
                  loop={isFallback}
                  onSwipe={handleSwipe}
                  onDepleted={() => void handleDepleted()}
                />
              )}

              <div className="pointer-events-auto z-40 flex w-full max-w-[18rem] shrink-0 items-center justify-center gap-4 px-1 max-md:relative max-md:translate-x-0 max-md:translate-y-0 sm:max-w-[20rem] sm:gap-5 md:absolute md:bottom-0 md:left-1/2 md:w-[min(100%,20rem)] md:-translate-x-1/2 md:translate-y-[38%] md:gap-6 lg:translate-y-[40%] lg:gap-7">
                {actions.map(({ icon: Icon, label, color }) => (
                  <div key={label} className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      onClick={
                        label === "Pass"
                          ? () => void triggerAction("pass")
                          : () => void triggerAction("favourite")
                      }
                      disabled={loadingProfiles || profiles.length === 0 || isInteracting}
                      className={`flex h-[46px] w-[46px] items-center justify-center rounded-full border border-border bg-surface/80 text-text-muted shadow-[0_4px_16px_rgba(0,0,0,0.06)] backdrop-blur-md transition-all hover:scale-110 active:scale-95 disabled:opacity-40 sm:h-[50px] sm:w-[50px] ${color}`}
                    >
                      <Icon className="h-5 w-5 sm:h-[22px] sm:w-[22px]" strokeWidth={2.5} />
                    </button>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-text-muted">
                      {label}
                    </span>
                  </div>
                ))}
                <div className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void triggerAction("like")}
                    disabled={loadingProfiles || profiles.length === 0 || isInteracting}
                    className="flex h-[46px] w-[46px] items-center justify-center rounded-full border border-white/20 bg-brand-gradient text-white shadow-[0_4px_16px_rgba(255,92,122,0.25)] transition-transform hover:scale-110 hover:opacity-90 active:scale-95 disabled:opacity-40 sm:h-[50px] sm:w-[50px]"
                  >
                    <Heart className="h-5 w-5 fill-white sm:h-[22px] sm:w-[22px]" />
                  </button>
                  <span className="text-[9px] font-bold uppercase tracking-widest text-primary-rose/90">
                    Like
                  </span>
                </div>
              </div>
            </div>
          </div>
        </main>

        <aside className="hidden lg:flex w-[320px] shrink-0 flex-col bg-surface/70 backdrop-blur-xl border border-outline rounded-card-lg overflow-hidden">
          <div className="p-6 flex items-center justify-between">
            <h2 className={appShell.sectionTitle}>Messages</h2>
            <button
              type="button"
              className="h-9 w-9 flex items-center justify-center rounded-xl bg-primary-rose/10 text-primary-rose hover:bg-primary-rose/20 transition-all"
            >
              <Sparkles size={16} />
            </button>
          </div>

          <div className="px-6 mb-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <input
                type="text"
                placeholder="Search chats..."
                className="w-full rounded-2xl bg-surface-dim py-3 pl-10 pr-4 outline-none border border-transparent focus:border-primary-rose/20 text-xs font-sans"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto thin-scrollbar px-2 space-y-1">
            {loadingChats ? (
              <p className="px-4 py-6 text-center text-xs text-text-secondary">
                Loading messages…
              </p>
            ) : chats.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-text-secondary">
                No matches yet. Keep swiping!
              </p>
            ) : (
              chats.map((chat, idx) => {
                const unread = chat.chatId ? getUnreadForChat(chat.chatId) : 0;
                return (
                <div
                  key={chat.chatId ? `chat-${chat.chatId}` : `${chat.id}-${idx}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => router.push("/messages")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      router.push("/messages");
                    }
                  }}
                  className="flex cursor-pointer items-center gap-3 rounded-card p-3 transition-all duration-200 hover:bg-surface-dim group relative"
                >
                  <div className="relative shrink-0">
                    <img
                      src={chat.image}
                      alt={chat.name}
                      className="h-11 w-11 rounded-full object-cover border-2 border-white shadow-sm"
                    />
                    <PresenceDot
                      online={Boolean(presenceMap[chat.id])}
                      size="sm"
                      className="h-3 w-3 border-2"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between mb-0.5">
                      <h4 className="truncate text-sm font-bold text-text-primary font-sans group-hover:text-primary-rose transition-colors">
                        {chat.name}
                      </h4>
                      {chat.time ? (
                        <span className="shrink-0 text-[10px] text-text-secondary">
                          {chat.time}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-text-secondary">
                        {chat.message}
                      </p>
                      {unread > 0 ? (
                        <span className="flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-primary-rose px-1 text-[9px] font-bold text-white">
                          {unread > 9 ? "9+" : unread}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
                );
              })
            )}
          </div>

          <div className="p-4 mt-auto">
            <button
              type="button"
              onClick={() => router.push("/messages")}
              className="w-full bg-brand-gradient text-white py-3.5 rounded-2xl text-xs font-black shadow-lg shadow-rose-200 hover:opacity-90 transition-all active:scale-95"
            >
              See All Messages
            </button>
          </div>
        </aside>
      </div>

    </div>
  );
}
