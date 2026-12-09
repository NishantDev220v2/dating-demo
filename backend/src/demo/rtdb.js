/**
 * Demo stand-in for Firebase Realtime Database (DEMO_MODE): an in-memory tree with the small part of the firebase-admin
 * API the backend uses (ref().once/set/update/push/remove/on, orderBy*, limitToLast, startAt). The web app reaches the
 * same tree through /api/v1/demo/rtdb (src/demo/routes.js). Data lives for the life of the process; sandboxes last 2 h.
 */
const crypto = require("crypto");
const { EventEmitter } = require("events");

const fs = require("fs");
const path = require("path");

// Saved to disk (debounced), so a restart does not lose demo chats. Sandboxes are cleaned up after 2 h anyway.
const STORE = process.env.DEMO_RTDB_FILE || path.join(__dirname, "../../.demo-rtdb.json");
const root = (() => {
  try {
    return JSON.parse(fs.readFileSync(STORE, "utf8"));
  } catch {
    return {};
  }
})();
let saveTimer = null;
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    fs.writeFile(STORE, JSON.stringify(root), () => {});
  }, 1000);
  saveTimer.unref?.();
}
const events = new EventEmitter();
events.setMaxListeners(0);
let version = 0;

const parts = (path = "") => String(path).split("/").filter(Boolean);

function resolveServerValues(value) {
  if (value && typeof value === "object") {
    if (value[".sv"] === "timestamp") return Date.now();
    const out = Array.isArray(value) ? [] : {};
    for (const [k, v] of Object.entries(value)) if (v !== undefined) out[k] = resolveServerValues(v);
    return out;
  }
  return value;
}

function read(path) {
  let node = root;
  for (const p of parts(path)) {
    if (node == null || typeof node !== "object") return null;
    node = node[p];
  }
  return node === undefined ? null : node;
}

function write(path, value) {
  const keys = parts(path);
  if (!keys.length) throw new Error("Cannot write the root");
  let node = root;
  for (const k of keys.slice(0, -1)) {
    if (node[k] == null || typeof node[k] !== "object") node[k] = {};
    node = node[k];
  }
  const last = keys[keys.length - 1];
  if (value === null || value === undefined) delete node[last];
  else node[last] = resolveServerValues(value);
  version++;
  scheduleSave();
  events.emit("write", keys.join("/"), value === null ? null : node[last]);
}

/** Firebase-style push ids: time-ordered so children sort by creation. */
function pushId() {
  return `-${Date.now().toString(36).padStart(9, "0")}${crypto.randomBytes(5).toString("hex")}`;
}

function snapshot(key, value) {
  return {
    key,
    val: () => (value === undefined ? null : JSON.parse(JSON.stringify(value))),
    exists: () => value !== null && value !== undefined,
    forEach(cb) {
      if (!value || typeof value !== "object") return false;
      for (const [k, v] of Object.entries(value)) if (cb(snapshot(k, v)) === true) return true;
      return false;
    },
  };
}

function query(path, opts = {}) {
  const key = parts(path).pop() || null;
  const apply = () => {
    let value = read(path);
    if (!value || typeof value !== "object" || (!opts.orderBy && !opts.limit && opts.startAt === undefined)) return value;
    let entries = Object.entries(value);
    const sortKey = ([k, v]) => (opts.orderBy && opts.orderBy !== "$key" ? v?.[opts.orderBy] : k);
    entries.sort((a, b) => (sortKey(a) > sortKey(b) ? 1 : sortKey(a) < sortKey(b) ? -1 : 0));
    if (opts.startAt !== undefined) entries = entries.filter((e) => sortKey(e) >= opts.startAt);
    if (opts.limit) entries = entries.slice(-opts.limit);
    return Object.fromEntries(entries);
  };
  const api = {
    key,
    orderByChild: (child) => query(path, { ...opts, orderBy: child }),
    orderByKey: () => query(path, { ...opts, orderBy: "$key" }),
    limitToLast: (n) => query(path, { ...opts, limit: n }),
    startAt: (v) => query(path, { ...opts, startAt: v }),
    once: async (_event = "value") => snapshot(key, apply()),
    get: async () => snapshot(key, apply()),
    on(event, cb) {
      // Only what the backend uses; the chat push listener is not started in demo mode.
      const handler = (written) => {
        if (event === "value" && (written === parts(path).join("/") || written.startsWith(`${parts(path).join("/")}/`))) cb(snapshot(key, apply()));
      };
      events.on("write", handler);
      return cb;
    },
    off: () => {},
    child: (sub) => ref(`${path}/${sub}`),
    set: async (value) => write(path, value),
    update: async (values) => {
      for (const [k, v] of Object.entries(values || {})) write(`${path}/${k}`, v);
    },
    remove: async () => write(path, null),
    push: (value) => {
      const id = pushId();
      const child = ref(`${path}/${id}`);
      const done = value === undefined ? Promise.resolve() : child.set(value);
      return Object.assign(done.then(() => child), child);
    },
  };
  return api;
}

const ref = (path = "") => query(path);

/** Firebase Admin-shaped exports, so config/firebase.js can swap this in. */
const database = { ref, ServerValue: { TIMESTAMP: { ".sv": "timestamp" } } };
const messaging = {
  send: async () => "demo-message-id",
  sendEachForMulticast: async (msg) => ({ successCount: 0, failureCount: (msg?.tokens || []).length, responses: [] }),
};
const auth = { createCustomToken: async (uid) => `demo-token-${uid}` };
const admin = { database: () => database, messaging: () => messaging, auth: () => auth, apps: [] };

module.exports = { admin, database, messaging, auth, read, write, pushId, events, currentVersion: () => version };
