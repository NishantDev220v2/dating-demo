"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { fetchUnreadNotificationCount } from "@/lib/api/notifications";
import { fetchCrushOnMeCount } from "@/lib/api/likes";
import { useUnreadMessages } from "@/lib/hooks/use-unread-messages";
import { fetchUserProfile } from "@/lib/api/profile";
import type { AuthUser } from "@/lib/auth-session";
import { getAuthUser } from "@/lib/auth-session";
import { mapUserProfileToView } from "@/lib/profile-mappers";
import { emitSidebarRefresh, subscribeSidebarRefresh } from "@/lib/sidebar-refresh-bus";
import { onValue, ref } from "@/lib/firebase/rtdb";
import { ensureFirebaseAuth, getFirebaseDatabase } from "@/lib/firebase/client";

export type SidebarUser = {
  displayName: string;
  avatarUrl: string;
  isPremium: boolean;
  completionPercent: number;
};

export type SidebarBadges = {
  messages: number;
  notifications: number;
  likes: number;
};

const FALLBACK_USER: SidebarUser = {
  displayName: "Member",
  avatarUrl: "/images/discoverypage.png",
  isPremium: false,
  completionPercent: 0,
};

const SIDEBAR_CACHE_KEY = "everbond_sidebar_cache";

type SidebarCache = {
  userId: string;
  user: SidebarUser;
  badges: SidebarBadges;
  userSource: "profile" | "session" | "fallback";
  fetchedAt: number;
};

const PROFILE_REFRESH_MS = 5 * 60 * 1000;

let memoryCache: SidebarCache | null = null;

function readSidebarCache(expectedUserId?: string | null): SidebarCache | null {
  if (!expectedUserId) return null;
  if (memoryCache) {
    if (memoryCache.userId !== expectedUserId) return null;
    return memoryCache;
  }
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SIDEBAR_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SidebarCache;
    if (!parsed?.user?.displayName || !parsed.user.avatarUrl) return null;
    if (!parsed.userId || parsed.userId !== expectedUserId) return null;
    memoryCache = parsed;
    return parsed;
  } catch {
    return null;
  }
}

function writeSidebarCache(
  userId: string,
  user: SidebarUser,
  badges: SidebarBadges,
  userSource: SidebarCache["userSource"],
  fetchedAt = Date.now(),
): void {
  memoryCache = { userId, user, badges, userSource, fetchedAt };
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(
      SIDEBAR_CACHE_KEY,
      JSON.stringify({ userId, user, badges, userSource, fetchedAt }),
    );
  } catch {
    /* ignore quota errors */
  }
}

/** Call on logout or when profile photo/name changes. */
export function invalidateSidebarCache(options?: { emit?: boolean }): void {
  memoryCache = null;
  if (typeof window !== "undefined") {
    sessionStorage.removeItem(SIDEBAR_CACHE_KEY);
  }
  if (options?.emit !== false) {
    emitSidebarRefresh();
  }
}

function userFromSession(sessionUser: AuthUser): SidebarUser {
  const completionPercent =
    sessionUser.profileCompletionPercentage ??
    (sessionUser.profileComplete ? 100 : 0);

  return {
    ...FALLBACK_USER,
    displayName:
      sessionUser.name?.trim() ||
      sessionUser.email?.split("@")[0] ||
      "Member",
    completionPercent,
  };
}

/** SSR and first client render must match — no sessionStorage / getAuthUser here. */
const SERVER_ALIGNED_INITIAL = {
  user: FALLBACK_USER,
  badges: { messages: 0, notifications: 0, likes: 0 } satisfies SidebarBadges,
  loading: false,
};

let inFlightRefreshPromise: Promise<void> | null = null;
let lastSilentFetchAt = 0;
const SILENT_REFRESH_THROTTLE_MS = 10_000;

type StateListener = (state: {
  user: SidebarUser;
  badges: SidebarBadges;
  loading: boolean;
}) => void;
const stateListeners = new Set<StateListener>();

let sharedState = {
  user: SERVER_ALIGNED_INITIAL.user,
  badges: SERVER_ALIGNED_INITIAL.badges,
  loading: SERVER_ALIGNED_INITIAL.loading,
};

function broadcastSharedState() {
  stateListeners.forEach((fn) => fn(sharedState));
}

export function useSidebarData() {
  const { totalUnread: messageUnread } = useUnreadMessages();
  const messageUnreadRef = useRef(messageUnread);
  messageUnreadRef.current = messageUnread;
  const [localState, setLocalState] = useState(sharedState);

  useEffect(() => {
    stateListeners.add(setLocalState);
    return () => {
      stateListeners.delete(setLocalState);
    };
  }, []);

  /** After paint, restore from sessionStorage / sessionStorage cache (client-only). */
  useLayoutEffect(() => {
    const sessionUser = getAuthUser();
    const cached = readSidebarCache(sessionUser?.id ?? null);
    if (cached) {
      sharedState = {
        ...sharedState,
        user: cached.user,
        badges: cached.badges,
      };
      broadcastSharedState();
      return;
    }
    if (sessionUser) {
      sharedState = {
        ...sharedState,
        user: userFromSession(sessionUser),
      };
      broadcastSharedState();
    }
  }, []);

  const refresh = useCallback(
    async (options?: { silent?: boolean; force?: boolean }) => {
      const sessionUser = getAuthUser();
      if (!sessionUser) {
        invalidateSidebarCache({ emit: false });
        sharedState = {
          user: FALLBACK_USER,
          badges: { messages: 0, notifications: 0, likes: 0 },
          loading: false,
        };
        broadcastSharedState();
        return;
      }

      const isSilent = Boolean(options?.silent);
      const isForce = Boolean(options?.force);
      const now = Date.now();

      // Throttle silent route-based refreshes
      if (isSilent && !isForce && now - lastSilentFetchAt < SILENT_REFRESH_THROTTLE_MS) {
        return;
      }

      // Deduplicate concurrent in-flight refreshes
      if (inFlightRefreshPromise) {
        return inFlightRefreshPromise;
      }

      const cached = readSidebarCache(sessionUser.id);
      const hasCache = Boolean(cached);
      const profileFresh =
        Boolean(cached) &&
        now - (cached?.fetchedAt ?? 0) < PROFILE_REFRESH_MS;

      if (!isSilent && !hasCache) {
        sharedState = { ...sharedState, loading: true };
        broadcastSharedState();
      }

      inFlightRefreshPromise = (async () => {
        try {
          lastSilentFetchAt = Date.now();

          if (
            isSilent &&
            profileFresh &&
            cached &&
            cached.userSource === "profile"
          ) {
            const [unreadNotifications, likesCount] = await Promise.all([
              fetchUnreadNotificationCount(),
              fetchCrushOnMeCount(),
            ]);

            const nextBadges: SidebarBadges = {
              notifications: unreadNotifications,
              messages: messageUnreadRef.current,
              likes: likesCount,
            };

            sharedState = {
              ...sharedState,
              badges: nextBadges,
              loading: false,
            };
            broadcastSharedState();

            writeSidebarCache(
              cached.userId,
              cached.user,
              nextBadges,
              cached.userSource,
              cached.fetchedAt,
            );
            return;
          }

          const [profile, unreadNotifications, likesCount] = await Promise.all([
            fetchUserProfile().catch(() => null),
            fetchUnreadNotificationCount(),
            fetchCrushOnMeCount(),
          ]);

          let nextUser: SidebarUser;
          let userSource: SidebarCache["userSource"] = "session";

          if (profile) {
            const view = mapUserProfileToView(profile);
            nextUser = {
              displayName: view.displayName,
              avatarUrl: view.avatarUrl,
              isPremium: view.isPremium,
              completionPercent: view.completionPercent,
            };
            userSource = "profile";
          } else {
            nextUser = userFromSession(sessionUser);
            userSource = "session";
          }

          const nextBadges: SidebarBadges = {
            notifications: unreadNotifications,
            messages: messageUnreadRef.current,
            likes: likesCount,
          };

          sharedState = {
            user: nextUser,
            badges: nextBadges,
            loading: false,
          };
          broadcastSharedState();

          writeSidebarCache(sessionUser.id, nextUser, nextBadges, userSource);
        } catch {
          if (!hasCache) {
            sharedState = {
              user: userFromSession(sessionUser),
              badges: { messages: 0, notifications: 0, likes: 0 },
              loading: false,
            };
            broadcastSharedState();
          }
        } finally {
          sharedState = { ...sharedState, loading: false };
          broadcastSharedState();
          inFlightRefreshPromise = null;
        }
      })();

      return inFlightRefreshPromise;
    },
    [],
  );

  useEffect(() => {
    if (sharedState.badges.messages === messageUnread) return;
    const sessionUser = getAuthUser();
    const cached = readSidebarCache(sessionUser?.id ?? null);
    const updatedBadges = { ...sharedState.badges, messages: messageUnread };
    if (cached && sessionUser) {
      writeSidebarCache(
        sessionUser.id,
        cached.user,
        updatedBadges,
        cached.userSource,
        cached.fetchedAt,
      );
    }
    sharedState = { ...sharedState, badges: updatedBadges };
    broadcastSharedState();
  }, [messageUnread]);

  // Live push updates for badges from Firebase (zero polling)
  useEffect(() => {
    const sessionUser = getAuthUser();
    if (!sessionUser?.id) return;

    let cancelled = false;
    let unsub: (() => void) | null = null;

    void (async () => {
      try {
        await ensureFirebaseAuth(sessionUser.id);
        if (cancelled) return;

        const db = getFirebaseDatabase();
        const badgesRef = ref(db, `users/${sessionUser.id}/badges`);

        unsub = onValue(badgesRef, (snap) => {
          if (!snap.exists()) return;
          const data = snap.val();
          if (!data || typeof data !== "object") return;

          const nextNotifications =
            typeof data.notifications === "number"
              ? data.notifications
              : sharedState.badges.notifications;
          const nextLikes =
            typeof data.likes === "number"
              ? data.likes
              : sharedState.badges.likes;

          const updatedBadges: SidebarBadges = {
            ...sharedState.badges,
            notifications: nextNotifications,
            likes: nextLikes,
          };

          sharedState = {
            ...sharedState,
            badges: updatedBadges,
          };
          broadcastSharedState();

          const cached = readSidebarCache(sessionUser.id);
          if (cached) {
            writeSidebarCache(
              sessionUser.id,
              cached.user,
              updatedBadges,
              cached.userSource,
              cached.fetchedAt,
            );
          }
        });
      } catch {
        // Firebase fallback if client fails to connect
      }
    })();

    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, []);

  useEffect(() => {
    // Initial fetch on mount only if profile has not been cached yet
    const cached = readSidebarCache(getAuthUser()?.id ?? null);
    if (!cached || cached.userSource !== "profile") {
      void refresh({ silent: false });
    }
  }, [refresh]);

  useEffect(() => {
    return subscribeSidebarRefresh(() => {
      // A sidebar refresh emit means data changed; force refetch
      void refresh({ silent: false, force: true });
    });
  }, [refresh]);

  return {
    user: localState.user,
    badges: localState.badges,
    loading: localState.loading,
    refresh,
  };
}
