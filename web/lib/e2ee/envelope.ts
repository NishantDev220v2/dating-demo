"use client";

import { decryptJson, encryptJson } from "@/lib/e2ee/aes";
import { deriveChatAesKey } from "@/lib/e2ee/chat-key";
import type { EncryptedImagePayload } from "@/lib/e2ee/media";
import {
  listLocalIdentities,
  parsePeerPublicJwk,
  publicKeyId,
  type E2eePublicJwk,
} from "@/lib/e2ee/identity";

export type E2eeTextPayload = { t: "text"; text: string };
export type E2eeBody = E2eeTextPayload | EncryptedImagePayload;

export type E2eeFirebaseEnvelope = {
  v: 1 | 2;
  alg: "A256GCM";
  type: "e2ee";
  senderId: string;
  timestamp: number;
  iv: string;
  ct: string;
  /** Peer public key id used when encrypting (v2). */
  peerKid?: string;
  /** Sender public key id at encrypt time (v2). */
  senderKid?: string;
};

export type PeerKeyInput = {
  publicKey?: string | null;
  keyId?: string | null;
};

const chatKeyCache = new Map<string, CryptoKey>();

export function isE2eeEnvelope(entry: unknown): entry is E2eeFirebaseEnvelope {
  if (!entry || typeof entry !== "object") return false;
  const rec = entry as Record<string, unknown>;
  return (
    rec.type === "e2ee" &&
    rec.alg === "A256GCM" &&
    (rec.v === 1 || rec.v === 2) &&
    typeof rec.iv === "string" &&
    typeof rec.ct === "string" &&
    typeof rec.senderId === "string"
  );
}

async function normalizePeerKeys(
  peerPublicKey: string | null | undefined,
  peerKeyHistory?: PeerKeyInput[] | null,
): Promise<Array<{ jwk: E2eePublicJwk; keyId?: string }>> {
  const out: Array<{ jwk: E2eePublicJwk; keyId?: string }> = [];
  const seen = new Set<string>();

  const push = async (raw: string | null | undefined, keyId?: string | null) => {
    const jwk = parsePeerPublicJwk(raw);
    if (!jwk) return;
    const id = `${jwk.x}:${jwk.y}`;
    if (seen.has(id)) return;
    seen.add(id);
    out.push({ jwk, keyId: keyId || (await publicKeyId(jwk)) });
  };

  await push(peerPublicKey);
  for (const entry of peerKeyHistory ?? []) {
    await push(entry.publicKey, entry.keyId);
  }
  return out;
}

async function getChatKey(
  chatId: string,
  privateJwk: JsonWebKey,
  privateKeyId: string,
  peerPublicJwk: E2eePublicJwk,
): Promise<CryptoKey> {
  const cacheKey = `${chatId}:${privateKeyId}:${peerPublicJwk.x}:${peerPublicJwk.y}`;
  const cached = chatKeyCache.get(cacheKey);
  if (cached) return cached;

  const key = await deriveChatAesKey(privateJwk, peerPublicJwk, chatId);
  chatKeyCache.set(cacheKey, key);
  return key;
}

export async function encryptChatBody(params: {
  chatId: string;
  peerPublicKey: string;
  senderId: string;
  body: E2eeBody;
}): Promise<E2eeFirebaseEnvelope> {
  const peer = parsePeerPublicJwk(params.peerPublicKey);
  if (!peer) throw new Error("Peer E2E public key is invalid");

  // Always sync first so a second browser doesn't encrypt with a brand-new key.
  const { ensureE2eeIdentitySynced } = await import("@/lib/e2ee/sync");
  const identity = await ensureE2eeIdentitySynced(params.senderId);
  const peerKid = await publicKeyId(peer);
  const aesKey = await getChatKey(
    params.chatId,
    identity.privateJwk,
    identity.keyId,
    peer,
  );
  const { iv, ct } = await encryptJson(aesKey, params.body);
  return {
    v: 2,
    alg: "A256GCM",
    type: "e2ee",
    senderId: params.senderId,
    timestamp: Date.now(),
    iv,
    ct,
    peerKid,
    senderKid: identity.keyId,
  };
}

export async function decryptChatBody(
  chatId: string,
  peerPublicKey: string | null | undefined,
  envelope: E2eeFirebaseEnvelope,
  peerKeyHistory?: PeerKeyInput[] | null,
  currentUserId?: string,
): Promise<E2eeBody | null> {
  const peers = await normalizePeerKeys(peerPublicKey, peerKeyHistory);
  if (!peers.length) return null;

  let userId = currentUserId;
  if (!userId) {
    try {
      const { getAuthUser } = await import("@/lib/auth-session");
      userId = getAuthUser()?.id;
    } catch {
      // ignore
    }
  }

  const identities = await listLocalIdentities(userId);
  if (!identities.length) return null;

  // Envelope kids: senderKid = encryptor's pub, peerKid = recipient pub used.
  // Prefer matches for both "I sent" and "I received" cases.
  const scoreLocal = (keyId: string) => {
    if (envelope.peerKid === keyId) return 2;
    if (envelope.senderKid === keyId) return 1;
    return 0;
  };
  const scorePeer = (keyId?: string) => {
    if (!keyId) return 0;
    if (envelope.senderKid === keyId) return 2;
    if (envelope.peerKid === keyId) return 1;
    return 0;
  };

  const orderedLocals = [...identities].sort(
    (a, b) => scoreLocal(b.keyId) - scoreLocal(a.keyId),
  );
  const orderedPeers = [...peers].sort(
    (a, b) => scorePeer(b.keyId) - scorePeer(a.keyId),
  );

  for (const local of orderedLocals) {
    for (const peer of orderedPeers) {
      try {
        const aesKey = await getChatKey(
          chatId,
          local.privateJwk,
          local.keyId,
          peer.jwk,
        );
        return await decryptJson<E2eeBody>(aesKey, envelope.iv, envelope.ct);
      } catch {
        // try next key combination
      }
    }
  }

  return null;
}
