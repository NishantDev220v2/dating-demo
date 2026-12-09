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

function getDistanceMiles(fromCoords, toCoords) {
  const from = normalizeCoordPair(fromCoords);
  const to = normalizeCoordPair(toCoords);
  if (!from || !to) return null;

  const [fromLng, fromLat] = from;
  const [toLng, toLat] = to;

  const earthRadiusMiles = 3958.8;
  const dLat = toRadians(toLat - fromLat);
  const dLng = toRadians(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(fromLat)) *
      Math.cos(toRadians(toLat)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(earthRadiusMiles * c * 10) / 10;
}

module.exports = { getDistanceMiles };
