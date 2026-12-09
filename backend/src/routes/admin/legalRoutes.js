// src/routes/legalRoutes.js
const express = require("express");
const router = express.Router();
const {
  createLegal,
  getLegals,
  updateLegal,
  deleteLegal,
} = require("../../controllers/admin/legalController");
const { protect } = require("../../middleware/authMiddleware");

router.post("/", protect, createLegal); // Admin only
router.get("/", getLegals); // Public (add protect if admin-only)
router.patch("/:id", protect, updateLegal); // Admin only
router.delete("/:id", protect, deleteLegal); // Admin only

module.exports = router;
