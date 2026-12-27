export type PointKind = "arena" | "beach";

export type Point = {
  id: string;
  name: string;
  kind: PointKind;
  address: string;
  neighborhood: string;
  city: "Santos" | "São Vicente" | "Praia Grande" | "Guarujá" | "Cubatão" | "Bertioga" | "Mongaguá" | "Itanhaém" | "Peruíbe";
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
  {
    id: "assesp-sp-beach-tennis",
    name: "ASSESP SP Beach Tennis",
    kind: "beach",
    address: "Av. Vicente de Carvalho, 75",
    neighborhood: "Gonzaga",
    city: "Santos",
    state: "SP",
    latitude: -23.9697964,
    longitude: -46.3317951,
    covered: false,
  },
  {
    id: "beach-tennis-santos-gonzaga",
    name: "Beach Tennis Santos / Gonzaga",
    kind: "beach",
    address: "R. Marcílio Dias",
    neighborhood: "Gonzaga",
    city: "Santos",
    state: "SP",
    latitude: -23.9682269,
    longitude: -46.3340968,
    covered: false,
  },
  {
    id: "beach-tennis-santos-marcus-ferreira",
    name: "Beach Tennis Santos - Marcus Ferreira",
    kind: "arena",
    address: "R. Quintino Bocaiúva, 3",
    neighborhood: "Gonzaga",
    city: "Santos",
    state: "SP",
    latitude: -23.967987,
    longitude: -46.337288,
    covered: false,
  },
  {
    id: "bt7-beach-tennis-sete",
    name: "BT7 - Beach Tennis Sete",
    kind: "beach",
    address: "Av. Pres. Wilson, 96",
    neighborhood: "José Menino",
    city: "Santos",
    state: "SP",
    latitude: -23.9679483,
    longitude: -46.3429206,
    covered: false,
  },
  {
    id: "ct-sandeid-beach-tennis",
    name: "CT Sandeid Beach Tennis",
    kind: "arena",
    address: "Av. Pres. Wilson, 26",
    neighborhood: "Gonzaga",
    city: "Santos",
    state: "SP",
    latitude: -23.968858,
    longitude: -46.3356377,
    covered: false,
  },
  {
    id: "fb-beach-tennis-santos",
    name: "Fb Beach Tennis Santos",
    kind: "beach",
    address: "Av. Vicente de Carvalho, 41",
    neighborhood: "Boqueirão",
    city: "Santos",
    state: "SP",
    latitude: -23.9722541,
    longitude: -46.3252945,
    covered: false,
  },
  {
    id: "point-mel-beach-tennis",
    name: "Point Mel Beach Tennis",
    kind: "beach",
    address: "Av. Manoel da Nóbrega, 332",
    neighborhood: "Itararé",
    city: "São Vicente",
    state: "SP",
    latitude: -23.972108,
    longitude: -46.369675,
    covered: false,
  },
  {
    id: "ser-beach-tennis",
    name: "SER Beach Tennis",
    kind: "beach",
    address: "Av. Ayrton Senna da Silva, 12",
    neighborhood: "Itararé",
    city: "São Vicente",
    state: "SP",
    latitude: -23.969329,
    longitude: -46.359969,
    covered: false,
  },
  {
    id: "arena-beach-tennis-caicara",
    name: "Arena Beach Tennis Caiçara",
    kind: "arena",
    address: "Av. Pres. Castelo Branco, 13743",
    neighborhood: "Vila Caiçara",
    city: "Praia Grande",
    state: "SP",
    latitude: -24.0526998,
    longitude: -46.5289227,
    covered: false,
  },
  {
    id: "arena-personalytte-beach-tennis",
    name: "Arena Personalytte de Beach Tennis",
    kind: "arena",
    address: "R. Rio de Janeiro, 45",
    neighborhood: "Boqueirão",
    city: "Praia Grande",
    state: "SP",
    latitude: -24.007525,
    longitude: -46.412146,
    covered: false,
  },
  {
    id: "beach-tennis-pg-boqueirao-marcus-ferreira",
    name: "Beach Tennis Praia Grande - Boqueirão (Marcus Ferreira)",
    kind: "beach",
    address: "Av. Pres. Castelo Branco, 1800",
    neighborhood: "Boqueirão",
    city: "Praia Grande",
    state: "SP",
    latitude: -24.013204,
    longitude: -46.416446,
    covered: false,
  },
  {
    id: "beach-tennis-pg-aviacao",
    name: "Beach Tennis Praia Grande - Aviação",
    kind: "beach",
    address: "Av. Pres. Castelo Branco, 4388",
    neighborhood: "Aviação",
    city: "Praia Grande",
    state: "SP",
    latitude: -24.018817,
    longitude: -46.442325,
    covered: false,
  },
  {
    id: "beach-tennis-sharks",
    name: "Beach Tennis Sharks",
    kind: "arena",
    address: "Av. Pres. Castelo Branco",
    neighborhood: "Canto do Forte",
    city: "Praia Grande",
    state: "SP",
    latitude: -24.0153333,
    longitude: -46.4045917,
    covered: false,
  },
  {
    id: "the-best-beach-tennis-pg",
    name: "The Best Beach Tennis Praia Grande",
    kind: "arena",
    address: "Av. Pres. Castelo Branco, 404",
    neighborhood: "Canto do Forte",
    city: "Praia Grande",
    state: "SP",
    latitude: -24.015029,
    longitude: -46.403632,
    covered: false,
  },
  {
    id: "arena-guaruja-beach-tennis",
    name: "Arena Guarujá - Beach Tennis",
    kind: "arena",
    address: "Av. Primavera, 214",
    neighborhood: "Jardim Primavera",
    city: "Guarujá",
    state: "SP",
    latitude: -23.9942285,
    longitude: -46.2704893,
    covered: false,
  },
  {
    id: "arena-vita-beachtennis",
    name: "Arena Vita Beachtennis",
    kind: "beach",
    address: "Av. Miguel Estefno, 2100",
    neighborhood: "Enseada",
    city: "Guarujá",
    state: "SP",
    latitude: -23.9870319,
    longitude: -46.2315143,
    covered: false,
  },
  {
    id: "apeg-beach-tennis-guaruja",
    name: "Beach Tennis APEG - Point Enseada",
    kind: "beach",
    address: "Av. Miguel Estefno, 2200",
    neighborhood: "Enseada",
    city: "Guarujá",
    state: "SP",
    latitude: -23.9868199,
    longitude: -46.2307668,
    covered: false,
  },
  {
    id: "tombeach-guaruja-beach-tennis",
    name: "TomBeach Guarujá Beach Tennis",
    kind: "arena",
    address: "Praça Dr. Walter Belian, 183",
    neighborhood: "Jardim Guaiúba",
    city: "Guarujá",
    state: "SP",
    latitude: -24.012339,
    longitude: -46.280725,
    covered: false,
  },
  {
    id: "beach-tennis-bertioga-centro",
    name: "Beach Tennis em Bertioga",
    kind: "arena",
    address: "Av. Tomé de Souza, 1162",
    neighborhood: "Centro",
    city: "Bertioga",
    state: "SP",
    latitude: -23.8439972,
    longitude: -46.1308539,
    covered: false,
  },
  {
    id: "beach-tennis-bertioga-guilherme-soster",
    name: "Beach Tennis em Bertioga - Prof. Guilherme Soster",
    kind: "arena",
    address: "Av. Tomé de Souza, 1701",
    neighborhood: "Centro",
    city: "Bertioga",
    state: "SP",
    latitude: -23.840635,
    longitude: -46.127582,
    covered: false,
  },
  {
    id: "riviera-tenis-beach-tennis",
    name: "Riviera Tênis & Beach Tennis",
    kind: "arena",
    address: "Av. da Orla - Riviera de São Lourenço",
    neighborhood: "Riviera de São Lourenço",
    city: "Bertioga",
    state: "SP",
    latitude: -23.7962441,
    longitude: -46.0227936,
    covered: false,
  },
  {
    id: "arena-wsnet-beach-tennis-itanhaem",
    name: "Arena Wsnet Beach Tennis Itanhaém",
    kind: "arena",
    address: "Av. Washington Luiz, 198",
    neighborhood: "Centro",
    city: "Itanhaém",
    state: "SP",
    latitude: -24.185905,
    longitude: -46.790413,
    covered: false,
  },
  {
    id: "quadras-beach-tennis-parque-turistico",
    name: "Quadras de Beach Tennis Parque Turístico",
    kind: "beach",
    address: "Av. Gov. Mário Covas Júnior, 164",
    neighborhood: "Centro",
    city: "Peruíbe",
    state: "SP",
    latitude: -24.3296794,
    longitude: -47.0017056,
    covered: false,
  },
];

export function getPoint(id: string): Point | undefined {
  return POINTS.find((point) => point.id === id);
}

export function kindLabel(kind: PointKind): string {
  return kind === "beach" ? "Praia" : "Arena";
}

export function placeLabel(point: Pick<Point, "neighborhood" | "city">): string {
  return `${point.neighborhood} · ${point.city}`;
}

/** Cities that currently have at least one registered point, in coastal order. */
export function pointCities(): Point["city"][] {
  const order: Point["city"][] = [
    "Bertioga",
    "Guarujá",
    "Santos",
    "São Vicente",
    "Cubatão",
    "Praia Grande",
    "Mongaguá",
    "Itanhaém",
    "Peruíbe",
  ];
  return order.filter((city) => POINTS.some((point) => point.city === city));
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
