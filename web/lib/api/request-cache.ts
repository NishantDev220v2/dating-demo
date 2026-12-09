const STORAGE_PREFIX = "everbond_api_cache:";

type CacheEntry<T> = {
  data: T;
  expiresAt: number;
};

const memory = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

function readStorage<T>(key: string): CacheEntry<T> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw) as CacheEntry<T>;
  } catch {
    return null;
  }
}

function writeStorage<T>(key: string, entry: CacheEntry<T>): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(entry));
  } catch {
    /* ignore quota errors */
  }
}

export function invalidateCachedRequest(key: string): void {
  memory.delete(key);
  inflight.delete(key);
  if (typeof window !== "undefined") {
    sessionStorage.removeItem(STORAGE_PREFIX + key);
  }
}

/** Synchronous read of a still-valid cache entry (memory or session). */
export function getCachedRequest<T>(key: string): T | null {
  const now = Date.now();
  const memHit = memory.get(key) as CacheEntry<T> | undefined;
  if (memHit && memHit.expiresAt > now) {
    return memHit.data;
  }

  const stored = readStorage<T>(key);
  if (stored && stored.expiresAt > now) {
    memory.set(key, stored);
    return stored.data;
  }

  return null;
}

export function invalidateCachedRequestPrefix(prefix: string): void {
  for (const key of memory.keys()) {
    if (key.startsWith(prefix)) memory.delete(key);
  }
  for (const key of inflight.keys()) {
    if (key.startsWith(prefix)) inflight.delete(key);
  }
  if (typeof window === "undefined") return;
  for (let i = sessionStorage.length - 1; i >= 0; i--) {
    const storageKey = sessionStorage.key(i);
    if (storageKey?.startsWith(STORAGE_PREFIX + prefix)) {
      sessionStorage.removeItem(storageKey);
    }
  }
}

/** Deduplicated in-memory (+ session) cache for stable reference GETs. */
export async function cachedRequest<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs: number,
): Promise<T> {
  const now = Date.now();

  const memHit = memory.get(key) as CacheEntry<T> | undefined;
  if (memHit && memHit.expiresAt > now) {
    return memHit.data;
  }

  if (!memHit) {
    const stored = readStorage<T>(key);
    if (stored && stored.expiresAt > now) {
      memory.set(key, stored);
      return stored.data;
    }
  }

  const pending = inflight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const promise = fetcher()
    .then((data) => {
      const entry: CacheEntry<T> = { data, expiresAt: Date.now() + ttlMs };
      memory.set(key, entry);
      writeStorage(key, entry);
      inflight.delete(key);
      return data;
    })
    .catch((err) => {
      inflight.delete(key);
      throw err;
    });

  inflight.set(key, promise);
  return promise as Promise<T>;
}
