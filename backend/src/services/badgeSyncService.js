const { database } = require("../config/firebase");
const Notification = require("../models/Notification");
const Interaction = require("../models/Interaction");

/**
 * Recalculates and updates the real-time badges (unread notifications & crush count)
 * in Firebase Realtime Database at users/{userId}/badges.
 *
 * @param {string|import("mongoose").Types.ObjectId} userId
 */
async function syncUserBadges(userId) {
  if (!userId) return;
  const uidStr = String(userId);

  try {
    const [unreadNotifications, crushCount] = await Promise.all([
      Notification.countDocuments({ userId, isRead: false }),
      Interaction.countDocuments({ crushes: userId }),
    ]);

    const badgesRef = database.ref("users/" + uidStr + "/badges");
    await badgesRef.set({
      notifications: Math.max(0, unreadNotifications),
      likes: Math.max(0, crushCount),
      updatedAt: Date.now(),
    });
  } catch (err) {
    console.error("[badgeSyncService] Failed to sync badges for user " + uidStr + ":", err.message);
  }
}

/**
 * Fire-and-forget sync helper that doesn't block caller or throw errors.
 */
function triggerBadgeSync(userId) {
  if (!userId) return;
  setImmediate(() => {
    syncUserBadges(userId).catch(() => {});
  });
}

module.exports = {
  syncUserBadges,
  triggerBadgeSync,
};
