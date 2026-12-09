// src/routes/authRoutes.js
const express = require("express");
const {
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
} = require("../../controllers/admin/authController");
const { protect } = require("../../middleware/authMiddleware");

const router = express.Router();

/**
 * @route POST /api/v1/auth/login
 * @desc Login user and get tokens
 * @access Public
 */
router.post("/login", login);

/**
 * @route POST /api/v1/auth/refresh-token
 * @desc Refresh access token
 * @access Public (with refresh token)
 */
router.post("/refresh-token", refreshToken);

/**
 * @route POST /api/v1/auth/logout
 * @desc Logout user and invalidate refresh token
 * @access Private
 */
router.post("/logout", protect, logout);

/**
 * @route POST /api/v1/auth/forgot-password
 * @desc Request password reset link
 * @access Public
 */
router.post("/forgot-password", forgotPassword);

/**
 * @route POST /api/v1/auth/reset-password
 * @desc Reset password with token
 * @access Public
 */
router.post("/reset-password", resetPassword);

module.exports = router;
