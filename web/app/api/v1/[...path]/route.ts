import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/cookie-config";
import { isPublicApiPath } from "@/lib/api/public-paths";
import {
  API_PROXY_LOOP_MESSAGE,
  getConfiguredApiBaseUrl,
  isApiProxyLoop,
} from "@/lib/api/upstream-base";

const UPSTREAM_TIMEOUT_MS = 20_000;
const CHAT_UPSTREAM_TIMEOUT_MS = 45_000;

function upstreamTimeoutMs(path: string): number {
  if (path === "chat" || path.startsWith("chat/")) {
    return CHAT_UPSTREAM_TIMEOUT_MS;
  }
  return UPSTREAM_TIMEOUT_MS;
}

async function proxyRequest(
  request: NextRequest,
  pathSegments: string[],
): Promise<NextResponse> {
  const isPublic = isPublicApiPath(pathSegments);
  const jar = await cookies();
  const token = jar.get(ACCESS_TOKEN_COOKIE)?.value;

  if (!isPublic && !token) {
    return NextResponse.json(
      { success: false, message: "Please sign in again." },
      { status: 401 },
    );
  }

  const apiBase = getConfiguredApiBaseUrl();
  if (isApiProxyLoop(request.headers.get("host"), apiBase)) {
    return NextResponse.json(
      { success: false, message: API_PROXY_LOOP_MESSAGE },
      { status: 502 },
    );
  }

  const path = pathSegments.join("/");
  const url = new URL(`${apiBase}/${path}`);
  request.nextUrl.searchParams.forEach((value, key) => {
    url.searchParams.set(key, value);
  });

  const headers = new Headers();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers.set("Content-Type", contentType);
  }

  const stripeSig = request.headers.get("stripe-signature");
  if (stripeSig) {
    headers.set("stripe-signature", stripeSig);
  }

  const method = request.method;
  const hasBody = method !== "GET" && method !== "HEAD";

  let body: ArrayBuffer | undefined;
  if (hasBody) {
    body = await request.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(url.toString(), {
      method,
      headers,
      body: hasBody ? body : undefined,
      signal: AbortSignal.timeout(upstreamTimeoutMs(path)),
    });
  } catch (err) {
    const timedOut =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return NextResponse.json(
      {
        success: false,
        message: timedOut
          ? "The server took too long to respond. If this persists, check that the API is running and reachable (API_BASE_URL)."
          : "Cannot reach the server. Check your connection and try again.",
      },
      { status: timedOut ? 504 : 502 },
    );
  }

  const responseHeaders = new Headers();
  const upstreamType = upstream.headers.get("content-type");
  if (upstreamType) {
    responseHeaders.set("Content-Type", upstreamType);
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

type RouteContext = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  return proxyRequest(request, path);
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  return proxyRequest(request, path);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  return proxyRequest(request, path);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  return proxyRequest(request, path);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  return proxyRequest(request, path);
}
