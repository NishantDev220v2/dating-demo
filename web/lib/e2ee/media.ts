"use client";

import { uploadChatCiphertext } from "@/lib/api/chat";
import {
  arrayBufferToBase64,
  base64ToArrayBuffer,
} from "@/lib/e2ee/encoding";

export type EncryptedImagePayload = {
  t: "image";
  url: string;
  publicId: string;
  key: string;
  iv: string;
};

export async function encryptImageBytes(
  bytes: ArrayBuffer,
): Promise<{ ciphertext: ArrayBuffer; key: string; iv: string }> {
  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    rawKey,
    "AES-GCM",
    false,
    ["encrypt"],
  );
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    cryptoKey,
    bytes,
  );
  return {
    ciphertext,
    key: arrayBufferToBase64(rawKey.buffer),
    iv: arrayBufferToBase64(iv.buffer),
  };
}

export async function decryptImageBytes(
  ciphertext: ArrayBuffer,
  keyB64: string,
  ivB64: string,
): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    base64ToArrayBuffer(keyB64),
    "AES-GCM",
    false,
    ["decrypt"],
  );
  return crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(base64ToArrayBuffer(ivB64)) },
    cryptoKey,
    ciphertext,
  );
}

export async function encryptAndUploadChatImage(
  chatId: string,
  file: Blob,
): Promise<EncryptedImagePayload> {
  const bytes = await file.arrayBuffer();
  const encrypted = await encryptImageBytes(bytes);
  const blob = new Blob([encrypted.ciphertext], {
    type: "application/octet-stream",
  });
  const uploaded = await uploadChatCiphertext(chatId, blob);
  return {
    t: "image",
    url: uploaded.url,
    publicId: uploaded.publicId,
    key: encrypted.key,
    iv: encrypted.iv,
  };
}

export async function fetchAndDecryptChatImage(
  payload: EncryptedImagePayload,
): Promise<string> {
  const response = await fetch(payload.url);
  if (!response.ok) throw new Error("Could not download encrypted photo");
  const cipherBytes = await response.arrayBuffer();
  const plain = await decryptImageBytes(cipherBytes, payload.key, payload.iv);
  const blob = new Blob([plain], { type: "image/jpeg" });
  return URL.createObjectURL(blob);
}
