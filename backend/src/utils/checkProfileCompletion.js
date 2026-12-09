const DiscoverySetting = require('../models/DiscoverySetting');

const isProfileComplete = async (user) => {
  // Admin-created users are always considered complete
  if (user.adminOnboarded) return true;

  // Once a user has completed onboarding, they are permanently complete
  // Deleting photos later in Profile Settings will NOT trap them back into onboarding
  if (user.hasCompletedOnboarding) return true;

  const discoverySetting = await DiscoverySetting.findOne({ userId: user._id });

  // If user already has location set (reached step 7), they have completed onboarding
  const hasFinishedAllSteps =
    !!user.firstName &&
    !!user.lastName &&
    !!user.dob &&
    !!user.gender &&
    !!user.location?.type &&
    user.location?.coordinates?.length === 2;

  if (hasFinishedAllSteps) {
    return true;
  }

  const complete =
    !!user.firstName &&
    !!user.lastName &&
    !!user.dob &&
    !!user.gender &&
    discoverySetting?.lookingFor?.length > 0 &&
    !!user.maritalStatus &&
    !!discoverySetting?.interestedGender &&
    Array.isArray(user.pictures) &&
    user.pictures.length >= 1 &&
    !!user.location?.type &&
    user.location?.coordinates?.length === 2;

  return complete;
};

const getIncompleteProfileStep = async (user) => {
  // Admin-created users skip all onboarding steps
  if (user.adminOnboarded) return null;

  // Established users who already onboarded are never redirected back to onboarding steps
  if (user.hasCompletedOnboarding) return null;

  // If user already set their location (step 7 completed), treat onboarding as complete
  if (
    user.firstName &&
    user.lastName &&
    user.location?.type &&
    user.location?.coordinates?.length === 2
  ) {
    return null;
  }

  const discoverySetting = await DiscoverySetting.findOne({ userId: user._id });

  if (!user.firstName || !user.lastName || !user.dob || !user.gender) {
    return 1;
  }

  if (!user.maritalStatus) {
    return 2;
  }

  if (!discoverySetting?.interestedGender) {
    return 4;
  }

  if (!discoverySetting?.lookingFor?.length) {
    return 5;
  }

  if (!Array.isArray(user.pictures) || user.pictures.length < 1) {
    return 6;
  }

  if (!user.location?.type || user.location?.coordinates?.length !== 2) {
    return 7;
  }

  return null;
};

const getProfileCompletionPercentage = async (user) => {
  // Admin-created users are 100% complete
  if (user.adminOnboarded) return 100;

  const discoverySetting = await DiscoverySetting.findOne({ userId: user._id });

  let completed = 0;

  if (user.firstName && user.lastName && user.dob && user.gender) {
    completed++;
  }

  if (user.maritalStatus) {
    completed++;
  }

  if (discoverySetting?.interestedGender) {
    completed++;
  }

  if (discoverySetting?.lookingFor?.length) {
    completed++;
  }

  if (Array.isArray(user.pictures) && user.pictures.length >= 1) {
    completed++;
  }

  if (user.location?.type && user.location?.coordinates?.length === 2) {
    completed++;
  }

  const percentage = Math.round((completed / 6) * 100);
  return percentage;
};

module.exports = {
  isProfileComplete,
  getIncompleteProfileStep,
  getProfileCompletionPercentage,
};