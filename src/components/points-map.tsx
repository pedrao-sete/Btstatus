"use client";

import { LocateFixed, Minus, Plus } from "lucide-react";
import * as maplibregl from "maplibre-gl";
import { setWorkerUrl, type StyleSpecification } from "maplibre-gl";

if (typeof window !== "undefined") {
  setWorkerUrl("/maplibre-gl-worker.mjs");
}
import { useEffect, useRef, useState } from "react";
import { BandMark } from "@/components/band-ui";
import { bandClass } from "@/lib/band";
import { CANAL_MOUTHS, type Point } from "@/lib/points";
import style from "@/styles/map-style.json";
import type { RenderedForecast } from "@/lib/weather";
import "maplibre-gl/dist/maplibre-gl.css";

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

const CLUSTER_PX = 56;

export function PointsMap({
  points,
  forecasts,
  selectedId,
  onSelect,
  raining,
}: {
  points: Point[];
  forecasts?: Map<string, RenderedForecast>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  raining: boolean;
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
    if (mapRef.current?.isStyleLoaded()) mapRef.current.fire("move");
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

    const paint = () => {
      if (!map.isStyleLoaded()) return;
      const currentPoints = pointsRef.current;
      const currentForecasts = forecastsRef.current;
      const projected = currentPoints.map((point) => {
        const xy = map.project([point.longitude, point.latitude]);
        return { point, x: xy.x, y: xy.y };
      });
      const next: Overlay[] = [];
      const used = new Set<string>();

      for (const item of projected) {
        if (used.has(item.point.id)) continue;
        const group = [item];
        used.add(item.point.id);
        for (const other of projected) {
          if (used.has(other.point.id)) continue;
          if (Math.hypot(item.x - other.x, item.y - other.y) < CLUSTER_PX) {
            group.push(other);
            used.add(other.point.id);
          }
        }
        if (group.length > 1) {
          const x = group.reduce((sum, entry) => sum + entry.x, 0) / group.length;
          const y = group.reduce((sum, entry) => sum + entry.y, 0) / group.length;
          const arenas = group.filter((entry) => entry.point.kind === "arena").length;
          next.push({
            kind: "cluster",
            id: group.map((entry) => entry.point.id).join("+"),
            x,
            y,
            count: group.length,
            label: arenas === group.length ? `${group.length} arenas` : `${group.length} points`,
            ids: group.map((entry) => entry.point.id),
          });
        } else {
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
      }

      if (map.getZoom() < 13.2) {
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

    map.on("load", paint);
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
        {overlays.map((overlay) => {
          if (overlay.kind === "canal") {
            return (
              <span
                key={overlay.id}
                className="canal-chip pointer-events-none absolute"
                style={{ left: overlay.x - 17, top: overlay.y - 28 }}
              >
                {overlay.id}
              </span>
            );
          }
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
          const tone = overlay.level ? bandClass(overlay.level) : "bom";
          return (
            <button
              key={overlay.id}
              type="button"
              className="pointer-events-auto absolute"
              style={{ left: overlay.x - 24, top: overlay.y - 78 }}
              onClick={() => onSelect(overlay.id)}
              aria-pressed={selectedId === overlay.id}
              aria-label={overlay.name}
            >
              <span className={`pin-card ${selectedId === overlay.id ? "sel" : ""}`}>
                <span className={`pc ${tone}`}>
                  {overlay.level ? <BandMark level={overlay.level} size={16} /> : null}
                </span>
                <span>
                  <b className="block text-[15px] leading-[18px] font-bold">
                    {overlay.temperatureC === null ? "—" : `${overlay.temperatureC}°`}
                  </b>
                  <i className="block text-[13px] leading-4 font-semibold text-tinta-700 not-italic">
                    {overlay.kicker}
                  </i>
                </span>
              </span>
              <span className="mx-auto mt-0.5 block h-[22px] w-1 rounded-b-sm bg-tinta-900" />
              <span className="mx-auto block size-3.5 rounded-full border-[2.5px] border-tinta-900 bg-sol-400" />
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
