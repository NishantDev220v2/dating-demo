const express = require("express");
const router = express.Router();

// Import controller functions for report handling
const {
  getReportReason,
  addReport,
} = require("../../controllers/customer/reportController");

// Report reasons retrieval route
/**
 * @route GET /reasons
 * @desc Retrieve list of available report reasons
 * @access Private
 */
router.get("/reasons", getReportReason);

// Report creation route
/**
 * @route POST /
 * @desc Create a new report for a user or content
 * @access Private
 */
router.post("/", addReport);

module.exports = router;