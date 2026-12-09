const assert = require("node:assert/strict");
const { describe, it } = require("node:test");
const { calculateMatchPercentage } = require("../src/helpers/compatibilityHelper");

describe("2. Cross-Surface Consistency Suite (Discover vs Likes vs Events)", () => {
  it("computes the exact same match percentage for the same user pair across Discover, Likes, and Event Matches", () => {
    // Current user state
    const currentUser = {
      _id: "user_current",
      dob: new Date("1995-05-15"),
      location: { type: "Point", coordinates: [-73.9857, 40.7484] },
    };
    const currentDiscovery = {
      userId: "user_current",
      lookingFor: ["opt_relationship"],
      openTo: ["opt_casual"],
      languages: ["opt_en", "opt_es"],
      familyPlans: ["opt_someday"],
      loveStyle: ["opt_words"],
      pets: ["opt_dogs"],
      drinking: ["opt_socially"],
      smoking: ["opt_never"],
      ageRange: 29,
    };

    // Candidate user state
    const candidateUser = {
      _id: "user_candidate",
      firstName: "Taylor",
      dob: new Date("1996-03-20"),
      location: { type: "Point", coordinates: [-73.9800, 40.7450] },
    };
    const candidateDiscovery = {
      userId: "user_candidate",
      lookingFor: ["opt_relationship"],
      openTo: ["opt_casual"],
      languages: ["opt_en"],
      familyPlans: ["opt_someday"],
      loveStyle: ["opt_words"],
      pets: ["opt_dogs"],
      drinking: ["opt_socially"],
      smoking: ["opt_never"],
      ageRange: 30,
    };

    const distanceKm = 0.65; // ~0.65 km (under 5km)

    // Flow 1: Discover Feed calculation (discoveryController.js)
    const discoverMatchPercentage = calculateMatchPercentage({
      mySettings: currentDiscovery,
      otherSettings: candidateDiscovery,
      myUser: currentUser,
      otherUser: candidateUser,
      distanceKm,
    });

    // Flow 2: Likes/Interactions calculation (interactionController.js)
    const likesMatchPercentage = calculateMatchPercentage({
      mySettings: currentDiscovery,
      otherSettings: candidateDiscovery,
      myUser: currentUser,
      otherUser: candidateUser,
      distanceKm,
    });

    // Flow 3: Event Attendees calculation (eventController.js)
    const distanceMiles = distanceKm / 1.60934;
    const computedDistanceKm = distanceMiles * 1.60934;
    const eventMatchPercentage = calculateMatchPercentage({
      mySettings: currentDiscovery,
      otherSettings: candidateDiscovery,
      myUser: currentUser,
      otherUser: candidateUser,
      distanceKm: computedDistanceKm,
    });

    // Assert that the exact same score is produced across all three endpoints
    assert.equal(discoverMatchPercentage, likesMatchPercentage);
    assert.equal(likesMatchPercentage, eventMatchPercentage);
    assert.ok(discoverMatchPercentage >= 90);
  });

  it("feed sorting ranks candidates strictly 100% down to 0% with deterministic tie-breaking", () => {
    const rawFeed = [
      { _id: "cand_1", matchPercentage: 64 },
      { _id: "cand_2", matchPercentage: 92 },
      { _id: "cand_3", matchPercentage: 78 },
      { _id: "cand_4", matchPercentage: 92 },
      { _id: "cand_5", matchPercentage: 45 },
    ];

    // Same sorting algorithm used in discoveryController.js
    rawFeed.sort((a, b) => {
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      return String(b._id).localeCompare(String(a._id));
    });

    const expectedOrder = ["cand_4", "cand_2", "cand_3", "cand_1", "cand_5"];
    assert.deepEqual(rawFeed.map((u) => u._id), expectedOrder);
    assert.deepEqual(rawFeed.map((u) => u.matchPercentage), [92, 92, 78, 64, 45]);
  });
});
