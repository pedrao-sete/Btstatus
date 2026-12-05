"use client";

import dynamic from "next/dynamic";
import { ArrowLeft, Droplets, Wind } from "lucide-react";
import Link from "next/link";
import { HourlyStrip } from "@/components/hourly-strip";
import { WeatherBadge, badgeTone } from "@/components/weather-badge";
import { WeatherError } from "@/components/weather-error";
import { kindLabel, type Point } from "@/lib/points";
import { updatedLabel, useWeather } from "@/lib/use-weather";
import { formatMm } from "@/lib/weather";

const PointsMap = dynamic(
  () => import("@/components/points-map").then((mod) => mod.PointsMap),
  { ssr: false, loading: () => <div className="h-full animate-pulse bg-areia-200" /> },
);

export function PointDetail({ point }: { point: Point }) {
  const { state, retry } = useWeather();
  const forecast =
    state.status === "ready" ? state.data.points.find((item) => item.id === point.id) : undefined;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-areia-50">
      <div className="flex-1 px-4 pt-4 pb-8">
        <Link
          href="/points"
          className="flex size-12 items-center justify-center rounded-lg border-[1.5px] border-borda-forte bg-branco text-tinta-900"
          aria-label="Voltar para a lista"
        >
          <ArrowLeft size={24} strokeWidth={2.25} aria-hidden="true" />
        </Link>

        <header className="mt-4">
          <h1 className="text-h1">{point.name}</h1>
          <p className="text-body text-tinta-700">
            {kindLabel(point.kind)} de beach tennis · {point.neighborhood}
          </p>
        </header>

        <div className="mt-4 flex flex-col gap-3">
          {state.status === "loading" ? (
            <div aria-busy="true" className="h-36 animate-pulse rounded-lg bg-areia-200" />
          ) : null}
          {state.status === "error" || (state.status === "ready" && !forecast) ? (
            <WeatherError onRetry={retry} />
          ) : null}
          {forecast ? (
            <>
              <section className="rounded-lg border-[1.5px] border-areia-200 bg-branco p-4 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <WeatherBadge level={forecast.verdict.level} label={forecast.verdict.label} />
                  <p className="text-temp">{forecast.temperatureC}°</p>
                </div>
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-small text-tinta-700">
                  <span className="inline-flex items-center gap-1">
                    <Wind size={18} strokeWidth={2.25} aria-hidden="true" />
                    {forecast.windKmh} km/h
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Droplets size={18} strokeWidth={2.25} aria-hidden="true" />
                    {formatMm(forecast.rainMmPerHour)} mm/h · nuvem {forecast.cloudCoverPercent}%
                  </span>
                </p>
                {forecast.verdict.bestWindowLabel ? (
                  <p className="mt-2 text-small text-tinta-900">
                    Melhor janela: {forecast.verdict.bestWindowLabel}
                  </p>
                ) : null}
              </section>

              <section className={`rounded-lg px-4 py-3 ${badgeTone(forecast.verdict.level)}`}>
                <p className="text-body">{forecast.verdict.summary}</p>
              </section>

              <section>
                <h2 className="text-h2">Por hora</h2>
                <div className="mt-3">
                  <HourlyStrip hours={forecast.hourly} />
                </div>
              </section>
            </>
          ) : null}

          <section className="rounded-lg border-[1.5px] border-areia-200 bg-branco p-4 shadow-card">
            <h2 className="text-h3">Onde fica</h2>
            <p className="mt-1 text-body text-tinta-700">{point.address}</p>
            <p className="text-small text-tinta-600">
              {point.neighborhood}, {point.city}-{point.state}
            </p>
            <div className="mt-3 h-[220px] overflow-hidden rounded-md">
              <PointsMap points={[point]} scrollWheel={false} />
            </div>
          </section>

          {point.kind === "arena" ? (
            <p className="text-small text-tinta-600">
              Sem cobertura. Chuva e nuvem entram no veredito.
            </p>
          ) : null}

          <a
            href={`https://www.openstreetmap.org/directions?to=${point.latitude}%2C${point.longitude}#map=17/${point.latitude}/${point.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center rounded-[14px] border-2 border-mar-700 text-body-strong text-mar-700"
          >
            Como chegar
          </a>

          {state.status === "ready" ? (
            <p className="text-caption text-tinta-600">
              Atualizado às {updatedLabel(state.data.fetchedAt)}.{" "}
              <a className="text-mar-700 underline" href="https://open-meteo.com/">
                Clima por Open-Meteo
              </a>
              , CC BY 4.0.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
