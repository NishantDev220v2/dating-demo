// src/controllers/admin/socialiteKeyController.js
const SocialiteKey = require("../../models/SocialiteKey");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

// Create a new socialite key
const createSocialiteKey = async (req, res) => {
  try {
    const { name, publicKey, secretKey, callbackUrl } = req.body;

    // Validate input
    if (!name || !publicKey || !secretKey || !callbackUrl) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Name, publicKey, secretKey, and callbackUrl are required"
      );
    }

    // Check if socialite key already exists
    const existingKey = await SocialiteKey.findOne({ name });
    if (existingKey) {
      return responseOnFailure(
        res,
        HTTP_STATUS.CONFLICT,
        "Socialite key with this name already exists"
      );
    }

    const socialiteKey = new SocialiteKey({
      name,
      publicKey,
      secretKey,
      callbackUrl,
      createdBy: req.user._id, // From authenticated admin
    });

    await socialiteKey.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.CREATED,
      "Socialite key created successfully",
      socialiteKey
    );
  } catch (error) {
    console.error("Create socialite key error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to create socialite key",
      { message: error.message }
    );
  }
};

// Get all socialite keys with pagination and search
const getAllSocialiteKeys = async (req, res) => {
  try {
    // Set up pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Set up query
    const query = {};
    if (req.query.search) {
      query.name = { $regex: new RegExp(req.query.search, "i") }; // Search by name
    }

    // Fetch socialite keys
    const socialiteKeys = await SocialiteKey.find(query)
      .populate("createdBy", "fullName email") // Populate admin details
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await SocialiteKey.countDocuments(query);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Socialite keys retrieved successfully",
      {
        socialiteKeys,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
        },
      }
    );
  } catch (error) {
    console.error("Get socialite keys error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve socialite keys",
      { message: error.message }
    );
  }
};

// Get a single socialite key by ID
const getSocialiteKeyById = async (req, res) => {
  try {
    const { id } = req.params;
    const socialiteKey = await SocialiteKey.findById(id).populate(
      "createdBy",
      "fullName email"
    );

    if (!socialiteKey) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Socialite key not found"
      );
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Socialite key retrieved successfully",
      socialiteKey
    );
  } catch (error) {
    console.error("Get socialite key error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve socialite key",
      { message: error.message }
    );
  }
};

// Update a socialite key
const updateSocialiteKey = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, publicKey, secretKey, callbackUrl, isActive } = req.body;

    // Check if name is being updated to an existing one
    if (name) {
      const existingKey = await SocialiteKey.findOne({
        name,
        _id: { $ne: id },
      });
      if (existingKey) {
        return responseOnFailure(
          res,
          HTTP_STATUS.CONFLICT,
          "Another socialite key with this name already exists"
        );
      }
    }

    const socialiteKey = await SocialiteKey.findByIdAndUpdate(
      id,
      { name, publicKey, secretKey, callbackUrl, isActive },
      { new: true, runValidators: true }
    ).populate("createdBy", "fullName email");

    if (!socialiteKey) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Socialite key not found"
      );
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Socialite key updated successfully",
      socialiteKey
    );
  } catch (error) {
    console.error("Update socialite key error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update socialite key",
      { message: error.message }
    );
  }
};

// Delete a socialite key
const deleteSocialiteKey = async (req, res) => {
  try {
    const { id } = req.params;
    const socialiteKey = await SocialiteKey.findByIdAndDelete(id);

    if (!socialiteKey) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Socialite key not found"
      );
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Socialite key deleted successfully",
      null
    );
  } catch (error) {
    console.error("Delete socialite key error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to delete socialite key",
      { message: error.message }
    );
  }
};

module.exports = {
  createSocialiteKey,
  getAllSocialiteKeys,
  getSocialiteKeyById,
  updateSocialiteKey,
  deleteSocialiteKey,
};
