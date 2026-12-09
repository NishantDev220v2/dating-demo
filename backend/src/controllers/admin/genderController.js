// src/controllers/genderController.js
const Gender = require("../../models/Gender");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

const createGender = async (req, res) => {
  try {
    const { name } = req.body;

    const userRole = req.user.role.name || req.user.role;
    if (!["Admin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can create genders"
      );
    }

    if (!name) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Gender name is required"
      );
    }

    const applicationId = req.user.application;
    console.log("req.user in createGender:", req.user); // Debug
    if (!applicationId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "No application linked to this admin"
      );
    }

    const existingGender = await Gender.findOne({
      name,
      application: applicationId,
    });
    if (existingGender) {
      return responseOnFailure(
        res,
        HTTP_STATUS.CONFLICT,
        "Gender already exists for this application"
      );
    }

    const gender = await Gender.create({
      name,
      application: applicationId,
    });

    return responseOnSuccess(
      res,
      HTTP_STATUS.CREATED,
      "Gender created successfully",
      { gender }
    );
  } catch (error) {
    console.error("Error creating gender:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to create gender",
      { message: error.message }
    );
  }
};

const getGenders = async (req, res) => {
  try {
    // Restrict to "Admin" only (not "Superadmin")
    const userRole = req.user.role.name || req.user.role;
    if (userRole !== "Admin") {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can view genders"
      );
    }

    // Use the application from the logged-in admin
    const applicationId = req.user.application;
    if (!applicationId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "No application linked to this admin"
      );
    }

    // Set up pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query = {
      application: applicationId,
      isActive: true,
    };

    // Add search filter by name using 'search' query parameter
    if (req.query.search) {
      query.name = { $regex: new RegExp(req.query.search, "i") }; // Case-insensitive partial match
    }

    // Fetch genders with pagination
    const genders = await Gender.find(query)
      .skip(skip)
      .limit(limit)
      .sort({ name: 1 });

    const total = await Gender.countDocuments(query);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Genders retrieved successfully",
      {
        genders,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      }
    );
  } catch (error) {
    console.error("Error fetching genders:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve genders",
      { message: error.message }
    );
  }
};

const updateGender = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, isActive } = req.body;

    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can update genders"
      );
    }

    // Find the gender
    const gender = await Gender.findById(id);
    if (!gender) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Gender not found");
    }

    // Ensure it belongs to the admin's application
    if (gender.application.toString() !== req.user.application.toString()) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "You can only update genders for your application"
      );
    }

    // Update fields if provided
    if (name) {
      const existingGender = await Gender.findOne({
        name,
        application: gender.application,
        _id: { $ne: id },
      });
      if (existingGender) {
        return responseOnFailure(
          res,
          HTTP_STATUS.CONFLICT,
          "Gender name already exists"
        );
      }
      gender.name = name;
    }
    if (typeof isActive === "boolean") gender.isActive = isActive;

    const updatedGender = await gender.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Gender updated successfully",
      { gender: updatedGender }
    );
  } catch (error) {
    console.error("Error updating gender:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update gender",
      { message: error.message }
    );
  }
};

const deleteGender = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if the requester is an admin
    const userRole = req.user.role.name || req.user.role;
    if (!["Admin", "Superadmin"].includes(userRole)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Only admins can delete genders"
      );
    }

    // Find and delete the gender
    const gender = await Gender.findById(id);
    if (!gender) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Gender not found");
    }

    // Ensure it belongs to the admin's application
    if (gender.application.toString() !== req.user.application.toString()) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "You can only delete genders for your application"
      );
    }

    await gender.deleteOne();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Gender deleted successfully",
      null
    );
  } catch (error) {
    console.error("Error deleting gender:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to delete gender",
      { message: error.message }
    );
  }
};

module.exports = {
  createGender,
  getGenders,
  updateGender,
  deleteGender,
};
