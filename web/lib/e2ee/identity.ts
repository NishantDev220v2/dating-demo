"use client";

import { arrayBufferToBase64Url } from "@/lib/e2ee/encoding";

const DB_NAME = "everbond-e2ee";
const DB_VERSION = 1;
const STORE = "kv";
const MAX_HISTORY = 10;

export type E2eePublicJwk = JsonWebKey & {
  kty: "EC";
  crv: "P-256";
  x: string;
  y: string;
};

export type StoredIdentity = {
  keyId: string;
  publicJwk: E2eePublicJwk;
  privateJwk: JsonWebKey;
};

function getIdentityKey(userId?: string): string {
  const clean = userId?.trim();
  return clean ? `ecdhP256Identity_${clean}` : "ecdhP256Identity";
}

function getHistoryKey(userId?: string): string {
  const clean = userId?.trim();
  return clean ? `ecdhP256IdentityHistory_${clean}` : "ecdhP256IdentityHistory";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const req = tx.objectStore(STORE).put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const req = tx.objectStore(STORE).delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export function toPublicJwk(jwk: JsonWebKey): E2eePublicJwk {
  return {
    kty: "EC",
    crv: "P-256",
    x: jwk.x!,
    y: jwk.y!,
    ext: true,
    key_ops: [],
  };
}

/** Stable fingerprint shared by client + server (first 22 chars of base64url SHA-256). */
export async function publicKeyId(jwk: Pick<E2eePublicJwk, "crv" | "x" | "y">): Promise<string> {
  const raw = new TextEncoder().encode(`${jwk.crv}|${jwk.x}|${jwk.y}`);
  const digest = await crypto.subtle.digest("SHA-256", raw);
  return arrayBufferToBase64Url(digest).slice(0, 22);
}

export function parsePeerPublicJwk(raw: string | null | undefined): E2eePublicJwk | null {
  if (!raw?.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as JsonWebKey;
    if (parsed.kty !== "EC" || parsed.crv !== "P-256" || !parsed.x || !parsed.y) {
      return null;
    }
    if (parsed.d) return null;
    return toPublicJwk(parsed);
  } catch {
    return null;
  }
}

export async function getStoredIdentity(userId?: string): Promise<StoredIdentity | null> {
  const storageKey = getIdentityKey(userId);
  const existing = await idbGet<StoredIdentity & { keyId?: string }>(storageKey);
  if (!existing?.publicJwk || !existing.privateJwk) return null;
  if (existing.keyId) return existing as StoredIdentity;
  const keyId = await publicKeyId(existing.publicJwk);
  const migrated: StoredIdentity = {
    keyId,
    publicJwk: toPublicJwk(existing.publicJwk),
    privateJwk: existing.privateJwk,
  };
  await idbSet(storageKey, migrated);
  return migrated;
}

export async function getIdentityHistory(userId?: string): Promise<StoredIdentity[]> {
  const storageKey = getHistoryKey(userId);
  const history = await idbGet<StoredIdentity[]>(storageKey);
  if (!Array.isArray(history)) return [];
  const out: StoredIdentity[] = [];
  for (const entry of history) {
    if (!entry?.publicJwk || !entry?.privateJwk) continue;
    const keyId = entry.keyId || (await publicKeyId(entry.publicJwk));
    out.push({
      keyId,
      publicJwk: toPublicJwk(entry.publicJwk),
      privateJwk: entry.privateJwk,
    });
  }
  return out;
}

async function setIdentityHistory(history: StoredIdentity[], userId?: string): Promise<void> {
  const storageKey = getHistoryKey(userId);
  await idbSet(storageKey, history.slice(0, MAX_HISTORY));
}

export async function saveIdentity(
  identity: StoredIdentity,
  options?: { previous?: StoredIdentity | null; userId?: string },
): Promise<void> {
  const userId = options?.userId;
  const previous = options?.previous ?? (await getStoredIdentity(userId));
  if (previous && previous.keyId !== identity.keyId) {
    const history = await getIdentityHistory(userId);
    const next = [
      previous,
      ...history.filter((h) => h.keyId !== previous.keyId && h.keyId !== identity.keyId),
    ].slice(0, MAX_HISTORY);
    await setIdentityHistory(next, userId);
  }
  await idbSet(getIdentityKey(userId), identity);
}

export async function restoreIdentityBundle(
  bundle: {
    current: StoredIdentity;
    history?: StoredIdentity[];
  },
  userId?: string,
): Promise<void> {
  await idbSet(getIdentityKey(userId), bundle.current);
  const history = (bundle.history ?? [])
    .filter((h) => h.keyId !== bundle.current.keyId)
    .slice(0, MAX_HISTORY);
  await setIdentityHistory(history, userId);
}

/** Wipe local ECDH identity + history (used during multi-browser repair or account cleanup). */
export async function clearLocalE2eeIdentity(userId?: string): Promise<void> {
  await idbDelete(getIdentityKey(userId));
  await idbDelete(getHistoryKey(userId));
  if (userId) {
    // Also clean up any legacy unscoped identity in storage to prevent leakage
    await idbDelete("ecdhP256Identity");
    await idbDelete("ecdhP256IdentityHistory");
  }
}

/** Current identity plus retired private keys (for decrypting historical envelopes). */
export async function listLocalIdentities(userId?: string): Promise<StoredIdentity[]> {
  const current = await getStoredIdentity(userId);
  const history = await getIdentityHistory(userId);
  if (!current) return history;
  return [current, ...history.filter((h) => h.keyId !== current.keyId)];
}

export async function getOrCreateE2eeIdentity(userId?: string): Promise<StoredIdentity> {
  const existing = await getStoredIdentity(userId);
  if (existing) return existing;

  const pair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  );

  const publicJwk = toPublicJwk(await crypto.subtle.exportKey("jwk", pair.publicKey));
  const privateJwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const keyId = await publicKeyId(publicJwk);
  const stored: StoredIdentity = { keyId, publicJwk, privateJwk };
  await idbSet(getIdentityKey(userId), stored);
  return stored;
}

export async function getLocalPublicJwk(userId?: string): Promise<E2eePublicJwk | null> {
  const existing = await getStoredIdentity(userId);
  return existing?.publicJwk ?? null;
}
