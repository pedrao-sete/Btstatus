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
   * When true, the verdict ignores rain. Wind, temperature, and cloud
   * still use the cutoffs in verdict-rules.ts.
   */
  covered: boolean;
  /** Court mix. Only set when the owner has counted covered and open courts. */
  courts?: { total: number; covered: number };
};

export function courtsLabel(courts: { total: number; covered: number } | undefined): string | null {
  if (!courts) return null;
  return `${courts.covered} de ${courts.total} quadras cobertas`;
}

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
    /**
     * On the sand, 8 m seaward of the landward edge of Praia do Boqueirão.
     * That edge is OSM way 359695716, an outer member of relation 5353923
     * (natural=beach, Praia do Boqueirão). The previous pin sat on the
     * waterline, coastline way 190679021, at -23.9747005, -46.3243877.
     * The landward edge is 154 m inland of that waterline, so the pin
     * moved 146 m toward the city and stops short of the sidewalk
     * (footway 654095422) and of Avenida Vicente de Carvalho.
     * Along the shore this is still the Nébias stretch, not the
     * pins-geo.json point between canals 4 and 5.
     */
    latitude: -23.9734367,
    longitude: -46.3239932,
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
  {
    id: "arena-bts",
    name: "Arena BTS",
    kind: "arena",
    address: "R. Alexandre Martins, 80",
    neighborhood: "Aparecida",
    city: "Santos",
    state: "SP",
    /**
     * Mall centroid, not an exact court position. The owner says Arena BTS
     * is in the same place as Arena EVO, on the G4 level of Praiamar Shopping
     * (Rua Alexandre Martins 80, Aparecida, Santos). This coordinate is the
     * OSM Nominatim centroid of Praiamar Shopping: -23.9774575, -46.3093253.
     * Five courts: three covered, two open. The verdict follows the covered ones.
     */
    latitude: -23.9774575,
    longitude: -46.3093253,
    covered: true,
    courts: { total: 5, covered: 3 },
  },
];

export function getPoint(id: string): Point | undefined {
  return POINTS.find((point) => point.id === id);
}

export function kindLabel(kind: PointKind): string {
  return kind === "beach" ? "Praia" : "Arena";
}

/**
 * Canal mouths on the Santos shoreline, from the designer's OSM extract
 * (mapa/pins-geo.json `mouth`). These are map chips, not play points.
 */
export const CANAL_MOUTHS: Record<string, { latitude: number; longitude: number }> = {
  C1: { latitude: -23.97042, longitude: -46.34566 },
  C2: { latitude: -23.97094, longitude: -46.33949 },
  C3: { latitude: -23.97286, longitude: -46.32954 },
  C4: { latitude: -23.97563, longitude: -46.32255 },
  C5: { latitude: -23.97923, longitude: -46.31668 },
  C6: { latitude: -23.98503, longitude: -46.31086 },
  C7: { latitude: -23.99005, longitude: -46.29923 },
};
