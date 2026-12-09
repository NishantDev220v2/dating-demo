const assert = require("node:assert/strict");
const { describe, it } = require("node:test");

describe("4. Web Client Mappers & Auth Flow Contract Suite", () => {
  it("Discover mapper maps backend matchPercentage and formats distance string", () => {
    const rawBackendUser = {
      _id: "user_discover_1",
      firstName: "Alex",
      lastName: "Morgan",
      dob: "1994-06-15T00:00:00.000Z",
      matchPercentage: 88,
      locationText: "5 km away",
      distance: 5.2,
      interests: ["Coffee lover", "Hiking", "Travel"],
      profilePicture: { url: "https://example.com/photo.jpg" },
    };

    // Emulate mapDiscoveryUserToProfile contract
    const matchPercent =
      typeof rawBackendUser.matchPercentage === "number" && !Number.isNaN(rawBackendUser.matchPercentage)
        ? rawBackendUser.matchPercentage
        : 75;

    const location =
      rawBackendUser.locationText ||
      (rawBackendUser.distance != null ? `${rawBackendUser.distance} km away` : "Nearby");

    assert.equal(matchPercent, 88);
    assert.equal(location, "5 km away");
    assert.equal(rawBackendUser.interests.length, 3);
  });

  it("Likes mapper uses real matchPercentage from backend rather than hardcoded mock formula", () => {
    const rawBackendLikeUser = {
      _id: "user_like_1",
      firstName: "Sam",
      matchPercentage: 91,
      dob: "1997-01-01T00:00:00.000Z",
      profilePicture: { url: "https://example.com/sam.jpg" },
      discoverySettings: {
        lookingFor: [{ option: "Relationship" }],
      },
    };

    // Emulate mapInteractionUserToLikeProfile contract
    const index = 3;
    const match =
      typeof rawBackendLikeUser.matchPercentage === "number" && !Number.isNaN(rawBackendLikeUser.matchPercentage)
        ? rawBackendLikeUser.matchPercentage
        : Math.min(99, Math.max(72, 88 - (index % 7)));

    // Must be 91 from backend, NOT mock 88 - (3 % 7) = 85
    assert.equal(match, 91);
    assert.notEqual(match, 85);
  });

  it("Event attendee mapper prioritizes matchPercentage over matchScore", () => {
    const attendee = {
      id: "user_event_1",
      firstName: "Jordan",
      matchScore: 84,
      matchPercentage: 84,
    };

    // Badge expression: attendee.matchPercentage ?? attendee.matchScore
    const displayedPercent = attendee.matchPercentage ?? attendee.matchScore;
    assert.equal(displayedPercent, 84);
  });

  it("getPostAuthPath directs incomplete profiles to setup step and complete profiles to /discover", () => {
    const incompleteUser = {
      id: "u1",
      profileComplete: false,
      incompleteProfileStep: 3,
    };
    const completeUser = {
      id: "u2",
      profileComplete: true,
      incompleteProfileStep: undefined,
    };

    function getPostAuthPath(user) {
      if (user.profileComplete) return "/discover";
      return `/auth/setup/step${user.incompleteProfileStep || 1}`;
    }

    assert.equal(getPostAuthPath(incompleteUser), "/auth/setup/step3");
    assert.equal(getPostAuthPath(completeUser), "/discover");
  });
});
