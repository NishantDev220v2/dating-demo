import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ACCESS_TOKEN_COOKIE,
  accessTokenCookieOptions,
} from "@/lib/auth/cookie-config";
import type { AuthUser } from "@/lib/auth-session";

type SessionBody = {
  accessToken?: string;
  user?: AuthUser;
};

/** Persist access token in an HttpOnly cookie (not readable from JS). */
export async function POST(request: Request) {
  let body: SessionBody;
  try {
    body = (await request.json()) as SessionBody;
  } catch {
    return NextResponse.json({ success: false, message: "Invalid body" }, { status: 400 });
  }

  const { accessToken, user } = body;
  if (!accessToken || typeof accessToken !== "string") {
    return NextResponse.json(
      { success: false, message: "accessToken is required" },
      { status: 400 },
    );
  }

  const jar = await cookies();
  jar.set(ACCESS_TOKEN_COOKIE, accessToken, accessTokenCookieOptions());

  return NextResponse.json({
    success: true,
    user: user ?? null,
  });
}

/** Clear session cookie on sign-out. */
export async function DELETE() {
  const jar = await cookies();
  jar.delete(ACCESS_TOKEN_COOKIE);
  return NextResponse.json({ success: true });
}

function readUserIdFromAccessToken(token: string): string | null {
  try {
    const segment = token.split(".")[1];
    if (!segment) return null;
    const json = Buffer.from(segment, "base64url").toString("utf8");
    const payload = JSON.parse(json) as { id?: string };
    return payload.id ? String(payload.id) : null;
  } catch {
    return null;
  }
}

/** Check session cookie; return user id from JWT when sessionStorage was cleared (new tab). */
export async function GET() {
  const jar = await cookies();
  const token = jar.get(ACCESS_TOKEN_COOKIE)?.value;
  const authenticated = Boolean(token);
  const userId = token ? readUserIdFromAccessToken(token) : null;

  return NextResponse.json({
    authenticated,
    user: userId ? { id: userId } : null,
  });
}
