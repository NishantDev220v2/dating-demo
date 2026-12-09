const express = require("express");
const router = express.Router();
const {togglePushNotifications} = require("../../controllers/customer/settingsController"); 

/**
 * @route POST /api/v1/auth/register
 * @desc Register user with OTP Verification
 * @access Public
 */
router.patch("/push-notifications", togglePushNotifications);
router.patch("/toggle-push-notifications", togglePushNotifications);

module.exports = router;


