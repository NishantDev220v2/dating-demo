/** Express API origin used by the Next.js /api/v1 proxy (server-only). */

export function getConfiguredApiBaseUrl(): string {
  return (
    process.env.API_BASE_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    "http://127.0.0.1:8080/api/v1"
  ).replace(/\/$/, "");
}

function normalizeHost(host: string): string {
  return host === "localhost" ? "127.0.0.1" : host.toLowerCase();
}

/** True when the proxy would call the same host:port as this Next request (infinite loop). */
export function isApiProxyLoop(
  requestHostHeader: string | null,
  apiBaseUrl: string,
): boolean {
  if (!requestHostHeader) return false;

  let upstream: URL;
  try {
    upstream = new URL(apiBaseUrl);
  } catch {
    return false;
  }

  const [reqHostRaw, reqPortRaw] = requestHostHeader.split(":");
  const reqHost = normalizeHost(reqHostRaw);
  const reqPort =
    reqPortRaw ??
    (upstream.protocol === "https:" ? "443" : "80");

  const upHost = normalizeHost(upstream.hostname);
  const upPort =
    upstream.port ||
    (upstream.protocol === "https:" ? "443" : "80");

  return reqHost === upHost && reqPort === upPort;
}

export const API_PROXY_LOOP_MESSAGE =
  "The web app and API cannot use the same port. Run Next.js on http://localhost:3000 (npm run dev) and Express on http://localhost:8080, then open the site on port 3000.";
