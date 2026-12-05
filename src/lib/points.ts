export type PointKind = "arena" | "beach";

export type Point = {
  id: string;
  name: string;
  kind: PointKind;
  address: string;
  neighborhood: string;
  city: "Santos";
  state: "SP";
  latitude: number;
  longitude: number;
  /**
   * Covered roof. The owner confirmed that no point is covered right now.
   * A covered court would ignore rain and cloud cover in the verdict.
   */
  covered: boolean;
};

/**
 * Coordinates were geocoded, not estimated.
 * Arenas: Esri World Geocoder point-address, then checked with Nominatim
 * reverse so the pin sits on the OpenStreetMap street.
 * Beaches: OpenStreetMap geometries via Overpass
 * (overpass.openstreetmap.fr, planet 2026-11-28).
 * Full notes are in the README.
 */
export const POINTS: Point[] = [
  {
    id: "point-do-lelis",
    name: "Point do Lelis",
    kind: "beach",
    address: "Praia, na foz do Canal 1",
    neighborhood: "José Menino",
    city: "Santos",
    state: "SP",
    latitude: -23.9704177,
    longitude: -46.3456649,
    covered: false,
  },
  {
    id: "point-do-italiano",
    name: "Point do Italiano",
    kind: "beach",
    address: "Praia, em frente à Av. Conselheiro Nébias",
    neighborhood: "Boqueirão",
    city: "Santos",
    state: "SP",
    latitude: -23.9747005,
    longitude: -46.3243877,
    covered: false,
  },
  {
    id: "arena-santista",
    name: "Arena Santista de Beach Tennis",
    kind: "arena",
    address: "R. Batista Pereira, 313",
    neighborhood: "Macuco",
    city: "Santos",
    state: "SP",
    latitude: -23.959173,
    longitude: -46.31749,
    covered: false,
  },
  {
    id: "familia-beach-tennis",
    name: "Família Beach Tennis Oficial",
    kind: "arena",
    address: "R. Conselheiro João Alfredo, 281",
    neighborhood: "Macuco",
    city: "Santos",
    state: "SP",
    latitude: -23.960964,
    longitude: -46.312347,
    covered: false,
  },
];

export function getPoint(id: string): Point | undefined {
  return POINTS.find((point) => point.id === id);
}

export function kindLabel(kind: PointKind): string {
  return kind === "beach" ? "Praia" : "Arena";
}
