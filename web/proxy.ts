import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/cookie-config";
import {
  AUTH_ENTRY_PATH,
  DEFAULT_AUTHENTICATED_PATH,
  isGuestAuthPath,
  isPublicPath,
  isSafeRedirectPath,
  isSessionRequiredPath,
} from "@/lib/auth-routes";
import { DEMO_MODE } from "@/lib/demo";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public demo: no sign-up or sign-in screens; visitors pick a role on /demo instead.
  if (DEMO_MODE && (pathname === "/" || pathname === "/welcome" || pathname.startsWith("/auth") || pathname.startsWith("/login") || pathname.startsWith("/register") || pathname.startsWith("/signup") || pathname.startsWith("/verify")) && !request.cookies.get(ACCESS_TOKEN_COOKIE)?.value) {
    return NextResponse.redirect(new URL("/demo", request.url));
  }

  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    isPublicPath(pathname)
  ) {
    return NextResponse.next();
  }

  const hasSession = Boolean(
    request.cookies.get(ACCESS_TOKEN_COOKIE)?.value,
  );


  if (isSessionRequiredPath(pathname) && !hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = DEMO_MODE ? "/demo" : AUTH_ENTRY_PATH;
    url.search = new URLSearchParams({
      redirect: pathname,
    }).toString();
    return NextResponse.redirect(url);
  }

  if (isGuestAuthPath(pathname) && hasSession) {
    const redirectParam = request.nextUrl.searchParams.get("redirect");
    const destination = isSafeRedirectPath(redirectParam)
      ? redirectParam!
      : DEFAULT_AUTHENTICATED_PATH;
    return NextResponse.redirect(new URL(destination, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
