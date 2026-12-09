const Joi = require("joi");
const User = require("../models/User");
const mongoose = require("mongoose");
const {
  phoneLookupVariants,
} = require("../utils/authIdentifier");

// Custom validator for email or phone
const identifierValidator = Joi.string()
  .required()
  .custom((value, helpers) => {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phonePattern = /^[0-9]{7,15}$/; // Adjust if needed

    if (!emailPattern.test(value) && !phonePattern.test(value)) {
      return helpers.error("any.invalid");
    }

    return value;
  }, "Identifier (Email or Phone) Validation")
  .messages({
    "any.invalid": "Identifier must be a valid email or phone number",
    "string.empty": "Identifier is required",
    "any.required": "Identifier is required",
  });

const registerSchema = Joi.object({
  email: Joi.string().email().messages({
    "string.email": "Email must be a valid email",
  }),
  phoneNumber: Joi.string().min(3).max(30).messages({
    "string.min": "Phone number must be at least 3 characters",
    "string.max": "Phone number must not exceed 30 characters",
  }),
})
  .or("email", "phoneNumber") // At least one is required
  .messages({
    "object.missing": "At least one of email or phone number is required",
  });

const verifyRegisterSchema = Joi.object({
  identifier: identifierValidator,
  otp: Joi.string().length(6).pattern(/^\d+$/).required().messages({
    "string.empty": "OTP is required",
    "string.length": "OTP must be 6 digits",
    "string.pattern.base": "OTP must be numeric",
  }),
  deviceToken: Joi.string().allow("", null).optional()
});

const loginSchema = Joi.object({
  email: Joi.string().email().messages({
    "string.email": "Email must be a valid email",
  }),
  phoneNumber: Joi.string().min(3).max(30).messages({
    "string.min": "Phone number must be at least 3 characters",
    "string.max": "Phone number must not exceed 30 characters",
  }),
})
  .or("email", "phoneNumber") // At least one is required
  .messages({
    "object.missing": "At least one of email or phone number is required",
  });

const validateRegister = async (data, userId) => {
  const errors = [];

  try {
    await registerSchema.validateAsync(data, { abortEarly: false });
  } catch (error) {
    if (error.isJoi) {
      const validationErrors = error.details.map((err) => ({
        [err.context.key]: err.message.replace(/"/g, ""),
      }));
      errors.push(...validationErrors);
    } else {
      console.error("Unexpected validation error:", error);
      return { success: false, message: "Unexpected error occurred" };
    }
  }

  // Check for uniqueness in DB
  if (data.email) {
    const email = String(data.email).trim().toLowerCase();
    const emailExists = await User.findOne({
      email,
      _id: { $ne: userId },
    });
    if (emailExists) {
      errors.push({ email: "Email is already registered" });
    }
  }

  if (data.phoneNumber) {
    const variants = phoneLookupVariants(data.phoneNumber);
    const phoneExists = await User.findOne({
      phoneNumber: { $in: variants },
      _id: { $ne: userId },
    });
    if (phoneExists) {
      errors.push({ phoneNumber: "Phone number is already registered" });
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true };
};

const validateVerifyRegister = async (data) => {
  const errors = [];

  try {
    await verifyRegisterSchema.validateAsync(data, { abortEarly: false });
  } catch (error) {
    if (error.isJoi) {
      const validationErrors = error.details.map((err) => ({
        [err.context.key]: err.message.replace(/"/g, ""),
      }));
      errors.push(...validationErrors);
    } else {
      console.error("Unexpected validation error:", error);
      return { success: false, message: "Unexpected error occurred" };
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true };
};

const validateLogin = async (data, userId) => {
  const errors = [];

  try {
    await loginSchema.validateAsync(data, { abortEarly: false });
  } catch (error) {
    if (error.isJoi) {
      const validationErrors = error.details.map((err) => ({
        [err.context.key]: err.message.replace(/"/g, ""),
      }));
      errors.push(...validationErrors);
    } else {
      console.error("Unexpected validation error:", error);
      return { success: false, message: "Unexpected error occurred" };
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true };
};

module.exports = {
  validateRegister,
  validateVerifyRegister,
  validateLogin
};
