const express = require("express");
const router = express.Router();
const {
  getEvents,
  getEventById,
  setParticipation,
  getMyParticipation,
  getEventAttendees,
  getEventPrivacy,
  updateEventPrivacy,
  getUserProfileEvents,
} = require("../../controllers/customer/eventController");

router.get("/", getEvents);
router.get("/participation/me", getMyParticipation);
router.get("/privacy/settings", getEventPrivacy);
router.patch("/privacy/settings", updateEventPrivacy);
router.get("/users/:userId/profile", getUserProfileEvents);
router.get("/:id", getEventById);
router.patch("/:id/participation", setParticipation);
router.get("/:id/attendees", getEventAttendees);

module.exports = router;
