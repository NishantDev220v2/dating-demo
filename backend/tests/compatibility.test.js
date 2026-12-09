const assert = require("node:assert/strict");
const { describe, it } = require("node:test");

const {
  calculateMatchPercentage,
  getDistanceInKm,
  extractInterests,
} = require("../src/helpers/compatibilityHelper");

describe("1. Compatibility & Match Percentage Suite", () => {
  it("returns 100 for identical preferences, direct shared relationship goal, close distance, and same age", () => {
    const mySettings = {
      lookingFor: ["goal_marriage"],
      openTo: ["open_casual"],
      languages: ["lang_en"],
      familyPlans: ["kids_yes"],
      loveStyle: ["words"],
      pets: ["dogs"],
      drinking: ["socially"],
      smoking: ["never"],
      ageRange: 28,
    };
    const otherSettings = {
      lookingFor: ["goal_marriage"],
      openTo: ["open_casual"],
      languages: ["lang_en"],
      familyPlans: ["kids_yes"],
      loveStyle: ["words"],
      pets: ["dogs"],
      drinking: ["socially"],
      smoking: ["never"],
    };
    const myUser = { dob: new Date("1996-01-01"), age: 28 };
    const otherUser = { dob: new Date("1996-01-01"), age: 28 };

    const score = calculateMatchPercentage({
      mySettings,
      otherSettings,
      myUser,
      otherUser,
      distanceKm: 2, // <= 5 km gives 20 pts
    });

    // 30 (goal) + 35 (lifestyle) + 20 (distance <=5) + 15 (age diff 0) = 100
    assert.equal(score, 100);
  });

  it("returns whole number strictly bounded between 0 and 100 even with completely opposing profiles and distant location", () => {
    const mySettings = {
      lookingFor: ["goal_friends"],
      openTo: ["open_marriage"],
      languages: ["lang_es"],
      familyPlans: ["kids_no"],
      loveStyle: ["touch"],
      pets: ["cats"],
      drinking: ["never"],
      smoking: ["never"],
      ageRange: 20,
    };
    const otherSettings = {
      lookingFor: ["goal_dating"],
      openTo: ["open_hookup"],
      languages: ["lang_ja"],
      familyPlans: ["kids_yes"],
      loveStyle: ["gifts"],
      pets: ["reptiles"],
      drinking: ["frequently"],
      smoking: ["daily"],
    };
    const myUser = { dob: new Date("2004-01-01"), age: 20 };
    const otherUser = { dob: new Date("1970-01-01"), age: 54 };

    const score = calculateMatchPercentage({
      mySettings,
      otherSettings,
      myUser,
      otherUser,
      distanceKm: 5000,
    });

    assert.ok(score >= 0 && score <= 100);
    assert.equal(Number.isInteger(score), true);
    // Should be low: 8 (different goal) + 0 (0/7 matches) + 1 (distance >100) + 1 (age diff > 10) = 10
    assert.equal(score, 10);
  });

  it("handles missing/null discovery settings gracefully with neutral defaults", () => {
    const score = calculateMatchPercentage({
      mySettings: null,
      otherSettings: null,
      myUser: null,
      otherUser: null,
      distanceKm: null,
    });

    assert.ok(score >= 0 && score <= 100);
    assert.equal(Number.isInteger(score), true);
  });

  it("accurately calculates Haversine geographic distance in km", () => {
    // New York to London ~ 5570 km
    const dist = getDistanceInKm(40.7128, -74.006, 51.5074, -0.1278);
    assert.ok(dist > 5500 && dist < 5650);

    // Same location returns 0
    const zeroDist = getDistanceInKm(40.7128, -74.006, 40.7128, -74.006);
    assert.equal(Math.round(zeroDist), 0);

    // Missing coordinates returns null
    assert.equal(getDistanceInKm(null, null, 1, 2), null);
  });

  it("extracts interests properly from discovery settings and fallback attributes", () => {
    const discovery = {
      lookingFor: ["Long-term partner"],
      pets: ["Dog lover", "Cat friendly"],
    };
    const interests = extractInterests(discovery, {});
    assert.deepEqual(interests, ["Long-term partner", "Dog lover", "Cat friendly"]);

    // Fallback when discovery has no options
    const fallbackUser = {
      maritalStatus: { name: "Single" },
      religion: { name: "Spiritual" },
    };
    const fallbackInterests = extractInterests(null, fallbackUser);
    assert.deepEqual(fallbackInterests, ["Single", "Spiritual"]);
  });
});
