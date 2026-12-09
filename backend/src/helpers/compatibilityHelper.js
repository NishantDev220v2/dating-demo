const getDistanceInKm = (lat1, lon1, lat2, lon2) => {
  if (
    lat1 == null ||
    lon1 == null ||
    lat2 == null ||
    lon2 == null ||
    lat1 === "" ||
    lon1 === "" ||
    lat2 === "" ||
    lon2 === ""
  ) {
    return null;
  }
  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);
  if (
    !Number.isFinite(nLat1) ||
    !Number.isFinite(nLon1) ||
    !Number.isFinite(nLat2) ||
    !Number.isFinite(nLon2)
  ) {
    return null;
  }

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

const formatLocation = (myUser, otherUser) => {
  let distanceKm = null;
  let locationText = "Nearby";

  const myCoords = myUser?.location?.coordinates;
  const otherCoords = otherUser?.location?.coordinates;

  if (
    Array.isArray(myCoords) &&
    myCoords.length === 2 &&
    Array.isArray(otherCoords) &&
    otherCoords.length === 2 &&
    myCoords[0] != null &&
    myCoords[1] != null &&
    otherCoords[0] != null &&
    otherCoords[1] != null
  ) {
    // GeoJSON Point format: [longitude, latitude]
    const [myLng, myLat] = myCoords;
    const [otherLng, otherLat] = otherCoords;
    const rawDist = getDistanceInKm(myLat, myLng, otherLat, otherLng);
    if (rawDist != null && !isNaN(rawDist)) {
      distanceKm = Math.round(rawDist * 10) / 10;
      if (distanceKm < 1) {
        locationText = "Nearby (< 1 km)";
      } else {
        locationText = `${Math.round(distanceKm)} km away`;
      }
    }
  }

  if (locationText === "Nearby" && otherUser?.eventCity) {
    locationText = otherUser.eventCity + (otherUser.eventState ? `, ${otherUser.eventState}` : "");
  }

  return { distanceKm, locationText };
};

const extractInterests = (discoverySetting, otherUser = {}) => {
  const interests = [];
  const categories = [
    "lookingFor",
    "openTo",
    "loveStyle",
    "pets",
    "languages",
    "familyPlans",
    "drinking",
    "smoking",
  ];

  if (discoverySetting) {
    for (const cat of categories) {
      const opts = discoverySetting[cat] || [];
      for (const item of opts) {
        const text =
          typeof item === "string"
            ? item.trim()
            : (item?.option || item?.name || "").trim();
        if (text && !interests.includes(text)) {
          interests.push(text);
        }
      }
    }
  }

  // Gracefully fallback to profile attributes if discovery options aren't filled yet
  if (interests.length === 0) {
    if (otherUser?.maritalStatus?.name) {
      interests.push(otherUser.maritalStatus.name);
    }
    if (otherUser?.religion?.name) {
      interests.push(otherUser.religion.name);
    }
    if (otherUser?.intent?.name) {
      interests.push(otherUser.intent.name);
    }
  }

  return interests;
};

const calculateMatchPercentage = ({
  mySettings,
  otherSettings,
  myUser,
  otherUser,
  distanceKm,
}) => {
  let score = 0;

  // 1. Relationship Goals (lookingFor) - up to 30 points
  const myLookingFor = (mySettings?.lookingFor || []).map((o) =>
    String(o?._id || o)
  );
  const otherLookingFor = (otherSettings?.lookingFor || []).map((o) =>
    String(o?._id || o)
  );

  if (myLookingFor.length > 0 && otherLookingFor.length > 0) {
    const hasSharedGoal = myLookingFor.some((id) => otherLookingFor.includes(id));
    if (hasSharedGoal) {
      score += 30; // Direct shared relationship intent
    } else {
      score += 8; // Different goals but active
    }
  } else {
    // If goals not configured yet, grant neutral midpoint
    score += 18;
  }

  // 2. Discovery Preferences & Lifestyle Alignment - up to 35 points
  const categories = [
    "openTo",
    "languages",
    "familyPlans",
    "loveStyle",
    "pets",
    "drinking",
    "smoking",
  ];

  let totalCompared = 0;
  let matches = 0;

  if (mySettings && otherSettings) {
    for (const cat of categories) {
      const myOpts = (mySettings[cat] || []).map((o) =>
        String(o?._id || o)
      );
      const otherOpts = (otherSettings[cat] || []).map((o) =>
        String(o?._id || o)
      );

      if (myOpts.length > 0 && otherOpts.length > 0) {
        totalCompared++;
        const hasMatch = myOpts.some((id) => otherOpts.includes(id));
        if (hasMatch) {
          matches++;
        }
      }
    }
  }

  if (totalCompared > 0) {
    score += (matches / totalCompared) * 35;
  } else {
    score += 20; // Neutral baseline if preferences not yet configured
  }

  // 3. Distance / Proximity Factor - up to 20 points
  if (distanceKm != null && !isNaN(distanceKm)) {
    if (distanceKm <= 5) score += 20;
    else if (distanceKm <= 15) score += 16;
    else if (distanceKm <= 30) score += 12;
    else if (distanceKm <= 60) score += 8;
    else if (distanceKm <= 100) score += 4;
    else score += 1;
  } else {
    score += 10; // Neutral midpoint if coordinates unavailable
  }

  // 4. Age Range Compatibility - up to 15 points
  const otherAge = otherUser?.dob
    ? Math.max(0, new Date().getFullYear() - new Date(otherUser.dob).getFullYear())
    : (otherUser?.age ?? null);

  const targetAge = mySettings?.ageRange ?? (myUser?.dob
    ? Math.max(0, new Date().getFullYear() - new Date(myUser.dob).getFullYear())
    : (myUser?.age ?? null));

  if (otherAge && targetAge) {
    const ageDiff = Math.abs(otherAge - targetAge);
    if (ageDiff <= 2) score += 15;
    else if (ageDiff <= 4) score += 12;
    else if (ageDiff <= 7) score += 8;
    else if (ageDiff <= 10) score += 4;
    else score += 1;
  } else {
    score += 8; // Neutral midpoint if age info unavailable
  }

  // Ensure result is a whole number strictly between 0 and 100
  return Math.min(100, Math.max(0, Math.round(score)));
};

/**
 * Single source of truth to enrich a user object with distance, dynamic match percentage,
 * and interests across Discovery, Likes, and Favorites.
 */
const enrichUserWithCompatibility = (
  currentUser,
  currentDiscovery,
  otherUser,
  otherDiscovery
) => {
  const { distanceKm, locationText } = formatLocation(currentUser, otherUser);
  const matchPercentage = calculateMatchPercentage({
    mySettings: currentDiscovery,
    otherSettings: otherDiscovery,
    myUser: currentUser,
    otherUser,
    distanceKm,
  });
  const interests = extractInterests(otherDiscovery, otherUser);

  const userObj = otherUser?.toObject ? otherUser.toObject() : { ...otherUser };

  return {
    ...userObj,
    matchPercentage,
    interests,
    distance: distanceKm,
    location: locationText,
    locationText,
    discoverySettings: otherDiscovery || null,
  };
};

module.exports = {
  getDistanceInKm,
  formatLocation,
  extractInterests,
  calculateMatchPercentage,
  enrichUserWithCompatibility,
};
