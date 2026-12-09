// src/controllers/admin/featureController.js
const Feature = require("../../models/Feature");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

// Create a new feature
const createFeature = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !description) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Name and description are required"
      );
    }

    const feature = new Feature({ name, description });
    await feature.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.CREATED,
      "Feature created successfully",
      feature
    );
  } catch (error) {
    console.error("Create feature error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to create feature",
      { message: error.message }
    );
  }
};

// Get all features
const getAllFeatures = async (req, res) => {
  try {
    // Extract pagination parameters from query
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Fetch features with pagination
    const features = await Feature.find()
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }); // Sort by creation date, newest first

    // Get total count for pagination metadata
    const totalFeatures = await Feature.countDocuments();

    // Calculate pagination metadata
    const pagination = {
      total: totalFeatures,
      page,
      limit,
      pages: Math.ceil(totalFeatures / limit),
    };

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Features retrieved successfully",
      {
        features,
        pagination,
      }
    );
  } catch (error) {
    console.error("Get features error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve features",
      { message: error.message }
    );
  }
};
// Get a single feature by ID
const getFeatureById = async (req, res) => {
  try {
    const { id } = req.params;
    const feature = await Feature.findById(id);

    if (!feature) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Feature not found");
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Feature retrieved successfully",
      feature
    );
  } catch (error) {
    console.error("Get feature error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve feature",
      { message: error.message }
    );
  }
};

// Update a feature
const updateFeature = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, isActive } = req.body;

    const feature = await Feature.findByIdAndUpdate(
      id,
      { name, description, isActive },
      { new: true, runValidators: true }
    );

    if (!feature) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Feature not found");
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Feature updated successfully",
      feature
    );
  } catch (error) {
    console.error("Update feature error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update feature",
      { message: error.message }
    );
  }
};

// Delete a feature
const deleteFeature = async (req, res) => {
  try {
    const { id } = req.params;
    const feature = await Feature.findByIdAndDelete(id);

    if (!feature) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Feature not found");
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Feature deleted successfully",
      null
    );
  } catch (error) {
    console.error("Delete feature error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to delete feature",
      { message: error.message }
    );
  }
};

module.exports = {
  createFeature,
  getAllFeatures,
  getFeatureById,
  updateFeature,
  deleteFeature,
};
