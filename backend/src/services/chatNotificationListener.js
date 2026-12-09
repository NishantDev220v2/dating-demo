const { database } = require("../config/firebase");
const { sendPushNotificationToMultiple } = require("./firebaseService");
const NotificationService = require("./notificationService");
const User = require("../models/User");
const Interaction = require("../models/Interaction");

const serverStartTime = Date.now();
const listenedChats = new Set();
const processedMessages = new Set();
const MAX_PROCESSED_CACHE = 5000;

function rememberMessage(key) {
  if (processedMessages.size >= MAX_PROCESSED_CACHE) {
    const first = processedMessages.values().next().value;
    processedMessages.delete(first);
  }
  processedMessages.add(key);
}

async function handleNewChatMessage(chatId, messageKey, messageData) {
  if (!messageData || typeof messageData !== "object") return;
  if (!messageData.senderId) return;

  const msgDedupKey = `${chatId}:${messageKey}`;
  if (processedMessages.has(msgDedupKey)) return;
  rememberMessage(msgDedupKey);

  // Ignore messages older than server start time (defensive guard)
  const timestamp = Number(messageData.timestamp);
  if (timestamp && timestamp < serverStartTime - 5000) return;

  const senderId = String(messageData.senderId);

  try {
    // 1. Resolve participants
    let participants = [];
    const chatSnap = await database.ref(`chats/${chatId}/participants`).once("value");
    if (chatSnap.exists() && Array.isArray(chatSnap.val())) {
      participants = chatSnap.val().map(String);
    } else {
      participants = chatId.split("-").map(String);
    }

    const recipientId = participants.find((id) => id !== senderId && id !== "undefined");
    if (!recipientId) return;

    // 2. Check if recipient blocked sender or sender blocked recipient
    const isBlocked = await Interaction.findOne({
      $or: [
        { user: recipientId, "blocked.user": senderId },
        { user: senderId, "blocked.user": recipientId },
      ],
    }).select("_id");

    if (isBlocked) return;

    // 3. Load recipient & sender data from MongoDB
    const [recipient, sender] = await Promise.all([
      User.findById(recipientId).select(
        "_id firstName fullName deviceToken deviceTokens pushNotificationsEnabled isActive isDeleted"
      ),
      User.findById(senderId).select(
        "_id firstName lastName fullName profilePicture pictures"
      ),
    ]);

    if (!recipient || recipient.isDeleted || recipient.isActive === false) return;
    if (recipient.pushNotificationsEnabled === false) return;

    // 4. Resolve sender display name and message body
    const senderName = sender?.firstName || sender?.fullName?.split(" ")[0] || "Someone";
    const senderImage =
      sender?.profilePicture?.url ||
      sender?.pictures?.[0]?.url ||
      undefined;
    const isImage = messageData.type === "image";
    const body = isImage ? "Sent you a photo" : "Sent you a new message";
    const title = senderName;

    const pushData = {
      type: "chat_message",
      chatId: String(chatId),
      senderId: String(senderId),
      deeplink: `chats/${chatId}`,
    };

    // 5. Gather recipient device tokens
    const tokens = [];
    if (recipient.deviceToken && typeof recipient.deviceToken === "string") {
      tokens.push(recipient.deviceToken);
    }
    if (Array.isArray(recipient.deviceTokens)) {
      recipient.deviceTokens.forEach((dt) => {
        if (dt?.token && !tokens.includes(dt.token)) {
          tokens.push(dt.token);
        }
      });
    }

    // 6. Send push notification immediately if tokens are present
    if (tokens.length > 0) {
      await sendPushNotificationToMultiple(tokens, title, body, pushData);
      console.log(
        `[ChatPush] 💬 Realtime push sent to ${recipient._id} for chat ${chatId} (tokens: ${tokens.length})`
      );
    }

    // 7. Create in-app notification record in MongoDB
    await NotificationService.createNotification({
      userId: recipient._id,
      message: `${senderName}: ${body}`,
      eventType: "NEW_MESSAGE",
      data: {
        chatId: String(chatId),
        fromUserId: String(senderId),
        senderName,
        deeplink: `chats/${chatId}`,
        user: sender
          ? {
              _id: sender._id,
              id: sender._id,
              firstName: sender.firstName,
              lastName: sender.lastName,
              fullName: sender.fullName,
              profilePicture: sender.profilePicture,
              pictures: sender.pictures,
            }
          : undefined,
        userImage: senderImage,
        image: senderImage,
      },
    });
  } catch (err) {
    console.error(`[ChatPush] Error processing message ${messageKey} for chat ${chatId}:`, err);
  }
}

function attachMessageListener(chatId) {
  if (listenedChats.has(chatId) || !chatId || chatId === "undefined") return;
  listenedChats.add(chatId);

  const messagesRef = database
    .ref(`chats/${chatId}/messages`)
    .orderByChild("timestamp")
    .startAt(serverStartTime);

  messagesRef.on("child_added", (msgSnap) => {
    void handleNewChatMessage(chatId, msgSnap.key, msgSnap.val());
  });
}

function initChatNotificationListener() {
  try {
    console.log("⚡ [ChatPush] Initializing Realtime Database Chat Push Listener...");
    const chatsRef = database.ref("chats");

    // Listen for new chat rooms or existing chat rooms loading
    chatsRef.on("child_added", (chatSnap) => {
      const chatId = chatSnap.key;
      if (chatId) {
        attachMessageListener(chatId);
      }
    });

    console.log("✅ [ChatPush] Realtime Chat Push Listener active and monitoring!");
  } catch (err) {
    console.error("❌ [ChatPush] Failed to initialize chat notification listener:", err.message);
  }
}

module.exports = {
  initChatNotificationListener,
};
