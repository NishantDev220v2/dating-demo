// src/routes/admin/supportQueryRoutes.js
const express = require("express");
const router = express.Router();
const {
  getAllSupportQueries,
  getSupportQueryById,
  updateSupportQueryStatus,
  deleteSupportQuery,
  replySupportQuery,
  getSupportQueryCount,
} = require("../../controllers/admin/supportQueryController");
const { protect, authorizedTo } = require("../../middleware/authMiddleware");

router.get("/", protect, authorizedTo("Admin"), getAllSupportQueries);
router.get("/stats/count", protect, authorizedTo("Admin"), getSupportQueryCount);
router.get("/:id", protect, authorizedTo("Admin"), getSupportQueryById);
router.patch("/:id/status", protect, authorizedTo("Admin"), updateSupportQueryStatus);
router.post("/:id/reply", protect, authorizedTo("Admin"), replySupportQuery);
router.delete("/:id", protect, authorizedTo("Admin"), deleteSupportQuery);

module.exports = router;
