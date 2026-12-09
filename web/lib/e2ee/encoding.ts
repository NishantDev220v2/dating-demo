/** Base64 helpers for Web Crypto ArrayBuffers (browser only). */

export type JsonKeyPair = { pubKey: string; privKey: string };

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(value: string): ArrayBuffer {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function arrayBufferToBase64Url(buffer: ArrayBuffer): string {
  return arrayBufferToBase64(buffer)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function keyPairToJson(pair: {
  pubKey: ArrayBuffer;
  privKey: ArrayBuffer;
}): JsonKeyPair {
  return {
    pubKey: arrayBufferToBase64(pair.pubKey),
    privKey: arrayBufferToBase64(pair.privKey),
  };
}

export function jsonToKeyPair(json: JsonKeyPair): {
  pubKey: ArrayBuffer;
  privKey: ArrayBuffer;
} {
  return {
    pubKey: base64ToArrayBuffer(json.pubKey),
    privKey: base64ToArrayBuffer(json.privKey),
  };
}
