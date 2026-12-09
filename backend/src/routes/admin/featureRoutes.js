// src/routes/admin/featureRoutes.js
const express = require("express");
const router = express.Router();
const {
  createFeature,
  getAllFeatures,
  getFeatureById,
  updateFeature,
  deleteFeature,
} = require("../../controllers/admin/featureController");
const { protect } = require("../../middleware/authMiddleware"); // Assuming you have this

router.post("/", protect, createFeature); // Create feature
router.get("/", protect, getAllFeatures); // Get all features
router.get("/:id", protect, getFeatureById); // Get feature by ID
router.put("/:id", protect, updateFeature); // Update feature
router.delete("/:id", protect, deleteFeature); // Delete feature

module.exports = router;
