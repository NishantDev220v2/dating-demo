// src/routes/applicationRoutes.js
const express = require("express");
const router = express.Router();
const {
  updateApplication,
  getApplication,
} = require("../../controllers/admin/applicationController");
const { protect, authorizedTo } = require("../../middleware/authMiddleware");
// const upload = require("../../utils/multerConfig");

const multer = require("multer");
const upload = multer();
/**
 * @route POST /api/v1/application/update
 * @desc update the application details
 * @access Private
 */


router.post("/update",  protect, authorizedTo("Admin"), upload.single("logo"), updateApplication);

/**
 * @route POST /api/v1/appication
 * @desc update the application details
 * @access Private
 */
router.get("/", protect, authorizedTo("Admin"), getApplication);

module.exports = router;
