const User = require("../../models/User");
const DiscoverySettingOption = require("../../models/DiscoverySettingOption");
const DiscoverySetting = require("../../models/DiscoverySetting");
const Interaction = require("../../models/Interaction");

const {
  validateDiscoverySettings,
} = require("../../validators/discoverySettingValidator");
const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");
const {
  formatLocation,
  extractInterests,
  calculateMatchPercentage,
  enrichUserWithCompatibility,
} = require("../../helpers/compatibilityHelper");
const mongoose = require("mongoose");

const getDistanceInKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (value) => (value * Math.PI) / 180;
  const R = 6371; // Earth radius in km

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// const searchUsers = async (req, res) => {
//   try {
//     const userId = req.user._id;
//     const user = await User.findById(userId);

//     if (!user) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.NOT_FOUND,
//         "User not found. Please register first."
//       );
//     }

//     const {
//       gender,
//       interestedGender,
//       maritalStatus,
//       location,
//       discoveryRadius,
//     } = user;

//     const crushes = Array.isArray(user.crushes) ? user.crushes : [];
//     const rejections = Array.isArray(user.rejections) ? user.rejections : [];

//     const [userLat, userLng] = location?.coordinates || [null, null];

//     1️⃣ Match all preferences: intent, gender, interest, maritalStatus, location
//     let matchingUsers = await User.find({
//       _id: { $ne: userId },
//       isVerified: true,
//       gender: { $in: Array.isArray(interestedGender) ? interestedGender : [interestedGender] },
//       interestedGender: { $in: [gender] },
//       maritalStatus: { $in: [maritalStatus] },
//       intent: intent,
//       location: {
//         $near: {
//           $geometry: location,
//           $maxDistance: discoveryRadius,
//         },
//       },
//     });

//     matchingUsers = matchingUsers
//       .map((u) => {
//         const [lat, lng] = u.location.coordinates;
//         const distance = getDistanceInKm(userLat, userLng, lat, lng);
//         return { ...u.toObject(), distance };
//       })
//       .filter((u) => u.distance <= discoveryRadius / 1000); // convert meters to km

//     if (matchingUsers.length > 0) {
//       return responseOnSuccess(
//         res,
//         HTTP_STATUS.OK,
//         "Users matched with your interests and intent.",
//         { priority: 1, users: matchingUsers }
//       );
//     }

//     2️⃣ Match only on gender preferences within discovery radius
//     const genderOnlyUsers = await User.find({
//       _id: { $ne: userId },
//       isVerified: true,
//       gender: { $in: Array.isArray(interestedGender) ? interestedGender : [interestedGender] },
//       interestedGender: { $in: [gender] },
//       location: {
//         $near: {
//           $geometry: location,
//           $maxDistance: discoveryRadius,
//         },
//       },
//     });

//     if (genderOnlyUsers.length > 0) {
//       return responseOnSuccess(
//         res,
//         HTTP_STATUS.OK,
//         "Users found based on your interested gender within your radius.",
//         { priority: 2, users: genderOnlyUsers }
//       );
//     }

//     // 3️⃣ Fallback: All users with mutual gender interests, excluding rejections/crushes/self
//     const excludedUserIds = [
//       ...crushes.map(String),
//       ...rejections.map(String),
//       String(user._id),
//     ];

//     const allUsers = await User.find({
//       _id: { $nin: excludedUserIds },
//       isVerified: true,
//       gender: {
//         $in: Array.isArray(interestedGender)
//           ? interestedGender
//           : [interestedGender],
//       },
//       interestedGender: { $in: [gender] },
//     });

//     return responseOnSuccess(
//       res,
//       HTTP_STATUS.OK,
//       "Fallback users based on mutual gender interests (platform-wide).",
//       { priority: 3, users: allUsers }
//     );
//   } catch (err) {
//     console.error("Error in searchUsers:", err.message);
//     return responseOnFailure(
//       res,
//       HTTP_STATUS.INTERNAL_SERVER_ERROR,
//       "Failed to fetch users",
//       { message: err.message }
//     );
//   }
// };

// const searchUsers = async (req, res) => {
//   try {
//     const userId = req.user._id;
//     const user = await User.findById(userId);

//     if (!user) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.NOT_FOUND,
//         "User not found. Please register first."
//       );
//     }

//     const {
//       gender,
//       interestedGender,
//       maritalStatus,
//       location,
//       discoveryRadius,
//     } = user;

//     const [userLat, userLng] = location?.coordinates || [null, null];

//     // Get interactions of the logged-in user
//     const interaction = await Interaction.findOne({ user: userId });

//     let excludedUserIds = [String(userId)]; // Always exclude self

//     if (interaction) {
//       const {
//         crushes = [],
//         rejections = [],
//         favorites = [],
//         matches = [],
//       } = interaction;

//       const matchedUserIds = matches.map((match) => String(match.user));
//       excludedUserIds = [
//         ...excludedUserIds,
//         ...crushes.map(String),
//         ...rejections.map(String),
//         ...favorites.map(String),
//         ...matchedUserIds,
//       ];
//     }

//     const allUsers = await User.find({
//       _id: { $nin: excludedUserIds },
//       isVerified: true,
//       gender: {
//         $in: Array.isArray(interestedGender)
//           ? interestedGender
//           : [interestedGender],
//       },
//       interestedGender: { $in: [gender] },
//     });

//     return responseOnSuccess(
//       res,
//       HTTP_STATUS.OK,
//       "Fallback users based on mutual gender interests (platform-wide).",
//       { priority: 3, users: allUsers }
//     );
//   } catch (err) {
//     console.error("Error in searchUsers:", err.message);
//     return responseOnFailure(
//       res,
//       HTTP_STATUS.INTERNAL_SERVER_ERROR,
//       "Failed to fetch users",
//       { message: err.message }
//     );
//   }
// };

// const searchUsers = async (req, res) => {
//   try {
//     const userId = req.user._id;

//     // Get logged-in user
//     const user = await User.findById(userId);
//     if (!user) {
//       return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found. Please register first.");
//     }

//     // Get discovery setting of the logged-in user
//     const myDiscoverySetting = await DiscoverySetting.findOne({ userId });
//     if (!myDiscoverySetting) {
//       return responseOnFailure(res, HTTP_STATUS.BAD_REQUEST, "Discovery settings not found for user.");
//     }

//     const myGender = user.gender;
//     const myInterestedGender = myDiscoverySetting.interestedGender;

//     // Get user interactions
//     const myInteraction = await Interaction.findOne({ user: userId });
//     const crushes = myInteraction?.crushes || [];
//     const rejections = myInteraction?.rejections || [];
//     const favorites = myInteraction?.favorites || [];
//     const matches = myInteraction?.matches?.map(m => m.user) || [];

//     // Excluded users: crushes, rejections, favorites, matches, and yourself
//     const excludedUserIds = [
//       ...crushes,
//       ...rejections,
//       ...favorites,
//       ...matches,
//       userId,
//     ];

//     // Find potential matches
//     const potentialUsers = await User.find({
//       _id: { $nin: excludedUserIds },
//       isVerified: true,
//       gender: myInterestedGender, // Their gender matches what I'm looking for
//     }).populate('gender');

//     const matchedUserIds = potentialUsers.map(u => u._id);

//     // Get discovery settings of the matched users
//     const potentialDiscoverySettings = await DiscoverySetting.find({ userId: { $in: matchedUserIds } });

//     // Final mutual matching: their discovery setting should match my gender
//     const finalUsers = potentialUsers.filter(otherUser => {
//       const otherDiscovery = potentialDiscoverySettings.find(ds => ds.userId.equals(otherUser._id));
//       if (!otherDiscovery) return false;
//       return String(otherDiscovery.interestedGender) === String(myGender); // They are interested in my gender
//     });

//     return responseOnSuccess(
//       res,
//       HTTP_STATUS.OK,
//       "Users found based on mutual gender discovery settings.",
//       { priority: 1, users: finalUsers }
//     );

//   } catch (err) {
//     console.error("Error in searchUsers:", err.message);
//     return responseOnFailure(
//       res,
//       HTTP_STATUS.INTERNAL_SERVER_ERROR,
//       "Failed to fetch users",
//       { message: err.message }
//     );
//   }
// };

// const searchUsers2 = async (req, res) => {
//   try {
//     const userId = req.user._id;

//     const user = await User.findById(userId);
//     if (!user) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.NOT_FOUND,
//         "User not found. Please register first."
//       );
//     }

//     const myDiscoverySetting = await DiscoverySetting.findOne({ userId });
//     if (!myDiscoverySetting) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.BAD_REQUEST,
//         "Discovery settings not found for user."
//       );
//     }

//     const myGender = user.gender;
//     const myInterestedGender = myDiscoverySetting.interestedGender;

//     const myInteraction = await Interaction.findOne({ user: userId });
//     const crushes = myInteraction?.crushes || [];
//     const rejections = myInteraction?.rejections || [];
//     const favorites = myInteraction?.favorites || [];
//     const matches = myInteraction?.matches?.map((m) => m.user) || [];

//     //  Add blocked user IDs to exclusion
//     const blockedUsers = (myInteraction?.blocked || [])
//       .filter((b) => b.blockedBy.equals(userId) || b.user.equals(userId))
//       .map((b) => (b.blockedBy.equals(userId) ? b.user : b.blockedBy));

//     const excludedUserIds = [
//       ...crushes,
//       ...rejections,
//       ...favorites,
//       ...matches,
//       ...blockedUsers,
//       userId,
//     ];

//     const potentialUsers = await User.find({
//       _id: { $nin: excludedUserIds },
//       isVerified: true,
//       gender: myInterestedGender,
//     }).populate("gender");

//     const matchedUserIds = potentialUsers.map((u) => u._id);
//     const potentialDiscoverySettings = await DiscoverySetting.find({
//       userId: { $in: matchedUserIds },
//     });

//     const finalUsers = potentialUsers.filter((otherUser) => {
//       const otherDiscovery = potentialDiscoverySettings.find((ds) =>
//         ds.userId.equals(otherUser._id)
//       );
//       if (!otherDiscovery) return false;
//       return String(otherDiscovery.interestedGender) === String(myGender);
//     });

//     return responseOnSuccess(
//       res,
//       HTTP_STATUS.OK,
//       "Users found based on mutual gender discovery settings.",
//       { priority: 1, users: finalUsers }
//     );
//   } catch (err) {
//     console.error("Error in searchUsers:", err.message);
//     return responseOnFailure(
//       res,
//       HTTP_STATUS.INTERNAL_SERVER_ERROR,
//       "Failed to fetch users",
//       { message: err.message }
//     );
//   }
// };

// const searchUsers = async (req, res) => {
//   try {
//     const userId = req.user._id;
//     const { page, limit, search } = req.query;

//     // Validate pagination parameters
//     const pageNum = page ? parseInt(page) : undefined;
//     const limitNum = limit ? parseInt(limit) : undefined;

//     if (pageNum && (isNaN(pageNum) || pageNum < 1)) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.BAD_REQUEST,
//         "Invalid page number."
//       );
//     }
//     if (limitNum && (isNaN(limitNum) || limitNum < 1)) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.BAD_REQUEST,
//         "Invalid limit value."
//       );
//     }

//     const user = await User.findById(userId);
//     if (!user) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.NOT_FOUND,
//         "User not found. Please register first."
//       );
//     }

//     const myDiscoverySetting = await DiscoverySetting.findOne({ userId });
//     if (!myDiscoverySetting) {
//       return responseOnFailure(
//         res,
//         HTTP_STATUS.BAD_REQUEST,
//         "Discovery settings not found for user."
//       );
//     }

//     const myGender = user.gender;
//     const myInterestedGender = myDiscoverySetting.interestedGender;

//     const myInteraction = await Interaction.findOne({ user: userId });
//     const crushes = myInteraction?.crushes || [];
//     const rejections = myInteraction?.rejections || [];
//     const favorites = myInteraction?.favorites || [];
//     const matches = myInteraction?.matches?.map((m) => m.user) || [];

//     // Add blocked user IDs to exclusion
//     const blockedUsers = (myInteraction?.blocked || [])
//       .filter((b) => b.blockedBy.equals(userId) || b.user.equals(userId))
//       .map((b) => (b.blockedBy.equals(userId) ? b.user : b.blockedBy));

//     const excludedUserIds = [
//       ...crushes,
//       ...rejections,
//       ...favorites,
//       ...matches,
//       ...blockedUsers,
//       userId,
//     ];

//     // Build query for potential users
//     let query = {
//       _id: { $nin: excludedUserIds },
//       isVerified: true,
//       gender: myInterestedGender,
//     };

//     // Add search functionality if search query is provided
//     if (search) {
//       const searchRegex = new RegExp(search, "i");
//       query.$or = [
//         { firstName: searchRegex },
//         { lastName: searchRegex },
//         { email: searchRegex },
//       ];
//     }

//     // Fetch potential users with pagination if specified
//     let potentialUsersQuery = User.find(query).populate("gender");

//     if (pageNum && limitNum) {
//       potentialUsersQuery = potentialUsersQuery
//         .skip((pageNum - 1) * limitNum)
//         .limit(limitNum);
//     }

//     const potentialUsers = await potentialUsersQuery;

//     const matchedUserIds = potentialUsers.map((u) => u._id);
//     const potentialDiscoverySettings = await DiscoverySetting.find({
//       userId: { $in: matchedUserIds },
//     });

//     const finalUsers = potentialUsers.filter((otherUser) => {
//       const otherDiscovery = potentialDiscoverySettings.find((ds) =>
//         ds.userId.equals(otherUser._id)
//       );
//       if (!otherDiscovery) return false;
//       return String(otherDiscovery.interestedGender) === String(myGender);
//     });

//     // Prepare response data
//     const responseData = {
//       priority: 1,
//       users: finalUsers,
//     };

//     // Include pagination metadata if pagination is used
//     if (pageNum && limitNum) {
//       const totalUsers = await User.countDocuments(query);
//       responseData.pagination = {
//         total: totalUsers,
//         page: pageNum,
//         limit: limitNum,
//         totalPages: Math.ceil(totalUsers / limitNum),
//       };
//     }

//     return responseOnSuccess(
//       res,
//       HTTP_STATUS.OK,
//       search
//         ? "Search results found."
//         : "Users found based on mutual gender discovery settings.",
//       responseData
//     );
//   } catch (err) {
//     console.error("Error in searchUsers:", err.message);
//     return responseOnFailure(
//       res,
//       HTTP_STATUS.INTERNAL_SERVER_ERROR,
//       "Failed to fetch users",
//       { message: err.message }
//     );
//   }
// };


// Al filters Activation Code
const searchUsers = async (req, res) => {
  try {
    const userId = req.user._id;
    const { page, limit, search } = req.query;

    // Validate pagination parameters
    const pageNum = page ? parseInt(page) : undefined;
    const limitNum = limit ? parseInt(limit) : undefined;

    if (pageNum && (isNaN(pageNum) || pageNum < 1)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Invalid page number."
      );
    }
    if (limitNum && (isNaN(limitNum) || limitNum < 1)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Invalid limit value."
      );
    }

    const user = await User.findById(userId);
    if (!user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "User not found. Please register first."
      );
    }

    const myDiscoverySetting = await DiscoverySetting.findOne({ userId })
      .populate("lookingFor openTo languages familyPlans loveStyle pets drinking smoking")
      .lean();
    if (!myDiscoverySetting) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Discovery settings not found for user."
      );
    }

    const myGender = user.gender;
    const myInterestedGender = myDiscoverySetting.interestedGender?._id || myDiscoverySetting.interestedGender;

    const myInteraction = await Interaction.findOne({ user: userId });
    const crushes = myInteraction?.crushes || [];
    const rejections = myInteraction?.rejections || [];
    const favorites = myInteraction?.favorites || [];
    const matches = myInteraction?.matches?.map((m) => m.user) || [];

    // Add blocked user IDs to exclusion
    const blockedUsers = (myInteraction?.blocked || [])
      .filter((b) => b.blockedBy.equals(userId) || b.user.equals(userId))
      .map((b) => (b.blockedBy.equals(userId) ? b.user : b.blockedBy));

    const excludedUserIds = [
      ...crushes,
      ...rejections,
      ...favorites,
      ...matches,
      ...blockedUsers,
      userId,
    ];

    // Build query for potential users
    let query = {
      _id: { $nin: excludedUserIds },
      isVerified: true,
      gender: myInterestedGender,
    };

    // Add search functionality if search query is provided
    if (search) {
      const searchRegex = new RegExp(search, "i");
      query.$or = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
      ];
    }

    // Add location-based filter using $geoWithin
    if (
      myDiscoverySetting.discoveryRadius &&
      user.location?.coordinates?.length === 2 &&
      user.location.type === "Point"
    ) {
      // Validate coordinates
      const [longitude, latitude] = user.location.coordinates;
      if (
        longitude >= -180 &&
        longitude <= 180 &&
        latitude >= -90 &&
        latitude <= 90
      ) {
        const radiusInRadians = myDiscoverySetting.discoveryRadius / 6378100; // Convert meters to radians (Earth radius ~6378.1 km)
        query.location = {
          $geoWithin: {
            $centerSphere: [[longitude, latitude], radiusInRadians],
          },
        };
      } else {
        console.warn("Invalid coordinates for user:", userId);
      }
    }

    // Fetch all potential matching users within the user's geographic and profile filters
    const potentialUsers = await User.find(query)
      .populate("gender")
      .populate("maritalStatus")
      .populate("religion")
      .lean();

    const currentPage = pageNum && pageNum > 0 ? pageNum : 1;
    const currentLimit = limitNum && limitNum > 0 ? limitNum : 20;

    if (!potentialUsers || potentialUsers.length === 0) {
      return responseOnSuccess(
        res,
        HTTP_STATUS.OK,
        search ? "Search results found." : "No users found matching discovery criteria.",
        {
          priority: 1,
          users: [],
          pagination: {
            total: 0,
            page: currentPage,
            currentPage,
            limit: currentLimit,
            totalPages: 0,
            hasNextPage: false,
          },
        }
      );
    }

    const matchedUserIds = potentialUsers.map((u) => u._id);
    const potentialDiscoverySettings = await DiscoverySetting.find({
      userId: { $in: matchedUserIds },
    })
      .populate("lookingFor")
      .populate("openTo")
      .populate("languages")
      .populate("familyPlans")
      .populate("loveStyle")
      .populate("pets")
      .populate("drinking")
      .populate("smoking")
      .lean();

    const settingsMap = new Map();
    for (const ds of potentialDiscoverySettings) {
      settingsMap.set(String(ds.userId), ds);
    }

    let finalUsers = potentialUsers.filter((otherUser) => {
      const otherDiscovery = settingsMap.get(String(otherUser._id));
      if (!otherDiscovery) return false;

      // Mutual gender interest check
      if (String(otherDiscovery.interestedGender) !== String(myGender)) {
        return false;
      }

      // Mutual filters check (lookingFor, openTo, languages, etc.)
      const myFilters = {
        lookingFor: myDiscoverySetting.lookingFor || [],
        openTo: myDiscoverySetting.openTo || [],
        languages: myDiscoverySetting.languages || [],
        familyPlans: myDiscoverySetting.familyPlans || [],
        loveStyle: myDiscoverySetting.loveStyle || [],
        pets: myDiscoverySetting.pets || [],
        drinking: myDiscoverySetting.drinking || [],
        smoking: myDiscoverySetting.smoking || [],
      };

      const otherFilters = {
        lookingFor: otherDiscovery.lookingFor || [],
        openTo: otherDiscovery.openTo || [],
        languages: otherDiscovery.languages || [],
        familyPlans: otherDiscovery.familyPlans || [],
        loveStyle: otherDiscovery.loveStyle || [],
        pets: otherDiscovery.pets || [],
        drinking: otherDiscovery.drinking || [],
        smoking: otherDiscovery.smoking || [],
      };

      // Check if there is at least one matching value in each filter (if specified)
      for (const filter of Object.keys(myFilters)) {
        if (myFilters[filter].length > 0) {
          const hasMatch = myFilters[filter].some((value) =>
            (otherFilters[filter] || []).some((otherValue) => {
              const vId = value?._id ? String(value._id) : String(value);
              const oId = otherValue?._id ? String(otherValue._id) : String(otherValue);
              return vId === oId;
            })
          );
          if (!hasMatch) return false;
        }
      }

      return true;
    });

    // If strict lifestyle filters yield no profiles, fall back to mutual interested gender
    if (finalUsers.length === 0) {
      finalUsers = potentialUsers.filter((otherUser) => {
        const otherDiscovery = settingsMap.get(String(otherUser._id));
        if (!otherDiscovery) return true;
        return String(otherDiscovery.interestedGender) === String(myGender);
      });
    }

    // Enrich users with dynamic match percentage, interests, and real location using single source of truth
    const enrichedUsers = finalUsers.map((otherUser) => {
      const otherDiscovery = settingsMap.get(String(otherUser._id)) || null;
      return enrichUserWithCompatibility(user, myDiscoverySetting, otherUser, otherDiscovery);
    });

    // Sort feed by match percentage (highest first: 100% down to 0%)
    // with stable deterministic tie-breaker (_id)
    enrichedUsers.sort((a, b) => {
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      return String(b._id).localeCompare(String(a._id));
    });

    // Apply pagination on the sorted array to ensure consistent order across pages
    const total = enrichedUsers.length;
    const totalPages = Math.ceil(total / currentLimit) || (total === 0 ? 0 : 1);
    const startIndex = (currentPage - 1) * currentLimit;
    const paginatedUsers = (pageNum || limitNum)
      ? enrichedUsers.slice(startIndex, startIndex + currentLimit)
      : enrichedUsers;
    const hasNextPage = currentPage < totalPages;

    // Prepare response data with clean, consistent pagination
    const responseData = {
      priority: 1,
      users: paginatedUsers,
      pagination: {
        total,
        page: currentPage,
        currentPage,
        limit: currentLimit,
        totalPages,
        hasNextPage,
      },
    };

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      search
        ? "Search results found."
        : "Users found based on mutual discovery settings.",
      responseData
    );
  } catch (err) {
    console.error("Error in searchUsers:", err.message);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch users",
      { message: err.message }
    );
  }
};


const viewUserProfile = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user?._id;

    // Check if ID is provided and is a valid MongoDB ObjectId
    if (!targetUserId || !mongoose.Types.ObjectId.isValid(targetUserId)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Invalid or missing user ID."
      );
    }

    const targetUser = await User.findById(targetUserId)
      .select("-password -refreshToken")
      .populate("gender interestedGender maritalStatus religion intent role");

    if (!targetUser) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found.");
    }

    let matchPercentage = null;
    let distance = null;
    let locationText = "Nearby";
    let interests = [];
    let otherDiscovery = null;

    if (currentUserId && String(currentUserId) !== String(targetUserId)) {
      const [currentUser, myDiscoverySetting, targetDiscoverySetting] = await Promise.all([
        User.findById(currentUserId).lean(),
        DiscoverySetting.findOne({ userId: currentUserId })
          .populate("lookingFor openTo languages familyPlans loveStyle pets drinking smoking")
          .lean(),
        DiscoverySetting.findOne({ userId: targetUserId })
          .populate("lookingFor openTo languages familyPlans loveStyle pets drinking smoking")
          .lean(),
      ]);

      otherDiscovery = targetDiscoverySetting;
      if (currentUser) {
        const formattedLoc = formatLocation(currentUser, targetUser);
        distance = formattedLoc.distanceKm;
        locationText = formattedLoc.locationText;
      }
      interests = extractInterests(targetDiscoverySetting, targetUser);

      matchPercentage = calculateMatchPercentage({
        mySettings: myDiscoverySetting,
        otherSettings: targetDiscoverySetting,
        myUser: currentUser,
        otherUser: targetUser,
        distanceKm: distance,
      });
    }

    const userObj = targetUser.toObject ? targetUser.toObject() : { ...targetUser };
    if (matchPercentage !== null) {
      userObj.matchPercentage = matchPercentage;
      userObj.distance = distance;
      userObj.location = locationText;
      userObj.locationText = locationText;
      userObj.interests = interests;
    }
    userObj.discoverySettings = otherDiscovery;

    return responseOnSuccess(res, HTTP_STATUS.OK, "User profile found", {
      user: userObj,
      discoverySetting: otherDiscovery,
    });
  } catch (err) {
    console.error("Error in viewUserProfile:", err.message);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Something went wrong",
      { message: err.message }
    );
  }
};

const getDiscoverySettingOptions = async (req, res) => {
  try {
    const { category } = req.query;

    if (!category) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Query parameter 'category' is required."
      );
    }

    const validCategories = [
      "lookingFor",
      "openTo",
      "languages",
      "familyPlans",
      "loveStyle",
      "pets",
      "drinking",
      "smoking",
    ];

    if (!validCategories.includes(category)) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        `'${category}' is not a valid category.`
      );
    }

    const options = await DiscoverySettingOption.find({ category }).sort({
      option: 1,
    });

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      `'${category}' options fetched successfully.`,
      {
        options,
      }
    );
  } catch (error) {
    console.error("❌ Error fetching setting options:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch setting options",
      { message: error.message }
    );
  }
};

const saveDiscoverySettings = async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      discoveryRadius,
      ageRange,
      options = {},
      interestedGender,
    } = req.body;

    if (
      discoveryRadius === undefined &&
      !ageRange &&
      Object.keys(options).length === 0 &&
      !interestedGender
    ) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "No discovery settings provided to update."
      );
    }

    const validationPayload = {
      ...(discoveryRadius !== undefined ? { discoveryRadius } : {}),
      ...(ageRange !== undefined ? { ageRange } : {}),
      ...(interestedGender ? { interestedGender } : {}),
      ...options,
    };
    const validation = await validateDiscoverySettings(validationPayload);
    if (!validation.success) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        "Validation error",
        validation.errors || { message: validation.message }
      );
    }

    const allowedOptionFields = [
      "lookingFor",
      "openTo",
      "languages",
      "familyPlans",
      "loveStyle",
      "pets",
      "drinking",
      "smoking",
    ];

    const updateData = {};

    // Add ageRange and interestedGender if present
    if (discoveryRadius) updateData.discoveryRadius = discoveryRadius;
    if (ageRange) updateData.ageRange = ageRange;
    if (interestedGender) updateData.interestedGender = interestedGender;

    // Flatten options into updateData
    for (const key of allowedOptionFields) {
      if (options[key] !== undefined) {
        updateData[key] = options[key];
      }
    }

    const discoverySetting = await DiscoverySetting.findOneAndUpdate(
      { userId },
      { $set: updateData },
      { new: true, upsert: true, runValidators: true }
    );

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Discovery settings saved successfully.",
      { settings: discoverySetting }
    );
  } catch (error) {
    console.error("Error saving discovery settings:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to save discovery settings.",
      { message: error.message }
    );
  }
};

const getDiscoverySettings = async (req, res) => {
  try {
    const userId = req.user._id;

    const discoverySetting = await DiscoverySetting.findOne({ userId })
      .populate("languages")
      .populate("interestedGender")
      .populate("loveStyle")
      .populate("familyPlans")
      .populate("openTo")
      .populate("lookingFor")
      .populate("pets")
      .populate("drinking")
      .populate("smoking");

    if (!discoverySetting) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "No discovery settings found for the user."
      );
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Discovery settings retrieved successfully.",
      { discoverySetting }
    );
  } catch (error) {
    console.error("Error fetching discovery settings:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to retrieve discovery settings.",
      { message: error.message }
    );
  }
};

module.exports = {
  getDiscoverySettingOptions,
  saveDiscoverySettings,
  getDiscoverySettings,
  searchUsers,
  viewUserProfile,
};
