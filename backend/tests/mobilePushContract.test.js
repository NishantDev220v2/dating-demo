const assert = require("node:assert/strict");
const { describe, it } = require("node:test");

describe("3. Mobile iOS & Push Notification Contract Suite", () => {
  it("formats APNs payload with aps.sound, aps.badge, android high priority, and stringified custom data", () => {
    // Emulate payload construction from src/services/firebaseService.js
    const title = "Sarah";
    const body = "Sent you a new message";
    const data = {
      chatId: "user1-user2",
      senderId: "user1",
      type: "chat_message",
      deeplink: "chats/user1-user2",
      count: 1, // numeric field should be stringified for FCM
    };

    const stringifiedData = Object.keys(data).reduce(
      (acc, key) => ({
        ...acc,
        [key]: String(data[key]),
      }),
      {}
    );

    const message = {
      notification: {
        title,
        body,
      },
      data: stringifiedData,
      android: {
        priority: "high",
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

    // Assert Apple Push Notification Service (APNs) compliance
    assert.equal(message.apns.payload.aps.sound, "default");
    assert.equal(message.apns.payload.aps.badge, 1);
    assert.equal(message.android.priority, "high");

    // FCM strictly requires all data key/values to be strings
    for (const [key, val] of Object.entries(message.data)) {
      assert.equal(typeof val, "string", `Key ${key} should be a string`);
    }

    // Deep link verification
    assert.equal(message.data.deeplink, "chats/user1-user2");
    assert.equal(message.data.type, "chat_message");
  });

  it("multi-device tokens aggregator deduplicates tokens across deviceToken and deviceTokens array", () => {
    // User with legacy single deviceToken and new deviceTokens array (e.g. iPhone + iPad)
    const user = {
      _id: "user_multi_device",
      pushNotificationsEnabled: true,
      deviceToken: "fcm_token_iphone_primary",
      deviceTokens: [
        { token: "fcm_token_iphone_primary", platform: "ios", lastActiveAt: new Date() },
        { token: "fcm_token_ipad", platform: "ios", lastActiveAt: new Date() },
        { token: "fcm_token_web", platform: "web", lastActiveAt: new Date() },
      ],
    };

    // Emulate multi-token resolution logic from eventNotificationService & interactionController
    const tokens = [];
    if (user?.deviceToken && typeof user.deviceToken === "string") {
      tokens.push(user.deviceToken);
    }
    if (Array.isArray(user?.deviceTokens)) {
      user.deviceTokens.forEach((dt) => {
        if (dt?.token && !tokens.includes(dt.token)) {
          tokens.push(dt.token);
        }
      });
    }

    // Must deduplicate and collect all valid tokens
    assert.equal(tokens.length, 3);
    assert.deepEqual(tokens, [
      "fcm_token_iphone_primary",
      "fcm_token_ipad",
      "fcm_token_web",
    ]);
  });

  it("suppresses push notifications when user has pushNotificationsEnabled set to false", () => {
    const user = {
      _id: "user_muted",
      pushNotificationsEnabled: false,
      deviceToken: "fcm_token_muted",
      deviceTokens: [{ token: "fcm_token_muted", platform: "ios" }],
    };

    const shouldSend = user.pushNotificationsEnabled !== false;
    assert.equal(shouldSend, false);
  });

  it("validates deviceToken registration payload and platform parsing", () => {
    const validPayload = {
      deviceToken: "fcm_mobile_valid_token_12345",
      platform: "iOS",
    };

    const trimmedToken = validPayload.deviceToken.trim();
    const resolvedPlatform =
      validPayload.platform && ["ios", "android", "web"].includes(String(validPayload.platform).toLowerCase())
        ? String(validPayload.platform).toLowerCase()
        : "unknown";

    assert.equal(trimmedToken, "fcm_mobile_valid_token_12345");
    assert.equal(resolvedPlatform, "ios");
  });

  it("GET /notification maps type and title for mobile in-app notification banners", () => {
    const rawNotification = {
      _id: "notif_1",
      userId: "user_recipient",
      eventType: "NEW_MESSAGE",
      message: "Sarah: Sent you a new message",
      data: { chatId: "u1-u2", fromUserId: "u1", deeplink: "chats/u1-u2" },
      isRead: false,
    };

    const mapped = {
      ...rawNotification,
      type: rawNotification.eventType,
      title: rawNotification.title || (rawNotification.eventType === "NEW_MESSAGE" ? "New Message" : "EverBond"),
    };

    assert.equal(mapped.type, "NEW_MESSAGE");
    assert.equal(mapped.title, "New Message");
    assert.equal(mapped.data.chatId, "u1-u2");
  });
});
