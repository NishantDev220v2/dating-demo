/**
 * Public env vars (NEXT_PUBLIC_*). Safe to use in client components.
 * Names align with Duple Match mobile GoogleSignin.configure({ webClientId, iosClientId }).
 */

/** OAuth Web client — used for browser Google Sign-In and POST /auth/google */
export const GOOGLE_WEB_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? "";

/** iOS OAuth client — mobile native only; not used on web */
export const GOOGLE_IOS_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() ?? "";

export const APPLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_APPLE_CLIENT_ID?.trim() ?? "";

export const APPLE_REDIRECT_URI =
  process.env.NEXT_PUBLIC_APPLE_REDIRECT_URI?.trim() ?? "";

export const STRIPE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ?? "";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ??
  "http://127.0.0.1:8080/api/v1";

export const E2EE_CHAT_ENABLED =
  process.env.NEXT_PUBLIC_E2EE_CHAT?.trim() === "1";

export function isGoogleWebSignInConfigured(): boolean {
  return Boolean(GOOGLE_WEB_CLIENT_ID);
}

export function isAppleSignInConfigured(): boolean {
  return Boolean(APPLE_CLIENT_ID);
}

export function isStripeConfigured(): boolean {
  return Boolean(STRIPE_PUBLISHABLE_KEY);
}
