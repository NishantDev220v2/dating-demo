"use client";

import { decryptJson, encryptJson } from "@/lib/e2ee/aes";
import { base64ToArrayBuffer } from "@/lib/e2ee/encoding";
import {
  fetchE2eeIdentity,
  publishE2eePublicKey,
  putE2eeIdentityBackup,
  resetE2eeIdentityRemote,
  type E2eeIdentityBackupPayload,
} from "@/lib/api/chat";
import { ApiError } from "@/lib/api/client";
import {
  clearLocalE2eeIdentity,
  getIdentityHistory,
  getOrCreateE2eeIdentity,
  getStoredIdentity,
  listLocalIdentities,
  restoreIdentityBundle,
  type StoredIdentity,
} from "@/lib/e2ee/identity";

const BACKUP_SALT = new TextEncoder().encode("everbond-e2ee-backup-salt-v1");
const BACKUP_INFO = new TextEncoder().encode("everbond-identity-backup-v1");

type BackupPlaintext = {
  current: StoredIdentity;
  history: StoredIdentity[];
};

function dedupeIdentities(
  identities: StoredIdentity[],
  excludeKeyId?: string,
): StoredIdentity[] {
  const seen = new Set<string>();
  const out: StoredIdentity[] = [];
  for (const id of identities) {
    if (!id?.keyId || !id.privateJwk || !id.publicJwk) continue;
    if (excludeKeyId && id.keyId === excludeKeyId) continue;
    if (seen.has(id.keyId)) continue;
    seen.add(id.keyId);
    out.push(id);
  }
  return out.slice(0, 10);
}

async function deriveBackupAesKey(secretB64: string): Promise<CryptoKey> {
  const secret = base64ToArrayBuffer(secretB64);
  const baseKey = await crypto.subtle.importKey("raw", secret, "HKDF", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: BACKUP_SALT,
      info: BACKUP_INFO,
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function wrapIdentityBackup(
  secretB64: string,
  plaintext: BackupPlaintext,
): Promise<E2eeIdentityBackupPayload> {
  const key = await deriveBackupAesKey(secretB64);
  const { iv, ct } = await encryptJson(key, plaintext);
  return {
    v: 1,
    keyId: plaintext.current.keyId,
    publicKey: JSON.stringify(plaintext.current.publicJwk),
    iv,
    ct,
  };
}

async function unwrapIdentityBackup(
  secretB64: string,
  backup: E2eeIdentityBackupPayload,
): Promise<BackupPlaintext | null> {
  try {
    const key = await deriveBackupAesKey(secretB64);
    const plain = await decryptJson<BackupPlaintext>(key, backup.iv, backup.ct);
    if (!plain?.current?.privateJwk || !plain.current?.publicJwk) return null;
    return {
      current: plain.current,
      history: Array.isArray(plain.history) ? plain.history : [],
    };
  } catch {
    return null;
  }
}

async function uploadCurrentBackup(
  userId: string | undefined,
  secretB64: string,
): Promise<void> {
  const current = await getStoredIdentity(userId);
  if (!current) return;
  const history = (await listLocalIdentities(userId)).filter(
    (h) => h.keyId !== current.keyId,
  );
  const payload = await wrapIdentityBackup(secretB64, { current, history });
  await putE2eeIdentityBackup(payload);
}

/**
 * Adopt the server backup as the canonical identity on this browser for this user.
 * Keeps any divergent local private key in history so older envelopes still decrypt.
 */
async function adoptBackupIdentity(
  userId: string | undefined,
  restored: BackupPlaintext,
  previousLocal: StoredIdentity | null,
): Promise<StoredIdentity> {
  const prevHistory = await getIdentityHistory(userId);
  const mergedHistory = dedupeIdentities(
    [
      ...(previousLocal && previousLocal.keyId !== restored.current.keyId
        ? [previousLocal]
        : []),
      ...prevHistory,
      ...restored.history,
    ],
    restored.current.keyId,
  );

  await restoreIdentityBundle(
    {
      current: restored.current,
      history: mergedHistory,
    },
    userId,
  );
  return restored.current;
}

/**
 * In-memory sync state scoped per user to prevent cross-account contamination.
 */
const syncInFlightMap = new Map<string, Promise<StoredIdentity>>();
const syncedIdentityMap = new Map<
  string,
  { identity: StoredIdentity; timestamp: number }
>();
const SYNC_TTL_MS = 5 * 60 * 1000;

export function clearSyncCache(userId?: string): void {
  if (userId) {
    syncInFlightMap.delete(userId);
    syncedIdentityMap.delete(userId);
  } else {
    syncInFlightMap.clear();
    syncedIdentityMap.clear();
  }
}

async function restoreFromRemoteBackup(
  userId: string | undefined,
  remote: Awaited<ReturnType<typeof fetchE2eeIdentity>>,
  local: StoredIdentity | null,
): Promise<StoredIdentity | null> {
  if (!remote.backup?.iv || !remote.backup?.ct || !remote.backupSecret) {
    return null;
  }
  const restored = await unwrapIdentityBackup(
    remote.backupSecret,
    remote.backup,
  );
  if (!restored) return null;

  const identity = await adoptBackupIdentity(userId, restored, local);
  const alreadyPublished =
    remote.keyId === identity.keyId && Boolean(remote.e2eePublicKey);
  if (!alreadyPublished) {
    try {
      await publishE2eePublicKey(identity.publicJwk, identity.keyId);
    } catch (err) {
      console.warn("E2E public key publish skipped/failed", err);
    }
  }
  // Only rewrite backup when the canonical key changed (not on every page load).
  const remoteNeedsRefresh = remote.backup.keyId !== identity.keyId;
  if (remoteNeedsRefresh) {
    try {
      await uploadCurrentBackup(userId, remote.backupSecret);
    } catch (err) {
      console.warn("E2E identity backup upload skipped/failed", err);
    }
  }
  return identity;
}

export async function ensureE2eeIdentitySynced(
  userId?: string,
): Promise<StoredIdentity> {
  const cacheKey = userId || "__default__";
  const cached = syncedIdentityMap.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < SYNC_TTL_MS) {
    const local = await getStoredIdentity(userId);
    if (local?.keyId === cached.identity.keyId) {
      return local;
    }
  }

  const existingInFlight = syncInFlightMap.get(cacheKey);
  if (existingInFlight) {
    return existingInFlight;
  }

  const syncPromise = (async () => {
    const remote = await fetchE2eeIdentity();
    const local = await getStoredIdentity(userId);

    // 1. Try to restore from remote backup first
    const fromBackup = await restoreFromRemoteBackup(userId, remote, local);
    if (fromBackup) {
      syncedIdentityMap.set(cacheKey, {
        identity: fromBackup,
        timestamp: Date.now(),
      });
      return fromBackup;
    }

    // 2. If a backup was present on server but could not be unwrapped, warn or fail safely
    if (remote.backup?.iv && remote.backup?.ct) {
      throw new Error(
        "Could not restore E2E identity backup. Run repairE2eeIdentityAcrossBrowsers() once, or use the device that created the backup.",
      );
    }

    // 3. Accidental key replacement guard:
    // If an active key is already registered on remote (e.g. from mobile), but no backup was provided:
    if (remote.keyId && remote.e2eePublicKey) {
      // Check if this local device already happens to have that key
      if (local && local.keyId === remote.keyId) {
        // We have the matching key! We can now create and upload the backup so other devices can sync.
        if (remote.backupSecret) {
          try {
            await uploadCurrentBackup(userId, remote.backupSecret);
          } catch (err) {
            console.warn("Failed to upload backup for matching local key", err);
          }
        }
        syncedIdentityMap.set(cacheKey, {
          identity: local,
          timestamp: Date.now(),
        });
        return local;
      }

      // Local device does NOT have the matching key and cannot restore it because no backup exists.
      // DO NOT blindly overwrite remote.keyId with a new browser key!
      console.warn(
        `[Duple Match E2EE] Remote account has active key ${remote.keyId}, but no encrypted backup exists. Overwrite prevented.`,
      );
      throw new Error(
        `Active E2E identity (${remote.keyId}) was registered on another device without a cloud backup. Please log in on that device to back up the key, or reset your E2E identity.`,
      );
    }

    // 4. No remote key registered yet: fresh account or reset state.
    const identity = local ?? (await getOrCreateE2eeIdentity(userId));
    try {
      await publishE2eePublicKey(identity.publicJwk, identity.keyId);
      if (remote.backupSecret) {
        await uploadCurrentBackup(userId, remote.backupSecret);
      }
      syncedIdentityMap.set(cacheKey, {
        identity,
        timestamp: Date.now(),
      });
      return identity;
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const again = await fetchE2eeIdentity();
        const adopted = await restoreFromRemoteBackup(userId, again, identity);
        if (adopted) {
          syncedIdentityMap.set(cacheKey, {
            identity: adopted,
            timestamp: Date.now(),
          });
          return adopted;
        }
      }
      throw err;
    }
  })().finally(() => {
    syncInFlightMap.delete(cacheKey);
  });

  syncInFlightMap.set(cacheKey, syncPromise);
  return syncPromise;
}

/**
 * One-time repair for accounts whose keys were thrashed across browsers or devices.
 * Clears server backup + local identity, then mints a fresh shared identity and backup.
 */
export async function repairE2eeIdentityAcrossBrowsers(
  userId?: string,
): Promise<StoredIdentity> {
  clearSyncCache(userId);
  await resetE2eeIdentityRemote();
  await clearLocalE2eeIdentity(userId);
  return ensureE2eeIdentitySynced(userId);
}
