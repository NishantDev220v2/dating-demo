const Interaction = require("../../models/Interaction");
const DiscoverySetting = require("../../models/DiscoverySetting");
const DiscoverySettingOption = require("../../models/DiscoverySettingOption");
const Gender = require("../../models/Gender");
const Event = require("../../models/Event");
const Subscription = require("../../models/Subscription");

const User = require("../../models/User");
const firebaseService = require("../../services/firebaseService");
const {
  PUSH_NOTIFICATION_MESSAGES,
  NOTIFICATION_EVENTS,
  NOTIFICATION_MESSAGES,
} = require("../../utils/notificationConstants");
const NotificationService = require("../../services/notificationService");
const { notifyEventConnection } = require("../../services/eventNotificationService");
const { triggerBadgeSync } = require("../../services/badgeSyncService");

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

// Helper function to fetch all active device tokens for a user
const getUserDeviceTokens = async (userId) => {
  try {
    const user = await User.findById(userId).select(
      "deviceToken deviceTokens pushNotificationsEnabled"
    );
    const tokens = [];
    if (user?.deviceToken && typeof user.deviceToken === "string") {
      tokens.push(user.deviceToken);
    }
    if (Array.isArray(user?.deviceTokens)) {
      user.deviceTokens.forEach((dt) => {
        if (dt?.token && !tokens.includes(dt.token)) {
          tokens.push(dt.token);
        }
      });
    }
    return {
      tokens,
      pushNotificationsEnabled: user ? user.pushNotificationsEnabled !== false : false,
    };
  } catch (error) {
    console.error(`Error fetching device tokens for user ${userId}:`, error);
    return { tokens: [], pushNotificationsEnabled: false };
  }
};

const getUserName = async (userId) => {
  const user = await User.findById(userId).select("fullName").lean();
  return user?.fullName || "Someone";
};

const getUserDetails = async (userId) => {
  try {
    const user = await User.findById(userId)
      .select("-password -deviceToken -refreshToken -resetToken") // Exclude sensitive fields
      .populate("role", "name") // Populate role name
      .populate("gender", "name") // Populate gender name
      .populate("maritalStatus", "name") // Populate marital status name
      .populate("religion", "name") // Populate religion name
      .lean(); // Convert to plain JS object for performance
    return user || null; // Return user object or null if not found
  } catch (error) {
    console.error(`Error fetching user details for user ${userId}:`, error);
    return null;
  }
};

// Helper function to send notification for an interaction
const sendInteractionNotification = async (
  toUserId,
  interactionType,
  fromUserId,
  chatId = null
) => {
  const { tokens, pushNotificationsEnabled } = await getUserDeviceTokens(
    toUserId
  );

  const eventType = NOTIFICATION_EVENTS[interactionType.toUpperCase()];
  if (!eventType) {
    throw new Error(`Invalid interaction type: ${interactionType}`);
  }

  const senderName = await getUserName(fromUserId);
  const message = NOTIFICATION_MESSAGES[eventType]({ senderName });
  const senderData = await getUserDetails(fromUserId);

  // Prepare user details for notificationData
  const userDetails = senderData
    ? {
        fullName: senderData.fullName,
        firstName: senderData.firstName,
        lastName: senderData.lastName,
        email: senderData.email || undefined,
        phoneNumber: senderData.phoneNumber || undefined,
        dob: senderData.dob,
        age: senderData.age,
        role: senderData.role?.name || undefined, // Populated field
        gender: senderData.gender?.name || undefined, // Populated field
        maritalStatus: senderData.maritalStatus?.name || undefined, // Populated field
        religion: senderData.religion?.name || undefined, // Populated field
        pictures: senderData.pictures || undefined,
        profilePicture: senderData.profilePicture || undefined,
      }
    : null;

  const userImage =
    senderData?.profilePicture?.url ||
    senderData?.pictures?.[0]?.url ||
    undefined;

  const notificationData = {
    fromUserId,
    user: userDetails, // Include user details in notificationData
    userImage,
    image: userImage,
  };
  if (chatId) {
    notificationData.chatId = chatId;
  }

  await NotificationService.createNotification({
    userId: toUserId,
    message,
    eventType,
    data: notificationData,
  });

  if (!pushNotificationsEnabled) {
    console.log(`Push notifications disabled for user ${toUserId}`);
    return { success: false, reason: "Push notifications disabled" };
  }

  if (!tokens || !tokens.length) {
    console.log(`No device token found for user ${toUserId}`);
    return { success: false, reason: "No device token" };
  }

  // Get notification details from constants
  const { title, body, deeplink } =
    PUSH_NOTIFICATION_MESSAGES[interactionType] || {};
  const data = {
    fromUserId: String(fromUserId),
    type: interactionType,
    ...(deeplink && { deeplink }), // Include deeplink if it exists
  };

  if (interactionType === "reject") {
    // Skip notification for rejections to maintain privacy
    return { success: true, reason: "Notification skipped for reject" };
  }

  if (!title || !body) {
    console.log(`Invalid interaction type: ${interactionType}`);
    return { success: false, reason: "Invalid interaction type" };
  }

  // Add chatId for match notifications
  if (interactionType === "match" && chatId) {
    data.chatId = chatId;
  }

  try {
    const response = await firebaseService.sendPushNotificationToMultiple(
      tokens,
      title,
      body,
      data
    );
    console.log(
      `Notification sent to user ${toUserId} for ${interactionType}:`,
      response
    );
    return { success: true, response };
  } catch (error) {
    console.error(`Error sending notification to user ${toUserId}:`, error);
    return { success: false, error: error.message };
  }
};

const addInteraction = async (req, res) => {
  const currentUserId = req.user._id;
  const toUserId = req.body.toUserId;
  const eventId = req.body.eventId;
  const interactionType = req.query.interactionType;

  try {
    if (!currentUserId || !toUserId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Missing required user information"
      );
    }

    if (currentUserId.toString() === toUserId.toString()) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "You cannot interact with yourself"
      );
    }

    // Get or create current user's Interaction
    let interaction = await Interaction.findOne({ user: currentUserId });
    if (!interaction) {
      interaction = new Interaction({ user: currentUserId });
      await interaction.save();
    }

    // Get or create other user's Interaction
    let otherUserInteraction = await Interaction.findOne({ user: toUserId });
    if (!otherUserInteraction) {
      otherUserInteraction = new Interaction({ user: toUserId });
      await otherUserInteraction.save();
    }

    // Utility to remove from arrays
    const removeFromArray = (arr, item) => {
      const index = arr.indexOf(item);
      if (index !== -1) arr.splice(index, 1);
    };

    // Check user's premium status
    let sender = await User.findById(currentUserId).select("isPremium subscriptionId").lean();
    let isPremium = Boolean(sender?.isPremium);
    if (!isPremium) {
      const activeSub = await Subscription.findOne({
        userId: currentUserId,
        status: "active",
        currentPeriodEnd: { $gt: new Date() },
      }).lean();
      if (activeSub) {
        isPremium = true;
        await User.findByIdAndUpdate(currentUserId, {
          isPremium: true,
          subscriptionId: activeSub._id,
        });
      }
    }

    switch (interactionType) {
      case "crush":
        if (interaction.crushes.includes(toUserId)) {
          return responseOnFailure(
            res,
            HTTP_STATUS.BAD_REQUEST,
            "User is already added as a crush"
          );
        }

        // Limit for free plan: Maximum 10 likes per 24 hours (rolling 24-hour cap)
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const recentLikes = (interaction.likeHistory || []).filter(
          (item) => item.createdAt && new Date(item.createdAt) > twentyFourHoursAgo
        );

        if (!isPremium && recentLikes.length >= 10) {
          const oldestLike = recentLikes.reduce((min, cur) =>
            new Date(cur.createdAt) < new Date(min.createdAt) ? cur : min
          );
          const msRemaining =
            new Date(oldestLike.createdAt).getTime() +
            24 * 60 * 60 * 1000 -
            Date.now();
          const hoursRemaining = Math.max(1, Math.ceil(msRemaining / (1000 * 60 * 60)));

          return responseOnFailure(
            res,
            HTTP_STATUS.FORBIDDEN,
            `You have reached your free limit of 10 likes per day. Upgrade to Duple Match Premium for unlimited likes or try again in ${hoursRemaining} hour${hoursRemaining === 1 ? "" : "s"}!`
          );
        }

        // Remove from conflicting arrays
        removeFromArray(interaction.rejections, toUserId);
        removeFromArray(interaction.favorites, toUserId);

        // If other user already crushed you → mutual match!
        if (otherUserInteraction.crushes.includes(currentUserId)) {
          // Create or get chat room
          const chatRoom = await firebaseService.createOrGetChatRoom(
            currentUserId,
            toUserId
          );

          const matchCreatedAt = new Date();

          // Update both users atomically
          const [otherUserInteractionUpdate, currentUserInteractionUpdate] =
            await Promise.all([
              Interaction.findOneAndUpdate(
                { user: toUserId },
                {
                  $push: {
                    matches: {
                      user: currentUserId,
                      chatId: chatRoom.chatId,
                      createdAt: matchCreatedAt,
                    },
                  },
                  $pull: {
                    crushes: currentUserId,
                    eventCrushes: { user: currentUserId },
                  },
                },
                { new: true }
              ),
              Interaction.findOneAndUpdate(
                { user: currentUserId },
                {
                  $push: {
                    matches: {
                      user: toUserId,
                      chatId: chatRoom.chatId,
                      createdAt: matchCreatedAt,
                    },
                    likeHistory: { user: toUserId, createdAt: matchCreatedAt },
                  },
                  $pull: {
                    crushes: toUserId,
                    eventCrushes: { user: toUserId },
                  },
                },
                { new: true }
              ),
            ]);

          if (otherUserInteractionUpdate && currentUserInteractionUpdate) {
            // Send notifications to both users for the match
            await Promise.all([
              sendInteractionNotification(
                toUserId,
                "match",
                currentUserId,
                chatRoom.chatId
              ),
              sendInteractionNotification(
                currentUserId,
                "match",
                toUserId,
                chatRoom.chatId
              ),
            ]);

            triggerBadgeSync(currentUserId);
            triggerBadgeSync(toUserId);

            return responseOnSuccess(
              res,
              HTTP_STATUS.OK,
              "Mutual match created successfully",
              {
                currentUser: currentUserInteractionUpdate,
                otherUser: otherUserInteractionUpdate,
              }
            );
          } else {
            return responseOnFailure(
              res,
              HTTP_STATUS.INTERNAL_SERVER_ERROR,
              "Failed to create mutual match"
            );
          }
        } else {
          // No mutual yet → Just add to crush
          interaction.crushes.push(toUserId);
          interaction.likeHistory.push({ user: toUserId, createdAt: new Date() });

          let eventDoc = null;
          if (eventId) {
            eventDoc = await Event.findById(eventId).lean();
            if (eventDoc) {
              interaction.eventCrushes = (interaction.eventCrushes || []).filter(
                (row) => String(row.user) !== String(toUserId)
              );
              interaction.eventCrushes.push({
                user: toUserId,
                event: eventDoc._id,
                eventName: eventDoc.name || "",
                createdAt: new Date(),
              });
            }
          }

          // Event likes get event-specific copy; discovery likes use the generic crush notice.
          if (eventDoc) {
            void notifyEventConnection(currentUserId, toUserId, eventDoc);
          } else {
            await sendInteractionNotification(toUserId, "crush", currentUserId);
          }
        }

        break;

      case "reject":
        if (interaction.rejections.includes(toUserId)) {
          return responseOnFailure(
            res,
            HTTP_STATUS.BAD_REQUEST,
            "User is already added as rejected"
          );
        }

        // Remove from conflicting arrays
        removeFromArray(interaction.crushes, toUserId);
        removeFromArray(interaction.favorites, toUserId);
        interaction.eventCrushes = (interaction.eventCrushes || []).filter(
          (row) => String(row.user) !== String(toUserId)
        );

        interaction.rejections.push(toUserId);
        // Optionally send notification (skipped by default)
        // await sendInteractionNotification(toUserId, "reject", currentUserId);
        break;

      case "favorite":
        if (interaction.favorites.includes(toUserId)) {
          return responseOnFailure(
            res,
            HTTP_STATUS.BAD_REQUEST,
            "User is already added as favorite"
          );
        }



        if (
          interaction.crushes.includes(toUserId) ||
          interaction.rejections.includes(toUserId)
        ) {
          return responseOnFailure(
            res,
            HTTP_STATUS.BAD_REQUEST,
            "User cannot be added to favorites if they are already a crush or rejected"
          );
        }

        interaction.favorites.push(toUserId);
        // Send notification to the other user
        await sendInteractionNotification(toUserId, "favorite", currentUserId);
        break;

      default:
        return responseOnFailure(
          res,
          HTTP_STATUS.BAD_REQUEST,
          "Invalid interaction type"
        );
    }

    // Save if normal (not a match case)
    await interaction.save();
    triggerBadgeSync(toUserId);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      `${
        interactionType.charAt(0).toUpperCase() + interactionType.slice(1)
      } added successfully`,
      interaction
    );
  } catch (err) {
    console.error("Error adding interaction:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to add interaction",
      { message: err.message }
    );
  }
};

const getInteractions = async (req, res) => {
  const currentUserId = req.user._id;
  const { interactionType, page, limit, search } = req.query;

  // Parse pagination parameters (optional)
  const pageNum = page ? parseInt(page) : undefined;
  const limitNum = limit ? parseInt(limit) : undefined;
  const skip = pageNum && limitNum ? (pageNum - 1) * limitNum : 0;

  try {
    if (!interactionType) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "interactionType query parameter is required"
      );
    }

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

    // Fields needed to compute full compatibility matching
    const userPopulateFields =
      "fullName firstName lastName email profilePicture pictures dob age location gender maritalStatus religion intent";

    // Fetch interactions with populated user data using lean()
    const interaction = await Interaction.findOne({ user: currentUserId })
      .lean()
      .populate("crushes", userPopulateFields)
      .populate("favorites", userPopulateFields)
      .populate("rejections", userPopulateFields)
      .populate("matches.user", userPopulateFields);

    if (!interaction) {
      return responseOnSuccess(res, HTTP_STATUS.OK, "No interactions found", {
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

    let result = [];
    let totalUsers = 0;
    let sourceData = [];

    // Select the source data based on interactionType
    switch (interactionType.toLowerCase()) {
      case "crush":
        sourceData = interaction.crushes || [];
        break;
      case "favorite":
        sourceData = interaction.favorites || [];
        break;
      case "reject":
        sourceData = interaction.rejections || [];
        break;
      case "match":
        sourceData = (interaction.matches || []).map((m) => ({
          ...m.user, // Already a plain object due to lean()
          chatId: m.chatId,
        }));
        break;
      default:
        return responseOnFailure(
          res,
          HTTP_STATUS.BAD_REQUEST,
          "Invalid interaction type"
        );
    }

    // Fetch discovery settings for all relevant users
    const userIds = sourceData.map((user) => user._id);
    const discoverySettings = await DiscoverySetting.find({ userId: { $in: userIds } })
      .populate("interestedGender")
      .populate("lookingFor")
      .populate("openTo")
      .populate("languages")
      .populate("familyPlans")
      .populate("loveStyle")
      .populate("pets")
      .populate("drinking")
      .populate("smoking")
      .lean(); // Use lean() for discovery settings as well

    // Create a map of discovery settings by userId for efficient lookup
    const discoverySettingsMap = discoverySettings.reduce((map, setting) => {
      map[setting.userId.toString()] = setting;
      return map;
    }, {});

    const [currentUser, currentDiscovery] = await Promise.all([
      User.findById(currentUserId).lean(),
      DiscoverySetting.findOne({ userId: currentUserId })
        .populate("interestedGender lookingFor openTo languages familyPlans loveStyle pets drinking smoking")
        .lean(),
    ]);

    // Merge discovery settings and compute compatibility into sourceData using single source of truth
    sourceData = sourceData.map((u) => {
      const setting = discoverySettingsMap[u._id.toString()] || null;
      return enrichUserWithCompatibility(currentUser, currentDiscovery, u, setting);
    });

    if (interactionType.toLowerCase() === "crush") {
      const eventCrushMap = {};
      for (const row of interaction.eventCrushes || []) {
        if (!row?.user) continue;
        eventCrushMap[String(row.user)] = row;
      }
      sourceData = sourceData.map((user) => {
        const meta = eventCrushMap[String(user._id)];
        if (!meta) return user;
        return {
          ...user,
          fromEvent: true,
          eventId: meta.event ? String(meta.event) : undefined,
          eventName: meta.eventName || "",
        };
      });
    }

    // Apply search filter if search query is provided
    if (search) {
      const searchRegex = new RegExp(search, "i");
      sourceData = sourceData.filter(
        (user) =>
          searchRegex.test(user.fullName) || searchRegex.test(user.email)
      );
    }

    totalUsers = sourceData.length;

    // Apply pagination if both page and limit are provided
    if (pageNum && limitNum) {
      result = sourceData.slice(skip, skip + limitNum);
    } else {
      result = sourceData; // Return all data if no pagination
    }

    // Prepare response data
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
        ? `${
            interactionType.charAt(0).toUpperCase() + interactionType.slice(1)
          } search results fetched successfully`
        : `${
            interactionType.charAt(0).toUpperCase() + interactionType.slice(1)
          } list fetched successfully`,
      responseData
    );
  } catch (err) {
    console.error("Error fetching interaction by type:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch interactions",
      { message: err.message }
    );
  }
};

const getCrushesOnMe = async (req, res) => {
  const currentUserId = req.user._id;
  const { page, limit, search } = req.query;

  // Parse pagination parameters (optional)
  const pageNum = page ? parseInt(page) : undefined;
  const limitNum = limit ? parseInt(limit) : undefined;
  const skip = pageNum && limitNum ? (pageNum - 1) * limitNum : 0;

  try {
    if (!currentUserId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Missing required user information"
      );
    }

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

    // Build query for interactions
    let query = { crushes: currentUserId };

    const userPopulateFields =
      "fullName firstName lastName email profilePicture pictures dob age location gender maritalStatus religion intent";

    // Fetch all matching interactions
    let interactions = await Interaction.find(query)
      .populate("user", userPopulateFields)
      .select("user eventCrushes")
      .lean();

    // Clean up any orphaned interaction documents where the user account was deleted from DB
    const orphanedInteractions = interactions.filter((i) => !i.user);
    if (orphanedInteractions.length > 0) {
      const orphanedIds = orphanedInteractions.map((i) => i._id);
      await Interaction.deleteMany({ _id: { $in: orphanedIds } }).catch(() => {});
      interactions = interactions.filter((i) => Boolean(i.user));
    }

    // Extract users who crushed on me (+ event context when the like came from an event)
    let crushers = interactions
      .map((interaction) => {
        const user = interaction.user;
        if (!user) return null;
        const meta = (interaction.eventCrushes || []).find(
          (row) => String(row.user) === String(currentUserId)
        );
        if (!meta) {
          return { ...user, fromEvent: false };
        }
        return {
          ...user,
          fromEvent: true,
          eventId: meta.event ? String(meta.event) : undefined,
          eventName: meta.eventName || "",
        };
      })
      .filter(Boolean);

    const crusherIds = crushers.map((u) => u._id);
    const crusherDiscoverySettings = await DiscoverySetting.find({
      userId: { $in: crusherIds },
    })
      .populate("interestedGender lookingFor openTo languages familyPlans loveStyle pets drinking smoking")
      .lean();

    const crusherDiscoveryMap = crusherDiscoverySettings.reduce((map, s) => {
      map[s.userId.toString()] = s;
      return map;
    }, {});

    const [currentUser, currentDiscovery] = await Promise.all([
      User.findById(currentUserId).lean(),
      DiscoverySetting.findOne({ userId: currentUserId })
        .populate("interestedGender lookingFor openTo languages familyPlans loveStyle pets drinking smoking")
        .lean(),
    ]);

    // Single source of truth for compatibility enrichment
    crushers = crushers.map((u) => {
      const setting = crusherDiscoveryMap[u._id.toString()] || null;
      return enrichUserWithCompatibility(currentUser, currentDiscovery, u, setting);
    });

    // Apply search filter if search query is provided
    if (search) {
      const searchRegex = new RegExp(search, "i");
      crushers = crushers.filter(
        (user) =>
          searchRegex.test(user.fullName) || searchRegex.test(user.email)
      );
    }

    // Accurate count of valid, existing users who crushed on me
    const totalUsers = crushers.length;
    const isPremium = Boolean(currentUser?.isPremium);

    // Free users can only view 1 crush before subscription; mask remaining crushes server-side
    let processedCrushers = crushers;
    if (!isPremium && crushers.length > 1) {
      processedCrushers = crushers.map((u, index) => {
        if (index === 0) {
          return {
            ...u,
            isLocked: false,
          };
        }
        return {
          _id: u._id,
          id: u._id,
          fullName: "Duple Match Member",
          firstName: "Duple Match",
          lastName: "Member",
          dob: null,
          age: null,
          profilePicture: null,
          pictures: [],
          isLocked: true,
          matchPercentage: null,
          interests: [],
          location: "Location hidden",
          locationText: "Location hidden",
          fromEvent: u.fromEvent,
          eventName: u.eventName,
        };
      });
    } else {
      processedCrushers = crushers.map((u) => ({ ...u, isLocked: false }));
    }

    // Apply pagination slicing on the processed list of valid users
    let paginatedCrushers = processedCrushers;
    if (pageNum && limitNum) {
      paginatedCrushers = processedCrushers.slice(skip, skip + limitNum);
    }

    // Prepare response data with unlock metadata
    const responseData = {
      users: paginatedCrushers,
      meta: {
        totalCrushes: totalUsers,
        unlockedCount: isPremium ? totalUsers : Math.min(1, totalUsers),
        isPremium,
        upgradeRequired: !isPremium && totalUsers > 1,
      },
    };

    // Include pagination metadata if pagination is used
    if (pageNum && limitNum) {
      const totalPages = Math.ceil(totalUsers / limitNum) || (totalUsers === 0 ? 0 : 1);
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
        ? "Search results for users who have a crush on you retrieved successfully"
        : "Users who have a crush on you retrieved successfully",
      responseData
    );
  } catch (err) {
    console.error("Error fetching crushers:", err);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to fetch crushers",
      { message: err.message }
    );
  }
};

module.exports = {
  addInteraction,
  getInteractions,
  getCrushesOnMe,
};
