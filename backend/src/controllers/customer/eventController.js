const Event = require("../../models/Event");
const EventParticipation = require("../../models/EventParticipation");
const Application = require("../../models/Application");
const Subscription = require("../../models/Subscription");
const User = require("../../models/User");
const Interaction = require("../../models/Interaction");
const DiscoverySetting = require("../../models/DiscoverySetting");
const DiscoverySettingOption = require("../../models/DiscoverySettingOption");
const { EVENT_CATEGORIES } = require("../../models/Event");
const { getDistanceMiles } = require("../../utils/geoHelper");
const {
  getDistanceKm,
  isWithinEventRadius,
  calcMutualInterests,
  calcEventMatchScore,
  buildOptionLabelMap,
  EVENT_VISIBILITY_RADIUS_KM,
} = require("../../utils/eventHelper");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");
const {
  calculateMatchPercentage,
  enrichUserWithCompatibility,
} = require("../../helpers/compatibilityHelper");
const { notifyUserOfNearbyEvents } = require("../../services/eventNotificationService");

async function resolveApplicationIds() {
  const apps = await Application.find().select("_id").lean();
  return apps.map((app) => app._id);
}

async function attachCounts(events) {
  const ids = events.map((e) => e._id);
  if (!ids.length) return [];

  const counts = await EventParticipation.aggregate([
    { $match: { event: { $in: ids }, status: { $in: ["interested", "going"] } } },
    { $group: { _id: { event: "$event", status: "$status" }, count: { $sum: 1 } } },
  ]);

  const map = {};
  counts.forEach((row) => {
    const eventId = String(row._id.event);
    if (!map[eventId]) map[eventId] = { interestedCount: 0, goingCount: 0 };
    if (row._id.status === "interested") map[eventId].interestedCount = row.count;
    if (row._id.status === "going") map[eventId].goingCount = row.count;
  });

  return events.map((event) => {
    const plain = event.toObject ? event.toObject() : event;
    const stats = map[String(plain._id)] || { interestedCount: 0, goingCount: 0 };
    return { ...plain, ...stats };
  });
}

function serializeEvent(event, userCoords, userParticipation) {
  const normalizedUserCoords = normalizeCoords(userCoords);
  const coords = eventCoords(event);
  const distanceMiles =
    normalizedUserCoords && coords ? getDistanceMiles(normalizedUserCoords, coords) : null;

  return {
    id: String(event._id),
    _id: event._id,
    name: event.name,
    description: event.description,
    category: event.category,
    startsAt: event.startsAt,
    location: event.location,
    city: event.city,
    state: event.state,
    coverImage: event.coverImage || "",
    eventLink: event.eventLink || "",
    distanceMiles: distanceMiles ?? 0,
    distanceKm:
      normalizedUserCoords && coords
        ? getDistanceKm(normalizedUserCoords, coords) ?? 0
        : 0,
    interestedCount: event.interestedCount ?? 0,
    goingCount: event.goingCount ?? 0,
    myStatus: userParticipation?.status ?? null,
  };
}

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function normalizeCoords(coords) {
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const lng = Number(coords[0]);
  const lat = Number(coords[1]);
  if (Number.isNaN(lng) || Number.isNaN(lat)) return null;
  return [lng, lat];
}

function eventCoords(event) {
  return normalizeCoords(event?.coordinates?.coordinates);
}

const getEvents = async (req, res) => {
  try {
    void notifyUserOfNearbyEvents(req.user._id);

    const applicationIds = await resolveApplicationIds();
    if (!applicationIds.length) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Application not found");
    }

    const user = await User.findById(req.user._id).select("location eventCity eventState isPremium subscriptionId");
    let isPremium = Boolean(user?.isPremium);
    if (!isPremium) {
      const activeSub = await Subscription.findOne({
        userId: req.user._id,
        status: "active",
        currentPeriodEnd: { $gt: new Date() },
      }).lean();
      if (activeSub) {
        isPremium = true;
        await User.findByIdAndUpdate(req.user._id, {
          isPremium: true,
          subscriptionId: activeSub._id,
        });
      }
    }
    const userCoords = normalizeCoords(user?.location?.coordinates);

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 50;
    const skip = (page - 1) * limit;

    const query = {
      application: { $in: applicationIds },
      isActive: true,
      startsAt: { $gte: new Date() },
    };

    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: "i" } },
        { description: { $regex: req.query.search, $options: "i" } },
        { city: { $regex: req.query.search, $options: "i" } },
      ];
    }

    if (req.query.category && req.query.category !== "all") {
      query.category = req.query.category;
    }

    const dateFilter = req.query.dateFilter;
    const now = new Date();
    if (dateFilter === "today") {
      query.startsAt = { $gte: startOfDay(now), $lte: endOfDay(now) };
    } else if (dateFilter === "week") {
      const weekEnd = new Date(now);
      weekEnd.setDate(weekEnd.getDate() + 7);
      query.startsAt = { $gte: now, $lte: weekEnd };
    } else if (dateFilter === "month") {
      const monthEnd = new Date(now);
      monthEnd.setMonth(monthEnd.getMonth() + 1);
      query.startsAt = { $gte: now, $lte: monthEnd };
    }

    if (req.query.city) {
      query.city = { $regex: req.query.city, $options: "i" };
    }

    const myParticipationRows = await EventParticipation.find({
      user: req.user._id,
      status: { $in: ["interested", "going"] },
    }).lean();
    const myEventIds = myParticipationRows.map((p) => p.event);
    const myEventIdSet = new Set(myEventIds.map(String));

    const onlyMy = req.query.onlyMy === "true";
    if (!onlyMy && userCoords) {
      const radiusInRadians = EVENT_VISIBILITY_RADIUS_KM / 6371;
      const geoQuery = {
        coordinates: {
          $geoWithin: {
            $centerSphere: [userCoords, radiusInRadians],
          },
        },
      };
      if (myEventIds.length > 0) {
        query.$or = [geoQuery, { _id: { $in: myEventIds } }];
      } else {
        query.coordinates = geoQuery.coordinates;
      }
    } else if (!onlyMy && user?.eventCity) {
      const cityQuery = { city: { $regex: user.eventCity, $options: "i" } };
      if (myEventIds.length > 0) {
        query.$or = [cityQuery, { _id: { $in: myEventIds } }];
      } else {
        query.city = cityQuery.city;
      }
    }

    let events = await Event.find(query).sort({ startsAt: 1 }).lean();
    events = await attachCounts(events);

    if (!onlyMy && userCoords) {
      events = events.filter((event) => {
        if (myEventIdSet.has(String(event._id))) return true;
        const coords = eventCoords(event);
        if (!coords) return false;
        return isWithinEventRadius(userCoords, coords);
      });
    }

    const participations = await EventParticipation.find({
      user: req.user._id,
      event: { $in: events.map((e) => e._id) },
    }).lean();
    const participationMap = Object.fromEntries(
      participations.map((p) => [String(p.event), p])
    );

    let serialized = events.map((event) =>
      serializeEvent(event, userCoords, participationMap[String(event._id)])
    );

    const distanceFilter = req.query.distanceFilter;
    if (distanceFilter && distanceFilter !== "all" && userCoords) {
      const maxMiles = Number(distanceFilter);
      serialized = serialized.filter(
        (e) => e.distanceMiles != null && e.distanceMiles <= maxMiles
      );
    }

    if (req.query.onlyMy === "true") {
      serialized = serialized.filter(
        (e) => e.myStatus === "interested" || e.myStatus === "going"
      );
    }

    const total = serialized.length;
    let paginated = serialized.slice(skip, skip + limit);

    // If user has no active subscription (not premium), only return 3 events from API, hiding the rest
    const FREE_EVENT_LIMIT = 3;
    const isLimitedBySubscription = !isPremium && total > FREE_EVENT_LIMIT;
    if (!isPremium) {
      paginated = paginated.slice(0, FREE_EVENT_LIMIT);
    }

    return responseOnSuccess(res, HTTP_STATUS.OK, "Events fetched successfully", {
      events: paginated,
      isPremium,
      isLimitedBySubscription,
      totalAvailableEvents: total,
      locationLabel: userCoords ? `Within ${EVENT_VISIBILITY_RADIUS_KM} km` : "Near you",
      pagination: {
        total: !isPremium ? Math.min(total, FREE_EVENT_LIMIT) : total,
        page,
        limit,
        pages: !isPremium ? 1 : Math.ceil(total / limit) || 1,
      },
      categories: EVENT_CATEGORIES,
      visibilityRadiusKm: EVENT_VISIBILITY_RADIUS_KM,
    });
  } catch (err) {
    console.error("customer getEvents:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch events",
      { message: err.message }
    );
  }
};

const getEventById = async (req, res) => {
  try {
    const applicationIds = await resolveApplicationIds();
    const user = await User.findById(req.user._id).select("location");
    const userCoords = normalizeCoords(user?.location?.coordinates);

    const event = await Event.findOne({
      _id: req.params.id,
      application: { $in: applicationIds },
      isActive: true,
    }).lean();

    if (!event) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Event not found");
    }

    const [withCounts] = await attachCounts([event]);
    const participation = await EventParticipation.findOne({
      user: req.user._id,
      event: event._id,
    }).lean();

    return responseOnSuccess(res, HTTP_STATUS.OK, "Event fetched successfully", {
      event: serializeEvent(withCounts, userCoords, participation),
    });
  } catch (err) {
    console.error("getEventById:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch event",
      { message: err.message }
    );
  }
};

const setParticipation = async (req, res) => {
  try {
    const applicationIds = await resolveApplicationIds();
    const { status } = req.body;

    if (!["interested", "going", "not_interested"].includes(status)) {
      return responseOnFailure(res, HTTP_STATUS.BAD_REQUEST, "Invalid participation status");
    }

    const event = await Event.findOne({
      _id: req.params.id,
      application: { $in: applicationIds },
      isActive: true,
    });

    if (!event) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Event not found");
    }

    if (status === "not_interested") {
      await EventParticipation.deleteOne({ user: req.user._id, event: event._id });
    } else {
      await EventParticipation.findOneAndUpdate(
        { user: req.user._id, event: event._id },
        {
          status,
          application: event.application,
          user: req.user._id,
          event: event._id,
        },
        { upsert: true, new: true }
      );
    }

    const [withCounts] = await attachCounts([event.toObject()]);
    const participation =
      status === "not_interested"
        ? null
        : await EventParticipation.findOne({ user: req.user._id, event: event._id }).lean();

    return responseOnSuccess(res, HTTP_STATUS.OK, "Participation updated", {
      event: serializeEvent(withCounts, null, participation),
      status: status === "not_interested" ? null : status,
    });
  } catch (err) {
    console.error("setParticipation:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update participation",
      { message: err.message }
    );
  }
};

const getMyParticipation = async (req, res) => {
  try {
    const rows = await EventParticipation.find({
      user: req.user._id,
      status: { $in: ["interested", "going"] },
    }).select("event status");

    const map = {};
    rows.forEach((row) => {
      map[String(row.event)] = row.status;
    });

    return responseOnSuccess(res, HTTP_STATUS.OK, "Participation fetched", {
      participation: map,
    });
  } catch (err) {
    console.error("getMyParticipation:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch participation",
      { message: err.message }
    );
  }
};

function getConnectedUserIds(interaction) {
  const connectedIds = new Set();
  if (!interaction) return connectedIds;
  for (const id of interaction.crushes || []) connectedIds.add(String(id));
  for (const row of interaction.matches || []) connectedIds.add(String(row.user));
  return connectedIds;
}

const getEventAttendees = async (req, res) => {
  try {
    const applicationIds = await resolveApplicationIds();
    const event = await Event.findOne({
      _id: req.params.id,
      application: { $in: applicationIds },
      isActive: true,
    });

    if (!event) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Event not found");
    }

    const myParticipation = await EventParticipation.findOne({
      user: req.user._id,
      event: event._id,
      status: { $in: ["interested", "going"] },
    });

    if (!myParticipation) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Mark this event as Interested or Going to view matches"
      );
    }

    const statusFilter = req.query.status;
    const participationQuery = {
      event: event._id,
      user: { $ne: req.user._id },
      status: { $in: ["interested", "going"] },
    };
    if (statusFilter === "going" || statusFilter === "interested") {
      participationQuery.status = statusFilter;
    }

    const participations = await EventParticipation.find(participationQuery).lean();
    const userIds = participations.map((p) => p.user);

    const userPopulateFields =
      "fullName firstName lastName email profilePicture pictures dob age location gender maritalStatus religion eventPublicParticipation eventShowInMatch";

    const [users, currentUser, myDiscovery, attendeeDiscoverySettings, allOptions, myInteraction] =
      await Promise.all([
        User.find({
          _id: { $in: userIds },
          isDeleted: { $ne: true },
          eventShowInMatch: { $ne: false },
        })
          .select(userPopulateFields)
          .populate("maritalStatus")
          .populate("religion")
          .lean(),
        User.findById(req.user._id).lean(),
        DiscoverySetting.findOne({ userId: req.user._id })
          .populate(
            "interestedGender lookingFor openTo languages familyPlans loveStyle pets drinking smoking"
          )
          .lean(),
        DiscoverySetting.find({ userId: { $in: userIds } })
          .populate(
            "interestedGender lookingFor openTo languages familyPlans loveStyle pets drinking smoking"
          )
          .lean(),
        DiscoverySettingOption.find().lean(),
        Interaction.findOne({ user: req.user._id }).lean(),
      ]);

    const userCoords = normalizeCoords(currentUser?.location?.coordinates);
    const optionMap = buildOptionLabelMap(allOptions);
    const discoveryMap = Object.fromEntries(
      attendeeDiscoverySettings.map((ds) => [String(ds.userId), ds])
    );
    const connectedIds = getConnectedUserIds(myInteraction);

    const userMap = Object.fromEntries(users.map((u) => [String(u._id), u]));
    let attendees = participations
      .map((p) => {
        const user = userMap[String(p.user)];
        if (!user) return null;
        if (user.eventPublicParticipation === false) return null;

        const otherDiscovery = discoveryMap[String(p.user)] || null;

        const enriched = enrichUserWithCompatibility(
          currentUser,
          myDiscovery,
          user,
          otherDiscovery
        );

        const image =
          user.profilePicture?.url ||
          user.pictures?.[0]?.url ||
          "/images/default-avatar.png";

        let age = user.age || null;
        if (!age && user.dob) {
          const today = new Date();
          const birth = new Date(user.dob);
          age = today.getFullYear() - birth.getFullYear();
        }

        const distanceMiles =
          userCoords && user.location?.coordinates
            ? getDistanceMiles(userCoords, user.location.coordinates)
            : enriched.distance != null
            ? Math.round(enriched.distance * 0.621371 * 10) / 10
            : 0;

        let mutualInterests = calcMutualInterests(
          myDiscovery,
          otherDiscovery,
          optionMap
        );

        if (!mutualInterests.length && Array.isArray(enriched.interests)) {
          mutualInterests = enriched.interests.slice(0, 3);
        }

        const matchPercentage = enriched.matchPercentage;

        return {
          id: String(user._id),
          _id: user._id,
          eventId: String(event._id),
          firstName: user.firstName || user.fullName?.split(" ")[0] || "Member",
          fullName: user.fullName || user.firstName || "Member",
          age: age ?? 0,
          distanceMiles: distanceMiles ?? 0,
          distance: enriched.distance,
          location: enriched.location,
          image,
          status: p.status,
          mutualInterests,
          matchPercentage,
          matchScore: matchPercentage,
          recommended: matchPercentage >= 75,
          connected: connectedIds.has(String(user._id)),
        };
      })
      .filter(Boolean);

    if (statusFilter === "recommended") {
      attendees = attendees.filter((a) => a.recommended);
    }

    attendees.sort((a, b) => b.matchPercentage - a.matchPercentage);

    return responseOnSuccess(res, HTTP_STATUS.OK, "Attendees fetched successfully", {
      attendees,
    });
  } catch (err) {
    console.error("getEventAttendees:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch attendees",
      { message: err.message }
    );
  }
};

const getUserProfileEvents = async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const isSelf = String(req.user._id) === String(targetUserId);

    const targetUser = await User.findById(targetUserId).select(
      "eventPublicParticipation firstName"
    );
    if (!targetUser) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    if (!isSelf && targetUser.eventPublicParticipation === false) {
      return responseOnSuccess(res, HTTP_STATUS.OK, "Profile events hidden", {
        upcoming: [],
        past: [],
        hidden: true,
      });
    }

    const participations = await EventParticipation.find({
      user: targetUserId,
      status: { $in: ["interested", "going"] },
    }).lean();

    const eventIds = participations.map((p) => p.event);
    const events = await Event.find({
      _id: { $in: eventIds },
    }).lean();

    const statusMap = Object.fromEntries(
      participations.map((p) => [String(p.event), p.status])
    );
    const now = new Date();

    const viewer = await User.findById(req.user._id).select("location");
    const userCoords = normalizeCoords(viewer?.location?.coordinates);

    const serialized = events.map((event) => ({
      ...serializeEvent(event, userCoords, { status: statusMap[String(event._id)] }),
      participationStatus: statusMap[String(event._id)],
    }));

    const upcoming = serialized
      .filter((e) => new Date(e.startsAt) >= now)
      .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
    const past = serialized
      .filter((e) => new Date(e.startsAt) < now)
      .sort((a, b) => new Date(b.startsAt) - new Date(a.startsAt));

    return responseOnSuccess(res, HTTP_STATUS.OK, "Profile events fetched", {
      upcoming,
      past,
      hidden: false,
    });
  } catch (err) {
    console.error("getUserProfileEvents:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch profile events",
      { message: err.message }
    );
  }
};

const getEventPrivacy = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      "eventPublicParticipation eventShowInMatch"
    );
    return responseOnSuccess(res, HTTP_STATUS.OK, "Event privacy fetched", {
      publicParticipation: user.eventPublicParticipation !== false,
      showInEventMatch: user.eventShowInMatch !== false,
    });
  } catch (err) {
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch event privacy",
      { message: err.message }
    );
  }
};

const updateEventPrivacy = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    if (typeof req.body.publicParticipation === "boolean") {
      user.eventPublicParticipation = req.body.publicParticipation;
    }
    if (typeof req.body.showInEventMatch === "boolean") {
      user.eventShowInMatch = req.body.showInEventMatch;
    }

    await user.save();

    return responseOnSuccess(res, HTTP_STATUS.OK, "Event privacy updated", {
      publicParticipation: user.eventPublicParticipation !== false,
      showInEventMatch: user.eventShowInMatch !== false,
    });
  } catch (err) {
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update event privacy",
      { message: err.message }
    );
  }
};

module.exports = {
  getEvents,
  getEventById,
  setParticipation,
  getMyParticipation,
  getEventAttendees,
  getEventPrivacy,
  updateEventPrivacy,
  getUserProfileEvents,
};
