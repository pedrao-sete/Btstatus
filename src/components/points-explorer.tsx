"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ChevronRight, List, Map as MapIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { BandBadge } from "@/components/band-ui";
import { DayWeather } from "@/components/day-screen";
import { WeatherError } from "@/components/weather-error";
import { courtsLabel, kindLabel, placeLabel, pointCities, POINTS, type Point, type PointKind } from "@/lib/points";
import { useWeather } from "@/lib/use-weather";
import { formatMm, type RenderedForecast } from "@/lib/weather";

const PointsMap = dynamic(() => import("@/components/points-map").then((mod) => mod.PointsMap), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-areia-200" />,
});

type Filter = "todos" | PointKind;
type View = "lista" | "mapa";

export function PointsExplorer() {
  const [view, setView] = useState<View>("lista");
  const [filter, setFilter] = useState<Filter>("todos");
  const [city, setCity] = useState<Point["city"] | "todas">("todas");
  const cities = useMemo(() => pointCities(), []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { state, retry } = useWeather();

  const points = useMemo(
    () =>
      POINTS.filter((point) => (filter === "todos" ? true : point.kind === filter)).filter((point) =>
        city === "todas" ? true : point.city === city,
      ),
    [filter, city],
  );
  const forecasts =
    state.status === "ready" ? new Map(state.data.points.map((point) => [point.id, point])) : undefined;
  const selected = points.find((point) => point.id === selectedId) ?? null;
  const selectedForecast = selected && forecasts ? forecasts.get(selected.id) : undefined;
  const raining =
    state.status === "ready" &&
    state.data.points.some((point) => point.rainMmPerHour > 0.2);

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
          <div className="mt-2 flex h-12 w-full rounded-[14px] border-[1.5px] border-borda-forte bg-areia-100 p-[3px]" role="group" aria-label="Visualização">
            <ToggleButton active={view === "lista"} onClick={() => { setView("lista"); setSelectedId(null); }} label="Lista" icon={<List size={18} strokeWidth={2.25} aria-hidden="true" />} />
            <ToggleButton active={view === "mapa"} onClick={() => setView("mapa")} label="Mapa" icon={<MapIcon size={18} strokeWidth={2.25} aria-hidden="true" />} />
          </div>
          <div className="mt-3.5 flex gap-2 overflow-x-auto" role="group" aria-label="Filtro">
            <FilterChip active={filter === "todos"} onClick={() => setFilter("todos")} label="Todos" />
            <FilterChip active={filter === "beach"} onClick={() => setFilter("beach")} label="Praia" />
            <FilterChip active={filter === "arena"} onClick={() => setFilter("arena")} label="Arena" />
          </div>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Cidade">
            <FilterChip
              active={city === "todas"}
              onClick={() => {
                setCity("todas");
                setSelectedId(null);
              }}
              label="Todas"
            />
            {cities.map((item) => (
              <FilterChip
                key={item}
                active={city === item}
                onClick={() => {
                  setCity(item);
                  setSelectedId(null);
                }}
                label={item}
              />
            ))}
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
            />
            {state.status === "error" ? (
              <div className="absolute inset-x-3 top-3 z-30">
                <WeatherError onRetry={retry} />
              </div>
            ) : null}
            {selected ? (
              <div className="absolute inset-x-0 bottom-0 z-30">
                <PointSheet
                  point={selected}
                  forecast={selectedForecast}
                  onClose={() => setSelectedId(null)}
                />
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            <DayWeather />
            {state.status === "error" ? <WeatherError onRetry={retry} /> : null}
            {state.status === "loading" ? (
              <div aria-busy="true" className="flex flex-col gap-3">
                <div className="h-36 animate-pulse rounded-lg bg-areia-200" />
                <div className="h-36 animate-pulse rounded-lg bg-areia-200" />
              </div>
            ) : null}
            {points.length === 0 ? (
              <p className="py-6 text-body text-tinta-700">Nenhum point nesse filtro.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {points.map((point) => {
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
                          {point.courts ? (
                            <p className="text-caption text-tinta-700">{courtsLabel(point.courts)}</p>
                          ) : null}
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
          </div>
        )}
      </div>
    </AppShell>
  );
}

function PointSheet({
  point,
  forecast,
  onClose,
}: {
  point: Point;
  forecast: RenderedForecast | undefined;
  onClose: () => void;
}) {
  return (
    <section className="sheet" aria-label={point.name}>
      <button type="button" className="grab block" aria-label="Fechar" onClick={onClose} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-h2">{point.name}</h2>
          <p className="text-caption text-tinta-600">{placeLabel(point)}</p>
          <p className="text-caption text-tinta-600">{point.address}</p>
          {point.courts ? <p className="text-caption text-tinta-700">{courtsLabel(point.courts)}</p> : null}
        </div>
        <p className="text-[32px] leading-9 font-bold tracking-[-0.02em]">
          {forecast ? `${forecast.temperatureC}°` : "—"}
        </p>
      </div>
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
      className={`flex h-full flex-1 items-center justify-center gap-1.5 rounded-[11px] px-3 text-small ${active ? "bg-mar-700 text-white" : "text-tinta-600"}`}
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
      className={`flex h-12 shrink-0 items-center rounded-full px-4 text-small ${active ? "border-[1.5px] border-tinta-900 bg-tinta-900 text-white" : "border-[1.5px] border-borda-forte bg-branco text-tinta-900"}`}
    >
      {label}
    </button>
  );
}
