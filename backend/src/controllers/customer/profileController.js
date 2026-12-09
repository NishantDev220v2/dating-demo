const User = require("../../models/User");
const Subscription = require("../../models/Subscription");
const MaritalStatus = require("../../models/MaritalStatus");
const Religion = require("../../models/Religion");
const Intent = require("../../models/Intent");
const Gender = require("../../models/Gender");
const DiscoverySettingOption = require("../../models/DiscoverySettingOption");
const DiscoverySetting = require("../../models/DiscoverySetting");

const {
  validateUpdateProfile,
  validateCompleteProfileStep1,
  validateCompleteProfileStep2,
  validateCompleteProfileStep3,
  validateCompleteProfileStep4,
  validateCompleteProfileStep5,
  validateCompleteProfileStep6,
  validatePictureReferences,
  validateProfilePictureReference,
} = require("../../validators/userValidator");

const {
  isProfileComplete,
  getIncompleteProfileStep,
  getProfileCompletionPercentage,
} = require("../../utils/checkProfileCompletion");
const { resolveIsPremium } = require("../../utils/userResponseHelper");

const {
  uploadMultipleToCloudinary,
  uploadToCloudinary,
  deleteFromCloudinary,
  generateUploadSignature,
} = require("../../helpers/fileUploadHelper");

const {
  responseOnSuccess,
  responseOnFailure,
  HTTP_STATUS,
} = require("../../helpers/responseHelper");
const { notifyUserOfNearbyEvents } = require("../../services/eventNotificationService");
const { getSubscriptionPlans } = require("./subscriptionPlanController");
const { verifyAccessToken } = require("../../helpers/jwtHelper");
const { triggerBadgeSync } = require("../../services/badgeSyncService");
const { parseAndValidateCoordinates } = require("../../utils/geoValidator");
const { getCityFromCoordinates } = require("../../services/geocoding.service");

function mapCloudinaryPictures(pictures = []) {
  return pictures.map((file) => ({
    url: file.url,
    publicId: file.public_id ?? file.publicId,
    type: file.resource_type ?? file.type ?? "image",
  }));
}

function mapReferencedPictures(pictures = []) {
  return pictures.map((pic) => ({
    url: pic.url,
    publicId: pic.publicId,
    type: pic.type || "image",
  }));
}

function appendGalleryPictures(user, newPictures) {
  const existingPicturesCount = user.pictures.length;
  const newFilesCount = newPictures.length;

  if (existingPicturesCount + newFilesCount > 6) {
    return {
      ok: false,
      message: `You can upload up to 6 pictures only. You already have ${existingPicturesCount} uploaded.`,
    };
  }

  user.pictures.push(...newPictures);
  return { ok: true };
}

const getCloudinaryUploadSignature = async (req, res) => {
  try {
    const userId = req.user._id;
    const purpose = req.body?.purpose === "avatar" ? "avatar" : "gallery";
    const folder =
      purpose === "avatar"
        ? `users/${userId}/profilePictures`
        : `users/${userId}/pictures`;

    const signature = generateUploadSignature(folder);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Upload signature generated",
      signature,
    );
  } catch (error) {
    console.error("Cloudinary signature error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to prepare image upload",
      { message: error.message },
    );
  }
};

const completeProfileStep1 = async (req, res) => {
  try {
    const userId = req.user._id;

    const validation = await validateCompleteProfileStep1(
      req.body,
      req.user._id
    );
    if (!validation.success) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        "Validation error",
        validation.errors
      );
    }

    const { firstName, lastName, email, dob, gender } = req.body;
    const references = [{ model: Gender, id: gender, label: "Gender" }];
    const referenceErrorMsg = await validateReferences(references);
    if (referenceErrorMsg)
      return responseOnFailure(res, HTTP_STATUS.BAD_REQUEST, referenceErrorMsg);

    const user = await User.findById(userId);
    if (!user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "User not found. Please register first."
      );
    }

    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (email && !user.email) {
      user.email = email;
    }
    if (dob) user.dob = dob;
    if (gender) user.gender = gender;
    await user.save();

    const profileComplete = await isProfileComplete(user);
    const incompleteProfileStep = await getIncompleteProfileStep(user);
    const profileCompletionPercentage = await getProfileCompletionPercentage(user);

    const isPremium = await resolveIsPremium(user);

    const userData = {
      id: user._id,
      fullName: user.fullName,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email || undefined,
      phoneNumber: user.phoneNumber || undefined,
      dob: user.dob,
      age: user.age,
      gender: user.gender,
      isPremium,
      subscriptionId: user.subscriptionId || undefined,
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
      hasVisitedIceBreaker: user.hasVisitedIceBreaker,
      hasPlayedIceBreaker: user.hasPlayedIceBreaker,
      guidedTourCompleted: user.guidedTourCompleted,
    };

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Profile updated successfully",
      userData
    );
  } catch (error) {
    console.error("Update profile error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update profile",
      { message: error.message }
    );
  }
};

const completeProfileStep2 = async (req, res) => {
  try {
    const userId = req.user._id;

    const validation = await validateCompleteProfileStep2(
      req.body,
      req.user._id
    );
    if (!validation.success) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        "Validation error",
        validation.errors
      );
    }

    const { maritalStatus } = req.body;

    const references = [
      { model: MaritalStatus, id: maritalStatus, label: "Marital Status" },
    ];
    const referenceErrorMsg = await validateReferences(references);
    if (referenceErrorMsg)
      return responseOnFailure(res, HTTP_STATUS.BAD_REQUEST, referenceErrorMsg);

    const user = await User.findById(userId);
    if (!user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "User not found. Please register first."
      );
    }

    if (maritalStatus) user.maritalStatus = maritalStatus;
    await user.save();

    const profileComplete = await isProfileComplete(user);
    const incompleteProfileStep = await getIncompleteProfileStep(user);
    const profileCompletionPercentage = await getProfileCompletionPercentage(user);

    const isPremium = await resolveIsPremium(user);

    const userData = {
      id: user._id,
      fullName: user.fullName,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email || undefined,
      phoneNumber: user.phoneNumber || undefined,
      dob: user.dob,
      age: user.age,
      gender: user.gender,
      maritalStatus: user.maritalStatus,
      isPremium,
      subscriptionId: user.subscriptionId || undefined,
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
      hasVisitedIceBreaker: user.hasVisitedIceBreaker,
      hasPlayedIceBreaker: user.hasPlayedIceBreaker,
      guidedTourCompleted: user.guidedTourCompleted,
    };
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Profile updated successfully",
      userData
    );
  } catch (error) {
    console.error("Update profile error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update profile",
      { message: error.message }
    );
  }
};

const completeProfileStep3 = async (req, res) => {
  try {
    const userId = req.user._id;

    const validation = await validateCompleteProfileStep3(
      req.body,
      req.user._id
    );
    if (!validation.success) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        "Validation error",
        validation.errors
      );
    }

    const { religion } = req.body;

    const references = [{ model: Religion, id: religion, label: "Religion" }];

    const referenceErrorMsg = await validateReferences(references);
    if (referenceErrorMsg)
      return responseOnFailure(res, HTTP_STATUS.BAD_REQUEST, referenceErrorMsg);

    const user = await User.findById(userId);
    if (!user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "User not found. Please register first."
      );
    }

    if (religion) user.religion = religion;
    await user.save();

    const profileComplete = await isProfileComplete(user);
    const incompleteProfileStep = await getIncompleteProfileStep(user);
    const profileCompletionPercentage = await getProfileCompletionPercentage(user);

    const isPremium = await resolveIsPremium(user);

    const userData = {
      id: user._id,
      fullName: user.fullName,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email || undefined,
      phoneNumber: user.phoneNumber || undefined,
      dob: user.dob,
      age: user.age,
      gender: user.gender,
      maritalStatus: user.maritalStatus,
      religion: user.religion,
      isPremium,
      subscriptionId: user.subscriptionId || undefined,
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
      hasVisitedIceBreaker: user.hasVisitedIceBreaker,
      hasPlayedIceBreaker: user.hasPlayedIceBreaker,
      guidedTourCompleted: user.guidedTourCompleted,
    };
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Profile updated successfully",
      userData
    );
  } catch (error) {
    console.error("Update profile error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update profile",
      { message: error.message }
    );
  }
};

const completeProfileStep4 = async (req, res) => {
  try {
    const userId = req.user._id;

    const validation = await validateCompleteProfileStep4(
      req.body,
      req.user._id
    );
    if (!validation.success) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        "Validation error",
        validation.errors
      );
    }

    const { interestedGender } = req.body;

    const references = [
      { model: Gender, id: interestedGender, label: "Interested Gender" },
    ];

    const referenceErrorMsg = await validateReferences(references);
    if (referenceErrorMsg)
      return responseOnFailure(res, HTTP_STATUS.BAD_REQUEST, referenceErrorMsg);

    const user = await User.findById(userId);
    if (!user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "User not found. Please register first."
      );
    }

    let discoverySetting = await DiscoverySetting.findOne({ userId });
    if (!discoverySetting) {
      discoverySetting = new DiscoverySetting({ userId });
    }

    discoverySetting.interestedGender = interestedGender;
    await discoverySetting.save();

    const profileComplete = await isProfileComplete(user);
    const incompleteProfileStep = await getIncompleteProfileStep(user);
    const profileCompletionPercentage = await getProfileCompletionPercentage(user);

    const isPremium = await resolveIsPremium(user);

    const userData = {
      id: user._id,
      fullName: user.fullName,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email || undefined,
      phoneNumber: user.phoneNumber || undefined,
      dob: user.dob,
      age: user.age,
      gender: user.gender,
      maritalStatus: user.maritalStatus,
      religion: user.religion,
      interestedGender: discoverySetting.interestedGender,
      isPremium,
      subscriptionId: user.subscriptionId || undefined,
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
      hasVisitedIceBreaker: user.hasVisitedIceBreaker,
      hasPlayedIceBreaker: user.hasPlayedIceBreaker,
      guidedTourCompleted: user.guidedTourCompleted,
    };
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Profile updated successfully",
      userData
    );
  } catch (error) {
    console.error("Update profile error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update profile",
      { message: error.message }
    );
  }
};

const completeProfileStep5 = async (req, res) => {
  try {
    const userId = req.user._id;
    const data = req.body;

    const validation = await validateCompleteProfileStep5(data, req.user._id);
    if (!validation.success) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        "Validation error",
        validation.errors
      );
    }

    const { lookingFor } = data;
    const references = [{ model: DiscoverySettingOption, ids: lookingFor, label: "LookingFor" }];
    const referenceErrorMsg = await validateReferences(references);
    if (referenceErrorMsg)
      return responseOnFailure(res, HTTP_STATUS.BAD_REQUEST, referenceErrorMsg);

    let discoverySetting = await DiscoverySetting.findOne({ userId });
    if (!discoverySetting) {
      discoverySetting = new DiscoverySetting({ userId });
    }

    discoverySetting.lookingFor = lookingFor;
    await discoverySetting.save();
    const user = await User.findById(userId);
    if (!user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "User not found. Please register first."
      );
    }

    const profileComplete = await isProfileComplete(user);
    const incompleteProfileStep = await getIncompleteProfileStep(user);
    const profileCompletionPercentage = await getProfileCompletionPercentage(user);

    const isPremium = await resolveIsPremium(user);

    const userData = {
      id: user._id,
      fullName: user.fullName,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email || undefined,
      phoneNumber: user.phoneNumber || undefined,
      dob: user.dob,
      age: user.age,
      gender: user.gender,
      maritalStatus: user.maritalStatus,
      religion: user.religion,
      interestedGender: discoverySetting.interestedGender,
      lookingFor: discoverySetting.lookingFor, // Return the updated lookingFor field
      isPremium,
      subscriptionId: user.subscriptionId || undefined,
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
      hasVisitedIceBreaker: user.hasVisitedIceBreaker,
      hasPlayedIceBreaker: user.hasPlayedIceBreaker,
      guidedTourCompleted: user.guidedTourCompleted,
    };

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Profile updated successfully",
      userData
    );
  } catch (error) {
    console.error("Update profile error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update profile",
      { message: error.message }
    );
  }
};

const completeProfileStep6 = async (req, res) => {
  try {
    const userId = req.user._id;
    const referencedPictures = Array.isArray(req.body?.pictures)
      ? req.body.pictures
      : null;

    if (referencedPictures?.length) {
      const validation = validatePictureReferences(
        referencedPictures,
        userId,
        "pictures",
      );
      if (!validation.success) {
        return responseOnFailure(
          res,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          "Validation error",
          validation.errors,
        );
      }
    } else {
      const validation = await validateCompleteProfileStep6(req.files);
      if (!validation.success) {
        return responseOnFailure(
          res,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          "Validation error",
          validation.errors,
        );
      }
    }

    const user = await User.findById(userId);
    if (!user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "User not found. Please register first.",
      );
    }

    let newPictures = [];

    if (referencedPictures?.length) {
      newPictures = mapReferencedPictures(referencedPictures);
    } else if (req.files && req.files.length > 0) {
      const uploads = await uploadMultipleToCloudinary(
        req.files,
        `users/${userId}/pictures`,
      );
      newPictures = mapCloudinaryPictures(uploads);
    }

    if (newPictures.length > 0) {
      const appendResult = appendGalleryPictures(user, newPictures);
      if (!appendResult.ok) {
        return responseOnFailure(
          res,
          HTTP_STATUS.BAD_REQUEST,
          appendResult.message,
        );
      }
    }

    await user.save();

    const profileComplete = await isProfileComplete(user);
    const incompleteProfileStep = await getIncompleteProfileStep(user);
    const profileCompletionPercentage = await getProfileCompletionPercentage(user);
    console.log('Profile completion status:', {
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage
    });

    const isPremium = await resolveIsPremium(user);

    const userData = {
      id: user._id,
      fullName: user.fullName,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email || undefined,
      phoneNumber: user.phoneNumber || undefined,
      dob: user.dob,
      age: user.age,
      gender: user.gender,
      maritalStatus: user.maritalStatus,
      religion: user.religion,
      interestedGender: user.interestedGender,
      intent: user.intent,
      pictures: user.pictures,
      isPremium,
      subscriptionId: user.subscriptionId || undefined,
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
      hasVisitedIceBreaker: user.hasVisitedIceBreaker,
      hasPlayedIceBreaker: user.hasPlayedIceBreaker,
      guidedTourCompleted: user.guidedTourCompleted,
    };
    
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Profile updated successfully",
      userData
    );
  } catch (error) {
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update profile",
      { message: error.message }
    );
  }
};

const completeProfileStep7 = async (req, res) => {
  try {
    const userId = req.user._id;

    const { longitude, latitude } = req.body;

    const validation = parseAndValidateCoordinates(longitude, latitude);
    if (!validation.valid) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        validation.error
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

    user.location = {
      type: "Point",
      coordinates: validation.coordinates,
    };
    user.hasCompletedOnboarding = true;

    await user.save();

    void notifyUserOfNearbyEvents(userId);

    // Asynchronously reverse geocode city and state in background (non-blocking)
    void (async () => {
      try {
        const cityName = await getCityFromCoordinates(validation.coordinates);
        if (cityName && cityName !== "Unknown location") {
          const parts = cityName.split(",").map((p) => p.trim());
          const city = parts[0] || "";
          const state = parts[1] || "";
          await User.findByIdAndUpdate(userId, { eventCity: city, eventState: state });
        }
      } catch (geoErr) {
        console.warn("Async reverse geocode update failed:", geoErr.message);
      }
    })();

    const profileComplete = await isProfileComplete(user);
    const incompleteProfileStep = await getIncompleteProfileStep(user);
    const profileCompletionPercentage = await getProfileCompletionPercentage(user);

    const isPremium = await resolveIsPremium(user);

    const userData = {
      id: user._id,
      fullName: user.fullName,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email || undefined,
      phoneNumber: user.phoneNumber || undefined,
      dob: user.dob,
      age: user.age,
      gender: user.gender,
      maritalStatus: user.maritalStatus,
      religion: user.religion,
      interestedGender: user.interestedGender,
      intent: user.intent,
      location: user.location,
      isPremium,
      subscriptionId: user.subscriptionId || undefined,
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
      hasVisitedIceBreaker: user.hasVisitedIceBreaker,
      hasPlayedIceBreaker: user.hasPlayedIceBreaker,
      guidedTourCompleted: user.guidedTourCompleted,
    };

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Profile updated successfully",
      userData
    );
  } catch (error) {
    console.error("Update profile error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update profile",
      { message: error.message }
    );
  }
};

const updateUserLocation = async (req, res) => {
  try {
    const userId = req.user._id;
    const { longitude, latitude } = req.body;

    const validation = parseAndValidateCoordinates(longitude, latitude);
    if (!validation.valid) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        validation.error
      );
    }

    const user = await User.findById(userId);
    if (!user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "User not found."
      );
    }

    user.location = {
      type: "Point",
      coordinates: validation.coordinates,
    };

    await user.save();

    void notifyUserOfNearbyEvents(userId);

    // Asynchronously reverse geocode city and state in background (non-blocking)
    void (async () => {
      try {
        const cityName = await getCityFromCoordinates(validation.coordinates);
        if (cityName && cityName !== "Unknown location") {
          const parts = cityName.split(",").map((p) => p.trim());
          const city = parts[0] || "";
          const state = parts[1] || "";
          await User.findByIdAndUpdate(userId, { eventCity: city, eventState: state });
        }
      } catch (geoErr) {
        console.warn("Async reverse geocode update failed:", geoErr.message);
      }
    })();

    const profileComplete = await isProfileComplete(user);
    const incompleteProfileStep = await getIncompleteProfileStep(user);

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Location updated successfully",
      {
        location: user.location,
        profileComplete,
        incompleteProfileStep,
      }
    );
  } catch (error) {
    console.error("updateUserLocation error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update location",
      { message: error.message }
    );
  }
};

const getProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    // Fetch user with populated fields including discovery settings
    const user = await User.findById(userId)
      .populate("role", "name")
      .populate("gender", "name")
      .populate("maritalStatus", "name")
      .populate("religion", "name")
      .populate({
        path: "subscriptionId",
        populate: {
          path: "stripePlanId",
          select: "planName planType price billingCycle features"
        }
      });

    if (!user) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "User not found. Please register first."
      );
    }

    // Fetch discovery settings for the user
    const discoverySettings = await DiscoverySetting.findOne({ userId })
      .populate("interestedGender")
      .populate("lookingFor")
      .populate("openTo")
      .populate("languages")
      .populate("familyPlans")
      .populate("loveStyle")
      .populate("pets")
      .populate("drinking")
      .populate("smoking");

    // Calculate profile completion metrics
    const profileComplete = await isProfileComplete(user);
    const incompleteProfileStep = await getIncompleteProfileStep(user);
    const profileCompletionPercentage = await getProfileCompletionPercentage(user);

    // Auto-reconcile isPremium with active subscription
    let isPremium = Boolean(user.isPremium);
    if (!isPremium) {
      const activeSub = await Subscription.findOne({
        userId: user._id,
        status: "active",
        currentPeriodEnd: { $gt: new Date() },
      }).lean();
      if (activeSub) {
        isPremium = true;
        user.isPremium = true;
        await User.findByIdAndUpdate(user._id, {
          isPremium: true,
          subscriptionId: activeSub._id,
        });
      }
    }

    // Construct user data object with discovery settings
    const userData = {
      id: user._id,
      fullName: user.fullName,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email || undefined,
      phoneNumber: user.phoneNumber || undefined,
      dob: user.dob,
      age: user.age,
      role: user.role,
      gender: user.gender,
      maritalStatus: user.maritalStatus,
      religion: user.religion,
      location: user.location,
      pictures: user.pictures,
      profilePicture: user.profilePicture,
      isPremium,
      subscriptionId: user.subscriptionId || undefined,
      subscription: user.subscriptionId || undefined,
      discoverySettings: discoverySettings ? {
        ageRange: discoverySettings.ageRange,
        interestedGender: discoverySettings.interestedGender,
        lookingFor: discoverySettings.lookingFor,
        openTo: discoverySettings.openTo,
        languages: discoverySettings.languages,
        familyPlans: discoverySettings.familyPlans,
        loveStyle: discoverySettings.loveStyle,
        pets: discoverySettings.pets,
        drinking: discoverySettings.drinking,
        smoking: discoverySettings.smoking,
        discoveryRadius: discoverySettings.discoveryRadius
      } : undefined,
      profileComplete,
      incompleteProfileStep,
      profileCompletionPercentage,
      hasVisitedIceBreaker: user.hasVisitedIceBreaker,
      hasPlayedIceBreaker: user.hasPlayedIceBreaker,
      guidedTourCompleted: user.guidedTourCompleted,
      hasCompletedOnboarding: Boolean(user.hasCompletedOnboarding || profileComplete),
      pushNotificationsEnabled: user.pushNotificationsEnabled,

    };

    triggerBadgeSync(userId);

    // Return successful response with user data
    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Profile Details fetched successfully",
      userData
    );
  } catch (error) {
    // Handle errors and return failure response
    console.error("get profile error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to get profile details",
      { message: error.message }
    );
  }
};

const UpdateProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    console.log(req.body);

    const validation = await validateUpdateProfile(req.body, userId);
    if (!validation.success) {
      return responseOnFailure(
        res,
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        "Validation error",
        validation.errors
      );
    }

    const {
      firstName,
      lastName,
      location,
      dob,
      gender,
      maritalStatus,
      religion,
      interestedGender,
      intent,
    } = req.body;

    const references = [
      { model: Gender, id: gender, label: "Gender" },
      { model: Gender, id: interestedGender, label: "Interested Gender" },
      { model: MaritalStatus, id: maritalStatus, label: "Marital Status" },
      { model: Religion, id: religion, label: "Religion" },
      { model: Intent, id: intent, label: "Intent" },
    ];

    for (const ref of references) {
      if (ref.id) {
        const exists = await ref.model.findById(ref.id);
        if (!exists) {
          return res.status(400).json({ message: `${ref.label} not found` });
        }
      }
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const locationUpdated = location !== undefined;

    // Only update fields if provided
    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (dob !== undefined) user.dob = dob;
    if (location !== undefined) {
      if (typeof location === "object" && Array.isArray(location?.coordinates)) {
        const val = parseAndValidateCoordinates(location.coordinates[0], location.coordinates[1]);
        if (val.valid) {
          user.location = {
            type: "Point",
            coordinates: val.coordinates,
          };
        }
      } else if (typeof location === "string") {
        user.eventCity = location;
      }
    }
    if (gender !== undefined) user.gender = gender;
    if (interestedGender !== undefined) user.interestedGender = interestedGender;
    if (maritalStatus !== undefined) user.maritalStatus = maritalStatus;
    if (religion !== undefined) user.religion = religion;
    if (intent !== undefined) user.intent = intent;

    // Do not update email or pictures

    let newPictures = [];
    const referencedPictures = Array.isArray(req.body?.pictures)
      ? req.body.pictures
      : null;

    if (referencedPictures?.length) {
      const pictureValidation = validatePictureReferences(
        referencedPictures,
        userId,
        "pictures",
      );
      if (!pictureValidation.success) {
        return responseOnFailure(
          res,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          "Validation error",
          pictureValidation.errors,
        );
      }
      newPictures = mapReferencedPictures(referencedPictures);
    } else if (req.files && req.files.length > 0) {
      const uploads = await uploadMultipleToCloudinary(
        req.files,
        `users/${userId}/pictures`,
      );
      newPictures = mapCloudinaryPictures(uploads);
    }

    if (newPictures.length > 0) {
      const appendResult = appendGalleryPictures(user, newPictures);
      if (!appendResult.ok) {
        return responseOnFailure(
          res,
          HTTP_STATUS.BAD_REQUEST,
          appendResult.message,
        );
      }
    }



    await user.save();

    if (locationUpdated) {
      void notifyUserOfNearbyEvents(userId);
    }

    const isPremium = await resolveIsPremium(user);

    const userData = {
      id: user._id,
      fullName: user.fullName,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email || undefined,
      phoneNumber: user.phoneNumber || undefined,
      dob: user.dob,
      age: user.age,
      gender: user.gender,
      intent: user.intent,
      interestedGender: user.interestedGender,
      maritalStatus: user.maritalStatus,
      religion: user.religion,
      location: user.location,
      pictures: user.pictures,
      profilePicture: user.profilePicture,
      isPremium,
      subscriptionId: user.subscriptionId || undefined,
    };

    return res.status(200).json({
      message: "Profile updated successfully",
      userData,
    });
  } catch (error) {
    console.error("Update profile error:", error.message);
    return res.status(500).json({
      message: "Something went wrong",
      error: error.message,
    });
  }
};

const deleteUserPicture = async (req, res) => {
  try {
    const userId = req.user._id;
    const id = req.params.id;

    if (!id) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "id is required to delete the picture"
      );
    }

    const user = await User.findById(userId);
    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    const pictureIndex = user.pictures.findIndex((pic) => pic.id === id);
    if (pictureIndex === -1) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "Picture not found");
    }

    const picture = user.pictures[pictureIndex];

    if (picture.publicId) {
      await deleteFromCloudinary({
        public_id: picture.publicId,
        resource_type: picture.type || "image",
      });
    }

    user.pictures.splice(pictureIndex, 1);
    await user.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Picture deleted successfully",
      user.pictures
    );
  } catch (error) {
    console.error("Delete picture error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to delete picture",
      { message: error.message }
    );
  }
};

const addProfilePicture = async (req, res) => {
  try {
    const userId = req.user._id;
    const referencedPicture = req.body?.profilePicture;

    if (referencedPicture?.url && referencedPicture?.publicId) {
      const validation = validateProfilePictureReference(
        referencedPicture,
        userId,
      );
      if (!validation.success) {
        return responseOnFailure(
          res,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          "Validation error",
          validation.errors,
        );
      }

      const user = await User.findByIdAndUpdate(
        userId,
        {
          profilePicture: {
            url: referencedPicture.url,
            publicId: referencedPicture.publicId,
            type: referencedPicture.type || "image",
          },
        },
        { new: true },
      );

      return responseOnSuccess(
        res,
        HTTP_STATUS.OK,
        "Profile picture Uploaded Successfully",
        user.profilePicture,
      );
    }

    if (!req.file || !req.file.buffer) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "No image file provided"
      );
    }

    // Upload using buffer
    const uploaded = await uploadToCloudinary(
      req.file.buffer,
      req.file.mimetype,
      `users/${userId}/profilePictures`
    );

    const user = await User.findByIdAndUpdate(
      userId,
      {
        profilePicture: {
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
          type: uploaded.resource_type,
        },
      },
      { new: true }
    );

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Profile picture Uploaded Successfully",
      user.profilePicture
    );
  } catch (error) {
    console.error("Add profile picture error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to add profile picture",
      { message: error.message }
    );
  }
};


const updateProfilePicture = async (req, res) => {
  try {
    const userId = req.user._id;
    const referencedPicture = req.body?.profilePicture;

    if (referencedPicture?.url && referencedPicture?.publicId) {
      const validation = validateProfilePictureReference(
        referencedPicture,
        userId,
      );
      if (!validation.success) {
        return responseOnFailure(
          res,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          "Validation error",
          validation.errors,
        );
      }

      const user = await User.findById(userId);
      if (!user) {
        return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
      }

      if (user.profilePicture?.publicId) {
        await deleteFromCloudinary({ public_id: user.profilePicture.publicId });
      }

      user.profilePicture = {
        url: referencedPicture.url,
        publicId: referencedPicture.publicId,
        type: referencedPicture.type || "image",
      };

      await user.save();

      return responseOnSuccess(
        res,
        HTTP_STATUS.OK,
        "Profile picture updated succesfully",
        user.profilePicture,
      );
    }

    if (!req.file || !req.file.buffer) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "No image file provided"
      );
    }

    const user = await User.findById(userId);
    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    // Delete old profile picture from Cloudinary
    if (user.profilePicture?.publicId) {
      await deleteFromCloudinary({ public_id: user.profilePicture.publicId });
    }

    // Upload new image using buffer
    const uploaded = await uploadToCloudinary(
      req.file.buffer,
      req.file.mimetype,
      `users/${userId}/profilePictures`
    );

    user.profilePicture = {
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
      type: uploaded.resource_type,
    };

    await user.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Profile picture updated succesfully",
      user.profilePicture
    );
  } catch (error) {
    console.error("Update profile picture error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update profile picture",
      { message: error.message }
    );
  }
};

const deleteProfilePicture = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user || !user.profilePicture || !user.profilePicture.publicId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.NOT_FOUND,
        "Profile picture not found"
      );
    }

    // Delete from Cloudinary
    await deleteFromCloudinary({ public_id: user.profilePicture.publicId });

    // Remove from database
    user.profilePicture = null;
    await user.save();

    return responseOnSuccess(
      res,
      HTTP_STATUS.OK,
      "Profile picture deleted successfully",
      null
    );
  } catch (error) {
    console.error("Delete profile picture error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to delete profile picture",
      { message: error.message }
    );
  }
};

const validateReferences = async (refs) => {
  for (const ref of refs) {
    if (ref.id && !(await ref.model.findById(ref.id))) {
      return `${ref.label} not found`;
    }
  }
  return null;
};



const deleteProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.isActive = false;
    user.isDeleted = true;
    await user.save();

    const userData = {};
    return res.status(200).json({
      message: "Account delete successfully",
      userData,
    });
  } catch (error) {
    console.error("Account delete error:", error.message);
    return res.status(500).json({
      message: "Something went wrong",
      error: error.message,
    });
  }
};

const deleteProfileAndLogout = async (req, res) => {
  try {
    // Validate req.user
    if (!req.user || !req.user._id) {
      return responseOnFailure(res, HTTP_STATUS.UNAUTHORIZED, 'Unauthorized: No user data provided.');
    }

    const userId = req.user._id;

    // Get access token from Authorization header
    const authHeader = req.headers.authorization;
    let accessToken;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      accessToken = authHeader.split(' ')[1];
    }

    if (!accessToken) {
      return responseOnFailure(res, HTTP_STATUS.BAD_REQUEST, 'Access token is required.');
    }

    let decoded;
    try {
      decoded = verifyAccessToken(accessToken, { ignoreExpiration: true });
      if (decoded.id !== userId.toString()) {
        return responseOnFailure(res, HTTP_STATUS.UNAUTHORIZED, 'Invalid access token: User mismatch.');
      }
    } catch (error) {
      console.error('Access token verification failed:', {
        message: error.message,
        stack: error.stack,
        userId,
      });
      return responseOnFailure(res, HTTP_STATUS.UNAUTHORIZED, `Invalid access token: ${error.message}`);
    }



    try {
      // Find and soft-delete user
      const user = await User.findById(userId);
      if (!user) {
        return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, 'User not found.');
      }

      user.isActive = false;
      user.isDeleted = true;
      user.refreshToken = null;
      user.deviceToken = null;
      await user.save();

      // Block the access token
      if (!req.session.blockedTokens) {
        req.session.blockedTokens = [];
      }
      req.session.blockedTokens.push(accessToken);

    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      throw error;
    }

    // Clear refresh token cookie (if used)
    res.clearCookie('refreshToken');

    return responseOnSuccess(res, HTTP_STATUS.OK, 'Account deleted and logged out successfully.', { userId });
  } catch (error) {
    console.error('Delete profile and logout error:', {
      message: error.message,
      stack: error.stack,
      userId: req.user?._id,
    });
    return responseOnFailure(res, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'An error occurred while deleting the account and logging out.', {
      error: error.message,
    });
  }
};

const upsertE2eePublicKey = async (req, res) => {
  try {
    const userId = req.user._id;
    const publicKey = req.body?.publicKey;
    const requestedKeyId =
      typeof req.body?.keyId === "string" ? req.body.keyId.trim() : null;

    let jwk = publicKey;
    if (typeof publicKey === "string") {
      try {
        jwk = JSON.parse(publicKey);
      } catch {
        jwk = null;
      }
    }

    if (!jwk || typeof jwk !== "object") {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "A valid ECDH P-256 public JWK is required",
      );
    }

    if (jwk.d) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Private key material is not allowed",
      );
    }

    if (jwk.kty !== "EC" || jwk.crv !== "P-256" || !jwk.x || !jwk.y) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Public key must be an ECDH P-256 JWK",
      );
    }

    const crypto = require("crypto");
    const computeKeyId = (key) =>
      crypto
        .createHash("sha256")
        .update(`${key.crv}|${key.x}|${key.y}`)
        .digest("base64url")
        .slice(0, 22);

    const sanitized = JSON.stringify({
      kty: "EC",
      crv: "P-256",
      x: jwk.x,
      y: jwk.y,
      ext: true,
      key_ops: [],
    });
    const keyId = requestedKeyId || computeKeyId(jwk);

    const existing = await User.findById(userId).select(
      "e2eePublicKey e2eeKeyId e2eePublicKeyHistory e2eeIdentityBackup",
    );
    if (!existing) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    // Multi-browser guard: once an identity backup exists, only that keyId may
    // remain the active public key. Other browsers must restore from backup.
    const backupKeyId = existing.e2eeIdentityBackup?.keyId;
    if (backupKeyId && keyId !== backupKeyId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.CONFLICT,
        "E2E identity is locked to the backed-up key. Restore from backup on this device instead of publishing a new key.",
        { expectedKeyId: backupKeyId, receivedKeyId: keyId },
      );
    }

    // Accidental key replacement guard:
    // If an active key is already registered on another device and no backup was created yet,
    // do not let another device silently overwrite it.
    let existingKeyId = existing.e2eeKeyId;
    if (!existingKeyId && existing.e2eePublicKey) {
      try {
        existingKeyId = computeKeyId(JSON.parse(existing.e2eePublicKey));
      } catch {
        existingKeyId = null;
      }
    }
    if (existingKeyId && keyId !== existingKeyId && !backupKeyId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.CONFLICT,
        "An active E2E identity already exists for this account. Restore the identity or reset it before registering a new key.",
        { existingKeyId, receivedKeyId: keyId },
      );
    }

    const history = Array.isArray(existing.e2eePublicKeyHistory)
      ? [...existing.e2eePublicKeyHistory]
      : [];

    if (
      existing.e2eePublicKey &&
      existing.e2eePublicKey !== sanitized
    ) {
      let oldKeyId = existing.e2eeKeyId;
      if (!oldKeyId) {
        try {
          oldKeyId = computeKeyId(JSON.parse(existing.e2eePublicKey));
        } catch {
          oldKeyId = null;
        }
      }
      if (oldKeyId && oldKeyId !== keyId) {
        const withoutDup = history.filter(
          (h) => h.keyId !== oldKeyId && h.keyId !== keyId,
        );
        withoutDup.unshift({
          keyId: oldKeyId,
          publicKey: existing.e2eePublicKey,
          retiredAt: new Date(),
        });
        existing.e2eePublicKeyHistory = withoutDup.slice(0, 10);
      }
    }

    existing.e2eePublicKey = sanitized;
    existing.e2eeKeyId = keyId;
    existing.e2eePublicKeyUpdatedAt = new Date();
    await existing.save();

    return responseOnSuccess(res, HTTP_STATUS.OK, "E2E public key saved", {
      e2eePublicKey: existing.e2eePublicKey,
      e2eeKeyId: existing.e2eeKeyId,
      e2eePublicKeyUpdatedAt: existing.e2eePublicKeyUpdatedAt,
      e2eePublicKeyHistory: existing.e2eePublicKeyHistory,
    });
  } catch (error) {
    console.error("upsertE2eePublicKey error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to save E2E public key",
    );
  }
};

const getE2eeIdentity = async (req, res) => {
  try {
    const userId = req.user._id;
    const crypto = require("crypto");
    let user = await User.findById(userId).select(
      "+e2eeBackupSecret e2eePublicKey e2eeKeyId e2eePublicKeyHistory e2eeIdentityBackup",
    );

    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    if (!user.e2eeBackupSecret) {
      user.e2eeBackupSecret = crypto.randomBytes(32).toString("base64");
      await user.save();
    }

    const backup =
      user.e2eeIdentityBackup?.ct && user.e2eeIdentityBackup?.iv
        ? {
            v: user.e2eeIdentityBackup.v || 1,
            keyId: user.e2eeIdentityBackup.keyId,
            publicKey: user.e2eeIdentityBackup.publicKey,
            iv: user.e2eeIdentityBackup.iv,
            ct: user.e2eeIdentityBackup.ct,
          }
        : null;

    return responseOnSuccess(res, HTTP_STATUS.OK, "E2E identity loaded", {
      backupSecret: user.e2eeBackupSecret,
      keyId: user.e2eeKeyId,
      e2eePublicKey: user.e2eePublicKey,
      history: user.e2eePublicKeyHistory || [],
      backup,
    });
  } catch (error) {
    console.error("getE2eeIdentity error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to load E2E identity",
    );
  }
};

const upsertE2eeIdentityBackup = async (req, res) => {
  try {
    const userId = req.user._id;
    const backup = req.body?.backup;

    if (
      !backup ||
      typeof backup !== "object" ||
      typeof backup.iv !== "string" ||
      typeof backup.ct !== "string" ||
      typeof backup.keyId !== "string" ||
      typeof backup.publicKey !== "string"
    ) {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "A valid identity backup payload is required",
      );
    }

    // Reject accidental private-key plaintext in publicKey field
    try {
      const pub = JSON.parse(backup.publicKey);
      if (pub?.d) {
        return responseOnFailure(
          res,
          HTTP_STATUS.BAD_REQUEST,
          "Private key material is not allowed",
        );
      }
    } catch {
      return responseOnFailure(
        res,
        HTTP_STATUS.BAD_REQUEST,
        "Backup publicKey must be a JSON JWK string",
      );
    }

    const existing = await User.findById(userId).select(
      "e2eeKeyId e2eeIdentityBackup",
    );
    if (!existing) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    // Backup keyId must match the active public key if one is registered
    if (existing.e2eeKeyId && backup.keyId !== existing.e2eeKeyId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.CONFLICT,
        "Identity backup keyId must match the account's active public key.",
        {
          expectedKeyId: existing.e2eeKeyId,
          receivedKeyId: backup.keyId,
        },
      );
    }

    // Prevent a second browser from replacing the account backup with a different key.
    const existingBackupKeyId = existing.e2eeIdentityBackup?.keyId;
    if (existingBackupKeyId && existingBackupKeyId !== backup.keyId) {
      return responseOnFailure(
        res,
        HTTP_STATUS.CONFLICT,
        "E2E identity backup already exists for a different key. Restore that backup instead of overwriting it.",
        {
          expectedKeyId: existingBackupKeyId,
          receivedKeyId: backup.keyId,
        },
      );
    }

    existing.e2eeIdentityBackup = {
      v: backup.v === 1 ? 1 : 1,
      keyId: backup.keyId,
      publicKey: backup.publicKey,
      iv: backup.iv,
      ct: backup.ct,
      updatedAt: new Date(),
    };
    await existing.save();

    return responseOnSuccess(res, HTTP_STATUS.OK, "E2E identity backup saved", {
      keyId: existing.e2eeIdentityBackup?.keyId,
      updatedAt: existing.e2eeIdentityBackup?.updatedAt,
    });
  } catch (error) {
    console.error("upsertE2eeIdentityBackup error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to save E2E identity backup",
    );
  }
};

/**
 * Wipe E2E public key + backup so the next login can mint a clean multi-browser identity.
 * Does not delete Firebase chat ciphertext (old envelopes may stay undecryptable).
 */
const resetE2eeIdentity = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          e2eePublicKey: null,
          e2eeKeyId: null,
          e2eePublicKeyUpdatedAt: null,
          e2eePublicKeyHistory: [],
          e2eeIdentityBackup: {
            v: null,
            keyId: null,
            publicKey: null,
            iv: null,
            ct: null,
            updatedAt: null,
          },
        },
      },
      { new: true, select: "_id e2eeKeyId e2eePublicKey" },
    );

    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    return responseOnSuccess(res, HTTP_STATUS.OK, "E2E identity reset", {
      e2eeKeyId: user.e2eeKeyId,
      e2eePublicKey: user.e2eePublicKey,
    });
  } catch (error) {
    console.error("resetE2eeIdentity error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to reset E2E identity",
    );
  }
};

const completeGuidedTour = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { guidedTourCompleted: true } },
      { new: true, runValidators: true }
    );

    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    return responseOnSuccess(res, HTTP_STATUS.OK, "Guided tour marked complete", {
      guidedTourCompleted: true,
    });
  } catch (error) {
    console.error("completeGuidedTour error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to update guided tour status",
      { message: error.message }
    );
  }
};

const resetGuidedTour = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { guidedTourCompleted: false } },
      { new: true, runValidators: true }
    );

    if (!user) {
      return responseOnFailure(res, HTTP_STATUS.NOT_FOUND, "User not found");
    }

    return responseOnSuccess(res, HTTP_STATUS.OK, "Guided tour reset successfully", {
      guidedTourCompleted: false,
    });
  } catch (error) {
    console.error("resetGuidedTour error:", error);
    return responseOnFailure(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      "Failed to reset guided tour status",
      { message: error.message }
    );
  }
};

module.exports = {
  completeProfileStep1,
  completeProfileStep2,
  completeProfileStep3,
  completeProfileStep4,
  completeProfileStep5,
  completeProfileStep6,
  completeProfileStep7,
  updateUserLocation,
  getProfile,
  getCloudinaryUploadSignature,
  UpdateProfile,
  deleteUserPicture,
  addProfilePicture,
  updateProfilePicture,
  deleteProfilePicture,
  deleteProfile,
  upsertE2eePublicKey,
  getE2eeIdentity,
  upsertE2eeIdentityBackup,
  resetE2eeIdentity,
  completeGuidedTour,
  resetGuidedTour,
};


