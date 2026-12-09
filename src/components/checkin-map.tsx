"use client";

import { MapPin } from "lucide-react";
import { setWorkerUrl, type StyleSpecification } from "maplibre-gl";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
import { formatDistance } from "@/lib/geo";
import { playConfig } from "@/lib/play-config";
import type { Point } from "@/lib/points";
import style from "@/styles/map-style.json";
import "maplibre-gl/dist/maplibre-gl.css";

if (typeof window !== "undefined") setWorkerUrl("/maplibre-gl-worker.mjs");

function circle(center: Point, radiusMeters: number) {
  const steps = 64;
  const coords: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    const latitude = center.latitude + (radiusMeters / 111_320) * Math.cos(angle);
    const longitude =
      center.longitude +
      (radiusMeters / (111_320 * Math.cos((center.latitude * Math.PI) / 180))) * Math.sin(angle);
    coords.push([longitude, latitude]);
  }
  return {
    type: "Feature" as const,
    geometry: { type: "Polygon" as const, coordinates: [coords] },
    properties: {},
  };
}

export function CheckInMap({
  point,
  user,
  meters,
  inside,
  short = false,
}: {
  point: Point;
  user: { latitude: number; longitude: number };
  meters: number;
  inside: boolean;
  short?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    const map = new maplibregl.Map({
      container,
      style: style as unknown as StyleSpecification,
      center: [point.longitude, point.latitude],
      zoom: inside ? 16 : 13,
      interactive: false,
      attributionControl: false,
      dragPan: false,
      scrollZoom: false,
      doubleClickZoom: false,
      touchZoomRotate: false,
    });
    const dot = document.createElement("div");
    dot.style.width = "22px";
    dot.style.height = "22px";
    dot.style.borderRadius = "50%";
    dot.style.background = "#1B6CA8";
    dot.style.border = "3px solid #fff";
    dot.style.boxShadow = "0 0 0 6px rgba(27,108,168,.25)";
    new maplibregl.Marker({ element: dot }).setLngLat([user.longitude, user.latitude]).addTo(map);
    const pin = document.createElement("div");
    pin.style.width = "44px";
    pin.style.height = "44px";
    pin.style.borderRadius = "50%";
    pin.style.background = "#102033";
    pin.style.border = "3px solid #fff";
    new maplibregl.Marker({ element: pin }).setLngLat([point.longitude, point.latitude]).addTo(map);
    map.on("load", () => {
      map.addSource("radius", { type: "geojson", data: circle(point, playConfig.checkInRadiusMeters) });
      map.addLayer({
        id: "radius-fill",
        type: "fill",
        source: "radius",
        paint: { "fill-color": "#ffffff", "fill-opacity": 0.38 },
      });
      map.addLayer({
        id: "radius-line",
        type: "line",
        source: "radius",
        paint: { "line-color": "#0A4A8F", "line-width": 3, "line-dasharray": [1.2, 1.2] },
      });
      if (!inside) {
        const bounds = new maplibregl.LngLatBounds(
          [point.longitude, point.latitude],
          [user.longitude, user.latitude],
        );
        map.fitBounds(bounds, { padding: 48, animate: false });
      }
      map.resize();
    });
    return () => map.remove();
  }, [inside, point, user.latitude, user.longitude]);

  return (
    <div className="mini-map" style={{ ["--mh" as string]: short ? "250px" : "300px", height: short ? 250 : 300 }}>
      <div ref={ref} className="h-full w-full" />
      <span className="mlab" style={{ left: 12, top: 12 }}>
        raio de {playConfig.checkInRadiusMeters} m
      </span>
      <span className="mlab" style={{ left: 12, bottom: 36 }}>
        <MapPin size={14} aria-hidden="true" />
        {point.name}
      </span>
      <span className={`mlab ${inside ? "dark" : ""}`} style={{ right: 12, top: 48, background: inside ? undefined : "var(--color-nao-100)" }}>
        você · {formatDistance(meters)}
      </span>
      <span className="attr2">© OpenStreetMap</span>
    </div>
  );
}
