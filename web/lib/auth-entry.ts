import { fetchUserProfile } from "@/lib/api/profile";
import { DEFAULT_AUTHENTICATED_PATH, resolvePostLoginPath } from "@/lib/auth-routes";
import {
  getAuthUser,
  hasServerSession,
  syncAuthUserFromServer,
} from "@/lib/auth-session";

/**
 * Splash screen: only skip to Discover when the user has a session and
 * profile/onboarding is fully complete — never auto-redirect to setup steps.
 */
export async function resolveSplashDiscoverPath(): Promise<string | null> {
  const authenticated = await hasServerSession();
  if (!authenticated) return null;

  try {
    const profile = await fetchUserProfile();
    if (profile.profileComplete) {
      return DEFAULT_AUTHENTICATED_PATH;
    }
    return null;
  } catch {
    const user = getAuthUser() ?? (await syncAuthUserFromServer());
    if (user?.profileComplete) {
      return DEFAULT_AUTHENTICATED_PATH;
    }
    return null;
  }
}

/** Start Matching / auth entry: route to Discover, setup, or null when logged out. */
export async function resolveAuthenticatedEntryPath(
  redirect?: string | null,
): Promise<string | null> {
  const authenticated = await hasServerSession();
  if (!authenticated) return null;

  const user = getAuthUser() ?? (await syncAuthUserFromServer());
  if (!user) return null;

  return resolvePostLoginPath(user, redirect);
}
