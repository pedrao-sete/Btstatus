"use client";

import { Cloud, Droplets, Flag, Waves, Wind } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { HourlyStrip } from "@/components/hourly-strip";
import { cardTone, WeatherBadge } from "@/components/weather-badge";
import { VerdictIcon } from "@/components/sky-icon";
import { WeatherError } from "@/components/weather-error";
import { kindLabel, POINTS } from "@/lib/points";
import { updatedLabel, useWeather } from "@/lib/use-weather";
import { formatMm } from "@/lib/weather";

export function DayScreen() {
  const { state, retry } = useWeather();

  return (
    <div className="flex flex-col gap-5 px-4 pt-5 pb-8">
      <Logo />
      <header>
        <p className="text-small text-tinta-600">
          {state.status === "ready" ? state.data.dateLabel : "Santos/SP"}
        </p>
        <h1 className="text-h1">Como tá o dia?</h1>
      </header>

      {state.status === "loading" ? <DaySkeleton /> : null}
      {state.status === "error" ? <WeatherError onRetry={retry} /> : null}
      {state.status === "ready" ? <DayReady data={state.data} /> : null}
    </div>
  );
}

function DayReady({
  data,
}: {
  data: Extract<ReturnType<typeof useWeather>["state"], { status: "ready" }>["data"];
}) {
  const day = data.day;
  const byId = new Map(data.points.map((point) => [point.id, point]));

  return (
    <>
      <section className={`rounded-xl p-4 ${cardTone(day.verdict.level)}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-micro tracking-[0.08em] uppercase opacity-80">
              <VerdictIcon level={day.verdict.level} size={16} />
              Veredito agora
            </p>
            <h2 className="text-verdict mt-1">{day.verdict.label}</h2>
          </div>
          <p className="text-temp shrink-0">{day.temperatureC}°</p>
        </div>
        <p className="mt-2 text-body text-white/90">{day.verdict.summary}</p>
        <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-white/25 pt-3">
          <div>
            <dt className="text-caption text-white/75">Vento</dt>
            <dd className="mt-1 flex items-center gap-1 text-body-strong">
              <Wind size={18} strokeWidth={2.25} aria-hidden="true" />
              {day.windKmh} km/h
            </dd>
          </div>
          <div>
            <dt className="text-caption text-white/75">Chuva</dt>
            <dd className="mt-1 flex items-center gap-1 text-body-strong">
              <Droplets size={18} strokeWidth={2.25} aria-hidden="true" />
              {formatMm(day.rainMmPerHour)} mm/h
            </dd>
          </div>
          <div>
            <dt className="text-caption text-white/75">Nuvem</dt>
            <dd className="mt-1 flex items-center gap-1 text-body-strong">
              <Cloud size={18} strokeWidth={2.25} aria-hidden="true" />
              {day.cloudCoverPercent}%
            </dd>
          </div>
        </dl>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-h2">Clima por point</h2>
          <p className="text-caption text-tinta-600">{POINTS.length} points</p>
        </div>
        <ul className="flex flex-col gap-3">
          {POINTS.map((point) => {
            const forecast = byId.get(point.id);
            if (!forecast) return null;
            const KindIcon = point.kind === "beach" ? Waves : Flag;
            return (
              <li key={point.id}>
                <Link
                  href={`/points/${point.id}`}
                  className="block rounded-lg border-[1.5px] border-areia-200 bg-branco p-4 shadow-card"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-mar-100 text-mar-700">
                      <KindIcon size={24} strokeWidth={2.25} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-point-name">{point.name}</p>
                        <p className="text-num-l shrink-0">{forecast.temperatureC}°</p>
                      </div>
                      <p className="text-small text-tinta-600">
                        {kindLabel(point.kind)} · vento {forecast.windKmh} km/h
                      </p>
                      <div className="mt-2">
                        <WeatherBadge level={forecast.verdict.level} label={forecast.verdict.label} />
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-h2">Hoje por hora</h2>
          {day.verdict.bestWindowLabel ? (
            <p className="text-caption text-tinta-600">melhor: {day.verdict.bestWindowLabel}</p>
          ) : null}
        </div>
        <HourlyStrip hours={day.hourly} />
      </section>

      <p className="text-caption text-tinta-600">
        Atualizado às {updatedLabel(data.fetchedAt)}.{" "}
        <a className="text-mar-700 underline" href="https://open-meteo.com/">
          Clima por Open-Meteo
        </a>
        , CC BY 4.0.
      </p>
    </>
  );
}

function DaySkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-live="polite">
      <div className="h-48 animate-pulse rounded-xl bg-areia-200" />
      <div className="h-28 animate-pulse rounded-lg bg-areia-200" />
      <div className="h-28 animate-pulse rounded-lg bg-areia-200" />
      <p className="text-small text-tinta-600">Consultando o clima…</p>
    </div>
  );
}
