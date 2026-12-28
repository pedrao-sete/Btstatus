"use client";

import { Cloud, Droplets, Wind } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { BandBadge, BandMark } from "@/components/band-ui";
import { HourlyStrip } from "@/components/hourly-strip";
import { Logo } from "@/components/logo";
import { WeatherError } from "@/components/weather-error";
import { BAND_LABEL, bandClass, sceneSrc } from "@/lib/band";
import { courtsLabel, kindLabel, POINTS, type PointKind } from "@/lib/points";
import { updatedLabel, useWeather } from "@/lib/use-weather";
import { formatMm, type RenderedForecast } from "@/lib/weather";
import type { VerdictLevel } from "@/lib/verdict-rules";

const LEGEND: VerdictLevel[] = ["otimo", "bom", "arriscado", "nao_recomendado"];

export function DayWeather() {
  const { state, retry } = useWeather();
  return (
    <div>
      <p className="mt-3.5 text-small text-tinta-600">{state.status === "ready" ? state.data.dateLabel : "Baixada Santista"}</p>
      <h2 className="text-h2 mt-0.5">Como tá o dia?</h2>
      {state.status === "loading" ? <div aria-busy="true" className="mt-4 h-40 animate-pulse rounded-xl bg-areia-200" /> : null}
      {state.status === "error" ? (
        <div className="mt-4">
          <WeatherError onRetry={retry} />
        </div>
      ) : null}
      {state.status === "ready" ? <DayReady data={state.data} compact /> : null}
    </div>
  );
}

export function DayScreen() {
  const { state, retry } = useWeather();

  return (
    <div className="flex flex-col px-4 pt-4 pb-8">
      <div className="flex h-12 items-center">
        <Logo />
      </div>
      <p className="mt-3.5 text-small text-tinta-600">
        {state.status === "ready" ? state.data.dateLabel : "Santos/SP"}
      </p>
      <h1 className="text-h1 mt-0.5">Como tá o dia?</h1>

      {state.status === "loading" ? (
        <div aria-busy="true" className="mt-4 h-64 animate-pulse rounded-xl bg-areia-200" />
      ) : null}
      {state.status === "error" ? (
        <div className="mt-4">
          <WeatherError onRetry={retry} />
        </div>
      ) : null}
      {state.status === "ready" ? <DayReady data={state.data} /> : null}
      <div className="mt-6 flex flex-col gap-2">
        <Link className="btn p" href="/check-in">
          Fazer check-in
        </Link>
        <Link className="btn s" href="/jogar">
          Vou jogar hoje
        </Link>
      </div>
    </div>
  );
}

function DayReady({
  data,
  compact = false,
}: {
  data: Extract<ReturnType<typeof useWeather>["state"], { status: "ready" }>["data"];
  compact?: boolean;
}) {
  const day = data.day;
  const tone = bandClass(day.verdict.level);
  const byId = new Map(data.points.map((point) => [point.id, point]));

  return (
    <>
      <section className={`hero ${tone}`}>
        <div className="scene">
          <Image
            src={sceneSrc("praia", day.rainMmPerHour, day.cloudCoverPercent)}
            alt=""
            fill
            unoptimized
            className="object-cover object-[center_60%]"
          />
          <span className="temp">{day.temperatureC}°</span>
        </div>
        <div className="hp">
          <p className="l">
            <BandMark level={day.verdict.level} size={16} />
            Veredito de hoje
          </p>
          <h2 className="v">
            <BandMark level={day.verdict.level} size={28} />
            {BAND_LABEL[day.verdict.level]}
          </h2>
          <p className="s">{day.verdict.summary}</p>
          <dl className="stats">
            <div>
              Vento
              <b>
                <Wind size={20} strokeWidth={2.25} aria-hidden="true" />
                {day.windKmh} km/h
              </b>
            </div>
            <div>
              Chuva
              <b>
                <Droplets size={20} strokeWidth={2.25} aria-hidden="true" />
                {formatMm(day.rainMmPerHour)} mm/h
              </b>
            </div>
            <div>
              Nuvem
              <b>
                <Cloud size={20} strokeWidth={2.25} aria-hidden="true" />
                {day.cloudCoverPercent}%
              </b>
            </div>
          </dl>
        </div>
      </section>

      {compact ? null : (
      <section className="mt-5">
        <div className="mb-2.5 flex items-baseline justify-between">
          <h2 className="text-h2">Clima por point</h2>
          <p className="text-small text-tinta-600">{POINTS.length} points</p>
        </div>
        <ul className="flex flex-col gap-3">
          {POINTS.map((point) => {
            const forecast = byId.get(point.id);
            if (!forecast) return null;
            return (
              <li key={point.id}>
                <PointWeatherCard pointKind={point.kind} point={point} forecast={forecast} />
              </li>
            );
          })}
        </ul>
      </section>
      )}

      <section className="mt-5">
        <div className="mb-2.5 flex items-baseline justify-between gap-3">
          <h2 className="text-h2">Hoje por hora</h2>
          {day.verdict.bestWindowLabel ? (
            <p className="text-caption text-tinta-600">melhor: {day.verdict.bestWindowLabel}</p>
          ) : null}
        </div>
        <HourlyStrip hours={day.hourly} />
      </section>

      <section className="card mt-4 p-3.5">
        <p className="mb-1 text-small text-tinta-700">Como ler as faixas</p>
        <ul>
          {LEGEND.map((level) => (
            <li key={level} className="flex min-h-11 items-center gap-3">
              <BandBadge level={level} />
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-4 text-caption text-tinta-600">
        Atualizado às {updatedLabel(data.fetchedAt)}.{" "}
        <a className="text-mar-700 underline" href="https://open-meteo.com/">
          Clima por Open-Meteo
        </a>
        , CC BY 4.0.
      </p>
    </>
  );
}

function PointWeatherCard({
  pointKind,
  point,
  forecast,
}: {
  pointKind: PointKind;
  point: { id: string; name: string; neighborhood: string; courts?: { total: number; covered: number } };
  forecast: RenderedForecast;
}) {
  const mini = pointKind === "beach" ? "/ilustracoes/mini-point-praia.svg" : "/ilustracoes/mini-point-arena.svg";
  return (
    <Link href={`/points/${point.id}`} className="card wcard">
      <Image className="mini64" src={mini} alt="" width={64} height={64} unoptimized />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-h3">{point.name}</p>
          <p className="text-[26px] leading-[30px] font-bold tracking-[-0.02em]">{forecast.temperatureC}°</p>
        </div>
        <p className="text-caption text-tinta-600">
          {kindLabel(pointKind)} · {point.neighborhood}
        </p>
        {point.courts ? <p className="text-caption text-tinta-700">{courtsLabel(point.courts)}</p> : null}
        <div className="mt-2">
          <BandBadge level={forecast.verdict.level} />
        </div>
      </div>
    </Link>
  );
}
