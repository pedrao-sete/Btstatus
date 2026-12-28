"use client";

import { ArrowLeft, Cloud, Droplets, Wind } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BandBadge } from "@/components/band-ui";
import { CrowdWeather, useCrowdReports } from "@/components/crowd-weather";
import { OpeningStatus, OpeningWeek } from "@/components/opening-status";
import { HourlyStrip } from "@/components/hourly-strip";
import { WeatherError } from "@/components/weather-error";
import { sceneSrc } from "@/lib/band";
import { courtsLabel, kindLabel, type Point } from "@/lib/points";
import { updatedLabel, useWeather } from "@/lib/use-weather";
import { formatMm } from "@/lib/weather";

export function PointDetail({ point }: { point: Point }) {
  const { state, retry } = useWeather();
  const crowd = useCrowdReports();
  const forecast =
    state.status === "ready" ? state.data.points.find((item) => item.id === point.id) : undefined;
  const place = point.kind === "arena" ? "arena" : "praia";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-areia-50">
      <div className="flex-1 px-4 pt-4 pb-8">
        <div className="dhero">
          <Image
            src={
              forecast
                ? sceneSrc(place, forecast.rainMmPerHour, forecast.cloudCoverPercent)
                : sceneSrc(place, 0, 0)
            }
            alt=""
            fill
            unoptimized
            className="object-cover"
          />
          <Link href="/points" className="ibtn l" aria-label="Voltar para a lista">
            <ArrowLeft size={24} strokeWidth={2.25} aria-hidden="true" />
          </Link>
        </div>

        <header className="mt-4">
          <h1 className="text-title-lg">{point.name}</h1>
          <p className="text-small text-tinta-600">
            {kindLabel(point.kind)} de beach tennis · {point.neighborhood}
          </p>
          <OpeningStatus pointId={point.id} />
          {point.courts ? <p className="text-caption text-tinta-700">{courtsLabel(point.courts)}</p> : null}
        </header>

        <div className="mt-4 flex flex-col gap-3">
          {state.status === "loading" ? (
            <div aria-busy="true" className="h-36 animate-pulse rounded-[18px] bg-areia-200" />
          ) : null}
          {state.status === "error" || (state.status === "ready" && !forecast) ? (
            <WeatherError onRetry={retry} />
          ) : null}
          {forecast ? (
            <>
              <section className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <BandBadge level={forecast.verdict.level} />
                  </div>
                  <p className="text-temp">{forecast.temperatureC}°</p>
                </div>
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-small text-tinta-700">
                  <span className="inline-flex items-center gap-1">
                    <Wind size={18} strokeWidth={2.25} aria-hidden="true" />
                    {forecast.windKmh} km/h
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Droplets size={18} strokeWidth={2.25} aria-hidden="true" />
                    {formatMm(forecast.rainMmPerHour)} mm/h
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Cloud size={18} strokeWidth={2.25} aria-hidden="true" />
                    {forecast.cloudCoverPercent}%
                  </span>
                </p>
                {forecast.verdict.bestWindowLabel ? (
                  <p className="mt-2 text-small text-tinta-900">
                    Melhor janela: {forecast.verdict.bestWindowLabel}
                  </p>
                ) : null}
              </section>

              {forecast.verdict.summary.startsWith("Chuva") ? (
                <div className="warn">
                  <Droplets size={22} strokeWidth={2.25} aria-hidden="true" />
                  <p>{forecast.verdict.summary}</p>
                </div>
              ) : (
                <p className="text-body text-tinta-900">{forecast.verdict.summary}</p>
              )}

              <CrowdWeather pointId={point.id} reports={crowd.reports} onReports={crowd.setReports} />

              <section>
                <h2 className="text-h2">Por hora</h2>
                <div className="mt-3">
                  <HourlyStrip hours={forecast.hourly} />
                </div>
              </section>
            </>
          ) : null}

          {state.status !== "ready" || !forecast ? (
            <CrowdWeather pointId={point.id} reports={crowd.reports} onReports={crowd.setReports} />
          ) : null}

          <section className="card p-4">
            <h2 className="text-h3">Onde fica</h2>
            <p className="mt-1 text-body text-tinta-700">{point.address}</p>
            <p className="text-small text-tinta-600">
              {point.neighborhood}, {point.city}-{point.state}
            </p>
            <OpeningWeek pointId={point.id} />
          </section>

          <Link className="btn p" href={`/check-in?point=${point.id}`}>
            Fazer check-in
          </Link>
          <Link className="btn s" href={`/placar?point=${point.id}`}>
            Registrar partida
          </Link>
          <Link className="btn s" href={`/jogar?point=${point.id}`}>
            Vou jogar hoje
          </Link>
          <a
            href={`https://www.openstreetmap.org/directions?to=${point.latitude}%2C${point.longitude}#map=17/${point.latitude}/${point.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center rounded-[14px] border-2 border-mar-700 bg-branco text-body-strong text-mar-700"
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
