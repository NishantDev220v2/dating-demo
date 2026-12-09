const User = require("../models/User");
const EventParticipation = require("../models/EventParticipation");
const Notification = require("../models/Notification");
const NotificationService = require("./notificationService");
const firebaseService = require("./firebaseService");
const { getDistanceKm, EVENT_VISIBILITY_RADIUS_KM } = require("../utils/eventHelper");
const {
  PUSH_NOTIFICATION_MESSAGES,
  NOTIFICATION_EVENTS,
  NOTIFICATION_MESSAGES,
} = require("../utils/notificationConstants");

const EARTH_RADIUS_KM = 6378.1;

function normalizeCoords(coords) {
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const lng = Number(coords[0]);
  const lat = Number(coords[1]);
  if (Number.isNaN(lng) || Number.isNaN(lat)) return null;
  return [lng, lat];
}

function radiusRadians(radiusKm = EVENT_VISIBILITY_RADIUS_KM) {
  return radiusKm / EARTH_RADIUS_KM;
}

async function hasBeenNotifiedOfEventNearby(userId, eventId) {
  const existing = await Notification.findOne({
    userId,
    eventType: NOTIFICATION_EVENTS.EVENT_NEARBY,
    "data.eventId": String(eventId),
  })
    .select("_id")
    .lean();
  return Boolean(existing);
}

async function getUsersNearEvent(event) {
  const coords = normalizeCoords(event?.coordinates?.coordinates);
  if (!coords) return [];

  const [lng, lat] = coords;

  return User.find({
    isDeleted: { $ne: true },
    isActive: true,
    "location.coordinates": { $exists: true, $ne: [] },
    location: {
      $geoWithin: {
        $centerSphere: [[lng, lat], radiusRadians()],
      },
    },
  })
    .select("_id deviceToken pushNotificationsEnabled location")
    .lean();
}

async function sendEventPush(user, title, body, data) {
  if (user?.pushNotificationsEnabled === false) return;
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
  if (!tokens.length) return;
  try {
    await firebaseService.sendPushNotificationToMultiple(tokens, title, body, data);
  } catch (err) {
    console.error("Event push failed:", err.message);
  }
}

async function notifyUserOfEventNearby(user, event) {
  if (!event?.startsAt || new Date(event.startsAt) < new Date()) return false;

  const eventId = String(event._id);
  if (await hasBeenNotifiedOfEventNearby(user._id, eventId)) return false;

  const userCoords = normalizeCoords(user.location?.coordinates);
  const eventCoords = normalizeCoords(event.coordinates?.coordinates);
  if (!userCoords || !eventCoords) return false;

  const km = getDistanceKm(userCoords, eventCoords);
  if (km == null || km > EVENT_VISIBILITY_RADIUS_KM) return false;

  const message = `New ${event.category} added near you: ${event.name}`;
  const eventData = {
    _id: event._id,
    id: event._id,
    name: event.name,
    coverImage: event.coverImage || "",
    category: event.category,
    startsAt: event.startsAt,
    location: event.location,
    city: event.city,
    state: event.state,
  };
  await NotificationService.createNotification({
    userId: user._id,
    message,
    eventType: NOTIFICATION_EVENTS.EVENT_NEARBY,
    data: {
      eventId,
      eventName: event.name,
      event: eventData,
      eventImage: event.coverImage || "",
      eventCoverImage: event.coverImage || "",
      image: event.coverImage || "",
    },
  });

  const push = PUSH_NOTIFICATION_MESSAGES[NOTIFICATION_EVENTS.EVENT_NEARBY];
  await sendEventPush(user, push.title, push.body(event), {
    type: NOTIFICATION_EVENTS.EVENT_NEARBY,
    eventId,
    deeplink: `events/${eventId}`,
  });

  return true;
}

async function notifyUserOfNearbyEvents(userId) {
  try {
    const Event = require("../models/Event");
    const user = await User.findById(userId)
      .select("_id location deviceToken pushNotificationsEnabled isActive isDeleted")
      .lean();

    if (!user || user.isDeleted || user.isActive === false) return;

    const userCoords = normalizeCoords(user.location?.coordinates);
    if (!userCoords) return;

    const [lng, lat] = userCoords;
    const now = new Date();

    const events = await Event.find({
      isActive: true,
      startsAt: { $gte: now },
      coordinates: {
        $geoWithin: {
          $centerSphere: [[lng, lat], radiusRadians()],
        },
      },
    }).lean();

    if (!events.length) return;

    const notifiedRows = await Notification.find({
      userId: user._id,
      eventType: NOTIFICATION_EVENTS.EVENT_NEARBY,
      "data.eventId": { $in: events.map((e) => String(e._id)) },
    })
      .select("data.eventId")
      .lean();

    const notifiedIds = new Set(
      notifiedRows.map((row) => String(row.data?.eventId)).filter(Boolean)
    );

    for (const event of events) {
      if (notifiedIds.has(String(event._id))) continue;
      await notifyUserOfEventNearby(user, event);
    }
  } catch (err) {
    console.error("notifyUserOfNearbyEvents failed:", err.message);
  }
}

async function notifyUsersEnteringEventRadius() {
  const Event = require("../models/Event");
  const now = new Date();

  const events = await Event.find({
    isActive: true,
    startsAt: { $gte: now },
    "coordinates.coordinates.0": { $exists: true },
  }).lean();

  for (const event of events) {
    const nearbyUsers = await getUsersNearEvent(event);
    for (const user of nearbyUsers) {
      await notifyUserOfEventNearby(user, event);
    }
  }
}

async function notifyNearbyUsersOfNewEvent(event) {
  if (!event?.startsAt || new Date(event.startsAt) < new Date()) return;

  const nearbyUsers = await getUsersNearEvent(event);
  for (const user of nearbyUsers) {
    await notifyUserOfEventNearby(user, event);
  }
}

async function notifyInterestedUsersEventUpdated(event) {
  const participations = await EventParticipation.find({
    event: event._id,
    status: { $in: ["interested", "going"] },
  }).select("user");

  const userIds = participations.map((p) => p.user);
  const users = await User.find({ _id: { $in: userIds } }).select(
    "_id deviceToken pushNotificationsEnabled"
  );

  const eventId = String(event._id);
  const message = `Details updated for ${event.name}`;
  const eventData = {
    _id: event._id,
    id: event._id,
    name: event.name,
    coverImage: event.coverImage || "",
    category: event.category,
    startsAt: event.startsAt,
    location: event.location,
    city: event.city,
    state: event.state,
  };

  for (const user of users) {
    await NotificationService.createNotification({
      userId: user._id,
      message,
      eventType: NOTIFICATION_EVENTS.EVENT_UPDATED,
      data: {
        eventId,
        eventName: event.name,
        event: eventData,
        eventImage: event.coverImage || "",
        eventCoverImage: event.coverImage || "",
        image: event.coverImage || "",
      },
    });

    const push = PUSH_NOTIFICATION_MESSAGES[NOTIFICATION_EVENTS.EVENT_UPDATED];
    await sendEventPush(user, push.title, push.body(event), {
      type: NOTIFICATION_EVENTS.EVENT_UPDATED,
      eventId,
      deeplink: `events/${eventId}`,
    });
  }
}

async function notifyApproachingEvents() {
  const now = new Date();
  const in48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const Event = require("../models/Event");

  const events = await Event.find({
    isActive: true,
    startsAt: { $gte: now, $lte: in48h },
  }).lean();

  for (const event of events) {
    const participations = await EventParticipation.find({
      event: event._id,
      status: { $in: ["interested", "going"] },
    }).select("user");

    const eventData = {
      _id: event._id,
      id: event._id,
      name: event.name,
      coverImage: event.coverImage || "",
      category: event.category,
      startsAt: event.startsAt,
      location: event.location,
      city: event.city,
      state: event.state,
    };

    for (const row of participations) {
      const recent = await Notification.findOne({
        userId: row.user,
        eventType: NOTIFICATION_EVENTS.EVENT_APPROACHING,
        "data.eventId": String(event._id),
        createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
      });

      if (recent) continue;

      const user = await User.findById(row.user).select(
        "_id deviceToken pushNotificationsEnabled firstName"
      );
      if (!user) continue;

      const message = `${event.name} is happening soon`;
      await NotificationService.createNotification({
        userId: user._id,
        message,
        eventType: NOTIFICATION_EVENTS.EVENT_APPROACHING,
        data: {
          eventId: String(event._id),
          eventName: event.name,
          event: eventData,
          eventImage: event.coverImage || "",
          eventCoverImage: event.coverImage || "",
          image: event.coverImage || "",
        },
      });

      const push = PUSH_NOTIFICATION_MESSAGES[NOTIFICATION_EVENTS.EVENT_APPROACHING];
      await sendEventPush(user, push.title, push.body(event), {
        type: NOTIFICATION_EVENTS.EVENT_APPROACHING,
        eventId: String(event._id),
        deeplink: `events/${event._id}`,
      });
    }
  }
}

async function notifyEventConnection(fromUserId, toUserId, event) {
  const [fromUser, toUser] = await Promise.all([
    User.findById(fromUserId).select(
      "firstName lastName fullName email profilePicture pictures dob deviceToken pushNotificationsEnabled"
    ),
    User.findById(toUserId).select("firstName fullName deviceToken pushNotificationsEnabled"),
  ]);

  if (!fromUser || !toUser) return;

  const senderName = fromUser.firstName || fromUser.fullName?.split(" ")[0] || "Someone";
  const userImage = fromUser.profilePicture?.url || fromUser.pictures?.[0]?.url || undefined;
  const message = NOTIFICATION_MESSAGES[NOTIFICATION_EVENTS.EVENT_CONNECTION]({
    senderName,
    eventName: event?.name,
  });

  const eventData = event
    ? {
        _id: event._id,
        id: event._id,
        name: event.name,
        coverImage: event.coverImage || "",
        category: event.category,
        startsAt: event.startsAt,
        location: event.location,
        city: event.city,
        state: event.state,
      }
    : undefined;

  await NotificationService.createNotification({
    userId: toUserId,
    message,
    eventType: NOTIFICATION_EVENTS.EVENT_CONNECTION,
    data: {
      fromUserId: String(fromUserId),
      eventId: event ? String(event._id) : undefined,
      eventName: event?.name,
      deeplink: "likes",
      event: eventData,
      eventImage: event?.coverImage || undefined,
      userImage,
      image: userImage || event?.coverImage || undefined,
      user: {
        _id: fromUser._id,
        id: fromUser._id,
        fullName: fromUser.fullName,
        firstName: fromUser.firstName,
        lastName: fromUser.lastName,
        email: fromUser.email || undefined,
        dob: fromUser.dob,
        pictures: fromUser.pictures || undefined,
        profilePicture: fromUser.profilePicture || undefined,
      },
    },
  });

  const push = PUSH_NOTIFICATION_MESSAGES[NOTIFICATION_EVENTS.EVENT_CONNECTION];
  await sendEventPush(toUser, push.title, push.body({ senderName, event }), {
    type: NOTIFICATION_EVENTS.EVENT_CONNECTION,
    fromUserId: String(fromUserId),
    eventId: event ? String(event._id) : undefined,
    deeplink: "likes",
  });
}

async function notifyCompatibleEventAttendee(userId, otherUserId, event, matchScore) {
  if (matchScore < 75) return;

  const recent = await Notification.findOne({
    userId,
    eventType: NOTIFICATION_EVENTS.EVENT_MATCH,
    "data.eventId": String(event._id),
    "data.otherUserId": String(otherUserId),
    createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
  });
  if (recent) return;

  const [user, otherUser] = await Promise.all([
    User.findById(userId).select("deviceToken pushNotificationsEnabled"),
    User.findById(otherUserId).select("firstName lastName fullName profilePicture pictures"),
  ]);
  if (!user) return;

  const otherName = otherUser?.firstName || otherUser?.fullName?.split(" ")[0] || "Someone";
  const userImage = otherUser?.profilePicture?.url || otherUser?.pictures?.[0]?.url || undefined;
  const message = NOTIFICATION_MESSAGES[NOTIFICATION_EVENTS.EVENT_MATCH]({
    otherName,
    eventName: event.name,
  });

  const eventData = event
    ? {
        _id: event._id,
        id: event._id,
        name: event.name,
        coverImage: event.coverImage || "",
        category: event.category,
        startsAt: event.startsAt,
        location: event.location,
        city: event.city,
        state: event.state,
      }
    : undefined;

  await NotificationService.createNotification({
    userId,
    message,
    eventType: NOTIFICATION_EVENTS.EVENT_MATCH,
    data: {
      eventId: String(event._id),
      eventName: event.name,
      otherUserId: String(otherUserId),
      matchScore,
      event: eventData,
      eventImage: event?.coverImage || undefined,
      userImage,
      image: event?.coverImage || userImage || undefined,
      user: otherUser
        ? {
            _id: otherUser._id,
            id: otherUser._id,
            firstName: otherUser.firstName,
            lastName: otherUser.lastName,
            fullName: otherUser.fullName,
            profilePicture: otherUser.profilePicture || undefined,
            pictures: otherUser.pictures || undefined,
          }
        : undefined,
    },
  });

  const push = PUSH_NOTIFICATION_MESSAGES[NOTIFICATION_EVENTS.EVENT_MATCH];
  await sendEventPush(user, push.title, push.body({ otherName, event }), {
    type: NOTIFICATION_EVENTS.EVENT_MATCH,
    eventId: String(event._id),
    otherUserId: String(otherUserId),
    deeplink: `events/${event._id}/matches`,
  });
}

module.exports = {
  notifyNearbyUsersOfNewEvent,
  notifyUserOfNearbyEvents,
  notifyUsersEnteringEventRadius,
  notifyInterestedUsersEventUpdated,
  notifyApproachingEvents,
  notifyEventConnection,
  notifyCompatibleEventAttendee,
};
