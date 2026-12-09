const { database, messaging } = require("../config/firebase");

const createChatId = (userId1, userId2) => {
  const sortedIds = [String(userId1), String(userId2)].sort();
  return `${sortedIds[0]}-${sortedIds[1]}`;
};

const createOrGetChatRoom = async (userId1, userId2) => {
  const chatId = createChatId(userId1, userId2);
  const chatRef = database.ref(`chats/${chatId}`);

  const snapshot = await chatRef.once("value");

  if (!snapshot.exists()) {
    const participants = [String(userId1), String(userId2)];

    await chatRef.set({
      participants,
      createdAt: Date.now(),
    });
    return { created: true, chatId };
  } else {
    return { created: false, chatId };
  }
};

const pruneInvalidTokens = async (tokens) => {
  if (!Array.isArray(tokens) || !tokens.length) return;
  try {
    const User = require("../models/User");
    await User.updateMany(
      {
        $or: [
          { deviceToken: { $in: tokens } },
          { "deviceTokens.token": { $in: tokens } },
        ],
      },
      {
        $set: { deviceToken: null },
        $pull: { deviceTokens: { token: { $in: tokens } } },
      }
    );
    console.log(`[FCM] Pruned ${tokens.length} invalid/unregistered token(s) from database`);
  } catch (err) {
    console.error("[FCM] Failed to prune invalid tokens:", err.message);
  }
};

const sendPushNotification = async (deviceToken, title, body, data = {}) => {
  if (!deviceToken || typeof deviceToken !== "string") {
    return { success: false, reason: "Invalid device token" };
  }

  const stringifiedData = Object.keys(data).reduce(
    (acc, key) => ({
      ...acc,
      [key]: String(data[key]),
    }),
    {}
  );

  const message = {
    token: deviceToken,
    notification: {
      title,
      body,
    },
    data: stringifiedData,
    android: {
      priority: "high",
      notification: {
        channelId: "default",
        sound: "default",
        priority: "high",
        defaultSound: true,
        defaultVibrateTimings: true,
      },
    },
    apns: {
      payload: {
        aps: {
          sound: "default",
          badge: 1,
        },
      },
    },
  };

  try {
    const response = await messaging.send(message);
    console.log("[FCM] Push notification sent successfully:", response);
    return { success: true, response };
  } catch (error) {
    console.error("[FCM] Error sending push notification:", error.message);
    const code = error.code;
    if (
      code === "messaging/registration-token-not-registered" ||
      code === "messaging/invalid-registration-token"
    ) {
      void pruneInvalidTokens([deviceToken]);
    }
    return { success: false, error: error.message };
  }
};

const sendPushNotificationToMultiple = async (deviceTokens, title, body, data = {}) => {
  const validTokens = (deviceTokens || []).filter(
    (t) => typeof t === "string" && t.trim().length > 0
  );

  if (!validTokens.length) {
    return {
      success: true,
      successCount: 0,
      failureCount: 0,
      invalidTokens: [],
    };
  }

  const stringifiedData = Object.keys(data).reduce(
    (acc, key) => ({
      ...acc,
      [key]: String(data[key]),
    }),
    {}
  );

  const message = {
    tokens: validTokens,
    notification: {
      title,
      body,
    },
    data: stringifiedData,
    android: {
      priority: "high",
      notification: {
        channelId: "default",
        sound: "default",
        priority: "high",
        defaultSound: true,
        defaultVibrateTimings: true,
      },
    },
    apns: {
      payload: {
        aps: {
          sound: "default",
          badge: 1,
        },
      },
    },
  };

  try {
    const response = await messaging.sendEachForMulticast(message);
    console.log(
      `[FCM] Batch notifications sent: ${response.successCount} succeeded, ${response.failureCount} failed out of ${validTokens.length}`
    );

    const invalidTokens = [];
    response.responses.forEach((res, index) => {
      if (!res.success) {
        const errorCode = res.error?.code;
        if (
          errorCode === "messaging/registration-token-not-registered" ||
          errorCode === "messaging/invalid-registration-token"
        ) {
          invalidTokens.push(validTokens[index]);
        }
      }
    });

    if (invalidTokens.length > 0) {
      void pruneInvalidTokens(invalidTokens);
    }

    return {
      success: true,
      successCount: response.successCount,
      failureCount: response.failureCount,
      invalidTokens,
      response,
    };
  } catch (error) {
    console.error("[FCM] Error sending batch notifications:", error);
    throw new Error(`Failed to send batch notifications: ${error.message}`);
  }
};

// Helper function to send chat message notification using MongoDB user tokens
const sendChatMessageNotification = async (chatId, senderId, messageContent, recipientIds) => {
  try {
    const User = require("../models/User");
    const Interaction = require("../models/Interaction");

    const recipients = await User.find({
      _id: { $in: recipientIds },
      pushNotificationsEnabled: { $ne: false },
    }).select("deviceToken deviceTokens firstName fullName");

    if (!recipients.length) return [];

    const sender = await User.findById(senderId).select("firstName fullName");
    const senderName = sender?.firstName || sender?.fullName?.split(" ")[0] || "Someone";

    const title = senderName;
    const isImage = typeof messageContent === "object" && messageContent?.type === "image";
    const body = isImage ? "Sent you a photo" : "Sent you a new message";

    const data = {
      chatId: String(chatId),
      senderId: String(senderId),
      type: "chat_message",
      deeplink: `chats/${chatId}`,
    };

    const results = [];
    for (const recipient of recipients) {
      // Check if recipient has blocked sender or vice versa
      const isBlocked = await Interaction.findOne({
        $or: [
          { user: recipient._id, "blocked.user": senderId },
          { user: senderId, "blocked.user": recipient._id },
        ],
      }).select("_id");

      if (isBlocked) continue;

      const tokens = [];
      if (recipient.deviceToken) tokens.push(recipient.deviceToken);
      if (Array.isArray(recipient.deviceTokens)) {
        recipient.deviceTokens.forEach((dt) => {
          if (dt?.token && !tokens.includes(dt.token)) tokens.push(dt.token);
        });
      }

      if (!tokens.length) continue;

      const res = await sendPushNotificationToMultiple(tokens, title, body, data);
      results.push({ recipientId: recipient._id, success: res.successCount > 0 });
    }

    return results;
  } catch (error) {
    console.error("[FCM] Error sending chat notifications:", error);
    throw new Error(`Failed to send chat notifications: ${error.message}`);
  }
};

const getLastChatMessage = async (chatId) => {
  try {
    const messagesRef = database.ref(`chats/${chatId}/messages`);
    const snapshot = await messagesRef
      .orderByChild("timestamp")
      .limitToLast(1)
      .once("value");

    if (!snapshot.exists()) {
      return null; // No messages found
    }

    const messages = snapshot.val();
    const lastMessage = Object.values(messages)[0]; // Get the last message
    return lastMessage;
  } catch (error) {
    console.error("Error fetching last chat message:", error);
    throw new Error(`Failed to fetch last message: ${error.message}`);
  }
};

const LAST_MESSAGE_TIMEOUT_MS = 3500;

/** Resolves with null on timeout or error — safe for bulk chat list enrichment. */
const getLastChatMessageSafe = async (chatId) => {
  if (!chatId) return null;
  try {
    return await Promise.race([
      getLastChatMessage(chatId),
      new Promise((resolve) =>
        setTimeout(() => resolve(null), LAST_MESSAGE_TIMEOUT_MS),
      ),
    ]);
  } catch {
    return null;
  }
};

/**
 * Generate a Firebase Custom Auth Token for an authenticated, active MongoDB User.
 * The Firebase UID is set strictly to String(userId) so that RTDB rules (auth.uid === $uid) match.
 *
 * @param {string|mongoose.Types.ObjectId} userId
 * @returns {Promise<string>}
 */
const getFirebaseCustomToken = async (userId) => {
  if (!userId) {
    throw new Error("Authenticated user ID is required to generate Firebase custom token");
  }

  const User = require("../models/User");
  const user = await User.findById(userId).select("_id isActive isDeleted isPremium").lean();

  if (!user) {
    throw new Error("User not found");
  }

  if (user.isDeleted) {
    throw new Error("User account is deleted");
  }

  if (!user.isActive) {
    throw new Error("User account is inactive");
  }

  const isPremium = Boolean(user.isPremium);
  const { auth: firebaseAuth, database: rtdb } = require("../config/firebase");

  // Keep RTDB user isPremium status in sync
  void rtdb.ref(`users/${user._id}/isPremium`).set(isPremium).catch(() => {});

  const customToken = await firebaseAuth.createCustomToken(String(user._id), {
    isPremium,
  });
  return customToken;
};

module.exports = {
  createOrGetChatRoom,
  sendPushNotification,
  sendPushNotificationToMultiple,
  sendChatMessageNotification,
  getLastChatMessage,
  getLastChatMessageSafe,
  getFirebaseCustomToken,
};