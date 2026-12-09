const Joi = require("joi");
const mongoose = require("mongoose");
const DiscoverySettingOption = require("../models/DiscoverySettingOption"); // Adjust path

// Utility to check if all IDs are valid and exist
const validateObjectIdsExist = async (ids, model, fieldName) => {
  const errors = [];

  for (const id of ids) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      errors.push({ [fieldName]: `Invalid ObjectId format: ${id}` });
      continue;
    }
    const exists = await model.exists({ _id: id });
    if (!exists) {
      errors.push({ [fieldName]: `Referenced ID not found: ${id}` });
    }
  }

  return errors;
};

const discoverySettingsSchema = Joi.object({
  discoveryRadius: Joi.number().min(1000).max(200000).messages({
    "number.base": "Discovery radius must be a number",
    "number.min": "Discovery radius must be at least 1,000 meters (1 km)",
    "number.max": "Discovery radius must not exceed 200,000 meters (200 km)",
  }),
  ageRange: Joi.alternatives().try(
    Joi.number().min(18).max(120).messages({
      "number.base": "Age range must be a number",
      "number.min": "Age must be at least 18",
      "number.max": "Age must not exceed 120",
    }),
    Joi.object({
      min: Joi.number().min(18).required().messages({
        "number.base": "Minimum age must be a number",
        "number.min": "Minimum age must be at least 18",
        "any.required": "Minimum age is required",
      }),
      max: Joi.number().greater(Joi.ref('min')).required().messages({
        "number.base": "Maximum age must be a number",
        "number.greater": "Maximum age must be greater than minimum age",
        "any.required": "Maximum age is required",
      }),
    })
  ),
  interestedGender: Joi.string().hex().length(24),
  lookingFor: Joi.array().items(Joi.string().hex().length(24)),
  openTo: Joi.array().items(Joi.string().hex().length(24)),
  languages: Joi.array().items(Joi.string().hex().length(24)),
  familyPlans: Joi.array().items(Joi.string().hex().length(24)),
  loveStyle: Joi.array().items(Joi.string().hex().length(24)),
  pets: Joi.array().items(Joi.string().hex().length(24)),
  drinking: Joi.array().items(Joi.string().hex().length(24)),
  smoking: Joi.array().items(Joi.string().hex().length(24)),
});

const validateDiscoverySettings = async (data) => {
  const errors = [];

  try {
    await discoverySettingsSchema.validateAsync(data, { abortEarly: false });
  } catch (error) {
    if (error.isJoi) {
      const validationErrors = error.details.map((err) => ({
        [err.context.key]: err.message.replace(/"/g, "")
      }));
      errors.push(...validationErrors);
    } else {
      return { success: false, message: "Unexpected error during validation" };
    }
  }

  const fieldsToCheck = [
    "lookingFor",
    "openTo",
    "languages",
    "familyPlans",
    "loveStyle",
    "pets",
    "drinking",
    "smoking"
  ];

  for (const field of fieldsToCheck) {
    if (data[field]) {
      const fieldErrors = await validateObjectIdsExist(data[field], DiscoverySettingOption, field);
      errors.push(...fieldErrors);
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true };
};

module.exports = {
  validateDiscoverySettings
};
