import { invalidateServerSessionCache } from "@/lib/auth-session";

/** Express API origin (server-side fallback; browser uses /api/v1 proxy). */
export const API_BASE_URL =
  process.env.API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://127.0.0.1:8080/api/v1";

export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T | null;
  error: unknown;
};

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function extractApiErrorMessage(payload: unknown): string {
  if (typeof payload === "string") return payload;

  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;

    if (Array.isArray(record.error)) {
      const messages = record.error.map((err) => {
        if (err && typeof err === "object") {
          const key = Object.keys(err as object)[0];
          return key ? String((err as Record<string, string>)[key]) : "";
        }
        return "";
      });
      const joined = messages.filter(Boolean).join(", ");
      if (joined) return joined;
    }

    if (typeof record.message === "string" && record.message) {
      return record.message;
    }
  }

  return "Something went wrong";
}

type ApiRequestOptions = RequestInit & {
  auth?: boolean;
};

function resolveUrl(path: string): string {
  const normalized = path.replace(/^\//, "");
  // Same-origin proxy → Express (see app/api/v1/[...path]/route.ts). Avoids calling
  // NEXT_PUBLIC_API_BASE_URL when it mistakenly points at the Next dev server.
  if (typeof window !== "undefined") {
    return `/api/v1/${normalized}`;
  }
  return `${API_BASE_URL}/${normalized}`;
}

function friendlyHttpErrorMessage(
  status: number,
  text: string,
  statusText: string,
): string {
  if (
    status === 413 ||
    /request entity too large|payload too large|content too large/i.test(text)
  ) {
    return "This image is too large to upload. Try a smaller photo or take one at a lower resolution.";
  }

  const trimmed = text.trim();
  if (trimmed.startsWith("<") || trimmed.includes("</html>")) {
    return statusText || "Request failed";
  }

  return trimmed || statusText || "Request failed";
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiEnvelope<T>> {
  const { auth = false, ...fetchOptions } = options;
  const headers = new Headers(fetchOptions.headers);

  if (
    fetchOptions.body &&
    !(fetchOptions.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const url = resolveUrl(path);

  const timeoutMs = 25_000;
  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers,
      credentials: auth ? "same-origin" : "omit",
      cache: auth ? "no-store" : (fetchOptions as { cache?: RequestCache }).cache,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new ApiError(
        "The server took too long to respond. If this persists, check that the API is running and reachable (API_BASE_URL).",
        0,
      );
    }
    throw new ApiError(
      "Cannot reach the server. Check your connection and try again.",
      0,
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  let payload: ApiEnvelope<T> | null = null;

  if (contentType.includes("application/json")) {
    try {
      payload = (await response.json()) as ApiEnvelope<T>;
    } catch {
      payload = null;
    }
  } else if (!response.ok) {
    const text = await response.text();
    throw new ApiError(
      friendlyHttpErrorMessage(response.status, text, response.statusText),
      response.status,
    );
  }

  if (!response.ok || !payload?.success) {
    if (auth && response.status === 401) {
      invalidateServerSessionCache();
    }
    const message = extractApiErrorMessage(
      payload ?? { message: response.statusText },
    );
    throw new ApiError(message, response.status, payload?.error ?? payload);
  }

  return payload;
}
