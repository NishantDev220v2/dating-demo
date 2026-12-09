/**
 * Who may read and write what in the demo chat store (pure, tested in tests/demo.test.js).
 * Mirrors what the real app's Firebase rules allow: your own chats, your own presence and badges, others' presence.
 */

/** @returns {"chat"|"presence"|"badges"|"connected"|null} the kind of path, or null when it is not allowed at all */
function pathKind(path) {
  const p = String(path || "").split("/").filter(Boolean);
  if (p.length === 1 && p[0] === ".info") return null;
  if (p[0] === ".info" && p[1] === "connected" && p.length === 2) return "connected";
  if (p[0] === "chats" && p[1] && /^[A-Za-z0-9_-]+$/.test(p[1])) return "chat";
  if (p[0] === "presence" && p[1] && p.length === 2) return "presence";
  if (p[0] === "users" && p[1] && p[2] === "badges") return "badges";
  return null;
}

/**
 * @param {{op: "read"|"write", path: string, userId: string, participants: string[]|null}} req
 * @returns {boolean}
 */
function allowed({ op, path, userId, participants }) {
  const kind = pathKind(path);
  const p = String(path).split("/").filter(Boolean);
  const me = String(userId);
  switch (kind) {
    case "connected":
      return op === "read";
    case "chat":
      // Only the chat's two people, and nobody may rewrite who is in it.
      if (!participants || !participants.map(String).includes(me)) return false;
      if (op === "write") return p[2] === "messages" && p.length === 4;
      return true;
    case "presence":
      return op === "read" || p[1] === me;
    case "badges":
      return p[1] === me;
    default:
      return false;
  }
}

/** A chat message a visitor may store: plain text or an image link, sent as themselves. */
function validMessage(value, userId) {
  if (!value || typeof value !== "object") return false;
  if (String(value.senderId) !== String(userId)) return false;
  if (!["text", "image"].includes(value.type)) return false;
  if (typeof value.text !== "string" || value.text.length > 2000) return false;
  if (value.type === "image" && !(typeof value.imageUrl === "string" && value.imageUrl.length < 500)) return false;
  return true;
}

module.exports = { pathKind, allowed, validMessage };
