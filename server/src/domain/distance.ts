import type { Centroid, LatLng } from "./types.js";

/**
 * Great-circle distance, used to rank districts by how close they are to a
 * caller. Straight-line distance is enough here: the goal is "which district's
 * numbers cover me", not turn-by-turn routing, and it costs one file with no
 * external service or map key.
 */

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Distance in kilometres between a caller position and a district centroid. */
export function haversineKm(from: LatLng, to: Centroid): number {
  const dLat = toRadians(to.lat - from.latitude);
  const dLng = toRadians(to.lng - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** Round a distance for display, to one decimal place. */
export function roundKm(value: number): number {
  return Math.round(value * 10) / 10;
}
