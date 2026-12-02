export const RADIUS_OPTIONS_M = [100, 300, 500, 1000, 5000, 15000, 40000];

export const priceLabel = {
  low: 'اقتصادي',
  medium: 'متوسط',
  high: 'مرتفع',
};

export function formatRadiusChip(meters) {
  if (meters < 1000) return `${meters} م`;
  const km = meters / 1000;
  return `${Number.isInteger(km) ? km : km.toFixed(1)} كم`;
}

export function formatDistance(meters) {
  if (typeof meters !== 'number' || Number.isNaN(meters)) return null;
  if (meters < 1000) return `${Math.round(meters)} م`;
  return `${(meters / 1000).toFixed(1)} كم`;
}

export function calcDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function normalizePlaceDistance(place, userCoords) {
  if (typeof place.distance_m === 'number') return place.distance_m;
  if (typeof place.distance_km === 'number') return Math.round(place.distance_km * 1000);
  if (typeof place.latitude === 'number' && typeof place.longitude === 'number') {
    return calcDistanceMeters(userCoords.lat, userCoords.lng, place.latitude, place.longitude);
  }
  return 0;
}