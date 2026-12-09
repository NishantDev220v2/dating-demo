const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

process.env.DEMO_RTDB_FILE = path.join(os.tmpdir(), `demo-rtdb-test-${process.pid}.json`);
const { allowed, validMessage, pathKind } = require("../src/demo/rules");
const { PERSONAS, PLACES, pickReply, avatarUrl } = require("../src/demo/personas");
const rtdb = require("../src/demo/rtdb");

test("visitors can only read and write their own chats", () => {
  const chat = "chats/a-b/messages/-x1";
  assert.equal(allowed({ op: "write", path: chat, userId: "a", participants: ["a", "b"] }), true);
  assert.equal(allowed({ op: "write", path: chat, userId: "c", participants: ["a", "b"] }), false);
  assert.equal(allowed({ op: "read", path: "chats/a-b/messages", userId: "c", participants: ["a", "b"] }), false);
  assert.equal(allowed({ op: "write", path: "chats/a-b/participants", userId: "a", participants: ["a", "b"] }), false);
  assert.equal(allowed({ op: "write", path: "chats/a-b", userId: "a", participants: ["a", "b"] }), false);
});

test("presence and badges: anyone reads presence, only you write yours", () => {
  assert.equal(allowed({ op: "read", path: "presence/b", userId: "a" }), true);
  assert.equal(allowed({ op: "write", path: "presence/b", userId: "a" }), false);
  assert.equal(allowed({ op: "write", path: "presence/a", userId: "a" }), true);
  assert.equal(allowed({ op: "read", path: "users/b/badges", userId: "a" }), false);
  assert.equal(allowed({ op: "read", path: ".info/connected", userId: "a" }), true);
  assert.equal(pathKind("users/a/isPremium"), null);
  assert.equal(allowed({ op: "read", path: "", userId: "a" }), false);
});

test("messages must be sent as yourself and be plain text or an image link", () => {
  assert.equal(validMessage({ text: "hi", type: "text", senderId: "a" }, "a"), true);
  assert.equal(validMessage({ text: "hi", type: "text", senderId: "b" }, "a"), false);
  assert.equal(validMessage({ text: "x".repeat(2001), type: "text", senderId: "a" }, "a"), false);
  assert.equal(validMessage({ ciphertext: "...", senderId: "a" }, "a"), false);
});

test("every made-up member has an avatar file, a known place and both genders are covered", () => {
  const avatars = path.join(__dirname, "../../web/public/demo-avatars");
  for (const p of PERSONAS) {
    assert.ok(PLACES[p.place], p.key);
    assert.ok(fs.existsSync(path.join(avatars, path.basename(avatarUrl(p.key)))), `avatar for ${p.key}`);
  }
  for (const g of ["Female", "Male"]) {
    const group = PERSONAS.filter((p) => p.gender === g);
    assert.ok(group.length >= 8, g);
    assert.ok(group.filter((p) => p.likesYou).length >= 3, `${g}: two matches plus admirers`);
  }
  assert.equal(new Set(PERSONAS.map((p) => p.key)).size, PERSONAS.length);
});

test("replies follow what the visitor wrote", () => {
  assert.match(pickReply("Coffee this weekend?", 0), /weekend|Saturday|place/);
  assert.match(pickReply("hey", 0), /\w/);
  assert.ok(typeof pickReply("", 3) === "string");
});

test("the chat store reads back what it writes and supports Firebase-style queries", async () => {
  await rtdb.database.ref("chats/t1").set({ participants: ["a", "b"] });
  await rtdb.database.ref("chats/t1/messages").push({ text: "one", timestamp: 1 });
  await rtdb.database.ref("chats/t1/messages").push({ text: "two", timestamp: 2 });
  const last = await rtdb.database.ref("chats/t1/messages").orderByChild("timestamp").limitToLast(1).once("value");
  assert.deepEqual(Object.values(last.val()).map((m) => m.text), ["two"]);
  assert.equal((await rtdb.database.ref("chats/t1").once("value")).exists(), true);
  await rtdb.database.ref("chats/t1").remove();
  assert.equal((await rtdb.database.ref("chats/t1").once("value")).exists(), false);
});
