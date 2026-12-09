// src/controllers/applicationController.js
const Application = require("../../models/Application");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

const { uploadToCloudinary } = require("../../helpers/fileUploadHelper");

const updateApplication = async (req, res) => {
  try {
    const { name, primaryColor, secondaryColor, fontStyle, tagLine } = req.body;

    // Find the application (assuming only one exists)
    const application = await Application.findOne();
    if (!application) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Application settings not found. Contact an admin to initialize."
      );
    }

    // Update fields if provided
    if (name) application.name = name;

    if (req.file && req.file.buffer) {
      const uploaded = await uploadToCloudinary(
        req.file.buffer,
        req.file.mimetype,
        `application/${application.id}/logos`
      );

      application.logo = {
        url: uploaded.secure_url,
        publicId: uploaded.public_id,
        type: uploaded.resource_type,
      };
    }

    if (primaryColor) application.primaryColor = primaryColor;
    if (secondaryColor) application.secondaryColor = secondaryColor;
    if (fontStyle) application.fontStyle = fontStyle;
    if (tagLine) application.tagLine = tagLine;

    // Save updated application
    const updatedApp = await application.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Application settings updated successfully",
      { application: updatedApp }
    );
  } catch (error) {
    console.error("Error updating application:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update application settings",
      { message: error.message }
    );
  }
};

const getApplication = async (req, res) => {
  try {
    // Find the application (assuming only one exists)
    const application = await Application.findOne().populate(
      "user_id",
      "email fullName"
    );
    if (!application) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Application settings not found"
      );
    }

    const responseData = {
      ...application.toObject(),
      logoUrl: application.logoUrl || null, // Ensure logoUrl is in the response
    };
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Application settings retrieved successfully",
      responseData
    );
  } catch (error) {
    console.error("Error retrieving application:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve application settings",
      { message: error.message }
    );
  }
};

module.exports = { updateApplication, getApplication };
