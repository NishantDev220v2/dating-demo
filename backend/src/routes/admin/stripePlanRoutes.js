// src/routes/admin/stripePlanRoutes.js
const express = require("express");
const router = express.Router();
const {
  createStripePlan,
  getStripePlans,
  updateStripePlan,
  deleteStripePlan,
} = require("../../controllers/admin/stripePlanController");
const { protect, authorizedTo } = require("../../middleware/authMiddleware");

router.post("/", protect, authorizedTo("Admin"), createStripePlan); // Admin only
router.get("/", getStripePlans); // Public for now (add protect, authorizedTo if admin-only)
router.patch("/:id", protect, authorizedTo("Admin"), updateStripePlan); // Admin only
router.delete("/:id", protect, authorizedTo("Admin"), deleteStripePlan); // Admin only

module.exports = router;
