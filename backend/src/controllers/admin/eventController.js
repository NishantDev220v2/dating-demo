const Event = require("../../models/Event");
const EventParticipation = require("../../models/EventParticipation");
const Interaction = require("../../models/Interaction");
const { EVENT_CATEGORIES } = require("../../models/Event");
const { generateUploadSignature } = require("../../helpers/fileUploadHelper");
const {
  notifyNearbyUsersOfNewEvent,
  notifyInterestedUsersEventUpdated,
} = require("../../services/eventNotificationService");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

const getAdminApplicationId = (req) => {
  const userRole = req.user.role?.name || req.user.role;
  if (userRole !== "Admin") return { error: "Only admins can manage events" };
  const applicationId = req.user.application;
  if (!applicationId) return { error: "No application linked to this admin" };
  return { applicationId };
};

const attachParticipationCounts = async (events) => {
  const ids = events.map((e) => e._id);
  if (!ids.length) return events.map((e) => ({ ...e, interestedCount: 0, goingCount: 0 }));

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
};

const createEvent = async (req, res) => {
  try {
    const { applicationId, error } = getAdminApplicationId(req);
    if (error) {
      return responseOnFailure(res, HTTP_STATUS.FORBIDDEN, error);
    }

    const {
      name,
      description,
      category,
      startsAt,
      location,
      city,
      state,
      coverImage,
      eventLink,
      isActive,
      latitude,
      longitude,
    } = req.body;

    if (!name || !description || !category || !startsAt || !location || !city || !state) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Name, description, category, date, location, city, and state are required"
      );
    }

    if (!EVENT_CATEGORIES.includes(category)) {
      return responseOnFailure(res, HTTP_STATUS.BAD_REQUEST, "Invalid event category");
    }

    const eventStartsAt = new Date(startsAt);
    if (Number.isNaN(eventStartsAt.getTime())) {
      return responseOnFailure(res, HTTP_STATUS.BAD_REQUEST, "Invalid event date");
    }
    if (eventStartsAt < new Date()) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Event date must be in the future"
      );
    }

    const payload = {
      name,
      description,
      category,
      startsAt: eventStartsAt,
      location,
      city,
      state,
      coverImage: coverImage || "",
      eventLink: typeof eventLink === "string" ? eventLink.trim() : "",
      application: applicationId,
      isActive: isActive !== false,
    };

    if (latitude != null && longitude != null) {
      payload.coordinates = {
        type: "Point",
        coordinates: [Number(longitude), Number(latitude)],
      };
    }

    const event = await Event.create(payload);
    const [withCounts] = await attachParticipationCounts([event]);

    if (event.isActive) {
      void notifyNearbyUsersOfNewEvent(event);
    }

    return responseOnSuccess(res, HTTP_STATUS.CREATED, "Event created successfully", {
      event: withCounts,
    });
  } catch (err) {
    console.error("createEvent:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to create event",
      { message: err.message }
    );
  }
};

const getEvents = async (req, res) => {
  try {
    const { applicationId, error } = getAdminApplicationId(req);
    if (error) {
      return responseOnFailure(res, HTTP_STATUS.FORBIDDEN, error);
    }

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const query = { application: applicationId };

    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: "i" } },
        { city: { $regex: req.query.search, $options: "i" } },
        { category: { $regex: req.query.search, $options: "i" } },
      ];
    }

    if (req.query.status === "active") query.isActive = true;
    if (req.query.status === "inactive") query.isActive = false;

    const [events, total] = await Promise.all([
      Event.find(query).sort({ startsAt: 1 }).skip(skip).limit(limit),
      Event.countDocuments(query),
    ]);

    const eventsWithCounts = await attachParticipationCounts(events);

    return responseOnSuccess(res, HTTP_STATUS.OK, "Events fetched successfully", {
      events: eventsWithCounts,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit) || 1,
      },
      categories: EVENT_CATEGORIES,
    });
  } catch (err) {
    console.error("getEvents:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch events",
      { message: err.message }
    );
  }
};

const updateEvent = async (req, res) => {
  try {
    const { applicationId, error } = getAdminApplicationId(req);
    if (error) {
      return responseOnFailure(res, HTTP_STATUS.FORBIDDEN, error);
    }

    const event = await Event.findOne({ _id: req.params.id, application: applicationId });
    if (!event) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Event not found");
    }

    const fields = [
      "name",
      "description",
      "category",
      "location",
      "city",
      "state",
      "coverImage",
      "eventLink",
      "isActive",
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) event[field] = req.body[field];
    });

    if (typeof req.body.eventLink === "string") {
      event.eventLink = req.body.eventLink.trim();
    }

    if (req.body.startsAt) event.startsAt = new Date(req.body.startsAt);
    if (req.body.category && !EVENT_CATEGORIES.includes(req.body.category)) {
      return responseOnFailure(res, HTTP_STATUS.BAD_REQUEST, "Invalid event category");
    }

    if (req.body.latitude != null && req.body.longitude != null) {
      event.coordinates = {
        type: "Point",
        coordinates: [Number(req.body.longitude), Number(req.body.latitude)],
      };
    }

    await event.save();
    const [withCounts] = await attachParticipationCounts([event]);

    void notifyInterestedUsersEventUpdated(event);

    return responseOnSuccess(res, HTTP_STATUS.OK, "Event updated successfully", {
      event: withCounts,
    });
  } catch (err) {
    console.error("updateEvent:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update event",
      { message: err.message }
    );
  }
};

const getEventCoverUploadSignature = async (req, res) => {
  try {
    const { applicationId, error } = getAdminApplicationId(req);
    if (error) {
      return responseOnFailure(res, HTTP_STATUS.FORBIDDEN, error);
    }

    const folder = `events/${applicationId}/covers`;
    const signature = generateUploadSignature(folder);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Upload signature generated",
      signature
    );
  } catch (err) {
    console.error("getEventCoverUploadSignature:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to prepare image upload",
      { message: err.message }
    );
  }
};

const getEventStats = async (req, res) => {
  try {
    const { applicationId, error } = getAdminApplicationId(req);
    if (error) {
      return responseOnFailure(res, HTTP_STATUS.FORBIDDEN, error);
    }

    const now = new Date();
    const [totalEvents, activeEvents, upcomingEvents, participationStats, matchCount] =
      await Promise.all([
        Event.countDocuments({ application: applicationId }),
        Event.countDocuments({ application: applicationId, isActive: true }),
        Event.countDocuments({
          application: applicationId,
          isActive: true,
          startsAt: { $gte: now },
        }),
        EventParticipation.aggregate([
          {
            $lookup: {
              from: "events",
              localField: "event",
              foreignField: "_id",
              as: "eventDoc",
            },
          },
          { $unwind: "$eventDoc" },
          { $match: { "eventDoc.application": applicationId } },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        Interaction.aggregate([
          { $unwind: "$matches" },
          { $count: "count" },
        ]),
      ]);

    const interestedCount =
      participationStats.find((r) => r._id === "interested")?.count ?? 0;
    const goingCount = participationStats.find((r) => r._id === "going")?.count ?? 0;

    return responseOnSuccess(res, HTTP_STATUS.OK, "Event stats fetched", {
      totalEvents,
      activeEvents,
      upcomingEvents,
      interestedCount,
      goingCount,
      totalParticipation: interestedCount + goingCount,
      platformMatches: matchCount[0]?.count ?? 0,
    });
  } catch (err) {
    console.error("getEventStats:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch event stats",
      { message: err.message }
    );
  }
};

const deleteEvent = async (req, res) => {
  try {
    const { applicationId, error } = getAdminApplicationId(req);
    if (error) {
      return responseOnFailure(res, HTTP_STATUS.FORBIDDEN, error);
    }

    const event = await Event.findOneAndDelete({
      _id: req.params.id,
      application: applicationId,
    });

    if (!event) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Event not found");
    }

    await EventParticipation.deleteMany({ event: event._id });

    return responseOnSuccess(res, HTTP_STATUS.OK, "Event deleted successfully", {
      event,
    });
  } catch (err) {
    console.error("deleteEvent:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to delete event",
      { message: err.message }
    );
  }
};

module.exports = {
  createEvent,
  getEvents,
  updateEvent,
  deleteEvent,
  getEventCoverUploadSignature,
  getEventStats,
};
