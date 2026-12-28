import { distanceMeters } from "./geo";
import { POINTS } from "./points";

/** Approximate region from GPS: neighborhood of the nearest registered point. Not a street address. */
export function regionFromGps(latitude: number, longitude: number): string {
  let best = POINTS[0];
  let bestMeters = Number.POSITIVE_INFINITY;
  for (const point of POINTS) {
    const meters = distanceMeters({ latitude, longitude }, point);
    if (meters < bestMeters) {
      best = point;
      bestMeters = meters;
    }
  }
  return best?.neighborhood ?? "Santos";
}
