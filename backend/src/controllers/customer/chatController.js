const Interaction = require("../../models/Interaction");

const User = require("../../models/User");

const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");
const firebaseService = require("../../services/firebaseService");
const { uploadToCloudinary } = require("../../helpers/fileUploadHelper");

async function getChatAccessAndExpiry(userId, chatId) {
  if (!chatId || typeof chatId !== "string") {
    return {
      allowed: false,
      canChat: false,
      matchedAt: null,
      chatExpiresAt: null,
      isPremium: false,
    };
  }

  const [interaction, user] = await Promise.all([
    Interaction.findOne({ user: userId }).select("matches createdAt").lean(),
    User.findById(userId).select("isPremium createdAt").lean(),
  ]);

  if (!interaction?.matches?.length) {
    return {
      allowed: false,
      canChat: false,
      matchedAt: null,
      chatExpiresAt: null,
      isPremium: Boolean(user?.isPremium),
    };
  }

  const match = interaction.matches.find((m) => m.chatId === chatId);
  if (!match) {
    return {
      allowed: false,
      canChat: false,
      matchedAt: null,
      chatExpiresAt: null,
      isPremium: Boolean(user?.isPremium),
    };
  }

  const isPremium = Boolean(user?.isPremium);
  // Authoritative match creation timestamp
  // If match.createdAt is missing on legacy records, fallback to interaction.createdAt or user.createdAt (NEVER Date.now()!)
  const fallbackDate =
    interaction.createdAt || user?.createdAt || new Date(0);
  const matchedAtDate = match.createdAt
    ? new Date(match.createdAt)
    : new Date(fallbackDate);
  const matchedAt = matchedAtDate.getTime();
  const chatExpiresAt = matchedAt + 24 * 60 * 60 * 1000;
  const isExpired = Date.now() > chatExpiresAt;
  const canChat = isPremium || !isExpired;

  return {
    allowed: true,
    canChat,
    isExpired,
    matchedAt,
    chatExpiresAt,
    isPremium,
  };
}

async function userCanAccessChat(userId, chatId) {
  const result = await getChatAccessAndExpiry(userId, chatId);
  return result.allowed;
}

// const getmatchesChat = async (req, res) => {
//   const currentUserId = req.user._id;
//   const { page, limit, search } = req.query;

//   // Parse pagination parameters (optional)
//   const pageNum = page ? parseInt(page) : undefined;
//   const limitNum = limit ? parseInt(limit) : undefined;
//   const skip = pageNum && limitNum ? (pageNum - 1) * limitNum : 0;

//   try {
//     // Validate pagination parameters if provided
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

//     // Fetch interactions with populated matches data using lean()
//     const interaction = await Interaction.findOne({ user: currentUserId })
//       .lean()
//       .populate("matches.user", "fullName email profilePicture pictures dob");

//     if (!interaction) {
//       return responseOnSuccess(res, HTTP_STATUS.OK, "No matches found", {
//         users: [],
//         ...(pageNum && limitNum
//           ? {
//               pagination: {
//                 currentPage: pageNum || 1,
//                 totalPages: 0,
//                 totalUsers: 0,
//                 limit: limitNum,
//                 hasNextPage: false,
//                 hasPrevPage: false,
//               },
//             }
//           : {}),
//       });
//     }

//     // Extract matches data
//     let sourceData = (interaction.matches || []).map((m) => ({
//       ...m.user, // Already a plain object due to lean()
//       chatId: m.chatId,
//     }));

//     // Fetch discovery settings for all relevant users
//     const userIds = sourceData.map((user) => user._id);
//     const discoverySettings = await DiscoverySetting.find({
//       userId: { $in: userIds },
//     })
//       .populate("interestedGender")
//       .populate("lookingFor")
//       .populate("openTo")
//       .populate("languages")
//       .populate("familyPlans")
//       .populate("loveStyle")
//       .populate("pets")
//       .populate("drinking")
//       .populate("smoking")
//       .lean();

//     // Create a map of discovery settings by userId for efficient lookup
//     const discoverySettingsMap = discoverySettings.reduce((map, setting) => {
//       map[setting.userId.toString()] = {
//         ageRange: setting.ageRange,
//         interestedGender: setting.interestedGender,
//         lookingFor: setting.lookingFor,
//         openTo: setting.openTo,
//         languages: setting.languages,
//         familyPlans: setting.familyPlans,
//         loveStyle: setting.loveStyle,
//         pets: setting.pets,
//         drinking: setting.drinking,
//         smoking: setting.smoking,
//         discoveryRadius: setting.discoveryRadius,
//       };
//       return map;
//     }, {});

//     // Fetch last message for each chatId and merge with sourceData
//     sourceData = await Promise.all(
//       sourceData.map(async (user) => {
//         const lastMessage = await firebaseService.getLastChatMessage(user.chatId);
//         return {
//           ...user,
//           discoverySettings: discoverySettingsMap[user._id.toString()] || null,
//           lastMessage: lastMessage || null, // Include last message (null if none)
//         };
//       })
//     );

//     // Apply search filter if search query is provided
//     if (search) {
//       const searchRegex = new RegExp(search, "i");
//       sourceData = sourceData.filter(
//         (user) =>
//           searchRegex.test(user.fullName) || searchRegex.test(user.email)
//       );
//     }

//     const totalUsers = sourceData.length;

//     // Apply pagination if both page and limit are provided
//     let result = sourceData;
//     if (pageNum && limitNum) {
//       result = sourceData.slice(skip, skip + limitNum);
//     }

//     // Prepare response data
//     const responseData = { users: result };

//     // Include pagination metadata if pagination is used
//     if (pageNum && limitNum) {
//       const totalPages = Math.ceil(totalUsers / limitNum);
//       responseData.pagination = {
//         currentPage: pageNum,
//         totalPages,
//         totalUsers,
//         limit: limitNum,
//         hasNextPage: pageNum < totalPages,
//         hasPrevPage: pageNum > 1,
//       };
//     }

//     return responseOnSuccess(
//       res,
//       HTTP_STATUS.OK,
//       search
//         ? "Match search results fetched successfully"
//         : "Matches list fetched successfully",
//       responseData
//     );
//   } catch (err) {
//     console.error("Error fetching matches:", err);
//     return responseOnFailure(
//       res,
//       HTTP_STATUS.INTERNAL_SERVER_ERROR,
//       "Failed to fetch matches",
//       { message: err.message }
//     );
//   }
// };

// const { getLastChatMessage } = require("../path/to/your/firebase-service"); // Adjust the path

const getmatchesChat = async (req, res) => {
  const currentUserId = req.user._id;
  const { page, limit, search } = req.query;

  // Parse pagination parameters (optional)
  const pageNum = page ? parseInt(page) : undefined;
  const limitNum = limit ? parseInt(limit) : undefined;
  const skip = pageNum && limitNum ? (pageNum - 1) * limitNum : 0;

  try {
    // Validate pagination parameters if provided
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

    // Fetch interactions and user details for premium/timestamp calculations
    const [interaction, currentUser] = await Promise.all([
      Interaction.findOne({ user: currentUserId })
        .lean()
        .populate(
          "matches.user",
          "fullName firstName lastName email profilePicture pictures dob e2eePublicKey e2eeKeyId e2eePublicKeyHistory",
        ),
      User.findById(currentUserId).select("isPremium createdAt").lean(),
    ]);

    const isPremium = Boolean(currentUser?.isPremium);

    if (!interaction) {
      return responseOnSuccess(res, HTTP_STATUS.OK, "No matches found", {
        users: [],
        ...(pageNum && limitNum
          ? {
              pagination: {
                currentPage: pageNum || 1,
                totalPages: 0,
                totalUsers: 0,
                limit: limitNum,
                hasNextPage: false,
                hasPrevPage: false,
              },
            }
          : {}),
      });
    }

    // Extract matches data (minimal fields for chat list)
    let sourceData = (interaction.matches || [])
      .map((m) => {
        const peer = m.user;
        if (!peer || typeof peer !== "object") return null;
        const peerId = peer._id || peer.id;
        if (!peerId) return null;

        const fallbackDate =
          interaction.createdAt || currentUser?.createdAt || new Date(0);
        const matchedAtDate = m.createdAt
          ? new Date(m.createdAt)
          : new Date(fallbackDate);
        const matchedAt = matchedAtDate.getTime();
        const chatExpiresAt = matchedAt + 24 * 60 * 60 * 1000;
        const isChatExpired = Date.now() > chatExpiresAt;
        const canChat = isPremium || !isChatExpired;

        return {
          ...peer,
          _id: String(peerId),
          id: String(peerId),
          fullName:
            peer.fullName ||
            `${peer.firstName || ""} ${peer.lastName || ""}`.trim() ||
            null,
          chatId: m.chatId,
          matchedAt,
          chatExpiresAt,
          canChat,
          isChatExpired,
        };
      })
      .filter(Boolean);

    // Apply search filter before Firebase enrichment
    if (search) {
      const searchRegex = new RegExp(search, "i");
      sourceData = sourceData.filter(
        (user) =>
          searchRegex.test(user.fullName || "") ||
          searchRegex.test(user.email || ""),
      );
    }

    const totalUsers = sourceData.length;

    // Last message previews (bounded timeout per chat; parallel, non-blocking on failure)
    let enriched = await Promise.all(
      sourceData.map(async (user) => {
        const lastMessage = user.chatId
          ? await firebaseService.getLastChatMessageSafe(user.chatId)
          : null;
        return {
          ...user,
          lastMessage: lastMessage || null,
        };
      }),
    );

    enriched.sort((a, b) => {
      const timestampA = a.lastMessage ? a.lastMessage.timestamp : 0;
      const timestampB = b.lastMessage ? b.lastMessage.timestamp : 0;
      return timestampB - timestampA;
    });

    let result = enriched;
    if (pageNum && limitNum) {
      result = enriched.slice(skip, skip + limitNum);
    }

    const responseData = { users: result };

    // Include pagination metadata if pagination is used
    if (pageNum && limitNum) {
      const totalPages = Math.ceil(totalUsers / limitNum);
      responseData.pagination = {
        currentPage: pageNum,
        totalPages,
        totalUsers,
        limit: limitNum,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      };
    }

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      search
        ? "Match search results fetched successfully"
        : "Matches list fetched successfully",
      responseData
    );
  } catch (err) {
    console.error("Error fetching matches:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch matches",
      { message: err.message }
    );
  }
};

const uploadChatMedia = async (req, res) => {
  const currentUserId = req.user._id;
  const chatId =
    typeof req.body?.chatId === "string" ? req.body.chatId.trim() : "";

  try {
    if (!chatId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "chatId is required.",
      );
    }

    if (!req.file) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Image file is required.",
      );
    }

    if (!req.file.mimetype?.startsWith("image/")) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Only image files are allowed.",
      );
    }

    const access = await getChatAccessAndExpiry(currentUserId, chatId);
    if (!access.allowed) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "You do not have access to this chat.",
      );
    }

    if (!access.canChat) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Your free 24-hour chat window has expired. Upgrade to Duple Match Premium to send photos and messages.",
      );
    }

    const result = await uploadToCloudinary(
      req.file.buffer,
      req.file.mimetype,
      `everbond/chat/${chatId}`,
      "image",
    );

    return responseOnSuccess(res, HTTP_STATUS.OK, "Image uploaded.", {
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (err) {
    console.error("Chat media upload error:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to upload image.",
      { message: err.message },
    );
  }
};

const uploadChatCiphertext = async (req, res) => {
  const currentUserId = req.user._id;
  const chatId =
    typeof req.body?.chatId === "string" ? req.body.chatId.trim() : "";

  try {
    if (!chatId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "chatId is required.",
      );
    }

    if (!req.file) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Ciphertext file is required.",
      );
    }

    const mime = req.file.mimetype || "";
    if (mime.startsWith("image/") || mime.startsWith("video/")) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Use /chat/media for plaintext images.",
      );
    }

    const access = await getChatAccessAndExpiry(currentUserId, chatId);
    if (!access.allowed) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "You do not have access to this chat.",
      );
    }

    if (!access.canChat) {
      return responseOnFailure(
        res,
        HTTP_STATUS.FORBIDDEN,
        "Your free 24-hour chat window has expired. Upgrade to Duple Match Premium to send photos and messages.",
      );
    }

    const result = await uploadToCloudinary(
      req.file.buffer,
      "application/octet-stream",
      `everbond/chat/${chatId}`,
      "raw",
    );

    return responseOnSuccess(res, HTTP_STATUS.OK, "Ciphertext uploaded.", {
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (err) {
    console.error("Chat ciphertext upload error:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to upload encrypted photo.",
      { message: err.message },
    );
  }
};

module.exports = {
  getmatchesChat,
  uploadChatMedia,
  uploadChatCiphertext,
};
