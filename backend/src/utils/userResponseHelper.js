const Subscription = require("../models/Subscription");
const User = require("../models/User");

/**
 * Check if a user has an active premium subscription.
 * Checks both the cached user.isPremium flag and queries the Subscription collection if needed.
 * Updates user in DB if out of sync.
 *
 * @param {Object} user - User document or lean object
 * @returns {Promise<boolean>}
 */
async function resolveIsPremium(user) {
  if (!user || !user._id) return false;

  let isPremium = Boolean(user.isPremium);

  // If user.isPremium is false or undefined, check if an active subscription exists in DB
  if (!isPremium) {
    try {
      const activeSub = await Subscription.findOne({
        userId: user._id,
        status: "active",
        currentPeriodEnd: { $gt: new Date() },
      }).lean();

      if (activeSub) {
        isPremium = true;
        // Reconcile user document asynchronously without blocking
        void User.findByIdAndUpdate(user._id, {
          isPremium: true,
          subscriptionId: activeSub._id,
        }).catch((err) => console.warn("Error reconciling user isPremium:", err.message));
      }
    } catch (err) {
      console.warn("resolveIsPremium error checking subscription:", err.message);
    }
  }

  return isPremium;
}

/**
 * Formats a user object for authentication and profile response payloads, ensuring:
 * 1. Backwards compatibility for existing mobile client fields
 * 2. Presence of isPremium, subscriptionId, fullName, and profilePicture
 *
 * @param {Object} user - User document or lean object
 * @param {Object} options - Additional metadata (profileComplete, incompleteProfileStep, etc.)
 * @returns {Promise<Object>} Formatted user payload
 */
async function formatAuthUser(user, options = {}) {
  if (!user) return null;

  const isPremium = await resolveIsPremium(user);
  const subscriptionId = user.subscriptionId?._id || user.subscriptionId || undefined;

  // Determine standard profilePicture URL or object
  let profilePicture = user.profilePicture || null;
  if (profilePicture && typeof profilePicture === "object") {
    profilePicture = {
      url: profilePicture.url || "",
      publicId: profilePicture.publicId || "",
      type: profilePicture.type || "image",
    };
  }

  return {
    id: user._id,
    _id: user._id,
    email: user.email || null,
    phoneNumber: user.phoneNumber || null,
    fullName: user.fullName || "",
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    role: user.role || null,
    authProvider: user.authProvider || "everbond",
    profilePicture,
    isPremium,
    subscriptionId,
    profileComplete: Boolean(options.profileComplete),
    incompleteProfileStep: options.incompleteProfileStep ?? null,
    profileCompletionPercentage: options.profileCompletionPercentage ?? 0,
    hasVisitedIceBreaker: Boolean(user.hasVisitedIceBreaker),
    hasPlayedIceBreaker: Boolean(user.hasPlayedIceBreaker),
    guidedTourCompleted: Boolean(user.guidedTourCompleted),
    hasCompletedOnboarding: Boolean(user.hasCompletedOnboarding || options.profileComplete),
    deviceToken: user.deviceToken || null,
    // Optional social fields preserved if present
    ...(options.extraFields || {}),
  };
}

module.exports = {
  resolveIsPremium,
  formatAuthUser,
};
