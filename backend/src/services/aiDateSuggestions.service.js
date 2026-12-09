const openai = require("../config/openai");
const {
  getCityFromCoordinates,
  getWeatherCategory,
  getDetailedWeather,
} = require("./geocoding.service");

/**
 * Calculate age from date of birth
 */
const calculateAge = (dob) => {
  if (!dob) return null;
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }
  return age;
};

/**
 * Build user profile summary for AI prompt
 */
const buildUserProfileSummary = async (user, discoverySetting) => {
  const age = calculateAge(user.dob);

  // Get actual city from coordinates using geocoding API
  let city = "Unknown location";
  if (user.location?.coordinates && user.location.coordinates.length === 2) {
    city = await getCityFromCoordinates(user.location.coordinates);
  }

  let profile = `User: ${user.firstName || user.fullName || "Anonymous"}\n`;
  profile += `Age: ${age || "N/A"}\n`;
  profile += `Gender: ${user.gender?.name || "N/A"}\n`;
  profile += `Location: ${city}\n`;
  profile += `Religion: ${user.religion?.name || "N/A"}\n`;
  profile += `Marital Status: ${user.maritalStatus?.name || "N/A"}\n`;

  if (discoverySetting) {
    profile += `\nPreferences & Interests:\n`;

    if (discoverySetting.lookingFor?.length > 0) {
      profile += `- Looking for: ${discoverySetting.lookingFor
        .map((lf) => lf.name)
        .join(", ")}\n`;
    }

    if (discoverySetting.openTo?.length > 0) {
      profile += `- Open to: ${discoverySetting.openTo
        .map((ot) => ot.name)
        .join(", ")}\n`;
    }

    if (discoverySetting.languages?.length > 0) {
      profile += `- Languages: ${discoverySetting.languages
        .map((l) => l.name)
        .join(", ")}\n`;
    }

    if (discoverySetting.familyPlans?.name) {
      profile += `- Family plans: ${discoverySetting.familyPlans.name}\n`;
    }

    if (discoverySetting.loveStyle?.name) {
      profile += `- Love style: ${discoverySetting.loveStyle.name}\n`;
    }

    if (discoverySetting.pets?.name) {
      profile += `- Pets: ${discoverySetting.pets.name}\n`;
    }

    if (discoverySetting.drinking?.name) {
      profile += `- Drinking: ${discoverySetting.drinking.name}\n`;
    }

    if (discoverySetting.smoking?.name) {
      profile += `- Smoking: ${discoverySetting.smoking.name}\n`;
    }
  }

  return { profile, city };
};

/**
 * Determine if users are in the same city or nearby
 */
const analyzeLocationProximity = (city1, city2) => {
  if (
    !city1 ||
    !city2 ||
    city1 === "Unknown location" ||
    city2 === "Unknown location"
  ) {
    return "unknown proximity";
  }

  // Extract city names (before comma)
  const cityName1 = city1.split(",")[0].trim().toLowerCase();
  const cityName2 = city2.split(",")[0].trim().toLowerCase();

  if (cityName1 === cityName2) {
    return "same city";
  }

  return "different cities";
};

/**
 * Generate AI date suggestions using OpenAI
 */
const generateDateSuggestions = async (
  user1Data,
  user2Data,
  weatherCategory = null
) => {
  try {
    // Build profiles with actual city data
    const { profile: user1Profile, city: city1 } =
      await buildUserProfileSummary(user1Data.user, user1Data.discoverySetting);

    const { profile: user2Profile, city: city2 } =
      await buildUserProfileSummary(user2Data.user, user2Data.discoverySetting);

    // Analyze location proximity
    const locationProximity = analyzeLocationProximity(city1, city2);

    // Get weather if not provided and if we have coordinates
    let weatherInfo = weatherCategory;
    if (!weatherInfo && user1Data.user.location?.coordinates) {
      weatherInfo = await getDetailedWeather(
        user1Data.user.location.coordinates
      );
    }

    const weatherNote = weatherInfo ? `Current weather: ${weatherInfo}` : "";
    const locationNote =
      locationProximity === "same city"
        ? `Both users are in the same city (${city1}), so suggest local activities they can do together.`
        : locationProximity === "different cities"
        ? `Users are in different cities (${city1} and ${city2}), so suggest activities they can discuss or plan for when they meet.`
        : "";

    const prompt = `You are an expert relationship coach and date planner. Two users have matched on a dating app, and you need to provide personalized first date suggestions based on their profiles.

${user1Profile}

---

${user2Profile}

---

Location Context: ${locationNote}
${weatherNote}

Based on these two profiles, provide creative and personalized suggestions for their first date. Focus on:

1. **First Date Ideas/Themes** (3-5 suggestions):
   - Provide conceptual date ideas that match their mutual interests
   - Consider their preferences, lifestyle, location proximity, and weather
   - DO NOT suggest specific venue names or real places (e.g., don't say "Visit Starbucks" or "Go to Central Park")
   - Focus on themes and concepts (e.g., "Art café date," "Sunset walk," "Bookstore + tea," "Outdoor picnic")
   - If they're in different cities, suggest activities they can enjoy separately but discuss together (like watching the same movie)

2. **Conversation Topics** (4-6 topics):
   - Suggest interesting conversation starters based on their shared interests
   - Include topics that can help them connect deeper
   - Consider their backgrounds, preferences, and life goals

3. **Music/Playlist Themes** (2-3 themes):
   - Suggest playlist vibes or music genres that might suit their date
   - Base it on their personalities and the date theme

4. **Outfit/Activity Suggestions** (2-3 suggestions):
   - Recommend dress codes or outfit vibes for suggested date ideas
   - Align with their interests and the activity type
   - Consider the weather if provided

Format your response as a JSON object with the following structure:
{
  "dateIdeas": [
    {
      "theme": "string",
      "description": "string",
      "why": "string (explain why this suits them both)"
    }
  ],
  "conversationTopics": ["topic1", "topic2", ...],
  "playlistThemes": [
    {
      "theme": "string",
      "description": "string"
    }
  ],
  "outfitSuggestions": [
    {
      "occasion": "string",
      "suggestion": "string",
      "vibe": "string"
    }
  ],
  "overallVibe": "string (a brief description of what makes this match special)"
}

Be creative, warm, and encouraging. Make the suggestions feel personal and thoughtful. Remember: NO specific venue names or real place names!`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini", // or "gpt-4" for better results
      messages: [
        {
          role: "system",
          content:
            "You are a creative and empathetic dating coach who provides personalized, thoughtful date suggestions. You always respond with valid JSON and never suggest specific venue names or real places.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.8,
      max_tokens: 2000,
      response_format: { type: "json_object" },
    });

    const suggestions = JSON.parse(completion.choices[0].message.content);

    return {
      success: true,
      suggestions,
      locationInfo: {
        user1City: city1,
        user2City: city2,
        proximity: locationProximity,
      },
      weatherInfo: weatherInfo || "not provided",
      tokensUsed: completion.usage.total_tokens,
    };
  } catch (error) {
    console.error("Error generating AI date suggestions:", error);
    throw error;
  }
};

module.exports = {
  generateDateSuggestions,
  buildUserProfileSummary,
  calculateAge,
};
