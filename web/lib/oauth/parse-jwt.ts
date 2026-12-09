/** Decode JWT payload (no signature verification — server verifies). */
export function parseJwtPayload<T extends Record<string, unknown>>(
  token: string,
): T | null {
  try {
    const segment = token.split(".")[1];
    if (!segment) return null;
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64);
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}
