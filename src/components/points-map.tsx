"use client";

import { LocateFixed, Minus, Plus } from "lucide-react";
import * as maplibregl from "maplibre-gl";
import { setWorkerUrl, type StyleSpecification } from "maplibre-gl";

if (typeof window !== "undefined") {
  setWorkerUrl("/maplibre-gl-worker.mjs");
}
import { useEffect, useRef, useState } from "react";
import { BandMark } from "@/components/band-ui";
import { CANAL_MOUTHS, type Point } from "@/lib/points";
import { spreadPins } from "@/lib/pin-spread";
import style from "@/styles/map-style.json";
import type { RenderedForecast } from "@/lib/weather";
import "maplibre-gl/dist/maplibre-gl.css";

/** Extra right/bottom room so "Onde eu estou" and the hint never cover pins. */
export const MAP_FIT_PADDING = { top: 72, right: 112, bottom: 96, left: 56 } as const;

type Overlay =
  | {
      kind: "pin";
      id: string;
      x: number;
      y: number;
      name: string;
      kicker: string;
      temperatureC: number | null;
      level: RenderedForecast["verdict"]["level"] | null;
    }
  | { kind: "cluster"; id: string; x: number; y: number; count: number; label: string; ids: string[] }
  | { kind: "canal"; id: string; x: number; y: number };

export function PointsMap({
  points,
  forecasts,
  selectedId,
  onSelect,
  raining,
  onLocate,
}: {
  points: Point[];
  forecasts?: Map<string, RenderedForecast>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  raining: boolean;
  onLocate?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const pointsRef = useRef(points);
  const forecastsRef = useRef(forecasts);
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [zoom, setZoom] = useState(11.8);

  useEffect(() => {
    pointsRef.current = points;
    forecastsRef.current = forecasts;
    const map = mapRef.current;
    if (!map?.isStyleLoaded()) return;
    const bounds = new maplibregl.LngLatBounds();
    for (const point of points) bounds.extend([point.longitude, point.latitude]);
    if (!bounds.isEmpty()) map.fitBounds(bounds, { padding: MAP_FIT_PADDING, maxZoom: 12.7, duration: 0 });
    map.fire("move");
  }, [points, forecasts]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: style as unknown as StyleSpecification,
      center: [-46.323, -23.958],
      zoom: 11.8,
      attributionControl: false,
    });
    mapRef.current = map;

    const fitAll = () => {
      const bounds = new maplibregl.LngLatBounds();
      for (const point of pointsRef.current) bounds.extend([point.longitude, point.latitude]);
      if (!bounds.isEmpty()) map.fitBounds(bounds, { padding: MAP_FIT_PADDING, maxZoom: 12.7, duration: 0 });
    };

    const paint = () => {
      if (!map.isStyleLoaded()) return;
      const currentPoints = pointsRef.current;
      const currentForecasts = forecastsRef.current;
      const regional = map.getZoom() < 11;
      const projected = spreadPins(
        currentPoints.map((point) => {
          const xy = map.project([point.longitude, point.latitude]);
          return { id: point.id, point, x: xy.x, y: xy.y };
        }),
        regional ? 18 : 78,
      );
      const width = map.getContainer().clientWidth;
      const height = map.getContainer().clientHeight;
      const next: Overlay[] = [];

      for (const item of projected) {
        const pinHalf = regional ? 16 : 36;
        const rightReserve = 68;
        const bottomReserve = 64;
        item.x = Math.min(width - pinHalf - rightReserve, Math.max(regional ? 16 : 44, item.x));
        item.y = Math.min(height - bottomReserve, Math.max(regional ? 20 : 56, item.y));
        const forecast = currentForecasts?.get(item.point.id);
        next.push({
          kind: "pin",
          id: item.point.id,
          x: item.x,
          y: item.y,
          name: item.point.name,
          kicker: item.point.kind === "beach" ? "praia" : "arena",
          temperatureC: forecast?.temperatureC ?? null,
          level: forecast?.verdict.level ?? null,
        });
      }

      if (map.getZoom() >= 12.7 && map.getZoom() < 13.2) {
        const width = map.getContainer().clientWidth;
        const height = map.getContainer().clientHeight;
        for (const [id, mouth] of Object.entries(CANAL_MOUTHS)) {
          const xy = map.project([mouth.longitude, mouth.latitude]);
          if (xy.x < -20 || xy.y < -20 || xy.x > width + 20 || xy.y > height + 20) continue;
          next.push({ kind: "canal", id, x: xy.x, y: xy.y });
        }
      }

      setOverlays(next);
      setZoom(map.getZoom());
    };

    map.on("load", () => {
      fitAll();
      paint();
    });
    map.on("move", paint);
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  function zoomBy(delta: number) {
    mapRef.current?.zoomTo(mapRef.current.getZoom() + delta, { duration: 250 });
  }

  function locate() {
    if (onLocate) {
      onLocate();
      return;
    }
    if (!navigator.geolocation || !mapRef.current) return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        mapRef.current?.flyTo({
          center: [position.coords.longitude, position.coords.latitude],
          zoom: 14,
        });
      },
      () => {
        /* permission denied or unavailable: stay on Santos */
      },
    );
  }

  function openCluster(ids: string[]) {
    const map = mapRef.current;
    if (!map) return;
    const bounds = new maplibregl.LngLatBounds();
    for (const id of ids) {
      const point = points.find((item) => item.id === id);
      if (point) bounds.extend([point.longitude, point.latitude]);
    }
    map.fitBounds(bounds, { padding: 80, maxZoom: 16, duration: 400 });
  }

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute inset-0">
        {overlays
          .filter((overlay) => overlay.kind === "canal")
          .map((overlay) => (
            <span
              key={overlay.id}
              className="canal-chip pointer-events-none absolute z-0"
              style={{ left: overlay.x - 17, top: overlay.y + 10 }}
            >
              {overlay.id}
            </span>
          ))}
        {overlays.map((overlay) => {
          if (overlay.kind === "canal") return null;
          if (overlay.kind === "cluster") {
            return (
              <button
                key={overlay.id}
                type="button"
                className="pointer-events-auto absolute"
                style={{ left: overlay.x - 22, top: overlay.y - 22 }}
                onClick={() => openCluster(overlay.ids)}
                aria-label={`Agrupar ${overlay.label}`}
              >
                <span className="cluster">{overlay.count}</span>
                <span className="mt-1 block rounded-full border-[1.5px] border-tinta-900 bg-branco px-2 text-center text-[13px] leading-[18px] font-bold">
                  {overlay.label}
                </span>
              </button>
            );
          }
          return (
            <button
              key={overlay.id}
              type="button"
              className="pointer-events-auto absolute z-10"
              style={{ left: overlay.x - (zoom < 11 ? 8 : 28), top: overlay.y - (zoom < 11 ? 8 : 52) }}
              onClick={() => onSelect(overlay.id)}
              aria-pressed={selectedId === overlay.id}
              aria-label={overlay.name}
            >
              {zoom < 11 ? (
                <span className={`block size-4 rounded-full border-[2.5px] border-tinta-900 bg-sol-400 ${selectedId === overlay.id ? "ring-4 ring-sol-400" : ""}`} />
              ) : (
                <>
                  <span
                    className={`flex h-12 w-14 flex-col items-center justify-center rounded-2xl border-2 border-tinta-900 bg-branco text-[15px] leading-4 font-bold ${selectedId === overlay.id ? "ring-4 ring-sol-400" : ""}`}
                    style={{ boxShadow: "var(--shadow-pin)" }}
                  >
                    <span className="flex items-center gap-0.5">
                      {overlay.level ? <BandMark level={overlay.level} size={14} /> : null}
                      {overlay.temperatureC === null ? "—" : `${overlay.temperatureC}°`}
                    </span>
                  </span>
                  <span className="mx-auto mt-0.5 block h-2 w-1 rounded-b-sm bg-tinta-900" />
                  <span className="mx-auto block size-3 rounded-full border-[2.5px] border-tinta-900 bg-sol-400" />
                </>
              )}
            </button>
          );
        })}
      </div>

      <div className="absolute top-3 right-3 z-10 flex flex-col gap-2">
        <button type="button" className="map-ctrl" aria-label="Aproximar" onClick={() => zoomBy(1)}>
          <Plus size={22} strokeWidth={2.25} />
        </button>
        <button type="button" className="map-ctrl" aria-label="Afastar" onClick={() => zoomBy(-1)}>
          <Minus size={22} strokeWidth={2.25} />
        </button>
        <button type="button" className="map-ctrl" aria-label="Onde eu estou" onClick={locate}>
          <LocateFixed size={20} strokeWidth={2.25} />
        </button>
      </div>

      {raining ? <p className="rainchip absolute top-3 left-3 z-10">chuva agora na orla</p> : null}
      {zoom < 13 ? (
        <p className="map-hint absolute bottom-3 left-3 z-10">arraste e dê zoom · toque num pin</p>
      ) : null}
      <p className="map-attr absolute right-1.5 bottom-1.5 z-20">© OpenStreetMap</p>
    </div>
  );
}
