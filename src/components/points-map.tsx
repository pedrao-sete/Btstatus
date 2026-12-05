"use client";

import Link from "next/link";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import type { Point } from "@/lib/points";
import { kindLabel } from "@/lib/points";
import type { VerdictLevel } from "@/lib/verdict-rules";
import type { RenderedForecast } from "@/lib/weather";
import "leaflet/dist/leaflet.css";

const FILL: Record<VerdictLevel | "unknown", string> = {
  otimo: "#085A2C",
  bom: "#0A4A8F",
  arriscado: "#6A4300",
  nao_recomendado: "#A81D14",
  unknown: "#6B7A8A",
};

export function PointsMap({
  points,
  forecasts,
  scrollWheel = true,
}: {
  points: Point[];
  forecasts?: Map<string, RenderedForecast>;
  scrollWheel?: boolean;
}) {
  const first = points[0];
  if (!first) {
    return (
      <p className="px-4 py-8 text-body text-tinta-700">Nenhum point nesse filtro.</p>
    );
  }

  const single = points.length === 1;

  return (
    <MapContainer
      {...(single
        ? { center: [first.latitude, first.longitude] as [number, number], zoom: 16 }
        : {
            bounds: points.map((point) => [point.latitude, point.longitude] as [number, number]),
            boundsOptions: { padding: [36, 36] },
          })}
      scrollWheelZoom={scrollWheel}
      zoomControl={scrollWheel}
      className="h-full w-full"
      aria-label="Mapa dos points"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      {points.map((point) => {
        const forecast = forecasts?.get(point.id);
        const level = forecast?.verdict.level ?? "unknown";
        return (
          <CircleMarker
            key={point.id}
            center={[point.latitude, point.longitude]}
            radius={11}
            pathOptions={{
              color: "#ffffff",
              weight: 2,
              fillColor: FILL[level],
              fillOpacity: 1,
            }}
          >
            <Popup>
              <p className="text-body-strong text-tinta-900">{point.name}</p>
              <p className="text-caption text-tinta-600">
                {kindLabel(point.kind)} · {point.neighborhood}
              </p>
              {forecast ? (
                <p className="mt-1 text-small text-tinta-900">
                  {forecast.verdict.label} · {forecast.temperatureC}°
                </p>
              ) : null}
              <p className="mt-1">
                <Link href={`/points/${point.id}`}>Ver clima</Link>
              </p>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
