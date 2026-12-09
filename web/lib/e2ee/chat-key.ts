"use client";

import type { E2eePublicJwk } from "@/lib/e2ee/identity";

const HKDF_SALT = new TextEncoder().encode("everbond-e2ee-salt-v1");

export async function deriveChatAesKey(
  privateJwk: JsonWebKey,
  peerPublicJwk: E2eePublicJwk,
  chatId: string,
): Promise<CryptoKey> {
  const privateKey = await crypto.subtle.importKey(
    "jwk",
    privateJwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveBits"],
  );
  const publicKey = await crypto.subtle.importKey(
    "jwk",
    peerPublicJwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );

  const sharedBits = await crypto.subtle.deriveBits(
    { name: "ECDH", public: publicKey },
    privateKey,
    256,
  );

  const hkdfKey = await crypto.subtle.importKey(
    "raw",
    sharedBits,
    "HKDF",
    false,
    ["deriveBits"],
  );

  const aesBits = await crypto.subtle.deriveBits(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: HKDF_SALT,
      info: new TextEncoder().encode(`everbond-chat-v1:${chatId}`),
    },
    hkdfKey,
    256,
  );

  return crypto.subtle.importKey("raw", aesBits, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}
