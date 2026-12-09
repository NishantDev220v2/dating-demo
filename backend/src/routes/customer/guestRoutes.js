const express = require("express");
const router = express.Router();

// Import controller functions
const getApplicationInfo = require("../../controllers/customer/applicationController");
const getGenders = require("../../controllers/customer/genderController");
const getMaritalStatuses = require("../../controllers/customer/maritalStatusController");
const getReligions = require("../../controllers/customer/religionController");
const getLegals = require("../../controllers/customer/legalController");

// Application information route
/**
 * @route GET /application-info
 * @desc Retrieve general application information
 * @access Public
 */
router.get("/application-info", getApplicationInfo);

// Gender options route
/**
 * @route GET /genders
 * @desc Retrieve list of available genders
 * @access Public
 */
router.get("/genders", getGenders);

// Marital status options route
/**
 * @route GET /marital-statuses
 * @desc Retrieve list of available marital statuses
 * @access Public
 */
router.get("/marital-statuses", getMaritalStatuses);

// Religion options route
/**
 * @route GET /religions
 * @desc Retrieve list of available religions
 * @access Public
 */
router.get("/religions", getReligions);

// Legal documents routes
/**
 * @route GET /legals
 * @desc Retrieve list of all legal documents
 * @access Public
 */
router.get("/legals", getLegals);

/**
 * @route GET /legals/:id
 * @desc Retrieve a specific legal document by ID
 * @access Public
 */
router.get("/legals/:id", getLegals);

module.exports = router;