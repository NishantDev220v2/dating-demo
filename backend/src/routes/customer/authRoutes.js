const express = require("express");
const router = express.Router();

const {
  register,
  verifyRegisterOTP,
  login,
  verifyLoginOTP,
  logout,
  refreshToken,
  googleAuth,
  phoneAuth,
  appleAuth,
  validateSendGrid,
  getFirebaseToken,
} = require("../../controllers/customer/authController");
const { isAuthenticated } = require("../../middleware/authMiddleware");

// Authentication routes for user registration
/**
 * @route POST /api/v1/auth/register
 * @desc Register user with OTP Verification
 * @access Public
 */
router.post("/register", register);

/**
 * @route POST /api/v1/auth/verify-register
 * @desc Verify OTP for user registration
 * @access Public
 */
router.post("/verify-register", verifyRegisterOTP);

// Authentication routes for user login
/**
 * @route POST /api/v1/auth/login
 * @desc Login user with OTP Verification
 * @access Public
 */
router.post("/login", login);

/**
 * @route POST /api/v1/auth/verify-login
 * @desc Verify OTP for user login
 * @access Public
 */
router.post("/verify-login", verifyLoginOTP);

// Alternative authentication methods
/**
 * @route POST /api/v1/auth/google
 * @desc Authenticate user with Google OAuth
 * @access Public
 */
router.post("/google", googleAuth);
router.post("/social/google", googleAuth);

/**
 * @route POST /api/v1/auth/phone
 * @desc Authenticate user with phone number
 * @access Public
 */
router.post("/phone", phoneAuth);
router.post("/social/phone", phoneAuth);

/**
 * @route POST /api/v1/auth/apple
 * @desc Authenticate user with Apple OAuth
 * @access Public
 */
router.post("/apple", appleAuth);
router.post("/social/apple", appleAuth);

// Token management routes
/**
 * @route POST /api/v1/auth/refresh-token
 * @desc Refresh access token using refresh token
 * @access Public (with refresh token)
 */
router.post("/refresh-token", refreshToken);

/**
 * @route POST /api/v1/auth/validate-sendgrid
 * @desc Validate the configured SendGrid API key
 * @access Public
 */
router.post("/validate-sendgrid", validateSendGrid);

/**
 * @route GET /api/v1/auth/firebase-token
 * @desc Mint Firebase custom auth token for RTDB authentication
 * @access Private
 */
router.get("/firebase-token", isAuthenticated, getFirebaseToken);

/**
 * @route POST /api/v1/auth/logout
 * @desc Logout user and invalidate refresh token
 * @access Private
 */
router.post("/logout", isAuthenticated, logout);

module.exports = router;