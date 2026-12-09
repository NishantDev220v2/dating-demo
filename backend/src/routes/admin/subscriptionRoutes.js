// src/routes/admin/subscriptionRoutes.js
const express = require("express");
const router = express.Router();
const {
  createSubscription,
  getSubscriptions,
  updateSubscription,
  deleteSubscription,
} = require("../../controllers/admin/subscriptionController");
const { protect } = require("../../middleware/authMiddleware");

router.post("/", protect, createSubscription); // Admin only
router.get("/", getSubscriptions); // Public (add protect if admin-only)
router.patch("/:id", protect, updateSubscription); // Admin only
router.delete("/:id", protect, deleteSubscription); // Admin only

module.exports = router;
