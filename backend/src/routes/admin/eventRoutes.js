const express = require("express");
const router = express.Router();
const {
  createEvent,
  getEvents,
  updateEvent,
  deleteEvent,
  getEventCoverUploadSignature,
  getEventStats,
} = require("../../controllers/admin/eventController");
const { protect } = require("../../middleware/authMiddleware");

router.post("/cloudinary-sign", protect, getEventCoverUploadSignature);
router.get("/stats", protect, getEventStats);
router.post("/", protect, createEvent);
router.get("/", protect, getEvents);
router.patch("/:id", protect, updateEvent);
router.delete("/:id", protect, deleteEvent);

module.exports = router;
