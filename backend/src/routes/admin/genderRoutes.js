// src/routes/genderRoutes.js
const express = require("express");
const router = express.Router();
const {
  createGender,
  getGenders,
  updateGender,
  deleteGender,
} = require("../../controllers/admin/genderController");
const { protect, authorizedTo } = require("../../middleware/authMiddleware");

router.post("/", protect, createGender); // Admin only
router.get("/", protect, getGenders); // Public (remove protect if needed)
router.patch("/:id", protect, updateGender); // Admin only
router.delete("/:id", protect, deleteGender); // Admin only

module.exports = router;
