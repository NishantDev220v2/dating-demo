export type AuthUser = {
  id: string;
  email?: string | null;
  phoneNumber?: string;
  authProvider?: string;
  profileComplete?: boolean;
  incompleteProfileStep?: number;
  profileCompletionPercentage?: number;
  hasVisitedIceBreaker?: boolean;
  hasPlayedIceBreaker?: boolean;
  guidedTourCompleted?: boolean;
  is_apple?: boolean;
  name?: string;
};

/** Non-sensitive profile flags for client guards (no JWT). */
const USER_KEY = "everbond_user";

const SESSION_CACHE_MS = 60_000;

let sessionCache: { authenticated: boolean; expiresAt: number } | null = null;
let sessionCheckInFlight: Promise<boolean> | null = null;

/** Drop cached session state (e.g. after logout or 401). */
export function invalidateServerSessionCache(): void {
  sessionCache = null;
  sessionCheckInFlight = null;
}

function primeServerSessionCache(authenticated: boolean): void {
  sessionCache = {
    authenticated,
    expiresAt: Date.now() + SESSION_CACHE_MS,
  };
}

/**
 * Store session: JWT in HttpOnly cookie (via API route), user metadata in sessionStorage.
 * The access token is never written to localStorage.
 */
export async function saveAuthSession(
  accessToken: string,
  user: AuthUser,
): Promise<void> {
  const res = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken, user }),
    credentials: "same-origin",
  });

  if (!res.ok) {
    throw new Error("Failed to save session securely.");
  }

  if (typeof window !== "undefined") {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    // Remove legacy insecure storage if present
    localStorage.removeItem("everbond_access_token");
    localStorage.removeItem(USER_KEY);
    primeServerSessionCache(true);
  }
}

export function updateAuthUser(patch: Partial<AuthUser>) {
  if (typeof window === "undefined") return;
  const current = getAuthUser();
  if (!current) return;
  sessionStorage.setItem(USER_KEY, JSON.stringify({ ...current, ...patch }));
}

/**
 * Returns true when the browser likely has a valid HttpOnly session.
 * Use getAuthUser() for profile metadata.
 */
export async function hasServerSession(): Promise<boolean> {
  const now = Date.now();
  if (sessionCache && sessionCache.expiresAt > now) {
    return sessionCache.authenticated;
  }

  if (sessionCheckInFlight) {
    return sessionCheckInFlight;
  }

  sessionCheckInFlight = (async () => {
    try {
      const res = await fetch("/api/auth/session", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) {
        primeServerSessionCache(false);
        return false;
      }
      const data = (await res.json()) as {
        authenticated?: boolean;
        user?: { id?: string } | null;
      };
      const authenticated = Boolean(data.authenticated);
      primeServerSessionCache(authenticated);
      if (authenticated && data.user?.id && typeof window !== "undefined") {
        const existing = getAuthUser();
        if (!existing?.id) {
          sessionStorage.setItem(
            USER_KEY,
            JSON.stringify({ ...existing, id: String(data.user.id) }),
          );
        }
      }
      return authenticated;
    } catch {
      primeServerSessionCache(false);
      return false;
    } finally {
      sessionCheckInFlight = null;
    }
  })();

  return sessionCheckInFlight;
}

/** @deprecated Token is HttpOnly — use authenticated API proxy instead. */
export function getAccessToken(): string | null {
  return null;
}

/** Restore user id into sessionStorage when the HttpOnly cookie exists but storage was cleared. */
export async function syncAuthUserFromServer(): Promise<AuthUser | null> {
  const existing = getAuthUser();
  if (existing?.id) return existing;

  const authenticated = await hasServerSession();
  if (!authenticated) return null;

  return getAuthUser();
}

export function normalizeUserId(id: unknown): string {
  if (id == null) return "";
  return String(id).trim();
}

export function isSameUserId(a: unknown, b: unknown): boolean {
  const left = normalizeUserId(a);
  const right = normalizeUserId(b);
  return Boolean(left && right && left === right);
}

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;

  const fromSession = sessionStorage.getItem(USER_KEY);
  if (fromSession) {
    try {
      return JSON.parse(fromSession) as AuthUser;
    } catch {
      sessionStorage.removeItem(USER_KEY);
    }
  }

  // Legacy migration from localStorage
  const legacy = localStorage.getItem(USER_KEY);
  if (legacy) {
    try {
      const user = JSON.parse(legacy) as AuthUser;
      sessionStorage.setItem(USER_KEY, legacy);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem("everbond_access_token");
      return user;
    } catch {
      localStorage.removeItem(USER_KEY);
    }
  }

  return null;
}

export async function clearAuthSession(): Promise<void> {
  invalidateServerSessionCache();

  try {
    await fetch("/api/auth/session", {
      method: "DELETE",
      credentials: "same-origin",
    });
  } catch {
    /* ignore */
  }

  if (typeof window !== "undefined") {
    sessionStorage.removeItem(USER_KEY);
    localStorage.removeItem("everbond_access_token");
    localStorage.removeItem(USER_KEY);
    primeServerSessionCache(false);
    try {
      const { clearSyncCache } = await import("@/lib/e2ee/sync");
      clearSyncCache();
    } catch {
      /* ignore */
    }
    try {
      const { resetFirebaseAuth } = await import("@/lib/firebase/client");
      await resetFirebaseAuth();
    } catch {
      /* ignore */
    }
  }
}

import {
  getSetupPathForStep,
  getSetupStepFromPath,
  normalizeSetupStep,
} from "@/lib/setup-steps";

export { getSetupPathForStep, getSetupStepFromPath, normalizeSetupStep };

export function getPostAuthPath(user: AuthUser): string {
  if (user.profileComplete) return "/discover";
  return getSetupPathForStep(user.incompleteProfileStep);
}
