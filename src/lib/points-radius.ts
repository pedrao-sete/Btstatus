import { distanceMeters, formatDistance } from "./geo";
import type { Point, PointKind } from "./points";
import { VERDICT_RANK, type VerdictLevel } from "./verdict-rules";

/** Orla de Santos (Gonzaga). Default map/list origin until the player shares GPS. */
export const SANTOS_ORLA = { latitude: -23.969, longitude: -46.333 } as const;

export const RADIUS_STEPS_KM = [5, 10, 25, 50] as const;
export type RadiusKm = (typeof RADIUS_STEPS_KM)[number] | "todos";
export const DEFAULT_RADIUS_KM: RadiusKm = 10;

export type LatLng = { latitude: number; longitude: number };

export type RankedPoint = {
  point: Point;
  meters: number;
};

export function nextRadius(radius: RadiusKm): RadiusKm {
  if (radius === "todos") return "todos";
  const index = RADIUS_STEPS_KM.indexOf(radius);
  if (index < 0 || index === RADIUS_STEPS_KM.length - 1) return "todos";
  return RADIUS_STEPS_KM[index + 1];
}

export function rankPoints(points: Point[], origin: LatLng): RankedPoint[] {
  return points
    .map((point) => ({ point, meters: distanceMeters(origin, point) }))
    .sort((a, b) => a.meters - b.meters || a.point.name.localeCompare(b.point.name, "pt-BR"));
}

/** Best play band first, then the nearer point, then the name. */
export function sortByPlayWeather(items: RankedPoint[], levelOf: (pointId: string) => VerdictLevel | null | undefined): RankedPoint[] {
  const rank = (id: string) => {
    const level = levelOf(id);
    return level ? VERDICT_RANK[level] : VERDICT_RANK.nao_recomendado + 1;
  };
  return [...items].sort((a, b) => {
    const byBand = rank(a.point.id) - rank(b.point.id);
    if (byBand !== 0) return byBand;
    if (a.meters !== b.meters) return a.meters - b.meters;
    return a.point.name.localeCompare(b.point.name, "pt-BR");
  });
}

export function withinRadius(meters: number, radius: RadiusKm): boolean {
  if (radius === "todos") return true;
  return meters <= radius * 1000;
}

export function filterRankedByRadius(ranked: RankedPoint[], radius: RadiusKm): RankedPoint[] {
  return ranked.filter((item) => withinRadius(item.meters, radius));
}

/** Next step that actually reveals at least one point, or the whole coast. */
export function nextRadiusWithPoints(ranked: RankedPoint[], radius: RadiusKm): RadiusKm {
  let candidate = nextRadius(radius);
  while (candidate !== "todos") {
    if (filterRankedByRadius(ranked, candidate).length > 0) return candidate;
    candidate = nextRadius(candidate);
  }
  return "todos";
}

export function expandCtaLabel(next: RadiusKm, empty: boolean): string {
  if (next === "todos") return empty ? "Ver toda a Baixada" : "Mostrar mais points (ver todos)";
  if (empty) return `Aumentar para ${next} km`;
  return `Mostrar mais points (aumentar para ${next} km)`;
}

export function showingLabel(visible: number, total: number): string {
  return `Mostrando ${visible} de ${total} points`;
}

export function originCaption(usingGps: boolean): string {
  return usingGps ? "usando seu GPS" : "perto de Santos · usar meu GPS";
}

export function formatPointDistance(meters: number): string {
  return formatDistance(meters);
}

export function applyKindFilter(points: Point[], kind: "todos" | PointKind): Point[] {
  return kind === "todos" ? points : points.filter((point) => point.kind === kind);
}

export function applyCityFilter(points: Point[], city: Point["city"] | "todas"): Point[] {
  return city === "todas" ? points : points.filter((point) => point.city === city);
}
