export type AuthMode = "signup" | "signin";

export function parseAuthMode(
  value: string | null | undefined,
): AuthMode {
  return value === "signin" ? "signin" : "signup";
}

export function authModeQuery(mode: AuthMode): string {
  return mode === "signin" ? "?mode=signin" : "";
}
