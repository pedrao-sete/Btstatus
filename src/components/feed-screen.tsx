"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { BandBadge } from "@/components/band-ui";
import { Logo } from "@/components/logo";
import { useGame } from "@/components/game-provider";
import { usePlaySession } from "@/components/play-session";
import { WeatherError } from "@/components/weather-error";
import { BAND_LABEL } from "@/lib/band";
import { groupRecentPlays, groupTodayCheckIns, type PointCheckInGroup } from "@/lib/feed";
import { chooseFeedData, FEED_DEMO_LABEL } from "@/lib/feed-demo";
import { loadPublicFeed, type PublicFeedData } from "@/lib/public-feed";
import { browserSupabase } from "@/lib/supabase-browser";
import { useWeather } from "@/lib/use-weather";

export function FeedScreen() {
  const session = usePlaySession();
  const game = useGame();
  const weather = useWeather();
  const [feed, setFeed] = useState<PublicFeedData | null>(null);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [openPoint, setOpenPoint] = useState<string | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(new Date()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!session.ready) return;
    if (session.mode === "unconfigured") {
      const timer = window.setTimeout(() => {
        setFeed({ profiles: [], checkIns: [], matches: [] });
        setFeedError("Ainda não deu pra ler a movimentação.");
      }, 0);
      return () => window.clearTimeout(timer);
    }
    if (session.mode !== "supabase") {
      const timer = window.setTimeout(() => {
        const demo = game.state.profiles.some((profile) => profile.id === "julia");
        setFeed({
          profiles: demo ? [] : game.state.profiles,
          checkIns: session.checkIns.map((row) => ({
            id: row.id,
            playerId: row.playerId,
            pointId: row.pointId,
            createdAt: row.createdAt,
          })),
          matches: demo
            ? []
            : game.state.matches
                .filter((match) => match.status === "confirmed")
                .map((match) => ({
                  id: match.id,
                  pointId: match.pointId,
                  playerIds: [...match.us, ...match.them],
                  createdAt: match.createdAt,
                })),
        });
        setFeedError(null);
      }, 0);
      return () => window.clearTimeout(timer);
    }
    const supabase = browserSupabase();
    if (!supabase) return;
    let cancel = false;
    const timer = window.setTimeout(() => {
      void loadPublicFeed(supabase)
        .then((data) => {
          if (!cancel) {
            setFeed(data);
            setFeedError(null);
          }
        })
        .catch(() => {
          if (!cancel) {
            setFeed({ profiles: [], checkIns: [], matches: [] });
            setFeedError("Ainda não deu pra ler a movimentação. O clima do dia continua abaixo.");
          }
        });
    }, 0);
    return () => {
      cancel = true;
      window.clearTimeout(timer);
    };
  }, [game.state.matches, game.state.profiles, session.checkIns, session.mode, session.ready]);

  const chosen = feed && now ? chooseFeedData(feed, now) : null;
  const groups = chosen && now ? groupTodayCheckIns(chosen.checkIns, chosen.profiles, now) : [];
  const plays = chosen && now ? groupRecentPlays(chosen.matches, chosen.profiles, now) : [];
  const checkInHref = session.session ? "/check-in" : "/entrar?next=/check-in";

  return (
    <AppShell>
      <div className="px-4 pt-4 pb-8">
        <div className="flex h-12 items-center justify-between">
          <Logo />
          {session.session ? null : (
            <Link className="lnk" href="/entrar?next=/">
              Entrar
            </Link>
          )}
        </div>

        <DayChip weather={weather} />

        <h1 className="text-h1 mt-5">Feed</h1>
        <p className="lead">Check-ins de hoje e plays recentes da comunidade.</p>

        {feedError && !chosen?.demo ? (
          <section className="card mt-3 p-4">
            <p className="text-body">{feedError}</p>
            <Link className="btn p mt-3" href={checkInHref}>
              Fazer check-in
            </Link>
          </section>
        ) : null}
        {chosen?.demo ? (
          <p className="mt-3 inline-flex rounded-full border-2 border-tinta-900 bg-sol-400 px-3 py-1 text-caption font-bold">
            {FEED_DEMO_LABEL}
          </p>
        ) : null}
        {!feed ? <p className="mt-4 text-small text-tinta-600">Carregando a movimentação…</p> : null}

        <h2 className="s mt-5">Check-ins de hoje</h2>
        {chosen && !chosen.demo && !feedError && groups.length === 0 ? (
          <section className="card mt-2 p-4">
            <p className="text-body">Ainda ninguém deu check-in hoje. Seja o primeiro a abrir o dia.</p>
            <Link className="btn p mt-3" href={checkInHref}>
              Fazer check-in
            </Link>
          </section>
        ) : null}
        <ul className="mt-2 flex flex-col gap-3">
          {groups.map((group) => (
            <li key={group.pointId}>
              <PointCheckInCard
                group={group}
                open={openPoint === group.pointId}
                onToggle={() => setOpenPoint((current) => (current === group.pointId ? null : group.pointId))}
              />
            </li>
          ))}
        </ul>

        <h2 className="s mt-5">Plays recentes</h2>
        {chosen && !chosen.demo && !feedError && plays.length === 0 ? (
          <p className="mt-2 text-small text-tinta-700">Ainda não há play confirmado pra mostrar.</p>
        ) : null}
        <ul className="mt-2 flex flex-col gap-3">
          {plays.map((play) => (
            <li key={play.id} className="card border-mar-700 p-3.5">
              <p className="text-caption font-semibold text-mar-700">Play</p>
              <p className="mt-1 text-body">{play.text}</p>
            </li>
          ))}
        </ul>

        <Link className="btn p mt-5" href={checkInHref}>
          Fazer check-in
        </Link>
      </div>
    </AppShell>
  );
}

function DayChip({ weather }: { weather: ReturnType<typeof useWeather> }) {
  if (weather.state.status === "loading") {
    return <div aria-busy="true" className="mt-4 h-20 animate-pulse rounded-xl bg-areia-200" />;
  }
  if (weather.state.status === "error") {
    return (
      <div className="mt-4">
        <WeatherError onRetry={weather.retry} />
      </div>
    );
  }
  const level = weather.state.data.day.verdict.level;
  return (
    <Link href="/points" className="card mt-4 flex items-center justify-between gap-3 p-3.5">
      <span>
        <span className="block text-caption text-tinta-600">Hoje o dia está</span>
        <span className="mt-1 block">
          <BandBadge level={level} />
        </span>
        <span className="sr-only">{BAND_LABEL[level]}</span>
      </span>
      <span className="text-small font-semibold text-mar-700">Ver points</span>
    </Link>
  );
}

function hourLabel(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

function PointCheckInCard({
  group,
  open,
  onToggle,
}: {
  group: PointCheckInGroup;
  open: boolean;
  onToggle: () => void;
}) {
  const peopleWord = group.count === 1 ? "1 check-in" : `${group.count} check-ins`;
  return (
    <div className="card p-3.5">
      <button type="button" className="w-full text-left" onClick={onToggle} aria-expanded={open}>
        <p className="text-body">
          {peopleWord} hoje no {group.pointName}.
        </p>
        <p className="mt-1 text-caption text-tinta-600">{open ? "Ocultar quem foi" : "Ver quem fez check-in"}</p>
      </button>
      {open ? (
        <ul className="mt-2">
          {group.people.map((person) => (
            <li key={person.id} className="flex justify-between gap-3 text-small text-tinta-900">
              <span>{person.name}</span>
              <span className="text-tinta-600">{person.at ? hourLabel(person.at) : ""}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
