/** Routes that must work without an access-token cookie (proxied to Express as-is). */

const PUBLIC_API_PATHS = new Set([
  // Auth (Ever-Bond-Backend guestRoutes + authRoutes)
  "auth/register",
  "auth/verify-register",
  "auth/login",
  "auth/verify-login",
  "auth/google",
  "auth/apple",
  "auth/phone",
  // Reference / lookup (guestRoutes.js — @access Public)
  "application-info",
  "genders",
  "marital-statuses",
  "religions",
  "legals",
  // Support form — public, no login required
  "support-queries",
  // Stripe webhooks (public, signed by Stripe)
  "subscription-webhook",
  // Public demo: the role picker starts a session without signing in
  "demo/session",
  "demo/status",
]);

export function isPublicApiPath(pathSegments: string[]): boolean {
  const normalized = pathSegments.join("/").replace(/^\/+/, "").toLowerCase();
  if (PUBLIC_API_PATHS.has(normalized)) return true;
  // GET /legals/:id
  if (normalized.startsWith("legals/")) return true;
  return false;
}