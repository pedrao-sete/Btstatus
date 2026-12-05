"use client";

import { useCallback, useEffect, useState } from "react";
import type { ForecastPayload } from "@/lib/weather";

export type WeatherState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: ForecastPayload };

export function useWeather(): { state: WeatherState; retry: () => void } {
  const [state, setState] = useState<WeatherState>({ status: "loading" });

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const response = await fetch("/api/weather", { cache: "no-store" });
      if (!response.ok) throw new Error("weather");
      const data = (await response.json()) as ForecastPayload;
      if (!data.day || !Array.isArray(data.points) || data.points.length === 0) {
        throw new Error("shape");
      }
      setState({ status: "ready", data });
    } catch {
      setState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        const response = await fetch("/api/weather", { cache: "no-store" });
        if (!response.ok) throw new Error("weather");
        const data = (await response.json()) as ForecastPayload;
        if (cancelled) return;
        if (!data.day || !Array.isArray(data.points) || data.points.length === 0) {
          throw new Error("shape");
        }
        setState({ status: "ready", data });
      } catch {
        if (!cancelled) setState({ status: "error" });
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  return { state, retry: () => void load() };
}

export function updatedLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}
