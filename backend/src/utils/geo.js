const crypto = require('crypto');

const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle Haversine distance in kilometers between two lat/lng points.
 */
function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  if (
    lat1 == null || lng1 == null || lat2 == null || lng2 == null ||
    Number.isNaN(Number(lat1)) || Number.isNaN(Number(lng1)) ||
    Number.isNaN(Number(lat2)) || Number.isNaN(Number(lng2))
  ) {
    return Infinity;
  }

  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Estimate travel time in minutes based on urban speed (~24 km/h avg).
 */
function estimateEtaMinutes(distanceKm, avgSpeedKmh = 24) {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0.15) return 1;
  return Math.max(2, Math.round((distanceKm / avgSpeedKmh) * 60));
}

function generateOtp() {
  return String(crypto.randomInt(1000, 10000));
}

function generateBookingCode() {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `VG-${token}`;
}

function isValidCoord(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return (
    Number.isFinite(nLat) &&
    Number.isFinite(nLng) &&
    nLat >= -90 &&
    nLat <= 90 &&
    nLng >= -180 &&
    nLng <= 180
  );
}

module.exports = {
  haversineDistanceKm,
  estimateEtaMinutes,
  generateOtp,
  generateBookingCode,
  isValidCoord,
};
