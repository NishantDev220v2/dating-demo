const Joi = require("joi");
const mongoose = require("mongoose");
const User = require("../models/User");
const DiscoverySettingOption = require("../models/DiscoverySettingOption");

const objectIdValidator = (label, isRequired = false) => {
  let schema = Joi.string()
    .trim()
    .custom((value, helpers) => {
      if (value && !mongoose.Types.ObjectId.isValid(value)) {
        return helpers.message(`${label} must be a valid ID`);
      }
      return value;
    }, `${label} ObjectId Validation`);

  if (isRequired) {
    schema = schema.required().messages({
      "any.required": `${label} is required`,
      "string.empty": `${label} is not allowed to be empty`,
    });
  } else {
    schema = schema.optional().messages({
      "string.empty": `${label} is not allowed to be empty`,
    });
  }

  return schema.label(label);
};

const completeProfileStep1Schema = Joi.object({
  firstName: Joi.string().min(3).max(30).required().messages({
    "string.empty": "Full Name is required",
    "string.min": "Full Name must be at least 3 characters",
    "string.max": "Full Name must not exceed 30 characters",
  }),
  lastName: Joi.string().min(3).max(30).required().messages({
    "string.empty": "Last Name is required",
    "string.min": "Last Name must be at least 3 characters",
    "string.max": "Last Name must not exceed 30 characters",
  }),
  email: Joi.string().email().required().messages({
    "string.empty": "Email is required",
    "string.email": "Email must be a valid email",
  }),
  dob: Joi.date().less("now").required().messages({
    "date.base": "DOB must be a valid date",
    "date.less": "DOB must be a date in the past",
    "any.required": "DOB is required",
  }),
  gender: objectIdValidator("Gender", true),
});

const completeProfileStep2Schema = Joi.object({
  maritalStatus: objectIdValidator("Marital Status", true),
});

const completeProfileStep3Schema = Joi.object({
  religion: objectIdValidator("Religion", true),
});

const completeProfileStep4Schema = Joi.object({
  interestedGender: objectIdValidator("Interested Gender", true),
});

// const completeProfileStep5Schema = Joi.object({
//   intent: objectIdValidator("Intent", true),
// });

const completeProfileStep5Schema = Joi.object({
  lookingFor: Joi.array()
    .items(objectIdValidator("lookingFor", true)) // Validate lookingFor as an array of ObjectIds
    .required()
    .messages({
      "array.base": "lookingFor must be an array",
      "array.empty": "lookingFor cannot be an empty array",
    }),
});

const updateProfileSchema = Joi.object({
  firstName: Joi.string().min(3).max(30).messages({
    "string.base": "First name must be a string",
    "string.min": "First name must be at least 3 characters",
    "string.max": "First name must not exceed 30 characters",
  }),

  lastName: Joi.string().min(3).max(30).messages({
    "string.base": "Last name must be a string",
    "string.min": "Last name must be at least 3 characters",
    "string.max": "Last name must not exceed 30 characters",
  }),

  location: Joi.alternatives().try(
    Joi.object({
      type: Joi.string().valid("Point").default("Point"),
      coordinates: Joi.array().items(Joi.number()).length(2).required(),
    }),
    Joi.string().min(2).max(100)
  ).messages({
    "alternatives.match": "Location must be a GeoJSON Point object with [lng, lat] or a text string",
  }),

  dob: Joi.date().less("now").messages({
    "date.base": "Date of birth must be a valid date",
    "date.less": "Date of birth must be in the past",
  }),

  gender: objectIdValidator("Gender"),
  interestedGender: objectIdValidator("Interested Gender"),
  maritalStatus: objectIdValidator("Marital Status"),
  religion: objectIdValidator("Religion"),
  intent: objectIdValidator("Intent"),
  pictures: Joi.array()
    .items(
      Joi.object({
        url: Joi.string().uri().required(),
        publicId: Joi.string().required(),
        type: Joi.string().optional(),
      }).unknown(true)
    )
    .optional(),
});

const validateCompleteProfileStep1 = async (data, userId) => {
  const errors = [];

  const existingUser = await User.findOne({
    email: data.email,
    _id: { $ne: userId },
  });

  if (existingUser) {
    errors.push({ email: "Email is already registered" });
  }

  try {
    await completeProfileStep1Schema.validateAsync(data, { abortEarly: false });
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

const validateCompleteProfileStep2 = async (data, userId) => {
  const errors = [];
  try {
    await completeProfileStep2Schema.validateAsync(data, { abortEarly: false });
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

const validateCompleteProfileStep3 = async (data, userId) => {
  const errors = [];
  try {
    await completeProfileStep3Schema.validateAsync(data, { abortEarly: false });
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

const validateCompleteProfileStep4 = async (data, userId) => {
  const errors = [];
  try {
    await completeProfileStep4Schema.validateAsync(data, { abortEarly: false });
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

// const validateCompleteProfileStep5 = async (data, userId) => {
//   const errors = [];
//   try {
//     await completeProfileStep5Schema.validateAsync(data, { abortEarly: false });
//   } catch (error) {
//     if (error.isJoi) {
//       const validationErrors = error.details.map((err) => ({
//         [err.context.key]: err.message.replace(/"/g, ""),
//       }));
//       errors.push(...validationErrors);
//     } else {
//       console.error("Unexpected validation error:", error);
//       return { success: false, message: "Unexpected error occurred" };
//     }
//   }

//   if (errors.length > 0) {
//     return { success: false, errors };
//   }

//   return { success: true };
// };

const validateCompleteProfileStep5 = async (data, userId) => {
  const errors = [];
  try {
    await completeProfileStep5Schema.validateAsync(data, { abortEarly: false });

    if (data.lookingFor) {
      if (!Array.isArray(data.lookingFor)) {
        errors.push({ lookingFor: "lookingFor must be an array." });
      } else {
        // Fetch all DiscoverySettingOption entries for the provided ObjectIds at once
        const validIds = await DiscoverySettingOption.find({
          _id: { $in: data.lookingFor },
        }).select("_id"); // Only select the _id field to optimize the query

        const validIdsSet = new Set(validIds.map((doc) => doc._id.toString())); // Convert to a set of valid ObjectIds

        // Check for invalid ObjectIds or missing entries
        for (const id of data.lookingFor) {
          if (!mongoose.Types.ObjectId.isValid(id)) {
            errors.push({ lookingFor: `Invalid ObjectId format: ${id}` });
          } else if (!validIdsSet.has(id.toString())) {
            errors.push({
              lookingFor: `Reference ID ${id} does not exist in DiscoverySettingOption.`,
            });
          }
        }
      }
    }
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

const validateCompleteProfileStep6 = async (files) => {
  const errors = [];

  // Check existence and count
  if (!files || !Array.isArray(files) || files.length < 1) {
    errors.push({ pictures: "At least 1 picture is required" });
  } else if (files.length > 6) {
    errors.push({ pictures: "You can upload a maximum of 6 pictures" });
  } else {
    // Optional: Check each file type and size
    files.forEach((file, index) => {
      if (!file.mimetype.startsWith("image/")) {
        errors.push({ [`picture_${index + 1}`]: "File must be an image" });
      }

      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        errors.push({
          [`picture_${index + 1}`]: "Image must be less than 5MB",
        });
      }
    });
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true };
};

/** Cloudinary metadata saved after a direct client upload (url + publicId). */
const validatePictureReferences = (pictures, userId, folderName = "pictures") => {
  const errors = [];
  const expectedPrefix = `users/${userId}/${folderName}`;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const urlPattern = cloudName
    ? new RegExp(`^https://res\\.cloudinary\\.com/${cloudName}/`)
    : /^https:\/\/res\.cloudinary\.com\//;

  if (!pictures || !Array.isArray(pictures) || pictures.length < 1) {
    errors.push({ pictures: "At least 1 picture is required" });
  } else if (pictures.length > 6) {
    errors.push({ pictures: "You can upload a maximum of 6 pictures" });
  } else {
    pictures.forEach((pic, index) => {
      if (!pic?.url || !pic?.publicId) {
        errors.push({
          [`picture_${index + 1}`]: "url and publicId are required",
        });
      }
      if (pic?.publicId && !String(pic.publicId).startsWith(expectedPrefix)) {
        errors.push({
          [`picture_${index + 1}`]: "Invalid picture reference",
        });
      }
      if (pic?.url && !urlPattern.test(String(pic.url))) {
        errors.push({
          [`picture_${index + 1}`]: "Invalid picture URL",
        });
      }
      if (pic?.type && pic.type !== "image") {
        errors.push({ [`picture_${index + 1}`]: "File must be an image" });
      }
    });
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true };
};

const validateProfilePictureReference = (profilePicture, userId) => {
  const errors = [];
  const expectedPrefix = `users/${userId}/profilePictures`;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const urlPattern = cloudName
    ? new RegExp(`^https://res\\.cloudinary\\.com/${cloudName}/`)
    : /^https:\/\/res\.cloudinary\.com\//;

  if (!profilePicture?.url || !profilePicture?.publicId) {
    errors.push({ profilePicture: "url and publicId are required" });
  } else {
    if (!String(profilePicture.publicId).startsWith(expectedPrefix)) {
      errors.push({ profilePicture: "Invalid profile picture reference" });
    }
    if (!urlPattern.test(String(profilePicture.url))) {
      errors.push({ profilePicture: "Invalid profile picture URL" });
    }
    if (profilePicture.type && profilePicture.type !== "image") {
      errors.push({ profilePicture: "File must be an image" });
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true };
};

const validateUpdateProfile = async (data, userId) => {
  const errors = [];
  console.log("data", data);
  console.log("userId", userId);

  if (data.email && typeof data.email === "string" && data.email.trim()) {
    console.log("Checking email uniqueness for:", data.email);
    const existingUser = await User.findOne({
      email: data.email,
      _id: { $ne: userId },
    });

    console.log("existingUser", existingUser);

    if (existingUser) {
      errors.push({ email: "Email is already registered" });
    }
  } else {
    console.log("No valid email provided, skipping uniqueness check");
  }

  try {
    await updateProfileSchema.validateAsync(data, { abortEarly: false });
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
  validateCompleteProfileStep1,
  validateCompleteProfileStep2,
  validateCompleteProfileStep3,
  validateCompleteProfileStep4,
  validateCompleteProfileStep5,
  validateCompleteProfileStep6,
  validatePictureReferences,
  validateProfilePictureReference,
  validateUpdateProfile,
};
