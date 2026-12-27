import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { POINTS } from "@/lib/points";
import {
  formatLongDate,
  parseStamp,
  renderCityForecast,
  renderForecast,
  toHourPoints,
  type ForecastPayload,
  type OpenMeteoCurrent,
  type OpenMeteoHourly,
} from "@/lib/weather";

export const maxDuration = 30;

type OpenMeteoPlace = {
  current: OpenMeteoCurrent;
  hourly: OpenMeteoHourly;
  error?: boolean;
  reason?: string;
};

const OPEN_METEO = "https://api.open-meteo.com/v1/forecast";
const CACHE_MS = 10 * 60 * 1000;
const forecastCache = new Map<2 | 5, { at: number; payload: ForecastPayload }>();

export async function GET(request: Request) {
  await connection();
  const days = new URL(request.url).searchParams.get("days") === "5" ? 5 : 2;

  try {
    const payload = await loadForecast(days);
    return Response.json(payload, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    unstable_rethrow(error);
    return Response.json(
      { error: "Não foi possível consultar o clima." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

async function loadForecast(days: 2 | 5): Promise<ForecastPayload> {
  const cached = forecastCache.get(days);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.payload;

  const url = new URL(OPEN_METEO);
  url.searchParams.set("latitude", POINTS.map((point) => point.latitude).join(","));
  url.searchParams.set("longitude", POINTS.map((point) => point.longitude).join(","));
  url.searchParams.set("current", "temperature_2m");
  url.searchParams.set("hourly", "temperature_2m,precipitation,cloud_cover,wind_speed_10m");
  url.searchParams.set("timezone", "America/Sao_Paulo");
  url.searchParams.set("forecast_days", String(days));
  url.searchParams.set("wind_speed_unit", "kmh");
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("precipitation_unit", "mm");

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "BoraProPlay/0.1 (free non-commercial beach tennis PWA)",
    },
  });

  if (!response.ok) {
    throw new Error(`Open-Meteo respondeu ${response.status}.`);
  }

  const body = (await response.json()) as OpenMeteoPlace | OpenMeteoPlace[];
  if (!Array.isArray(body) && body.error) {
    throw new Error(body.reason || "Open-Meteo recusou a consulta.");
  }

  const places = Array.isArray(body) ? body : [body];
  if (places.length !== POINTS.length || places.some((place) => place.error || !place.current?.time)) {
    throw new Error("Open-Meteo não devolveu todos os points.");
  }

  const hoursByPoint = places.map((place) => toHourPoints(place.hourly));
  const points = POINTS.map((point, index) =>
    renderForecast({
      id: point.id,
      covered: point.covered,
      coveredCourts: point.courts?.covered,
      now: places[index].current.time,
      hours: hoursByPoint[index],
    }),
  );

  const payload: ForecastPayload = {
    fetchedAt: new Date().toISOString(),
    dateLabel: formatLongDate(parseStamp(places[0].current.time).date),
    day: renderCityForecast(points),
    points,
    ...(days === 5
      ? {
          series: POINTS.map((point, index) => ({
            id: point.id,
            hours: hoursByPoint[index],
          })),
        }
      : {}),
  };
  forecastCache.set(days, { at: Date.now(), payload });
  return payload;
}
