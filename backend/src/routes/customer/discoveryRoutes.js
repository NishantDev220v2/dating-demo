const express = require("express");
const router = express.Router();

// Import controller functions for discovery-related operations
const {
  getDiscoverySettingOptions,
  getDiscoverySettings,
  saveDiscoverySettings,
  searchUsers,
  viewUserProfile,
} = require("../../controllers/customer/discoveryController");

// Discovery setting options retrieval route
/**
 * @route GET  /api/v1/discovery/settings/option
 * @desc Retrieve available options for discovery settings
 * @access Private
 */
router.get("/settings/option", getDiscoverySettingOptions);

// Discovery settings management routes
/**
 * @route POST  /api/v1/discovery/settings
 * @desc Save discovery settings for the authenticated user
 * @access Private
 */
router.post("/settings", saveDiscoverySettings);

/**
 * @route GET  /api/v1/discovery/settings
 * @desc Retrieve discovery settings for the authenticated user
 * @access Private
 */
router.get("/settings", getDiscoverySettings);

// User discovery routes
/**
 * @route GET  /api/v1/discovery/search-users
 * @desc Search for users based on discovery settings
 * @access Private
 */
router.get("/search-users", searchUsers);

/**
 * @route GET  /api/v1/discovery/user/:id
 * @desc View a specific user's profile by ID
 * @access Private
 */
router.get("/user/:id", viewUserProfile);

module.exports = router;
