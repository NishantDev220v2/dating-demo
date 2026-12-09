"use client";

import {
  arrayBufferToBase64,
  base64ToArrayBuffer,
} from "@/lib/e2ee/encoding";

export async function encryptJson(
  key: CryptoKey,
  payload: unknown,
): Promise<{ iv: string; ct: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded,
  );
  return {
    iv: arrayBufferToBase64(iv.buffer),
    ct: arrayBufferToBase64(ciphertext),
  };
}

export async function decryptJson<T>(
  key: CryptoKey,
  ivB64: string,
  ctB64: string,
): Promise<T> {
  const iv = new Uint8Array(base64ToArrayBuffer(ivB64));
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    base64ToArrayBuffer(ctB64),
  );
  return JSON.parse(new TextDecoder().decode(plaintext)) as T;
}
