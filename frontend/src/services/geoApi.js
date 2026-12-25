/**
 * 100% Free Open-Source Geo APIs:
 * - Nominatim (OpenStreetMap) for address search & reverse geocoding
 * - OSRM (Open Source Routing Machine) for road-snapped routes & ETA
 */

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const OSRM_BASE = 'https://router.project-osrm.org';

export async function searchAddresses(query) {
  if (!query || query.trim().length < 3) return [];

  const url = `${NOMINATIM_BASE}/search?format=jsonv2&q=${encodeURIComponent(
    query.trim()
  )}&limit=5&addressdetails=1`;

  const res = await fetch(url, {
    headers: { 'Accept-Language': 'en' },
  });
  if (!res.ok) return [];
  const data = await res.json();

  return data.map((item) => ({
    id: item.place_id,
    label: item.display_name,
    shortLabel: [item.name, item.address?.suburb || item.address?.neighbourhood, item.address?.city]
      .filter(Boolean)
      .slice(0, 3)
      .join(', ') || item.display_name,
    lat: Number(item.lat),
    lng: Number(item.lon),
  }));
}

export async function reverseGeocode(lat, lng) {
  try {
    const url = `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=17`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
    if (!res.ok) return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const data = await res.json();
    const addr = data.address || {};
    const compact = [
      addr.house_number,
      addr.road || addr.neighbourhood || addr.suburb,
      addr.city || addr.town || addr.state_district,
    ]
      .filter(Boolean)
      .join(', ');
    return compact || data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

/**
 * Compute straight-line Haversine distance in km (fallback if OSRM is unreachable).
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Build a smooth fallback polyline when OSRM is temporarily rate-limited or offline.
 */
function buildFallbackRoute(startLat, startLng, endLat, endLng, steps = 24) {
  const coordinates = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Slight arc so the path looks realistic even without road snapping
    const bend = Math.sin(t * Math.PI) * 0.0014;
    coordinates.push([
      startLat + (endLat - startLat) * t + bend,
      startLng + (endLng - startLng) * t - bend * 0.6,
    ]);
  }
  const distanceKm = haversineKm(startLat, startLng, endLat, endLng);
  const durationMin = Math.max(1, Math.round((distanceKm / 24) * 60));
  return {
    coordinates, // [lat, lng][] ready for React-Leaflet <Polyline />
    distanceKm: Number(distanceKm.toFixed(2)),
    durationMin,
    isFallback: true,
  };
}

/**
 * Fetch driving route polyline & real ETA from OSRM public API.
 * Input coords are [lat, lng], automatically flipped to lng,lat for OSRM.
 */
export async function fetchOsrmRoute(startLat, startLng, endLat, endLng) {
  try {
    const url = `${OSRM_BASE}/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson&steps=false`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);

    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) {
      throw new Error('No OSRM route returned');
    }

    // GeoJSON gives [lng, lat] — convert to Leaflet [lat, lng]
    const coordinates = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    const distanceKm = Number((route.distance / 1000).toFixed(2));
    const durationMin = Math.max(1, Math.round(route.duration / 60));

    return { coordinates, distanceKm, durationMin, isFallback: false };
  } catch (err) {
    console.warn('[OSRM] Using fallback route:', err.message);
    return buildFallbackRoute(startLat, startLng, endLat, endLng);
  }
}
