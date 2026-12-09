import type { AuthMethod } from "@/lib/api/auth";

export const AUTH_ENTRY_PATH = "/auth";

const AUTH_METHOD_STORAGE_KEY = "everbond_auth_method";

export function persistAuthMethod(method: AuthMethod): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(AUTH_METHOD_STORAGE_KEY, method);
}

export function readPersistedAuthMethod(): AuthMethod | null {
  if (typeof window === "undefined") return null;
  const value = sessionStorage.getItem(AUTH_METHOD_STORAGE_KEY);
  return value === "phone" || value === "email" ? value : null;
}

export function getIdentifierEntryPath(method: AuthMethod): string {
  return method === "phone" ? "/auth/phone" : "/auth/email";
}

export function resolveAuthMethodFromSearchParams(
  searchParams: Pick<URLSearchParams, "get">,
): AuthMethod {
  const explicit = searchParams.get("method");
  if (explicit === "phone" || explicit === "email") {
    return explicit;
  }
  if (searchParams.get("phone")) {
    return "phone";
  }
  if (searchParams.get("email")) {
    return "email";
  }
  return readPersistedAuthMethod() ?? "email";
}

export function buildVerifyPath(method: AuthMethod, contact: string): string {
  const params = new URLSearchParams({ method });
  if (method === "phone") {
    params.set("phone", contact);
  } else {
    params.set("email", contact);
  }
  return `/auth/verify?${params.toString()}`;
}
