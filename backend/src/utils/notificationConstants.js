const EVENT_VISIBILITY_RADIUS_KM = 100;

const PUSH_NOTIFICATION_MESSAGES = {
  crush: {
    title: "New Crush!",
    body: "Someone has added you as a crush. Check it out!",
    deeplink: "crush",
  },
  favorite: {
    title: "New Favorite!",
    body: "Someone has favorited you!",
    deeplink: "favorites",
  },
  match: {
    title: "New Match!",
    body: "You have a new mutual match! Start chatting!",
    deeplink: "matches",
  },
  reject: {
    title: "Interaction Update",
    body: "Someone has passed on you.",
    deeplink: "rejection",
  },
  EVENT_NEARBY: {
    title: "New event near you",
    body: (event) => `A new ${event.category} was added: ${event.name}`,
    deeplink: "events",
  },
  EVENT_APPROACHING: {
    title: "Event coming up",
    body: (event) => `${event.name} is happening soon`,
    deeplink: "events",
  },
  EVENT_UPDATED: {
    title: "Event updated",
    body: (event) => `Details changed for ${event.name}`,
    deeplink: "events",
  },
  EVENT_MATCH: {
    title: "Event match",
    body: ({ otherName, event }) =>
      `You and ${otherName} are both interested in ${event.name}`,
    deeplink: "events",
  },
  EVENT_CONNECTION: {
    title: "Liked you at an event",
    body: ({ senderName, event }) =>
      event?.name
        ? `${senderName} liked you at ${event.name}`
        : `${senderName} liked you from an event`,
    deeplink: "likes",
  },
};

const NOTIFICATION_EVENTS = {
  NEW_MESSAGE: "NEW_MESSAGE",
  CRUSH: "CRUSH",
  FAVORITE: "FAVORITE",
  REJECT: "REJECT",
  MATCH: "MATCH",
  EVENT_NEARBY: "EVENT_NEARBY",
  EVENT_APPROACHING: "EVENT_APPROACHING",
  EVENT_UPDATED: "EVENT_UPDATED",
  EVENT_MATCH: "EVENT_MATCH",
  EVENT_CONNECTION: "EVENT_CONNECTION",
};

const NOTIFICATION_MESSAGES = {
  [NOTIFICATION_EVENTS.NEW_MESSAGE]: (data) =>
    `${data.senderName || "Someone"} sent you a new message`,
  [NOTIFICATION_EVENTS.CRUSH]: (data) =>
    `${data.senderName || "Someone"} has a crush on you`,
  [NOTIFICATION_EVENTS.FAVORITE]: (data) =>
    `${data.senderName || "Someone"} added you to favorites`,
  [NOTIFICATION_EVENTS.REJECT]: (data) =>
    `${data.senderName || "Someone"} has passed on you`,
  [NOTIFICATION_EVENTS.MATCH]: (data) =>
    `You matched with ${data.senderName || "someone"}!`,
  [NOTIFICATION_EVENTS.EVENT_NEARBY]: (data) =>
    `New event near you: ${data.eventName || "check it out"}`,
  [NOTIFICATION_EVENTS.EVENT_APPROACHING]: (data) =>
    `${data.eventName || "An event"} is happening soon`,
  [NOTIFICATION_EVENTS.EVENT_UPDATED]: (data) =>
    `Event details updated: ${data.eventName || "see what's new"}`,
  [NOTIFICATION_EVENTS.EVENT_MATCH]: (data) =>
    `You and ${data.otherName || "someone"} are both interested in ${data.eventName || "the same event"}`,
  [NOTIFICATION_EVENTS.EVENT_CONNECTION]: (data) =>
    data.eventName
      ? `${data.senderName || "Someone"} liked you at ${data.eventName}`
      : `${data.senderName || "Someone"} liked you from an event`,
};

module.exports = {
  EVENT_VISIBILITY_RADIUS_KM,
  PUSH_NOTIFICATION_MESSAGES,
  NOTIFICATION_EVENTS,
  NOTIFICATION_MESSAGES,
};
