// src/controllers/authController.js
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../../models/User");
const Application = require("../../models/Application");
const crypto = require("crypto");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");
const { sendPasswordResetEmail } = require("../../utils/emailService");
const {
  generateAccessToken,
  generateRefreshToken,
} = require("../../utils/tokenUtils");

/**
 * User login - authenticate and issue tokens
 * @route POST /api/v1/auth/login
 */
// Only the login function from authController.js with fix
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate request
    if (!email || !password) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Please provide email and password"
      );
    }

    // Find user by email - with error handling for populate
    let user;
    try {
      user = await User.findOne({ email }).populate("role");
    } catch (err) {
      console.error("Error when populating role:", err);
      // Try without populate if error occurs
      user = await User.findOne({ email });
    }

    // Check if user exists and password is correct
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Invalid email or password"
      );
    }

    const roleName =
      user.role && typeof user.role === "object" && user.role.name
        ? user.role.name
        : null;

    if (roleName !== "Admin") {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Access denied. Admin account required."
      );
    }

    // Check if email is verified
    if (!user.emailVerified) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Please verify your email before logging in"
      );
    }

    // Check if user is delete
    if (user.isDeleted) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Your account is deleted. Please contact an administrator."
      );
    }


    if (!user.isActive) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Your account is inactive. Please contact an administrator."
      );
    }

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Save refresh token to user in database

    user.refreshToken = refreshToken;
    await user.save();

    // Set refresh token as HTTP-only cookie
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    };
    res.cookie("refreshToken", refreshToken, cookieOptions);

    // Prepare user data to return (exclude sensitive information)
    const application = await Application.findOne({ user_id: user._id });

    const userData = {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      application: application ? application._id : null,
      permissions: user.permissions ?? null,  // null = full access, array = restricted tabs
    };

    return responseOnSuccess(res, HTTP_STATUS.OK, "Login successful", {
      user: userData,
      accessToken,
      tokenType: "Bearer",
      expiresIn: process.env.JWT_EXPIRE || "7d",
    });
  } catch (error) {
    console.error("Login error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Login failed",
      { message: error.message }
    );
  }
};

/**
 * Refresh access token using refresh token
 * @route POST /api/v1/auth/refresh-token
 */
const refreshToken = async (req, res) => {
  try {
    // Get access token from Authorization header or request body
    const authHeader = req.headers.authorization;
    const tokenFromBody = req.body.accessToken;
    let accessToken;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      accessToken = authHeader.split(" ")[1];
    } else if (tokenFromBody) {
      accessToken = tokenFromBody;
    }

    if (!accessToken) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Access token is required"
      );
    }

    // Decode access token (allow expired tokens)
    let decoded;
    try {
      decoded = jwt.verify(accessToken, process.env.JWT_SECRET, {
        ignoreExpiration: true,
      });
      console.log("Decoded access token payload:", decoded);
    } catch (error) {
      console.error("Access token verification failed:", error.message);
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        `Invalid access token: ${error.message}`
      );
    }

    // Find user by ID
    const user = await User.findById(decoded.id).populate("role");
    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.UNAUTHORIZED, "User not found");
    }

    // Check if refresh token exists and is valid
    if (!user.refreshToken) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "No refresh token found for this user - please log in again"
      );
    }

    try {
      jwt.verify(user.refreshToken, process.env.JWT_REFRESH_SECRET);
      console.log("Stored refresh token is valid:", user.refreshToken);
    } catch (error) {
      console.error("Stored refresh token verification failed:", error.message);
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Stored refresh token is invalid or expired - please log in again"
      );
    }
    // Check if user is delete
    if (user.isDeleted) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Your account is deleted. Please contact an administrator."
      );
    }
    // Check user status
    if (!user.isActive) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Your account is inactive"
      );
    }
    if (!user.emailVerified) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Email not verified"
      );
    }

    // Generate new tokens
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    // Update refresh token in database
    user.refreshToken = newRefreshToken;
    await user.save();
    console.log("Refresh - New refresh token saved:", newRefreshToken);

    // Return only the new access token
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Token refreshed successfully",
      {
        accessToken: newAccessToken,
        tokenType: "Bearer",
        expiresIn: process.env.JWT_EXPIRE || "15m",
      }
    );
  } catch (error) {
    console.error("Unexpected error in refreshToken:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Token refresh failed",
      { message: error.message }
    );
  }
};

/**
 * User logout - invalidate refresh token
 * @route POST /api/v1/auth/logout
 */
const logout = async (req, res) => {
  try {
    // Get access token from Authorization header
    const authHeader = req.headers.authorization;
    let accessToken;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      accessToken = authHeader.split(" ")[1];
    }

    if (!accessToken) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Access token is required"
      );
    }

    // Decode access token (allow expired tokens)
    let decoded;
    try {
      decoded = jwt.verify(accessToken, process.env.JWT_SECRET, {
        ignoreExpiration: true,
      });
    } catch (error) {
      console.error("Access token verification failed:", error.message);
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        `Invalid access token: ${error.message}`
      );
    }

    // Block the token by adding it to the session's blocked tokens array
    if (!req.session.blockedTokens) {
      req.session.blockedTokens = []; // Initialize blockedTokens if it doesn't exist
    }
    req.session.blockedTokens.push(accessToken);

    // Find user by ID and clear refresh token
    const user = await User.findByIdAndUpdate(
      decoded.id,
      { refreshToken: null },
      { new: true }
    );

    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    // Clear refresh token cookie (optional, since you're not using it in frontend)
    res.clearCookie("refreshToken");

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Logged out successfully",
      null
    );
  } catch (error) {
    console.error("Logout error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Logout failed",
      { message: error.message }
    );
  }
};

/**
 * Forgot Password - Send reset link
 * @route POST /api/v1/auth/forgot-password
 * @desc Send password reset email
 * @access Public
 */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // Validate request
    if (!email) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Please provide your email address"
      );
    }

    // Find user by email
    const user = await User.findOne({ email });

    // Check if user exists (don't reveal if email doesn't exist for security)
    if (!user) {
      return responseOnSuccess(
        res,
        HTTP_STATUS.OK,
        "If an account exists with this email, a reset link has been sent."
      );
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetExpires = Date.now() + 60 * 60 * 1000; // 1 hour

    // Update user with reset token and expiration
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = resetExpires;
    await user.save();

    // Send reset email
    await sendPasswordResetEmail(user, resetToken);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "If an account exists with this email, a reset link has been sent."
    );
  } catch (error) {
    console.error("Forgot password error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to process password reset request",
      { message: error.message }
    );
  }
};

/**
 * Reset Password - Update password with token
 * @route POST /api/v1/auth/reset-password
 * @desc Reset password using token
 * @access Public
 */
const resetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body;

    // Validate request
    if (!token || !password || !confirmPassword) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Please provide token, password, and confirmPassword"
      );
    }

    // Additional validation
    if (password.length < 6) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Password must be at least 6 characters long"
      );
    }

    if (password !== confirmPassword) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Passwords do not match"
      );
    }

    // Find user by reset token
    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Invalid or expired reset token"
      );
    }

    // Update password and clear reset token
    user.password = password; // Will be hashed by pre-save middleware
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Password reset successful. You can now log in with your new password."
    );
  } catch (error) {
    console.error("Reset password error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to reset password",
      { message: error.message }
    );
  }
};
module.exports = {
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
};
