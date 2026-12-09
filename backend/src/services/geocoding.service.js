const axios = require("axios");

/**
 * Get city name from coordinates using various geocoding services
 */

// Option 1: Using OpenCage Geocoding API (Recommended - has free tier)
const getCityFromGoogle = async (longitude, latitude) => {
  try {
    const apiKey = process.env.GEO_API_KEY;

    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`;

    const { data } = await axios.get(url);

    if (data.status !== "OK") {
      console.error("Google Geocoding error:", data.error_message);
      return null;
    }

    const result = data.results[0];
    const components = result.address_components;

    const city =
      components.find((c) => c.types.includes("locality"))?.long_name ||
      components.find((c) => c.types.includes("administrative_area_level_2"))
        ?.long_name;

    return city || null;
  } catch (err) {
    console.error("Google Reverse Geocoding Error:", err.message);
    return null;
  }
};

/** Returns ISO-3166 alpha-2 country code from coords via Google Geocoding. */
const getCountryCodeFromGoogle = async (longitude, latitude) => {
  try {
    const apiKey = process.env.GEO_API_KEY;
    if (!apiKey) return null;

    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`;
    const { data } = await axios.get(url);

    if (data.status !== "OK" || !data.results?.[0]) return null;

    const components = data.results[0].address_components || [];
    const country = components.find((c) => c.types.includes("country"));
    return country?.short_name?.toUpperCase() || null;
  } catch (err) {
    console.error("Google country reverse geocode error:", err.message);
    return null;
  }
};

/**
 * Resolve ISO country code from [lng, lat] coordinates.
 */
const getCountryCodeFromCoordinates = async (coordinates) => {
  if (!coordinates || coordinates.length !== 2) return null;
  const [longitude, latitude] = coordinates;
  if (
    latitude == null ||
    longitude == null ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }
  return getCountryCodeFromGoogle(longitude, latitude);
};

// Option 2: Using LocationIQ API (Alternative)
const getCityFromLocationIQ = async (longitude, latitude) => {
  try {
    const apiKey = process.env.GEO_API_KEY;
    const url = `https://us1.locationiq.com/v1/reverse.php?key=${apiKey}&lat=${latitude}&lon=${longitude}&format=json`;

    const response = await axios.get(url);

    if (response.data.address) {
      const address = response.data.address;
      const city =
        address.city ||
        address.town ||
        address.village ||
        address.county ||
        address.state;
      const country = address.country;

      return city ? `${city}, ${country}` : country || "Unknown location";
    }

    return "Unknown location";
  } catch (error) {
    console.error("LocationIQ geocoding error:", error.message);
    return "Unknown location";
  }
};

// Option 3: Using PositionStack API (Alternative)
const getCityFromPositionStack = async (longitude, latitude) => {
  try {
    const apiKey = process.env.GEO_API_KEY;
    const url = `http://api.positionstack.com/v1/reverse?access_key=${apiKey}&query=${latitude},${longitude}`;

    const response = await axios.get(url);

    if (response.data.data && response.data.data.length > 0) {
      const location = response.data.data[0];
      const city = location.locality || location.county || location.region;
      const country = location.country;

      return city ? `${city}, ${country}` : country || "Unknown location";
    }

    return "Unknown location";
  } catch (error) {
    console.error("PositionStack geocoding error:", error.message);
    return "Unknown location";
  }
};

// Option 4: Using Geoapify API (Alternative)
const getCityFromGeoapify = async (longitude, latitude) => {
  try {
    const apiKey = process.env.GEO_API_KEY;
    const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${latitude}&lon=${longitude}&apiKey=${apiKey}`;

    const response = await axios.get(url);

    if (response.data.features && response.data.features.length > 0) {
      const properties = response.data.features[0].properties;
      const city =
        properties.city ||
        properties.town ||
        properties.village ||
        properties.county ||
        properties.state;
      const country = properties.country;

      return city ? `${city}, ${country}` : country || "Unknown location";
    }

    return "Unknown location";
  } catch (error) {
    console.error("Geoapify geocoding error:", error.message);
    return "Unknown location";
  }
};

/**
 * Main function to get city from coordinates
 * Automatically detects which API to use based on your GEO_API_KEY format
 */
const getCityFromCoordinates = async (coordinates) => {
  if (!coordinates || coordinates.length !== 2) {
    return "Unknown location";
  }

  const [longitude, latitude] = coordinates;
  console.log(longitude, latitude);
  // Validate coordinates
  if (
    !longitude ||
    !latitude ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return "Unknown location";
  }

  try {
    // Default to OpenCage (recommended)
    // You can change this based on which service you're using
    const city = await getCityFromGoogle(longitude, latitude);

    // Fallback to a generic location if geocoding fails
    return city || "Unknown location";
  } catch (error) {
    console.error("Geocoding error:", error.message);
    return "Unknown location";
  }
};

/**
 * Batch geocode multiple coordinates (efficient for multiple users)
 */
const batchGeocode = async (coordinatesArray) => {
  try {
    const promises = coordinatesArray.map((coords) =>
      getCityFromCoordinates(coords).catch(() => "Unknown location")
    );

    return await Promise.all(promises);
  } catch (error) {
    console.error("Batch geocoding error:", error);
    return coordinatesArray.map(() => "Unknown location");
  }
};

/**
 * Get weather for a location (optional integration)
 */
// const getWeatherCategory = async (coordinates) => {
//   if (!coordinates || coordinates.length !== 2) {
//     return null;
//   }

//   const [longitude, latitude] = coordinates;

//   try {
//     // Option: Use OpenWeatherMap API (you might need a separate API key)
//     // Uncomment and configure if you want weather integration

//     const weatherApiKey = process.env.WEATHER_API_KEY;
//     const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${weatherApiKey}`;

//     const response = await axios.get(url);

//     if (response.data.weather && response.data.weather.length > 0) {
//       const weatherMain = response.data.weather[0].main.toLowerCase();

//       // Categorize weather
//       if (weatherMain.includes("clear") || weatherMain.includes("sun")) {
//         return "sunny";
//       } else if (
//         weatherMain.includes("rain") ||
//         weatherMain.includes("drizzle")
//       ) {
//         return "rainy";
//       } else if (weatherMain.includes("cloud")) {
//         return "cloudy";
//       } else if (weatherMain.includes("snow")) {
//         return "snowy";
//       }

//       return weatherMain;
//     }

//     return null;
//   } catch (error) {
//     console.error("Weather fetch error:", error.message);
//     return null;
//   }
// };
/**
 * Get weather category for a location using WeatherAPI.com
 * @param {Array} coordinates - [longitude, latitude]
 * @returns {Promise<string|null>} Weather category or null
 */
const getWeatherCategory = async (coordinates) => {
  if (!coordinates || coordinates.length !== 2) {
    return null;
  }

  const [longitude, latitude] = coordinates;

  // Validate coordinates
  if (
    !latitude ||
    !longitude ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  try {
    const weatherApiKey = process.env.WEATHER_API_KEY;

    if (!weatherApiKey) {
      console.warn("WEATHER_API_KEY not found in environment variables");
      return null;
    }

    // WeatherAPI.com current weather endpoint
    const url = `https://api.weatherapi.com/v1/current.json?key=${weatherApiKey}&q=${latitude},${longitude}&aqi=no`;

    const response = await axios.get(url);

    if (response.data && response.data.current) {
      const current = response.data.current;
      const condition = current.condition.text.toLowerCase();
      const code = current.condition.code;

      // WeatherAPI.com condition codes categorization
      // Sunny/Clear (1000)
      if (code === 1000) {
        return current.is_day === 1 ? "sunny" : "clear night";
      }

      // Partly cloudy (1003)
      if (code === 1003) {
        return "partly cloudy";
      }

      // Cloudy/Overcast (1006, 1009)
      if ([1006, 1009].includes(code)) {
        return "cloudy";
      }

      // Mist/Fog (1030, 1135, 1147)
      if ([1030, 1135, 1147].includes(code)) {
        return "foggy";
      }

      // Rain conditions (1063-1201, 1240-1246)
      if ((code >= 1063 && code <= 1201) || (code >= 1240 && code <= 1246)) {
        if (condition.includes("light") || condition.includes("drizzle")) {
          return "light rain";
        } else if (
          condition.includes("heavy") ||
          condition.includes("torrential")
        ) {
          return "heavy rain";
        } else if (condition.includes("freezing")) {
          return "freezing rain";
        }
        return "rainy";
      }

      // Snow conditions (1066-1117, 1210-1237, 1255-1264)
      if (
        (code >= 1066 && code <= 1117) ||
        (code >= 1210 && code <= 1237) ||
        (code >= 1255 && code <= 1264)
      ) {
        if (condition.includes("light")) {
          return "light snow";
        } else if (
          condition.includes("heavy") ||
          condition.includes("blizzard")
        ) {
          return "heavy snow";
        }
        return "snowy";
      }

      // Thunderstorm (1087, 1273-1282)
      if (code === 1087 || (code >= 1273 && code <= 1282)) {
        return "thunderstorm";
      }

      // Ice/Sleet (1198-1207, 1249-1252)
      if ((code >= 1198 && code <= 1207) || (code >= 1249 && code <= 1252)) {
        return "sleet";
      }

      // Return simplified condition as fallback
      if (condition.includes("sun") || condition.includes("clear")) {
        return "sunny";
      } else if (condition.includes("cloud")) {
        return "cloudy";
      } else if (condition.includes("rain")) {
        return "rainy";
      } else if (condition.includes("snow")) {
        return "snowy";
      }

      return condition; // Return raw condition if no match
    }

    return null;
  } catch (error) {
    console.error("Weather fetch error:", error.message);
    if (error.response) {
      console.error("Weather API response error:", error.response.data);
    }
    return null;
  }
};

/**
 * Get detailed weather information (optional - for more comprehensive data)
 * @param {Array} coordinates - [longitude, latitude]
 * @returns {Promise<Object|null>} Detailed weather object or null
 */
const getDetailedWeather = async (coordinates) => {
  if (!coordinates || coordinates.length !== 2) {
    return null;
  }

  const [longitude, latitude] = coordinates;

  try {
    const weatherApiKey = process.env.WEATHER_API_KEY;

    if (!weatherApiKey) {
      return null;
    }

    const url = `https://api.weatherapi.com/v1/current.json?key=${weatherApiKey}&q=${latitude},${longitude}&aqi=no`;

    const response = await axios.get(url);

    if (response.data && response.data.current) {
      const current = response.data.current;
      const location = response.data.location;

      return {
        category: await getWeatherCategory(coordinates),
        temperature: {
          celsius: current.temp_c,
          fahrenheit: current.temp_f,
          feelsLike: {
            celsius: current.feelslike_c,
            fahrenheit: current.feelslike_f,
          },
        },
        condition: {
          text: current.condition.text,
          icon: current.condition.icon,
          code: current.condition.code,
        },
        wind: {
          mph: current.wind_mph,
          kph: current.wind_kph,
          direction: current.wind_dir,
        },
        humidity: current.humidity,
        cloud: current.cloud,
        precipitation: {
          mm: current.precip_mm,
          inches: current.precip_in,
        },
        visibility: {
          km: current.vis_km,
          miles: current.vis_miles,
        },
        uv: current.uv,
        isDay: current.is_day === 1,
        location: {
          name: location.name,
          region: location.region,
          country: location.country,
          localTime: location.localtime,
        },
      };
    }

    return null;
  } catch (error) {
    console.error("Detailed weather fetch error:", error.message);
    return null;
  }
};

module.exports = {
  getCityFromCoordinates,
  batchGeocode,
  getWeatherCategory,
  getDetailedWeather,
  // Export individual services if you want to use a specific one
  getCityFromGoogle,
  getCityFromLocationIQ,
  getCityFromPositionStack,
  getCityFromGeoapify,
};
