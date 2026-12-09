/**
 * Public demo stand-in for the Firebase Realtime Database functions the app uses (ref, onValue, get, set, push,
 * onDisconnect). Reads and writes go to the demo backend (/api/v1/demo/rtdb), which keeps chats in memory and enforces
 * who may see what. Changes are picked up by polling every 1.5 s, which is plenty for a demo chat.
 */
import { apiRequest } from "@/lib/api/client";

export type DemoDatabase = { demo: true };
export type DemoRef = { path: string; key: string | null };
export type DemoSnapshot = { key: string | null; val: () => unknown; exists: () => boolean };
type Listener = (snap: DemoSnapshot) => void;

const POLL_MS = 1500;
const DATABASE: DemoDatabase = { demo: true };

export const getDemoDatabase = (): DemoDatabase => DATABASE;

function snapshot(path: string, value: unknown): DemoSnapshot {
  const copy = value === undefined ? null : value;
  return {
    key: path.split("/").filter(Boolean).pop() ?? null,
    val: () => (copy === null ? null : JSON.parse(JSON.stringify(copy))),
    exists: () => copy !== null && copy !== undefined,
  };
}

export function ref(_db: unknown, path = ""): DemoRef {
  const clean = path.split("/").filter(Boolean).join("/");
  return { path: clean, key: clean.split("/").pop() ?? null };
}

/** Time-ordered ids, like Firebase push ids, so messages sort by when they were sent. */
function pushId(): string {
  const random = Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, "0")).join("");
  return `-${Date.now().toString(36).padStart(9, "0")}${random}`;
}

export function push(parent: DemoRef): DemoRef {
  return ref(null, `${parent.path}/${pushId()}`);
}

async function read(path: string): Promise<unknown> {
  const res = await apiRequest<{ value: unknown }>(`demo/rtdb?path=${encodeURIComponent(path)}`, { auth: true });
  return res.data?.value ?? null;
}

export async function get(target: DemoRef): Promise<DemoSnapshot> {
  return snapshot(target.path, await read(target.path));
}

export async function set(target: DemoRef, value: unknown): Promise<void> {
  await apiRequest(`demo/rtdb`, { method: "POST", auth: true, body: JSON.stringify({ path: target.path, value }) });
}

export function onValue(target: DemoRef, callback: Listener, onError?: (error: Error) => void): () => void {
  let stopped = false;
  let last = "__never__";
  const tick = async () => {
    if (stopped) return;
    try {
      const value = await read(target.path);
      const text = JSON.stringify(value);
      if (text !== last && !stopped) {
        last = text;
        callback(snapshot(target.path, value));
      }
    } catch (error) {
      if (onError && !stopped) onError(error instanceof Error ? error : new Error(String(error)));
    }
  };
  void tick();
  const timer = setInterval(tick, POLL_MS);
  return () => {
    stopped = true;
    clearInterval(timer);
  };
}

/** Presence clean-up on disconnect is not needed in the demo: presence is just "online while polling". */
export function onDisconnect(_target: DemoRef) {
  return { set: async (_value: unknown) => {}, remove: async () => {}, cancel: async () => {} };
}
