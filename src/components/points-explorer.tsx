"use client";

import dynamic from "next/dynamic";
import { ChevronRight, List, Map as MapIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { WeatherBadge } from "@/components/weather-badge";
import { WeatherError } from "@/components/weather-error";
import { cardTone } from "@/components/weather-badge";
import { VerdictIcon } from "@/components/sky-icon";
import { kindLabel, POINTS, type PointKind } from "@/lib/points";
import { useWeather } from "@/lib/use-weather";
import { formatMm, type RenderedForecast } from "@/lib/weather";

const PointsMap = dynamic(
  () => import("@/components/points-map").then((mod) => mod.PointsMap),
  {
    ssr: false,
    loading: () => <div className="h-full animate-pulse bg-areia-200" />,
  },
);

type Filter = "todos" | PointKind;
type View = "lista" | "mapa";

export function PointsExplorer() {
  const [view, setView] = useState<View>("lista");
  const [filter, setFilter] = useState<Filter>("todos");
  const { state, retry } = useWeather();

  const points = useMemo(
    () => POINTS.filter((point) => (filter === "todos" ? true : point.kind === filter)),
    [filter],
  );
  const forecasts =
    state.status === "ready" ? new Map(state.data.points.map((point) => [point.id, point])) : undefined;
  const day = state.status === "ready" ? state.data.day : null;

  function chooseView(next: View) {
    setView(next);
    const url = next === "mapa" ? "/points?vista=mapa" : "/points";
    window.history.replaceState(null, "", url);
  }

  return (
    <AppShell scroll={view === "lista"}>
      <div className={view === "mapa" ? "flex min-h-0 flex-1 flex-col" : "px-4 pt-5 pb-6"}>
        <div className={view === "mapa" ? "px-4 pt-5 pb-3" : ""}>
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-h1">Points</h1>
            <div className="flex rounded-full bg-areia-100 p-1" role="group" aria-label="Visualização">
              <ToggleButton active={view === "lista"} onClick={() => chooseView("lista")} label="Lista" icon={<List size={18} strokeWidth={2.25} aria-hidden="true" />} />
              <ToggleButton active={view === "mapa"} onClick={() => chooseView("mapa")} label="Mapa" icon={<MapIcon size={18} strokeWidth={2.25} aria-hidden="true" />} />
            </div>
          </div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtro">
            <FilterChip active={filter === "todos"} onClick={() => setFilter("todos")} label="Todos" />
            <FilterChip active={filter === "beach"} onClick={() => setFilter("beach")} label="Praia" />
            <FilterChip active={filter === "arena"} onClick={() => setFilter("arena")} label="Arena" />
          </div>
        </div>

        {view === "mapa" ? (
          <div className="flex min-h-0 flex-1 flex-col">
            {state.status === "error" ? (
              <div className="px-4 pb-3">
                <WeatherError onRetry={retry} />
              </div>
            ) : null}
            <div className="min-h-0 flex-1">
              <PointsMap points={points} forecasts={forecasts} />
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {state.status === "error" ? <WeatherError onRetry={retry} /> : null}
            {day && (day.verdict.level === "arriscado" || day.verdict.level === "nao_recomendado") ? (
              <DayBanner day={day} />
            ) : null}
            {state.status === "loading" ? (
              <div aria-busy="true" className="flex flex-col gap-3">
                <div className="h-28 animate-pulse rounded-lg bg-areia-200" />
                <div className="h-28 animate-pulse rounded-lg bg-areia-200" />
                <p className="text-small text-tinta-600">Consultando o clima…</p>
              </div>
            ) : null}
            {points.length === 0 ? (
              <p className="py-6 text-body text-tinta-700">Nenhum point nesse filtro.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {points.map((point) => {
                  const forecast = forecasts?.get(point.id);
                  return (
                    <li key={point.id}>
                      <Link
                        href={`/points/${point.id}`}
                        className="flex items-center gap-3 rounded-lg border-[1.5px] border-areia-200 bg-branco p-4 shadow-card"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className="text-point-name">{point.name}</p>
                            {forecast ? (
                              <WeatherBadge level={forecast.verdict.level} label={forecast.verdict.label} />
                            ) : null}
                          </div>
                          <p className="text-small text-tinta-600">
                            {kindLabel(point.kind)} · {point.neighborhood}
                          </p>
                          <p className="mt-2 text-body text-tinta-900">
                            {forecast ? (
                              <>
                                <span className="text-num-l">{forecast.temperatureC}°</span>
                                <span className="ml-2 text-small text-tinta-600">
                                  vento {forecast.windKmh} km/h · chuva {formatMm(forecast.rainMmPerHour)} mm/h
                                </span>
                              </>
                            ) : (
                              <span className="text-small text-tinta-600">Clima carregando…</span>
                            )}
                          </p>
                        </div>
                        <ChevronRight className="shrink-0 text-tinta-400" size={24} strokeWidth={2.25} aria-hidden="true" />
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

function DayBanner({ day }: { day: RenderedForecast }) {
  return (
    <div className={`rounded-lg px-4 py-3 ${cardTone(day.verdict.level)}`}>
      <p className="flex items-center gap-2 text-body-strong">
        <VerdictIcon level={day.verdict.level} size={18} />
        {day.verdict.label}
      </p>
      <p className="mt-1 text-small text-white/90">{day.verdict.summary}</p>
    </div>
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
      className={`flex h-12 items-center gap-1.5 rounded-full px-3 text-small ${active ? "bg-mar-700 text-white" : "text-tinta-700"}`}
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
      className={`h-12 shrink-0 rounded-full px-4 text-small ${active ? "bg-tinta-900 text-white" : "border-[1.5px] border-borda-forte bg-branco text-tinta-900"}`}
    >
      {label}
    </button>
  );
}
