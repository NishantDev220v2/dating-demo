/**
 * Public demo (DEMO_MODE="true"), "Duple Match".
 *
 * - startDemo(): brand record, genders, a demo plan, and the made-up members (personas.js) with illustrated avatars.
 * - POST /api/v1/demo/session {role: "women"|"men"}: a private sandbox member who is already partway in: two matches
 *   with a first message each, a few people who liked them, and the rest to discover. Signed in with one click.
 *   Sandboxes are unverified, so discovery (which shows verified members only) never shows one visitor to another.
 * - /api/v1/demo/rtdb: the web app's stand-in for Firebase chat (rtdb.js), with the access rules in rules.js.
 *   When a visitor messages a made-up member, they reply after a few seconds.
 * - demoGuard: switches off SMS codes, emails, sign-up, payments, photo hosting and AI suggestions.
 * - Sandboxes are deleted after DEMO_SANDBOX_HOURS (default 2).
 */
const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const Role = require("../models/Role");
const Gender = require("../models/Gender");
const MaritalStatus = require("../models/MaritalStatus");
const Religion = require("../models/Religion");
const Application = require("../models/Application");
const DiscoverySetting = require("../models/DiscoverySetting");
const DiscoverySettingOption = require("../models/DiscoverySettingOption");
const Interaction = require("../models/Interaction");
const Notification = require("../models/Notification");
const { generateAccessToken } = require("../helpers/jwtHelper");
const rtdb = require("./rtdb");
const { allowed, validMessage, pathKind } = require("./rules");
const { PERSONAS, PLACES, EVENTS, pickReply, avatarUrl, dobFor } = require("./personas");
const Event = require("../models/Event");

const isDemoMode = () => process.env.DEMO_MODE === "true";
const SANDBOX_DOMAIN = "sandbox.demo.example.com";
const PERSONA_DOMAIN = "member.demo.example.com";
const sandboxHours = () => Math.max(0.25, Number(process.env.DEMO_SANDBOX_HOURS) || 2);
// Same format as firebaseService.createChatId.
const chatIdFor = (a, b) => [String(a), String(b)].sort().join("-");

function picture(key) {
  return { url: avatarUrl(key), publicId: `demo-${key}`, type: "image/png" };
}
const point = (place, jitter = 0) => {
  const [lng, lat] = PLACES[place] || PLACES.Chelsea;
  return { type: "Point", coordinates: [lng + jitter, lat + jitter / 2] };
};

async function ensureReference() {
  let adminRole = await Role.findOne({ name: "Admin" });
  if (!adminRole) adminRole = await Role.create({ name: "Admin" });
  const customerRole = await Role.findOne({ name: "Customer" });
  if (!customerRole) await Role.create({ name: "Customer" });
  let owner = await User.findOne({ email: `owner@${PERSONA_DOMAIN}` });
  if (!owner) {
    owner = await User.create({
      firstName: "Demo", lastName: "Owner", fullName: "Demo Owner", email: `owner@${PERSONA_DOMAIN}`,
      password: crypto.randomBytes(24).toString("base64url"), role: adminRole?._id, isActive: true, emailVerified: true,
    });
  }
  let app = await Application.findOne({});
  if (!app) app = await Application.create({ name: "Duple Match", tagLine: "Dating, the thoughtful way", primaryColor: "#C2410C", secondaryColor: "#F6871F", user_id: owner._id });
  else await Application.updateOne({ _id: app._id }, { name: "Duple Match", tagLine: "Dating, the thoughtful way", primaryColor: "#C2410C", secondaryColor: "#F6871F" });
  const genders = {};
  for (const name of ["Male", "Female", "Non-binary"]) {
    genders[name] = (await Gender.findOne({ name })) || (await Gender.create({ name, application: app._id }));
  }
  return { genders, app };
}

/** The made-up members, created once and kept across restarts. */
async function ensurePersonas(genders) {
  const customer = await Role.findOne({ name: "Customer" });
  const single = await MaritalStatus.findOne({ name: "Single" });
  const religions = await Religion.find({});
  const options = await DiscoverySettingOption.find({});
  const pick = (category, n, i) => options.filter((o) => o.category === category).filter((_, j) => (j + i) % 3 === 0).slice(0, n).map((o) => o._id);
  const ids = {};
  for (const [i, p] of PERSONAS.entries()) {
    const email = `${p.key}@${PERSONA_DOMAIN}`;
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        firstName: p.first, lastName: p.last, fullName: `${p.first} ${p.last}`, email,
        password: crypto.randomBytes(24).toString("base64url"), role: customer?._id, isActive: true, isVerified: true, emailVerified: true,
        authProvider: "email", gender: genders[p.gender]._id, maritalStatus: single?._id, religion: religions[i % religions.length]?._id,
        dob: dobFor(p.age), pictures: [picture(p.key)], profilePicture: picture(p.key), location: point(p.place, (i % 5) * 0.002),
        hasCompletedOnboarding: true, guidedTourCompleted: true, hasVisitedIceBreaker: true, eventCity: "New York", eventState: "NY",
      });
      await DiscoverySetting.create({
        userId: user._id, interestedGender: genders[p.gender === "Female" ? "Male" : "Female"]._id, discoveryRadius: 50000,
        lookingFor: pick("lookingFor", 1, i), openTo: pick("openTo", 1, i), languages: pick("languages", 2, i), familyPlans: pick("familyPlans", 1, i),
        loveStyle: pick("loveStyle", 2, i), pets: pick("pets", 1, i), drinking: pick("drinking", 1, i), smoking: pick("smoking", 1, i),
      });
      await Interaction.create({ user: user._id });
    }
    ids[p.key] = user._id;
  }
  return ids;
}

/** The made-up events, moved forward whenever one has passed, so the Events page is never empty. */
async function ensureEvents(appId, now = Date.now()) {
  for (const e of EVENTS) {
    const start = new Date(now + e.days * 86400000);
    start.setUTCHours(e.hour + 5, 0, 0, 0); // New York evening (UTC-5)
    const existing = await Event.findOne({ name: e.name, application: appId });
    const fields = {
      name: e.name, description: e.description, category: e.category, location: e.location, city: "New York", state: "NY",
      coordinates: point(e.place), application: appId, isActive: true,
    };
    if (!existing) await Event.create({ ...fields, startsAt: start });
    else if (new Date(existing.startsAt).getTime() < now + 3600000) await Event.updateOne({ _id: existing._id }, { ...fields, startsAt: start });
  }
}

let demoRefs = null;

/** One visitor's private sandbox. role "women" or "men" is who they want to meet. */
async function createSandbox(role) {
  const { genders } = demoRefs;
  const wants = role === "men" ? "Male" : "Female";
  const customer = await Role.findOne({ name: "Customer" });
  const single = await MaritalStatus.findOne({ name: "Single" });
  const id = crypto.randomBytes(4).toString("hex");
  const name = role === "men" ? "Alex" : "Jordan";
  const user = await User.create({
    firstName: name, lastName: "Demo", fullName: `${name} Demo`, email: `${id}@${SANDBOX_DOMAIN}`,
    password: crypto.randomBytes(24).toString("base64url"), role: customer?._id, isActive: true,
    // Unverified: discovery lists verified members only, so no visitor ever sees another.
    isVerified: false, emailVerified: true, authProvider: "email",
    // Discovery is mutual, so the visitor is the gender the made-up members are looking for.
    gender: genders[wants === "Female" ? "Male" : "Female"]._id, maritalStatus: single?._id, dob: dobFor(30), pictures: [picture(role === "men" ? "you-b" : "you-a")],
    profilePicture: picture(role === "men" ? "you-b" : "you-a"), location: point("Chelsea"), hasCompletedOnboarding: true,
    guidedTourCompleted: false, eventCity: "New York", eventState: "NY",
  });
  // No lifestyle filters yet, so every made-up member in the city shows up; the visitor can add filters in settings.
  await DiscoverySetting.create({ userId: user._id, interestedGender: genders[wants]._id, discoveryRadius: 50000 });

  // Who already likes this visitor, and who they have already matched with.
  const pool = PERSONAS.filter((p) => p.gender === wants && p.likesYou);
  const matched = pool.slice(0, 2);
  const admirers = pool.slice(2);
  const now = Date.now();
  const matches = [];
  for (const [i, p] of matched.entries()) {
    const other = demoRefs.personas[p.key];
    const chatId = chatIdFor(user._id, other);
    rtdb.write(`chats/${chatId}`, { participants: [String(user._id), String(other)], createdAt: now - (i + 1) * 3600000 });
    rtdb.write(`chats/${chatId}/messages/${rtdb.pushId()}`, { text: p.intro, type: "text", senderId: String(other), timestamp: now - (i + 1) * 3000000 });
    matches.push({ user: other, chatId, createdAt: new Date(now - (i + 1) * 3600000) });
    await Interaction.updateOne({ user: other }, { $push: { matches: { user: user._id, chatId, createdAt: new Date(now - (i + 1) * 3600000) } } });
    await Notification.create({ userId: user._id, message: `You matched with ${p.first}!`, eventType: "MATCH", data: { userId: String(other), chatId } });
  }
  await Interaction.create({ user: user._id, matches });
  for (const p of admirers) {
    await Interaction.updateOne({ user: demoRefs.personas[p.key] }, { $addToSet: { crushes: user._id } });
    await Notification.create({ userId: user._id, message: `${p.first} likes you`, eventType: "CRUSH", data: { userId: String(demoRefs.personas[p.key]) } });
  }
  const populated = await User.findById(user._id).populate("role");
  return {
    accessToken: generateAccessToken(populated),
    user: {
      id: String(user._id), email: user.email, name: `${name} Demo`, authProvider: "email", profileComplete: true,
      incompleteProfileStep: null, profileCompletionPercentage: 100, hasVisitedIceBreaker: false, hasPlayedIceBreaker: false, guidedTourCompleted: false,
    },
  };
}

/** Deletes sandboxes older than DEMO_SANDBOX_HOURS, and every trace of them on the made-up members. */
async function cleanupSandboxes(now = Date.now()) {
  const cutoff = new Date(now - sandboxHours() * 3600000);
  const old = await User.find({ email: { $regex: `@${SANDBOX_DOMAIN.replace(/\./g, "\\.")}$` }, createdAt: { $lt: cutoff } }, { _id: 1 }).lean();
  if (!old.length) return 0;
  const ids = old.map((u) => u._id);
  const mine = await Interaction.find({ user: { $in: ids } }, { matches: 1 }).lean();
  for (const m of mine.flatMap((i) => i.matches || [])) if (m.chatId) rtdb.write(`chats/${m.chatId}`, null);
  for (const id of ids) rtdb.write(`presence/${id}`, null), rtdb.write(`users/${id}`, null);
  await Interaction.updateMany({}, { $pull: { crushes: { $in: ids }, rejections: { $in: ids }, favorites: { $in: ids }, matches: { user: { $in: ids } }, likeHistory: { user: { $in: ids } }, blocked: { user: { $in: ids } } } });
  await Interaction.deleteMany({ user: { $in: ids } });
  await DiscoverySetting.deleteMany({ userId: { $in: ids } });
  await Notification.deleteMany({ userId: { $in: ids } });
  // Anything else a sandbox created (reports, support queries, event sign-ups, subscriptions), by user field.
  for (const name of mongoose.modelNames()) {
    const model = mongoose.model(name);
    for (const field of ["userId", "user_id", "user", "reportedBy", "reporter"]) {
      if (model.schema.path(field) && !["Interaction", "DiscoverySetting", "Notification", "Application"].includes(name)) {
        await model.deleteMany({ [field]: { $in: ids } }).catch(() => {});
      }
    }
  }
  await User.deleteMany({ _id: { $in: ids } });
  console.log(`[demo] Deleted ${ids.length} expired sandbox(es)`);
  return ids.length;
}

/** When a visitor messages a made-up member, the member answers a few seconds later. */
function startAutoReplies() {
  const personaIds = () => new Set(Object.values(demoRefs?.personas || {}).map(String));
  rtdb.events.on("write", (path, value) => {
    const m = path.match(/^chats\/([^/]+)\/messages\/[^/]+$/);
    if (!m || !value || personaIds().has(String(value.senderId))) return;
    const chat = rtdb.read(`chats/${m[1]}`);
    const other = (chat?.participants || []).map(String).find((p) => p !== String(value.senderId));
    if (!other || !personaIds().has(other)) return;
    const delay = 2500 + Math.floor(Math.random() * 2500);
    setTimeout(() => {
      if (!rtdb.read(`chats/${m[1]}`)) return; // sandbox deleted meanwhile
      rtdb.write(`chats/${m[1]}/messages/${rtdb.pushId()}`, { text: pickReply(value.text, Date.now()), type: "text", senderId: other, timestamp: Date.now() });
    }, delay).unref();
  });
}

/** Turns off what a shared public demo must not do. */
const BLOCKED = [
  [/^\/auth\/(register|verify-register|login|verify-login|google|social\/google|phone|social\/phone|apple|social\/apple|validate-sendgrid)$/, "In the demo you sign in with one click on the demo page."],
  [/^\/users\/[^/]+$/, "Not available in the demo."],
  [/^\/subscription-plan\/(sync|upgrade|cancel)$/, "Payments are switched off in the demo."],
  [/^\/subscription-plan\/?$/, "Payments are switched off in the demo.", "POST"],
  [/^\/in-app-purchase\//, "Payments are switched off in the demo."],
  [/^\/subscription-webhook$/, "Not available in the demo."],
  [/^\/ai-suggestions\//, "AI date ideas are switched off in the demo."],
  [/^\/profile\/(cloudinary-sign|profile-picture|complete\/step-6)$/, "Photo uploads are switched off in the demo. Members use illustrated avatars."],
  [/^\/chat\/media(-cipher)?$/, "Sending photos is switched off in the demo."],
  [/^\/profile\/location$/, "Your real location is never used in the demo; everyone is in New York."],
  [/^\/profile\/delete-profile$/, "Your demo profile is deleted automatically after two hours."],
  [/^\/support-queries\/?$/, "Support messages are switched off in the demo.", "POST"],
  [/^\/admin\//, "Not available in the demo."],
];
function demoGuard(req, res, next) {
  if (!isDemoMode()) return next();
  for (const [pattern, message, method] of BLOCKED) {
    if (pattern.test(req.path) && (!method || req.method === method) && !(req.method === "GET" && /subscription-plan/.test(req.path))) {
      return res.status(403).json({ success: false, message, data: null, error: { code: "DEMO_DISABLED" } });
    }
  }
  return next();
}

// 8 new sandboxes per IP per hour.
const recent = new Map();
function allowSandbox(ip, now = Date.now()) {
  const hits = (recent.get(ip) || []).filter((t) => now - t < 3600000);
  if (hits.length >= 8) return false;
  hits.push(now);
  recent.set(ip, hits);
  return true;
}

/** Mounted at /api/v1/demo. `protect` is the app's own sign-in check. */
function demoRouter(protect) {
  const router = express.Router();
  router.get("/status", (_req, res) => res.json({ success: true, demo: isDemoMode(), sandboxHours: sandboxHours(), ready: !!demoRefs }));
  router.post("/session", async (req, res) => {
    if (!isDemoMode() || !demoRefs) return res.status(503).json({ success: false, message: "The demo is starting. Try again in a moment." });
    const role = req.body?.role;
    if (!["women", "men"].includes(role)) return res.status(400).json({ success: false, message: "Pick who you want to meet." });
    if (!allowSandbox(req.ip)) return res.status(429).json({ success: false, message: "Too many demo sessions from your network. Try again in an hour." });
    try {
      return res.json({ success: true, data: await createSandbox(role) });
    } catch (e) {
      console.error("[demo] sandbox failed", e.message);
      return res.status(503).json({ success: false, message: "Could not start the demo. Try again in a moment." });
    }
  });

  // The web app's Firebase stand-in: read a path, or write one (set / push).
  router.get("/rtdb", protect, (req, res) => {
    const path = String(req.query.path || "");
    if (pathKind(path) === "connected") return res.json({ success: true, data: { value: true } });
    const chatId = path.split("/")[1];
    const participants = pathKind(path) === "chat" ? rtdb.read(`chats/${chatId}/participants`) : null;
    if (!allowed({ op: "read", path, userId: req.user._id, participants })) return res.status(403).json({ success: false, message: "Not allowed" });
    return res.json({ success: true, data: { value: rtdb.read(path) } });
  });
  router.post("/rtdb", protect, (req, res) => {
    const { path, value } = req.body || {};
    const chatId = String(path || "").split("/")[1];
    const participants = pathKind(path) === "chat" ? rtdb.read(`chats/${chatId}/participants`) : null;
    if (!allowed({ op: "write", path, userId: req.user._id, participants })) return res.status(403).json({ success: false, message: "Not allowed" });
    if (pathKind(path) === "chat" && !validMessage(value, req.user._id)) return res.status(400).json({ success: false, message: "Invalid message" });
    rtdb.write(path, pathKind(path) === "chat" ? { ...value, timestamp: Date.now() } : value);
    return res.json({ success: true, data: { path } });
  });
  return router;
}

async function startDemo() {
  if (!isDemoMode()) return;
  try {
    const { genders, app } = await ensureReference();
    demoRefs = { genders, app, personas: await ensurePersonas(genders) };
    await ensureEvents(app._id);
    if (!process.env.VERCEL) {
      startAutoReplies();
      await cleanupSandboxes();
      setInterval(() => {
        cleanupSandboxes().catch((e) => console.error("[demo] cleanup failed", e.message));
        ensureEvents(app._id).catch((e) => console.error("[demo] events failed", e.message));
      }, 10 * 60000).unref();
    }
    console.log(`[demo] Demo mode on: ${PERSONAS.length} made-up members, sandboxes last ${sandboxHours()} h`);
  } catch (e) {
    console.error("[demo] setup failed", e);
  }
}

module.exports = { startDemo, demoRouter, demoGuard, cleanupSandboxes, allowSandbox, isDemoMode, chatIdFor, SANDBOX_DOMAIN };
