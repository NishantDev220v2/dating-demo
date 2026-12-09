// src/routes/admin/reportRoutes.js
const express = require("express");
const router = express.Router();
const {
  getAllReports,
  getReportById,
  deactivateUserFromReport,
} = require("../../controllers/admin/reportController");
const { protect, authorizedTo } = require("../../middleware/authMiddleware");

router.get("/", protect, authorizedTo("Admin"), getAllReports);
router.get("/:id", protect, authorizedTo("Admin"), getReportById);
router.patch(
  "/:id/deactivate-user",
  protect,
  authorizedTo("Admin"),
  deactivateUserFromReport
); // Deactivate user

module.exports = router;
