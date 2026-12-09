/** HttpOnly cookie names — never expose the access token to client JS. */
export const ACCESS_TOKEN_COOKIE = "everbond_at";

export const ACCESS_TOKEN_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days, align with backend JWT

export function accessTokenCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: ACCESS_TOKEN_MAX_AGE_SEC,
  };
}
