import type { AuthUser } from "@/lib/auth-session";
import { getPostAuthPath } from "@/lib/auth-session";

/** Central route policy for middleware and client guards. */

export const AUTH_ENTRY_PATH = "/auth";
export const DEFAULT_AUTHENTICATED_PATH = "/discover";

/** Paths that never require a session. */
const PUBLIC_EXACT = new Set([
  "/",
  "/welcome",
  "/terms",
  "/privacy",
  "/legal",
  "/help",
  "/support",
  "/demo",
]);

const PUBLIC_PREFIXES = ["/images", "/favicon", "/demo-avatars"];

/** App shell — session required; incomplete profiles redirect to setup (client). */
const PROTECTED_PREFIXES = [
  "/discover",
  "/events",
  "/likes",
  "/messages",
  "/standouts",
  "/profile",
  "/users",
  "/settings",
  "/notifications",
  "/premium",
  "/ice-breaker",
];

/** Onboarding — session required; profile may be incomplete. */
const SETUP_PREFIX = "/auth/setup";

/** Sign-in / sign-up — redirect to app when already authenticated. */
const GUEST_PREFIXES = [
  "/auth/email",
  "/auth/phone",
  "/auth/verify",
  "/login",
  "/register",
  "/verify",
];

/** OAuth / callback flows that must not be short-circuited by guest guard. */
const GUEST_BYPASS_PREFIXES = ["/auth/apple/callback", "/auth/setup"];

/**
 * Sign-in / sign-up under /auth — middleware must not auto-redirect to the app
 * when a session cookie exists; the client sends complete profiles to the app
 * and keeps incomplete ones on the auth flow.
 */
function isAuthEntryFlowPath(pathname: string): boolean {
  if (pathname === AUTH_ENTRY_PATH) return true;
  if (!pathname.startsWith(`${AUTH_ENTRY_PATH}/`)) return false;
  if (isSetupPath(pathname)) return false;
  if (pathname.startsWith("/auth/apple/callback")) return false;
  return true;
}

export function isPublicPath(pathname: string): boolean {
  if (PUBLIC_EXACT.has(pathname)) return true;
  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) return true;
  return false;
}

export function isProtectedAppPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isSetupPath(pathname: string): boolean {
  return pathname === SETUP_PREFIX || pathname.startsWith(`${SETUP_PREFIX}/`);
}

export function isSessionRequiredPath(pathname: string): boolean {
  return isProtectedAppPath(pathname) || isSetupPath(pathname);
}

export function isGuestAuthPath(pathname: string): boolean {
  if (GUEST_BYPASS_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return false;
  }
  if (isAuthEntryFlowPath(pathname)) {
    return false;
  }
  if (pathname === AUTH_ENTRY_PATH) return true;
  return GUEST_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isSafeRedirectPath(path: string | null | undefined): boolean {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return false;
  if (path === AUTH_ENTRY_PATH || path.startsWith(`${AUTH_ENTRY_PATH}?`)) return false;
  if (isGuestAuthPath(path)) return false;
  return true;
}

export function buildAuthRedirectUrl(returnPath: string): string {
  const params = new URLSearchParams();
  params.set("redirect", returnPath);
  return `${AUTH_ENTRY_PATH}?${params.toString()}`;
}

/** After login: honor ?redirect= when safe, else profile/setup/discover. */
export function resolvePostLoginPath(
  user: AuthUser,
  redirect?: string | null,
): string {
  if (isSafeRedirectPath(redirect)) return redirect!;
  return getPostAuthPath(user);
}
