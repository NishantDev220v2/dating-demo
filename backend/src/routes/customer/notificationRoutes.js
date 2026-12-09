const express = require("express");
const router = express.Router();

// Import controller functions for notification handling
const {
  create,
  getAll,
  getOne,
  markRead,
  markUnread,
  destroy,
} = require("../../controllers/customer/notificationController");

// Notification creation route
/**
 * @route POST /
 * @desc Create a new notification for the authenticated user
 * @access Private
 */
router.post("/", create);

// All notifications retrieval route
/**
 * @route GET /
 * @desc Retrieve all notifications for the authenticated user
 * @access Private
 */
router.get("/", getAll);

// Single notification retrieval route
/**
 * @route GET /:id
 * @desc Retrieve a specific notification by ID for the authenticated user
 * @access Private
 */
router.get("/:id", getOne);

// Mark notifications as read route
/**
 * @route PATCH /read
 * @desc Mark one or more notifications as read for the authenticated user
 * @access Private
 */
router.patch("/read", markRead);

// Mark notifications as unread route
/**
 * @route PATCH /unread
 * @desc Mark one or more notifications as unread for the authenticated user
 * @access Private
 */
router.patch("/unread", markUnread);

// Notification deletion route
/**
 * @route DELETE /
 * @desc Delete one or more notifications for the authenticated user
 * @access Private
 */
router.delete("/", destroy);

module.exports = router;