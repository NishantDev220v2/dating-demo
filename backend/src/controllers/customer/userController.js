const User = require("../../models/User");
const DiscoverySetting = require("../../models/DiscoverySetting");
const { resolveIsPremium } = require("../../utils/userResponseHelper");

const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

const getUserProfile = async (req, res) => {
  try {
    const userId = req.params.id;

    // Populate all required references in User
    const user = await User.findById(userId)
      .populate("role")
      .populate("gender")
      .populate("maritalStatus")
      .populate("religion")
      .populate({
        path: "subscriptionId",
        populate: {
          path: "stripePlanId",
          select: "planName planType price billingCycle features",
        },
      })
      .lean();

    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    user.isPremium = await resolveIsPremium(user);
    if (!user.subscription && user.subscriptionId) {
      user.subscription = user.subscriptionId;
    }

    // Populate DiscoverySetting references
    const discoverySetting = await DiscoverySetting.findOne({ userId })
      .populate("interestedGender")
      .populate("lookingFor")
      .populate("openTo")
      .populate("languages")
      .populate("familyPlans")
      .populate("loveStyle")
      .populate("pets")
      .populate("drinking")
      .populate("smoking")
      .lean();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "User profile fetched successfully",
      {
        user,
        discoverySetting,
      }
    );
  } catch (err) {
    console.error(err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Server error",
      { message: err.message }
    );
  }
};

const deleteUser = async (req, res) => {
  try {
    const { email } = req.params; // Email from URL
   
    // Find the user by email
    const user = await User.findOne({ email }).populate("role");
    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    // Prevent admins from deleting other admins
    if (["Admin"].includes(user.role.name)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Cannot delete admin users"
      );
    }

    // Delete the user
    await User.findOneAndDelete({ email });

    return responseOnSuccess(res, HTTP_STATUS.OK, "User deleted successfully");
  } catch (error) {
    console.error("Error deleting user:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to delete user",
      { message: error.message }
    );
  }
};

const updateDeviceToken = async (req, res) => {
  try {
    const userId = req.user._id;
    const { deviceToken, platform } = req.body;

    if (!deviceToken || typeof deviceToken !== "string" || !deviceToken.trim()) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "deviceToken is required and must be a non-empty string"
      );
    }

    const trimmedToken = deviceToken.trim();
    const resolvedPlatform =
      platform && ["ios", "android", "web"].includes(String(platform).toLowerCase())
        ? String(platform).toLowerCase()
        : "unknown";

    const user = await User.findById(userId);
    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    user.deviceToken = trimmedToken;
    if (!Array.isArray(user.deviceTokens)) {
      user.deviceTokens = [];
    }

    const existingIndex = user.deviceTokens.findIndex(
      (dt) => dt.token === trimmedToken
    );

    if (existingIndex >= 0) {
      user.deviceTokens[existingIndex].platform = resolvedPlatform;
      user.deviceTokens[existingIndex].lastActiveAt = new Date();
    } else {
      user.deviceTokens.push({
        token: trimmedToken,
        platform: resolvedPlatform,
        lastActiveAt: new Date(),
      });
    }

    await user.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Device token registered successfully",
      {
        deviceToken: user.deviceToken,
        deviceTokensCount: user.deviceTokens.length,
      }
    );
  } catch (error) {
    console.error("Error updating device token:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update device token",
      { message: error.message }
    );
  }
};

module.exports = { getUserProfile, deleteUser, updateDeviceToken };
