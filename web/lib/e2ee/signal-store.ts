"use client";

import type {
  Direction,
  KeyPairType,
  SessionRecordType,
  StorageType,
} from "@privacyresearch/libsignal-protocol-typescript";
import { jsonToKeyPair, keyPairToJson } from "@/lib/e2ee/encoding";

const DB_NAME = "everbond-e2ee";
const DB_VERSION = 1;
const STORE = "kv";

type JsonKeyPair = { pubKey: string; privKey: string };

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

async function idbKeys(prefix: string): Promise<string[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAllKeys();
    req.onsuccess = () => {
      const keys = (req.result as IDBValidKey[])
        .map(String)
        .filter((k) => k.startsWith(prefix));
      resolve(keys);
    };
    req.onerror = () => reject(req.error);
  });
}

export class IndexedDbSignalStore implements StorageType {
  async getIdentityKeyPair(): Promise<KeyPairType | undefined> {
    const stored = await idbGet<JsonKeyPair>("identityKeyPair");
    return stored ? jsonToKeyPair(stored) : undefined;
  }

  async setIdentityKeyPair(pair: KeyPairType): Promise<void> {
    await idbSet("identityKeyPair", keyPairToJson(pair));
  }

  async getLocalRegistrationId(): Promise<number | undefined> {
    return idbGet<number>("registrationId");
  }

  async setLocalRegistrationId(id: number): Promise<void> {
    await idbSet("registrationId", id);
  }

  async getDeviceId(): Promise<number | undefined> {
    return idbGet<number>("deviceId");
  }

  async setDeviceId(id: number): Promise<void> {
    await idbSet("deviceId", id);
  }

  async isTrustedIdentity(
    _identifier: string,
    _identityKey: ArrayBuffer,
    _direction: Direction,
  ): Promise<boolean> {
    return true;
  }

  async saveIdentity(
    encodedAddress: string,
    publicKey: ArrayBuffer,
  ): Promise<boolean> {
    const key = `identity:${encodedAddress}`;
    const prev = await idbGet<string>(key);
    const next = BufferLikeToB64(publicKey);
    await idbSet(key, next);
    return prev !== next;
  }

  async loadPreKey(encodedAddress: string | number): Promise<KeyPairType | undefined> {
    const stored = await idbGet<JsonKeyPair>(`preKey:${encodedAddress}`);
    return stored ? jsonToKeyPair(stored) : undefined;
  }

  async storePreKey(
    keyId: number | string,
    keyPair: KeyPairType,
  ): Promise<void> {
    await idbSet(`preKey:${keyId}`, keyPairToJson(keyPair));
  }

  async removePreKey(keyId: number | string): Promise<void> {
    await idbDelete(`preKey:${keyId}`);
  }

  async loadSignedPreKey(
    keyId: number | string,
  ): Promise<KeyPairType | undefined> {
    const stored = await idbGet<JsonKeyPair>(`signedPreKey:${keyId}`);
    return stored ? jsonToKeyPair(stored) : undefined;
  }

  async storeSignedPreKey(
    keyId: number | string,
    keyPair: KeyPairType,
  ): Promise<void> {
    await idbSet(`signedPreKey:${keyId}`, keyPairToJson(keyPair));
    await idbSet("signedPreKeyId", Number(keyId));
  }

  async removeSignedPreKey(keyId: number | string): Promise<void> {
    await idbDelete(`signedPreKey:${keyId}`);
  }

  async getSignedPreKeyId(): Promise<number | undefined> {
    return idbGet<number>("signedPreKeyId");
  }

  async storeSession(
    encodedAddress: string,
    record: SessionRecordType,
  ): Promise<void> {
    await idbSet(`session:${encodedAddress}`, record);
  }

  async loadSession(
    encodedAddress: string,
  ): Promise<SessionRecordType | undefined> {
    return idbGet<SessionRecordType>(`session:${encodedAddress}`);
  }

  async listPreKeyIds(): Promise<number[]> {
    const keys = await idbKeys("preKey:");
    return keys
      .map((k) => Number(k.replace("preKey:", "")))
      .filter((n) => Number.isFinite(n));
  }

  async exportBackupMaterial() {
    const identityKeyPair = await this.getIdentityKeyPair();
    const registrationId = await this.getLocalRegistrationId();
    const deviceId = await this.getDeviceId();
    const signedPreKeyId = await this.getSignedPreKeyId();
    if (!identityKeyPair || !registrationId || !deviceId || !signedPreKeyId) {
      throw new Error("No local E2EE identity to back up");
    }
    const signedPreKey = await this.loadSignedPreKey(signedPreKeyId);
    if (!signedPreKey) throw new Error("Signed prekey missing");
    return {
      identityKeyPair: keyPairToJson(identityKeyPair),
      registrationId,
      deviceId,
      signedPreKeyId,
      signedPreKey: keyPairToJson(signedPreKey),
    };
  }

  async importBackupMaterial(material: {
    identityKeyPair: JsonKeyPair;
    registrationId: number;
    deviceId: number;
    signedPreKeyId: number;
    signedPreKey: JsonKeyPair;
  }): Promise<void> {
    await this.setIdentityKeyPair(jsonToKeyPair(material.identityKeyPair));
    await this.setLocalRegistrationId(material.registrationId);
    await this.setDeviceId(material.deviceId);
    await this.storeSignedPreKey(
      material.signedPreKeyId,
      jsonToKeyPair(material.signedPreKey),
    );
  }
}

function BufferLikeToB64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

let storeSingleton: IndexedDbSignalStore | null = null;

export function getSignalStore(): IndexedDbSignalStore {
  if (!storeSingleton) storeSingleton = new IndexedDbSignalStore();
  return storeSingleton;
}

export async function hasLocalIdentity(): Promise<boolean> {
  const store = getSignalStore();
  const pair = await store.getIdentityKeyPair();
  const registrationId = await store.getLocalRegistrationId();
  return Boolean(pair && registrationId);
}
