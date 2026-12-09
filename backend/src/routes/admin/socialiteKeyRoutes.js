// src/routes/admin/socialiteKeyRoutes.js
const express = require("express");
const router = express.Router();
const {
  createSocialiteKey,
  getAllSocialiteKeys,
  getSocialiteKeyById,
  updateSocialiteKey,
  deleteSocialiteKey,
} = require("../../controllers/admin/socialiteKeyController");
const { protect, authorizedTo } = require("../../middleware/authMiddleware");

router.post("/", protect, authorizedTo("Admin"), createSocialiteKey); // Create socialite key
router.get("/", protect, authorizedTo("Admin"), getAllSocialiteKeys); // Get all socialite keys
router.get("/:id", protect, authorizedTo("Admin"), getSocialiteKeyById); // Get socialite key by ID
router.put("/:id", protect, authorizedTo("Admin"), updateSocialiteKey); // Update socialite key
router.delete("/:id", protect, authorizedTo("Admin"), deleteSocialiteKey); // Delete socialite key

module.exports = router;
