/**
 * Coordinate validator utility.
 * Enforces strict finite numbers, GeoJSON [longitude, latitude] bounds.
 */

function parseAndValidateCoordinates(longitude, latitude) {
  if (
    longitude === undefined ||
    latitude === undefined ||
    longitude === null ||
    latitude === null
  ) {
    return {
      valid: false,
      error: "Both longitude and latitude are required.",
    };
  }

  const lng = typeof longitude === "number" ? longitude : Number(longitude);
  const lat = typeof latitude === "number" ? latitude : Number(latitude);

  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    return {
      valid: false,
      error: "Coordinates must be finite numeric values.",
    };
  }

  if (lng < -180 || lng > 180) {
    return {
      valid: false,
      error: "Longitude must be a number between -180 and 180 degrees.",
    };
  }

  if (lat < -90 || lat > 90) {
    return {
      valid: false,
      error: "Latitude must be a number between -90 and 90 degrees.",
    };
  }

  return {
    valid: true,
    coordinates: [lng, lat],
  };
}

module.exports = {
  parseAndValidateCoordinates,
};
