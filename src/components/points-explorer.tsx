"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ChevronRight, List, LocateFixed, Map as MapIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { BandBadge } from "@/components/band-ui";
import { CrowdPill, useCrowdReports } from "@/components/crowd-weather";
import { OpeningStatus } from "@/components/opening-status";
import { DayWeather } from "@/components/day-screen";
import { WeatherError } from "@/components/weather-error";
import { courtsLabel, kindLabel, placeLabel, pointCities, POINTS, type Point, type PointKind } from "@/lib/points";
import {
  DEFAULT_RADIUS_KM,
  RADIUS_STEPS_KM,
  SANTOS_ORLA,
  applyCityFilter,
  applyKindFilter,
  expandCtaLabel,
  filterRankedByRadius,
  formatPointDistance,
  nextRadiusWithPoints,
  originCaption,
  rankPoints,
  showingLabel,
  sortByPlayWeather,
  type RadiusKm,
} from "@/lib/points-radius";
import { useClientNow } from "@/components/use-client-now";
import { useWeather } from "@/lib/use-weather";
import { summarizeReports } from "@/lib/weather-reports";
import { formatMm, type RenderedForecast } from "@/lib/weather";

const PointsMap = dynamic(() => import("@/components/points-map").then((mod) => mod.PointsMap), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-areia-200" />,
});

type Filter = "todos" | PointKind;
type View = "lista" | "mapa";
type GpsState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "denied" }
  | { status: "ready"; latitude: number; longitude: number };

export function PointsExplorer() {
  const [view, setView] = useState<View>("lista");
  const [filter, setFilter] = useState<Filter>("todos");
  const [city, setCity] = useState<Point["city"] | "todas">("todas");
  const [radius, setRadius] = useState<RadiusKm>(DEFAULT_RADIUS_KM);
  const [gps, setGps] = useState<GpsState>({ status: "idle" });
  const cities = useMemo(() => pointCities(), []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { state, retry } = useWeather();
  const crowd = useCrowdReports();
  const crowdNow = useClientNow();

  const requestGps = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGps({ status: "denied" });
      return;
    }
    setGps({ status: "loading" });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGps({
          status: "ready",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => {
        setGps({ status: "denied" });
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }, []);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.permissions?.query) return;
    let cancelled = false;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((permission) => {
        if (cancelled || permission.state !== "granted") return;
        requestGps();
      })
      .catch(() => {
        /* Permissions API unavailable: wait for an explicit tap. */
      });
    return () => {
      cancelled = true;
    };
  }, [requestGps]);

  const usingGps = gps.status === "ready";
  const origin = useMemo(
    () => (gps.status === "ready" ? { latitude: gps.latitude, longitude: gps.longitude } : SANTOS_ORLA),
    [gps],
  );
  const scoped = useMemo(
    () => applyCityFilter(applyKindFilter(POINTS, filter), city),
    [filter, city],
  );
  const ranked = useMemo(() => rankPoints(scoped, origin), [scoped, origin]);
  const visible = useMemo(() => filterRankedByRadius(ranked, radius), [ranked, radius]);
  const listed = useMemo(
    () =>
      sortByPlayWeather(visible, (id) =>
        state.status === "ready" ? state.data.points.find((point) => point.id === id)?.verdict.level : null,
      ),
    [visible, state],
  );
  const points = visible.map((item) => item.point);
  const hiddenCount = ranked.length - visible.length;
  const nextStep = nextRadiusWithPoints(ranked, radius);
  const forecasts =
    state.status === "ready" ? new Map(state.data.points.map((point) => [point.id, point])) : undefined;
  const selected = points.find((point) => point.id === selectedId) ?? null;
  const selectedRanked = visible.find((item) => item.point.id === selectedId) ?? null;
  const selectedForecast = selected && forecasts ? forecasts.get(selected.id) : undefined;
  const raining =
    state.status === "ready" &&
    state.data.points.some((point) => point.rainMmPerHour > 0.2);

  function chooseCity(next: Point["city"] | "todas") {
    setCity(next);
    if (next !== "todas") setRadius("todos");
    setSelectedId(null);
  }

  function chooseRadius(next: RadiusKm) {
    setRadius(next);
    setCity("todas");
    setSelectedId(null);
  }

  const locationLine =
    gps.status === "loading"
      ? "buscando seu GPS…"
      : gps.status === "denied"
        ? "GPS indisponível · perto de Santos"
        : originCaption(usingGps);

  return (
    <AppShell scroll={view === "lista"}>
      <div className={view === "mapa" ? "flex min-h-0 flex-1 flex-col" : "px-4 pt-4 pb-6"}>
        <div className={view === "mapa" ? "border-b-2 border-tinta-900 px-4 pt-4 pb-3" : ""}>
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-h1">Points</h1>
            <Link href="/amigos" className="chip shrink-0">
              Amigos
            </Link>
          </div>
          <div className="mt-2 flex h-[54px] w-full rounded-[14px] border-[1.5px] border-borda-forte bg-areia-100 p-[3px]" role="group" aria-label="Visualização">
            <ToggleButton active={view === "lista"} onClick={() => { setView("lista"); setSelectedId(null); }} label="Lista" icon={<List size={18} strokeWidth={2.25} aria-hidden="true" />} />
            <ToggleButton active={view === "mapa"} onClick={() => setView("mapa")} label="Mapa" icon={<MapIcon size={18} strokeWidth={2.25} aria-hidden="true" />} />
          </div>
          <div className="chiprow mt-3.5" role="group" aria-label="Filtro">
            <FilterChip active={filter === "todos"} onClick={() => setFilter("todos")} label="Todos" />
            <FilterChip active={filter === "beach"} onClick={() => setFilter("beach")} label="Praia" />
            <FilterChip active={filter === "arena"} onClick={() => setFilter("arena")} label="Arena" />
          </div>
          <div className="chiprow mt-2 pb-1" role="group" aria-label="Cidade">
            <FilterChip active={city === "todas"} onClick={() => chooseCity("todas")} label="Todas" />
            {cities.map((item) => (
              <FilterChip key={item} active={city === item} onClick={() => chooseCity(item)} label={item} />
            ))}
          </div>
          <div className="chiprow mt-2 pb-1" role="group" aria-label="Distância">
            {RADIUS_STEPS_KM.map((km) => (
              <FilterChip key={km} active={radius === km} onClick={() => chooseRadius(km)} label={`${km} km`} />
            ))}
            <FilterChip active={radius === "todos"} onClick={() => chooseRadius("todos")} label="Todos" />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="min-w-0 text-caption text-tinta-600">
              {showingLabel(visible.length, POINTS.length)}
              <span className="text-tinta-400"> · </span>
              {usingGps ? (
                locationLine
              ) : gps.status === "loading" ? (
                locationLine
              ) : (
                <>
                  {gps.status === "denied" ? "GPS indisponível · perto de Santos · " : "perto de Santos · "}
                  <button type="button" className="inline-flex min-h-12 items-center font-semibold text-mar-700 underline-offset-2 hover:underline" onClick={() => requestGps()}>
                    usar meu GPS
                  </button>
                </>
              )}
            </p>
            {usingGps ? (
              <button
                type="button"
                onClick={() => requestGps()}
                className="inline-flex shrink-0 items-center gap-1 text-caption font-semibold text-mar-700"
              >
                <LocateFixed size={14} strokeWidth={2.25} aria-hidden="true" />
                GPS
              </button>
            ) : null}
          </div>
        </div>

        {view === "mapa" ? (
          <div className="relative min-h-0 flex-1">
            <PointsMap
              points={points}
              forecasts={forecasts}
              selectedId={selectedId}
              onSelect={setSelectedId}
              raining={raining}
              onLocate={() => requestGps()}
            />
            {state.status === "error" ? (
              <div className="absolute inset-x-3 top-3 z-30">
                <WeatherError onRetry={retry} />
              </div>
            ) : null}
            {visible.length === 0 ? (
              <div className="absolute inset-x-3 bottom-16 right-[4.75rem] z-20">
                <EmptyRadius next={nextStep} onExpand={() => chooseRadius(nextStep)} />
              </div>
            ) : null}
            {selected ? (
              <div className="absolute inset-x-0 bottom-0 z-30">
                <PointSheet
                  point={selected}
                  forecast={selectedForecast}
                  crowd={crowdNow ? summarizeReports(crowd.reports, selected.id, crowdNow) : null}
                  distance={usingGps && selectedRanked ? formatPointDistance(selectedRanked.meters) : null}
                  onClose={() => setSelectedId(null)}
                />
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {visible.length === 0 ? (
              <EmptyRadius next={nextStep} onExpand={() => chooseRadius(nextStep)} />
            ) : null}
            <DayWeather />
            {state.status === "error" ? <WeatherError onRetry={retry} /> : null}
            {state.status === "loading" ? (
              <div aria-busy="true" className="flex flex-col gap-3">
                <div className="h-36 animate-pulse rounded-lg bg-areia-200" />
                <div className="h-36 animate-pulse rounded-lg bg-areia-200" />
              </div>
            ) : null}
            {visible.length === 0 ? null : (
              <ul className="flex flex-col gap-3">
                {listed.map(({ point, meters }) => {
                  const forecast = forecasts?.get(point.id);
                  const mini = point.kind === "beach" ? "/ilustracoes/mini-point-praia.svg" : "/ilustracoes/mini-point-arena.svg";
                  return (
                    <li key={point.id}>
                      <Link href={`/points/${point.id}`} className="card flex items-start gap-3 p-3.5">
                        <Image className="mini72" src={mini} alt="" width={72} height={72} unoptimized />
                        <div className="min-w-0 flex-1">
                          <p className="text-point-name">{point.name}</p>
                          <p className="text-caption text-tinta-600">
                            {kindLabel(point.kind)} · {placeLabel(point)}
                          </p>
                          <OpeningStatus pointId={point.id} />
                          {usingGps ? (
                            <p className="text-caption font-semibold text-tinta-700">{formatPointDistance(meters)}</p>
                          ) : null}
                          {point.courts ? (
                            <p className="text-caption text-tinta-700">{courtsLabel(point.courts)}</p>
                          ) : null}
                          <CrowdPill summary={crowdNow ? summarizeReports(crowd.reports, point.id, crowdNow) : null} />
                          {forecast ? (
                            <>
                              <div className="mt-2">
                                <BandBadge level={forecast.verdict.level} />
                              </div>
                              <p className="mt-2 text-num-l text-tinta-900">{forecast.temperatureC}°</p>
                              <p className="text-small text-tinta-600">vento {forecast.windKmh} km/h</p>
                              <p className="text-small text-tinta-600">chuva {formatMm(forecast.rainMmPerHour)} mm/h</p>
                            </>
                          ) : (
                            <p className="mt-2 text-small text-tinta-600">Clima carregando…</p>
                          )}
                        </div>
                        <ChevronRight className="mt-1 shrink-0 text-tinta-400" size={24} strokeWidth={2.25} aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {hiddenCount > 0 && visible.length > 0 ? (
              <button
                type="button"
                onClick={() => chooseRadius(nextStep)}
                className="flex min-h-12 items-center justify-center rounded-2xl border-[1.5px] border-borda-forte bg-branco px-4 py-2 text-center text-small font-semibold text-tinta-900"
              >
                {expandCtaLabel(nextStep, false)}
              </button>
            ) : null}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function EmptyRadius({ next, onExpand }: { next: RadiusKm; onExpand: () => void }) {
  return (
    <div className="rounded-2xl border-[1.5px] border-borda-forte bg-branco px-4 py-5">
      <p className="text-body text-tinta-900">Nenhum point neste raio.</p>
      <p className="mt-1 text-small text-tinta-600">Aumente a distância para ver points mais longe.</p>
      <button
        type="button"
        onClick={onExpand}
        className="mt-3 flex h-12 w-full items-center justify-center rounded-2xl bg-mar-700 px-4 text-cta text-white shadow-cta"
      >
        {expandCtaLabel(next, true)}
      </button>
    </div>
  );
}

function PointSheet({
  point,
  forecast,
  crowd,
  distance,
  onClose,
}: {
  point: Point;
  forecast: RenderedForecast | undefined;
  crowd: ReturnType<typeof summarizeReports>;
  distance: string | null;
  onClose: () => void;
}) {
  return (
    <section className="sheet" aria-label={point.name}>
      <button type="button" className="grab block" aria-label="Fechar" onClick={onClose} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-h2">{point.name}</h2>
          <p className="text-caption text-tinta-600">
            {placeLabel(point)}
            {distance ? ` · ${distance}` : ""}
          </p>
          <p className="text-caption text-tinta-600">{point.address}</p>
          <OpeningStatus pointId={point.id} />
          {point.courts ? <p className="text-caption text-tinta-700">{courtsLabel(point.courts)}</p> : null}
        </div>
        <p className="text-[32px] leading-9 font-bold tracking-[-0.02em]">
          {forecast ? `${forecast.temperatureC}°` : "—"}
        </p>
      </div>
      <CrowdPill summary={crowd} />
      {forecast ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <BandBadge level={forecast.verdict.level} />
          <p className="text-small text-tinta-700">
            vento {forecast.windKmh} km/h · chuva {formatMm(forecast.rainMmPerHour)} mm/h
          </p>
        </div>
      ) : (
        <p className="mt-2 text-small text-tinta-600">Clima indisponível.</p>
      )}
      <Link
        href={`/points/${point.id}`}
        className="mt-3 flex h-14 items-center justify-center rounded-2xl bg-mar-700 text-cta text-white shadow-cta"
      >
        Ver point
      </Link>
    </section>
  );
}

function ToggleButton({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex h-12 flex-1 items-center justify-center gap-1.5 rounded-[11px] px-3 text-small ${active ? "bg-mar-700 text-white" : "text-tinta-600"}`}
    >
      {icon}
      {label}
    </button>
  );
}

function FilterChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex h-12 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-small ${active ? "border-[1.5px] border-tinta-900 bg-tinta-900 text-white" : "border-[1.5px] border-borda-forte bg-branco text-tinta-900"}`}
    >
      {label}
    </button>
  );
}
