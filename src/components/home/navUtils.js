const EARTH_RADIUS_M = 6371000;

export function calcDistanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function projectPointOnSegment(pLat, pLng, aLat, aLng, bLat, bLng) {
  const cosLat = Math.cos((pLat * Math.PI) / 180);
  const ax = (aLng - pLng) * cosLat;
  const ay = aLat - pLat;
  const bx = (bLng - pLng) * cosLat;
  const by = bLat - pLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;

  let t = 0;
  if (lenSq > 0) {
    t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq));
  }

  const projLat = aLat + t * (bLat - aLat);
  const projLng = aLng + t * (bLng - aLng);
  const distM = calcDistanceMeters(pLat, pLng, projLat, projLng);

  return { lat: projLat, lng: projLng, distM, t };
}

export function findClosestRoutePoint(lat, lng, routeCoords) {
  if (!Array.isArray(routeCoords) || routeCoords.length === 0) {
    return null;
  }
  if (routeCoords.length === 1) {
    const [rLat, rLng] = routeCoords[0];
    return {
      index: 0,
      point: [rLat, rLng],
      distM: calcDistanceMeters(lat, lng, rLat, rLng),
    };
  }

  let best = {
    index: 0,
    point: routeCoords[0],
    distM: Infinity,
  };

  for (let i = 0; i < routeCoords.length - 1; i++) {
    const [aLat, aLng] = routeCoords[i];
    const [bLat, bLng] = routeCoords[i + 1];
    const proj = projectPointOnSegment(lat, lng, aLat, aLng, bLat, bLng);
    if (proj.distM < best.distM) {
      best = {
        index: i,
        point: [proj.lat, proj.lng],
        distM: proj.distM,
      };
    }
  }

  return best;
}

export function calcRemainingDistanceM(routeCoords) {
  if (!Array.isArray(routeCoords) || routeCoords.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < routeCoords.length - 1; i++) {
    const [lat1, lng1] = routeCoords[i];
    const [lat2, lng2] = routeCoords[i + 1];
    total += calcDistanceMeters(lat1, lng1, lat2, lng2);
  }
  return Math.round(total);
}
