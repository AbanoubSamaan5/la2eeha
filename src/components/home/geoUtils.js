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

/**
 * حساب مربع الإحداثيات (Bounding Box) لنصف قطر محدد بالمتر.
 */
export function getBoundingBox(lat, lng, radiusM) {
  const latDelta = radiusM / 111320;
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const lngDelta = radiusM / (111320 * cosLat);
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta,
  };
}

/**
 * توزيع الأماكن جغرافياً على الخريطة عند كثرتها حتى لا تتكدس في منطقة واحدة فقط.
 */
export function distributePlacesForMap(places, maxMarkers = 350, selectedPlaceId = null) {
  if (!Array.isArray(places) || places.length <= maxMarkers) return places || [];

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const p of places) {
    if (p.latitude < minLat) minLat = p.latitude;
    if (p.latitude > maxLat) maxLat = p.latitude;
    if (p.longitude < minLng) minLng = p.longitude;
    if (p.longitude > maxLng) maxLng = p.longitude;
  }

  const gridSize = 14;
  const latSpan = Math.max(0.0001, maxLat - minLat);
  const lngSpan = Math.max(0.0001, maxLng - minLng);
  const buckets = new Map();

  for (const p of places) {
    const row = Math.min(gridSize - 1, Math.floor(((p.latitude - minLat) / latSpan) * gridSize));
    const col = Math.min(gridSize - 1, Math.floor(((p.longitude - minLng) / lngSpan) * gridSize));
    const key = `${row}_${col}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(p);
  }

  const result = [];
  const seenIds = new Set();

  if (selectedPlaceId) {
    const selected = places.find((p) => p.id === selectedPlaceId);
    if (selected) {
      result.push(selected);
      seenIds.add(selected.id);
    }
  }

  const bucketLists = Array.from(buckets.values());
  let round = 0;
  while (result.length < maxMarkers) {
    let addedInRound = false;
    for (const list of bucketLists) {
      if (round < list.length) {
        const item = list[round];
        if (!seenIds.has(item.id)) {
          result.push(item);
          seenIds.add(item.id);
          if (result.length >= maxMarkers) break;
        }
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round += 1;
  }

  return result;
}
