const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const User = require("../models/User");
const Event = require("../models/Event");
const { triggerBadgeSync } = require("./badgeSyncService");

function extractUserId(data) {
  if (!data || typeof data !== "object") return null;
  const raw =
    data.fromUserId ??
    data.otherUserId ??
    data.senderId ??
    data.user?._id ??
    data.user?.id;
  if (!raw) return null;
  if (typeof raw === "string") return raw.trim();
  if (typeof raw === "object" && (raw._id || raw.id)) {
    return String(raw._id || raw.id).trim();
  }
  return String(raw).trim();
}

function extractEventId(data) {
  if (!data || typeof data !== "object") return null;
  const raw = data.eventId ?? data.event?._id ?? data.event?.id;
  if (raw) {
    if (typeof raw === "string") return raw.trim();
    if (typeof raw === "object" && (raw._id || raw.id)) {
      return String(raw._id || raw.id).trim();
    }
    return String(raw).trim();
  }
  if (typeof data.deeplink === "string") {
    const match = data.deeplink.match(/^events\/([a-fA-F0-9]{24})/);
    if (match?.[1]) return match[1];
  }
  return null;
}

// Notification Service
class NotificationService {
  static async hydrateNotifications(rawNotifications = []) {
    if (!Array.isArray(rawNotifications) || rawNotifications.length === 0) {
      return [];
    }

    const userIds = new Set();
    const eventIds = new Set();

    for (const n of rawNotifications) {
      const uId = extractUserId(n.data);
      if (uId && mongoose.Types.ObjectId.isValid(uId)) {
        userIds.add(String(uId));
      }
      const eId = extractEventId(n.data);
      if (eId && mongoose.Types.ObjectId.isValid(eId)) {
        eventIds.add(String(eId));
      }
    }

    let users = [];
    let events = [];
    try {
      [users, events] = await Promise.all([
        userIds.size > 0
          ? User.find({ _id: { $in: Array.from(userIds) } })
              .select("firstName lastName fullName profilePicture pictures")
              .lean()
          : [],
        eventIds.size > 0
          ? Event.find({ _id: { $in: Array.from(eventIds) } })
              .select("name description category startsAt location city state coverImage")
              .lean()
          : [],
      ]);
    } catch (err) {
      console.warn("Hydration query error in NotificationService:", err.message);
    }

    const userMap = new Map(users.map((u) => [String(u._id), u]));
    const eventMap = new Map(events.map((e) => [String(e._id), e]));

    return rawNotifications.map((n) => {
      const uId = extractUserId(n.data);
      const userDoc = uId ? userMap.get(String(uId)) : null;

      const eId = extractEventId(n.data);
      const eventDoc = eId ? eventMap.get(String(eId)) : null;

      // Extract user picture
      const existingUser = n.data?.user || {};
      const profilePicture = userDoc?.profilePicture?.url
        ? userDoc.profilePicture
        : existingUser.profilePicture?.url
        ? existingUser.profilePicture
        : userDoc?.profilePicture || existingUser.profilePicture;

      const pictures =
        userDoc?.pictures && userDoc.pictures.length > 0
          ? userDoc.pictures
          : existingUser.pictures || [];

      const userImageUrl =
        (typeof profilePicture === "string" ? profilePicture : profilePicture?.url) ||
        (pictures[0]?.url || (typeof pictures[0] === "string" ? pictures[0] : null)) ||
        n.data?.userImage ||
        null;

      // Extract event cover image
      const existingEvent = n.data?.event || {};
      const eventImageUrl =
        eventDoc?.coverImage ||
        existingEvent.coverImage ||
        n.data?.eventImage ||
        n.data?.eventCoverImage ||
        null;

      // Determine primary image
      const isEventNotification = [
        "EVENT_NEARBY",
        "EVENT_APPROACHING",
        "EVENT_UPDATED",
        "EVENT_MATCH",
      ].includes(n.eventType);

      let primaryImage = null;
      if (isEventNotification) {
        primaryImage = eventImageUrl || userImageUrl || null;
      } else if (n.eventType === "EVENT_CONNECTION") {
        primaryImage = userImageUrl || eventImageUrl || null;
      } else {
        primaryImage = userImageUrl || eventImageUrl || null;
      }

      if (!primaryImage) {
        primaryImage = n.data?.image || n.image || null;
      }

      // Resolve title
      let resolvedTitle = n.title;
      if (!resolvedTitle) {
        if (n.eventType === "NEW_MESSAGE") {
          resolvedTitle =
            userDoc?.firstName ||
            userDoc?.fullName?.split(" ")[0] ||
            n.data?.senderName ||
            "New Message";
        } else if (isEventNotification) {
          resolvedTitle = eventDoc?.name || n.data?.eventName || "Event Update";
        } else {
          resolvedTitle = "Duple Match";
        }
      }

      // Build enriched data payload
      const enrichedData = {
        ...(n.data || {}),
      };

      if (userDoc || userImageUrl || existingUser.fullName || existingUser.firstName) {
        enrichedData.user = {
          ...(userDoc
            ? {
                _id: userDoc._id,
                id: userDoc._id,
                firstName: userDoc.firstName,
                lastName: userDoc.lastName,
                fullName: userDoc.fullName,
              }
            : {}),
          ...existingUser,
          ...(profilePicture ? { profilePicture } : {}),
          ...(pictures.length > 0 ? { pictures } : {}),
        };
        if (userImageUrl) {
          enrichedData.userImage = userImageUrl;
        }
      }

      if (eventDoc || eventImageUrl || existingEvent.name) {
        enrichedData.event = {
          ...(eventDoc
            ? {
                _id: eventDoc._id,
                id: eventDoc._id,
                name: eventDoc.name,
                description: eventDoc.description,
                category: eventDoc.category,
                startsAt: eventDoc.startsAt,
                location: eventDoc.location,
                city: eventDoc.city,
                state: eventDoc.state,
                coverImage: eventDoc.coverImage,
              }
            : {}),
          ...existingEvent,
          ...(eventImageUrl ? { coverImage: eventImageUrl } : {}),
        };
        if (eventImageUrl) {
          enrichedData.eventImage = eventImageUrl;
          enrichedData.eventCoverImage = eventImageUrl;
        }
      }

      if (primaryImage) {
        enrichedData.image = primaryImage;
      }

      return {
        ...n,
        type: n.eventType,
        title: resolvedTitle,
        image: primaryImage,
        userImage: userImageUrl,
        eventImage: eventImageUrl,
        data: enrichedData,
      };
    });
  }

  // Create a new notification
  static async createNotification({ userId, message, eventType, data = {} }) {
    try {
      const notification = new Notification({
        userId,
        message,
        eventType,
        data,
      });
      await notification.save();
      triggerBadgeSync(userId);
      return notification;
    } catch (error) {
      throw new Error(`Failed to create notification: ${error.message}`);
    }
  }

  // Get notifications for a user with pagination
  static async getNotifications({
    userId,
    page = 1,
    limit = 10,
    readStatus = null,
  }) {
    try {
      const query = { userId };
      if (readStatus !== null) {
        query.isRead = readStatus;
      }

      let findQuery = Notification.find(query).sort({ createdAt: -1 });

      if (limit > 0) {
        findQuery = findQuery.skip((page - 1) * limit).limit(limit);
      }

      const rawNotifications = await findQuery.lean();
      const notifications = await NotificationService.hydrateNotifications(rawNotifications);

      const total = await Notification.countDocuments(query);

      return {
        notifications,
        pagination: {
          page,
          limit,
          total,
          pages: limit > 0 ? Math.ceil(total / limit) : 1,
        },
      };
    } catch (error) {
      throw new Error(`Failed to fetch notifications: ${error.message}`);
    }
  }

  // Mark notification(s) as read
  static async markAsRead({ userId, notificationIds = [] }) {
    try {
      const update = notificationIds.length
        ? { _id: { $in: notificationIds }, userId }
        : { userId };

      const result = await Notification.updateMany(update, {
        $set: { isRead: true },
      });

      triggerBadgeSync(userId);
      return { modifiedCount: result.modifiedCount };
    } catch (error) {
      throw new Error(`Failed to mark notifications as read: ${error.message}`);
    }
  }

  // Mark notification(s) as unread
  static async markAsUnread({ userId, notificationIds = [] }) {
    try {
      const update = notificationIds.length
        ? { _id: { $in: notificationIds }, userId }
        : { userId };

      const result = await Notification.updateMany(update, {
        $set: { isRead: false },
      });

      triggerBadgeSync(userId);
      return { modifiedCount: result.modifiedCount };
    } catch (error) {
      throw new Error(
        `Failed to mark notifications as unread: ${error.message}`
      );
    }
  }

  // Delete notification(s)
  static async deleteNotifications({ userId, notificationIds = [] }) {
    try {
      const query = notificationIds.length
        ? { _id: { $in: notificationIds }, userId }
        : { userId };

      const result = await Notification.deleteMany(query);
      triggerBadgeSync(userId);
      return { deletedCount: result.deletedCount };
    } catch (error) {
      throw new Error(`Failed to delete notifications: ${error.message}`);
    }
  }

  // Get notification by ID
  static async getNotificationById({ userId, notificationId }) {
    try {
      const notification = await Notification.findOne({
        _id: notificationId,
        userId,
      }).lean();

      if (!notification) {
        throw new Error("Notification not found");
      }

      const hydrated = await NotificationService.hydrateNotifications([notification]);
      return hydrated[0];
    } catch (error) {
      throw new Error(`Failed to fetch notification: ${error.message}`);
    }
  }
}

module.exports = NotificationService;
