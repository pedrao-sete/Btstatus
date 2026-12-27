"use client";

import { ChevronDown, ChevronUp, Clock, MapPin, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { BandBadge } from "@/components/band-ui";
import { Logo } from "@/components/logo";
import { useGame } from "@/components/game-provider";
import { usePlaySession } from "@/components/play-session";
import { LevelAvatar } from "@/components/social-ui";
import { WeatherError } from "@/components/weather-error";
import { BAND_LABEL } from "@/lib/band";
import { groupRecentPlays, groupTodayCheckIns, type PlayCard, type PointCheckInGroup } from "@/lib/feed";
import { chooseFeedData, FEED_DEMO_LABEL } from "@/lib/feed-demo";
import { getPoint } from "@/lib/points";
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
            setFeedError("Ainda não deu pra ler a movimentação.");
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

        <div className="mt-4 flex items-center justify-between gap-3">
          <h1 className="text-h1">Feed</h1>
          {chosen?.demo ? (
            <p className="shrink-0 rounded-full border-2 border-tinta-900 bg-sol-400 px-2.5 py-1 text-[12px] leading-4 font-bold">
              {FEED_DEMO_LABEL}
            </p>
          ) : null}
        </div>

        {!feed ? <p className="mt-4 text-small text-tinta-600">Carregando a movimentação…</p> : null}

        {feedError && !chosen?.demo ? (
          <section className="card mt-4 flex flex-col items-center px-4 py-5 text-center">
            <p className="text-body">{feedError}</p>
            <Link className="btn p mt-3 w-full" href={checkInHref}>
              Fazer check-in
            </Link>
            <Link className="btn s mt-2 w-full" href="/points">
              Ver points
            </Link>
          </section>
        ) : null}

        {chosen && !feedError && groups.length === 0 && plays.length === 0 ? (
          <section className="card mt-4 flex flex-col items-center px-4 py-5 text-center">
            <Image src="/ilustracoes/mini-point-praia.svg" alt="" width={56} height={56} unoptimized />
            <p className="mt-2 text-body">Ainda sem check-in nem play hoje.</p>
            <Link className="btn p mt-3 w-full" href={checkInHref}>
              Fazer check-in
            </Link>
            <Link className="btn s mt-2 w-full" href="/points">
              Ver points
            </Link>
          </section>
        ) : chosen && !feedError ? (
          <>
            <h2 className="s mt-4">Check-ins de hoje</h2>
            {chosen && !feedError && groups.length === 0 ? (
              <p className="mt-2 text-small text-tinta-700">Nenhum check-in hoje.</p>
            ) : null}
            <ul className="mt-2 flex flex-col gap-2">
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

            <h2 className="s mt-4">Plays recentes</h2>
            {chosen && !feedError && plays.length === 0 ? (
              <p className="mt-2 text-small text-tinta-700">Nenhum play confirmado ainda.</p>
            ) : null}
            <ul className="mt-2 flex flex-col gap-2">
              {plays.map((play) => (
                <li key={play.id}>
                  <PlayRow play={play} />
                </li>
              ))}
            </ul>

            <Link className="btn p mt-5" href={checkInHref}>
              Fazer check-in
            </Link>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}

function DayChip({ weather }: { weather: ReturnType<typeof useWeather> }) {
  if (weather.state.status === "loading") {
    return <div aria-busy="true" className="mt-3 h-14 animate-pulse rounded-xl bg-areia-200" />;
  }
  if (weather.state.status === "error") {
    return (
      <div className="mt-3">
        <WeatherError onRetry={weather.retry} />
      </div>
    );
  }
  const day = weather.state.data.day;
  return (
    <Link
      href="/points"
      className="card mt-3 flex items-center gap-3 px-3 py-2.5"
      aria-label={`${day.temperatureC} graus, ${BAND_LABEL[day.verdict.level]}. Abrir points`}
    >
      <span className="text-[28px] leading-8 font-bold tracking-[-0.02em]">{day.temperatureC}°</span>
      <BandBadge level={day.verdict.level} />
      <span className="ml-auto text-small font-semibold text-mar-700">Points ›</span>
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
  const mini = group.pointKind === "beach" ? "/ilustracoes/mini-point-praia.svg" : "/ilustracoes/mini-point-arena.svg";
  const place = group.pointKind === "arena" ? "na" : "no";
  return (
    <div className="card px-3 py-2.5">
      <button
        type="button"
        className="flex w-full items-center gap-3 text-left"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={`${group.count} check-ins hoje ${place} ${group.pointName}`}
      >
        <Image src={mini} alt="" width={44} height={44} unoptimized />
        <span className="min-w-0 flex-1 text-[16px] leading-5 font-semibold">{group.pointName}</span>
        <span className="inline-flex h-8 items-center gap-1 rounded-full border-2 border-tinta-900 bg-areia-100 px-2 text-small font-bold">
          <Users size={16} strokeWidth={2.25} aria-hidden="true" />
          {group.count}
        </span>
        {open ? <ChevronUp size={20} aria-hidden="true" /> : <ChevronDown size={20} aria-hidden="true" />}
      </button>
      {open ? (
        <ul className="mt-2 border-t border-areia-200 pt-1">
          {group.people.map((person) => (
            <li key={person.id} className="flex items-center gap-2 py-1.5">
              <LevelAvatar doll={person.doll} avatar={person.avatar} xp={0} size={36} />
              <span className="min-w-0 flex-1 text-small font-semibold">{person.name}</span>
              <span className="inline-flex items-center gap-1 text-caption text-tinta-600">
                <Clock size={14} strokeWidth={2.25} aria-hidden="true" />
                {person.at ? hourLabel(person.at) : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function PlayRow({ play }: { play: PlayCard }) {
  const point = getPoint(play.pointId);
  const place = point?.kind === "arena" ? "na" : "no";
  const playWord = play.count === 1 ? "1 play" : `${play.count} plays`;
  return (
    <div className="card flex items-center gap-3 px-3 py-2.5" aria-label={`${play.name}, ${playWord} ${place} ${point?.name ?? "point"}`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-tinta-900 bg-mar-50">
        <Image src="/icones/raquete.svg" alt="" width={24} height={24} unoptimized />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] leading-5 font-semibold">{play.name}</span>
        <span className="mt-0.5 flex items-center gap-1 text-caption text-tinta-600">
          <MapPin size={14} strokeWidth={2.25} aria-hidden="true" />
          <span>{point?.name ?? "Point"}</span>
        </span>
      </span>
      <span className="shrink-0 rounded-full border-2 border-mar-700 bg-branco px-2 py-1 text-caption font-bold text-mar-700">
        {playWord}
      </span>
    </div>
  );
}

