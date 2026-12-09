// src/middleware/authMiddleware.js
const jwt = require("jsonwebtoken");
const { responseOnFailure, HTTP_STATUS } = require("../helpers/responseHelper");
const User = require("../models/User");
const Application = require("../models/Application");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token;

    if (authHeader && authHeader.startsWith("Bearer")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Not authorized to access this route"
      );
    }

    // Check if the token is blacklisted (using session storage)
    if (
      req.session.blockedTokens &&
      req.session.blockedTokens.includes(token)
    ) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Your session has been logged out"
      );
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).populate("role");

      if (!user) {
        return responseOnFailure(
          res,
          HTTP_STATUS.UNAUTHORIZED,
          "User not found"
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
          "Your account is inactive"
        );
      }

      const application = await Application.findOne({ user_id: user._id });

      req.user = {
        ...user.toObject(),
        application: application ? application._id : null,
      };
      next();
    } catch (error) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Token is invalid or expired"
      );
    }
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Authentication error",
      { message: error.message }
    );
  }
};

const authorizedTo = (...roles) => {
  return (req, res, next) => {
    const roleName = req.user?.role?.name;
    if (!roleName || !roles.includes(roleName)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "You do not have permission to perform this action"
      );
    }
    next();
  };
};

const isAuthenticated = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token;

    if (authHeader && authHeader.startsWith("Bearer")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Not authorized to access this route"
      );
    }

    // Check if the token is blacklisted (using session storage)
    if (
      req.session.blockedTokens &&
      req.session.blockedTokens.includes(token)
    ) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Your session has been logged out"
      );
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).populate("role");

      if (!user) {
        return responseOnFailure(
          res,
          HTTP_STATUS.UNAUTHORIZED,
          "User not found"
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
          "Your account is inactive"
        );
      }

      req.user = user.toObject();
      next();
    } catch (error) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        "Token is invalid or expired"
      );
    }
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Authentication error",
      { message: error.message }
    );
  }
};

module.exports = {
  protect,
  authorizedTo,
  isAuthenticated,
};
