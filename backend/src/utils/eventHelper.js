const EVENT_VISIBILITY_RADIUS_KM = 100;

const DISCOVERY_FILTER_KEYS = [
  "lookingFor",
  "openTo",
  "languages",
  "familyPlans",
  "loveStyle",
  "pets",
  "drinking",
  "smoking",
];

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

function normalizeCoordPair(coords) {
  if (!coords?.length || coords.length < 2) return null;
  const lng = Number(coords[0]);
  const lat = Number(coords[1]);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  return [lng, lat];
}

function getDistanceKm(fromCoords, toCoords) {
  const from = normalizeCoordPair(fromCoords);
  const to = normalizeCoordPair(toCoords);
  if (!from || !to) return null;

  const [fromLng, fromLat] = from;
  const [toLng, toLat] = to;

  const earthRadiusKm = 6371;
  const dLat = toRadians(toLat - fromLat);
  const dLng = toRadians(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(fromLat)) *
      Math.cos(toRadians(toLat)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(earthRadiusKm * c * 10) / 10;
}

function isWithinEventRadius(userCoords, eventCoords, radiusKm = EVENT_VISIBILITY_RADIUS_KM) {
  const km = getDistanceKm(userCoords, eventCoords);
  return km != null && km <= radiusKm;
}

function calcMutualInterests(myDiscovery, otherDiscovery, optionMap = {}) {
  if (!myDiscovery || !otherDiscovery) return [];

  const mutual = [];

  for (const key of DISCOVERY_FILTER_KEYS) {
    const myItems = myDiscovery[key] || [];
    const otherItems = otherDiscovery[key] || [];

    const myIds = new Set(
      myItems.map((item) => String(item?._id || item))
    );

    for (const otherItem of otherItems) {
      const otherId = String(otherItem?._id || otherItem);
      if (myIds.has(otherId)) {
        const label =
          (typeof otherItem === "object" && (otherItem.option || otherItem.name)) ||
          optionMap[otherId];
        if (label) mutual.push(label);
      }
    }
  }

  return [...new Set(mutual)];
}

function calcEventMatchScore(mutualInterests, distanceMiles) {
  let score = 52 + mutualInterests.length * 7;

  if (typeof distanceMiles === "number" && !Number.isNaN(distanceMiles)) {
    if (distanceMiles <= 5) score += 18;
    else if (distanceMiles <= 15) score += 12;
    else if (distanceMiles <= 30) score += 6;
  }

  return Math.min(99, Math.max(55, Math.round(score)));
}

function buildOptionLabelMap(options) {
  const map = {};
  for (const opt of options) {
    map[String(opt._id)] = opt.option;
  }
  return map;
}

module.exports = {
  EVENT_VISIBILITY_RADIUS_KM,
  DISCOVERY_FILTER_KEYS,
  getDistanceKm,
  isWithinEventRadius,
  calcMutualInterests,
  calcEventMatchScore,
  buildOptionLabelMap,
};
