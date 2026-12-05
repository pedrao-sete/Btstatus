import { playConfig } from "./play-config";

const EARTH_METERS = 6_371_000;

export function distanceMeters(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): number {
  const lat1 = (from.latitude * Math.PI) / 180;
  const lat2 = (to.latitude * Math.PI) / 180;
  const dLat = lat2 - lat1;
  const dLon = ((to.longitude - from.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_METERS * Math.asin(Math.sqrt(a));
}

export function withinCheckInRadius(
  meters: number,
  radiusMeters = playConfig.checkInRadiusMeters,
): boolean {
  return meters <= radiusMeters;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = Math.round((meters / 1000) * 10) / 10;
  const text = Number.isInteger(km) ? String(km) : km.toFixed(1).replace(".", ",");
  return `${text} km`;
}

/** Offset a point by meters due north. Used to check the radius math. */
export function offsetNorth(origin: { latitude: number; longitude: number }, meters: number) {
  return {
    latitude: origin.latitude + (meters / EARTH_METERS) * (180 / Math.PI),
    longitude: origin.longitude,
  };
}
