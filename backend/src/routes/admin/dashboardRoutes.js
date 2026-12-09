// src/routes/admin/dashboardRoutes.js
const express = require("express");
const router = express.Router();
const {
  getDashboardStats,
} = require("../../controllers/admin/dashboardController");
const { protect } = require("../../middleware/authMiddleware");

router.get("/stats", protect, getDashboardStats);

module.exports = router;
