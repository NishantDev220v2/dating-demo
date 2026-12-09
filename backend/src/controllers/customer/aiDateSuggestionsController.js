const User = require("../../models/User");
const DiscoverySetting = require("../../models/DiscoverySetting");
const Interaction = require("../../models/Interaction");
const {
  generateDateSuggestions,
} = require("../../services/aiDateSuggestions.service");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");

/**
 * Generate AI date suggestions for matched users
 * POST /api/ai-suggestions/generate
 * Body: { userId1: string, userId2: string, weatherCategory?: string }
 */
const generateAIDateSuggestions = async (req, res) => {
  try {
    const { userId1, userId2, weatherCategory } = req.body;

    // Check if requester is premium
    const requesterId = req.user?._id || userId1;
    const requester = await User.findById(requesterId).select("isPremium").lean();
    if (!requester?.isPremium) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "AI Date Planner is a premium feature. Please upgrade to Duple Match Premium to unlock personalized AI date suggestions.",
      );
    }

    // Validate input
    if (!userId1 || !userId2) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Both userId1 and userId2 are required"
      );
    }

    if (userId1 === userId2) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "User IDs must be different"
      );
    }

    // Verify both users are matched
    const interaction1 = await Interaction.findOne({ user: userId1 });
    const interaction2 = await Interaction.findOne({ user: userId2 });
    // const user1HasMatched = interaction1?.matches?.some(
    //   (m) => m.user.toString() === userId2
    // );
    // console.log("user1HasMatched", user1HasMatched);
    // const user2HasMatched = interaction2?.matches?.some(
    //   (m) => m.user.toString() === userId1
    // );
    // Ensure that you're comparing ObjectIds correctly
    const user1HasMatched = interaction1?.matches?.some(
      (m) => m.user.equals(userId2) // Use .equals() for ObjectId comparison
    );
    console.log("user1HasMatched", user1HasMatched);

    const user2HasMatched =
      interaction2?.matches?.some(
        (m) => m.user.equals(userId1) // Use .equals() for ObjectId comparison
      ) ?? false; // Explicitly set false if no match is found



    if (!user1HasMatched || !user2HasMatched) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Users must be matched to generate date suggestions"
      );
    }

    // Fetch user 1 data
    const user1 = await User.findById(userId1)
      .populate("role")
      .populate("gender")
      .populate("maritalStatus")
      .populate("religion")
      .lean();

    if (!user1) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User 1 not found");
    }

    const discoverySetting1 = await DiscoverySetting.findOne({
      userId: userId1,
    })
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

    // Fetch user 2 data
    const user2 = await User.findById(userId2)
      .populate("role")
      .populate("gender")
      .populate("maritalStatus")
      .populate("religion")
      .lean();

    if (!user2) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User 2 not found");
    }

    const discoverySetting2 = await DiscoverySetting.findOne({
      userId: userId2,
    })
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

    // Generate AI suggestions (weather will be auto-detected if not provided)
    const result = await generateDateSuggestions(
      { user: user1, discoverySetting: discoverySetting1 },
      { user: user2, discoverySetting: discoverySetting2 },
      weatherCategory
    );

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "AI date suggestions generated successfully",
      {
        users: {
          user1: {
            id: user1._id,
            name: user1.fullName || user1.firstName,
            location: result.locationInfo.user1City,
          },
          user2: {
            id: user2._id,
            name: user2.fullName || user2.firstName,
            location: result.locationInfo.user2City,
          },
        },
        locationProximity: result.locationInfo.proximity,
        weather: result.weatherInfo,
        suggestions: result.suggestions,
        metadata: {
          generatedAt: new Date(),
          tokensUsed: result.tokensUsed,
        },
      }
    );
  } catch (err) {
    console.error("Error generating AI date suggestions:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to generate date suggestions",
      { message: err.message }
    );
  }
};

/**
 * Get AI suggestions for current user's match
 * GET /api/ai-suggestions/match/:matchedUserId
 */
const getAISuggestionsForMatch = async (req, res) => {
  try {
    const currentUserId = req.user._id; // From auth middleware
    const { matchedUserId } = req.params;
    const { weatherCategory } = req.query;

    return generateAIDateSuggestions(
      {
        ...req,
        body: {
          userId1: currentUserId,
          userId2: matchedUserId,
          weatherCategory,
        },
      },
      res
    );
  } catch (err) {
    console.error("Error fetching AI suggestions:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch suggestions",
      { message: err.message }
    );
  }
};
module.exports = {
  generateAIDateSuggestions,
  getAISuggestionsForMatch,
};
