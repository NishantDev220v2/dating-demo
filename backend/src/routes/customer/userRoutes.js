const express = require("express");
const router = express.Router();

// Import controller function for user profile handling
const {
    getUserProfile,
    updateDeviceToken,
} = require("../../controllers/customer/userController");

/**
 * @route PUT /api/v1/user/device-token
 * @route POST /api/v1/user/device-token
 * @desc Register or refresh device push token (FCM/APNs)
 * @access Private
 */
router.put("/device-token", updateDeviceToken);
router.post("/device-token", updateDeviceToken);

// User profile retrieval route
/**
 * @route GET /:id
 * @desc Retrieve a specific user's profile by ID
 * @access Private
 */
router.get("/:id", getUserProfile);

module.exports = router;