"use client";

import { CircleCheck, LocateFixed, MapPin, MapPinOff, RefreshCw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BandBadge } from "@/components/band-ui";
import { FlowFrame, FlowNav } from "@/components/flow-nav";
import { CheckInMap } from "@/components/checkin-map";
import { usePlaySession } from "@/components/play-session";
import { useGame } from "@/components/game-provider";
import { useClientNow } from "@/components/use-client-now";
import { LevelSheet } from "@/components/social-ui";
import { devAuthEnabled } from "@/lib/auth-mode";
import { distanceMeters, farScreenShowsTooFar, formatCheckInDistance, formatDistance, offsetNorth, withinCheckInRadius } from "@/lib/geo";
import { regionFromGps } from "@/lib/region";
import { playConfig } from "@/lib/play-config";
import { getPoint, kindLabel, POINTS, type Point } from "@/lib/points";
import { useWeather } from "@/lib/use-weather";
import { alreadyCheckedInToday, countCheckInsToday } from "@/lib/presence";

type Gps =
  | { status: "loading" }
  | { status: "denied" }
  | { status: "inaccurate"; accuracy: number }
  | { status: "ready"; latitude: number; longitude: number; accuracy: number };

function useGps(dev: "near" | "far" | null, anchor: Point | null): Gps {
  const devOn = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DEV_AUTH === "1";
  const override: Gps | null =
    devOn && dev && anchor
      ? { status: "ready", ...offsetNorth(anchor, dev === "near" ? 37 : 1500), accuracy: 8 }
      : null;
  const [gps, setGps] = useState<Gps>({ status: "loading" });

  useEffect(() => {
    if (devOn && dev && anchor) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      queueMicrotask(() => setGps({ status: "denied" }));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const accuracy = position.coords.accuracy;
        if (accuracy > playConfig.maxGpsAccuracyMeters) {
          setGps({ status: "inaccurate", accuracy });
          return;
        }
        setGps({
          status: "ready",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy,
        });
      },
      () => setGps({ status: "denied" }),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }, [anchor, dev, devOn]);

  return override ?? gps;
}

export function CheckInChooseScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const session = usePlaySession();
  const weather = useWeather();
  const preset = params.get("point");
  const dev = params.get("devGps") === "far" ? "far" : params.get("devGps") === "near" ? "near" : null;
  const anchor = getPoint(preset ?? "") ?? POINTS[0];
  const gps = useGps(dev, anchor);
  const [picked, setPicked] = useState<string | null>(null);

  const ranked = useMemo(() => {
    if (gps.status !== "ready") return POINTS.map((point) => ({ point, meters: null as number | null }));
    return POINTS.map((point) => ({ point, meters: distanceMeters(gps, point) })).sort(
      (a, b) => (a.meters ?? 0) - (b.meters ?? 0),
    );
  }, [gps]);

  const nearestInsideId =
    gps.status === "ready"
      ? (ranked.find((row) => row.meters !== null && withinCheckInRadius(row.meters))?.point.id ?? null)
      : null;
  const selected = picked ?? nearestInsideId;

  useEffect(() => {
    if (!session.ready || session.session) return;
    router.replace(`/entrar?next=${encodeURIComponent("/check-in")}`);
  }, [router, session.ready, session.session]);

  if (!session.ready || !session.session) return null;

  const nearest = ranked[0];
  const others = ranked.slice(1);
  const selectedPoint = POINTS.find((point) => point.id === selected) ?? null;
  const selectedMeters =
    selectedPoint && gps.status === "ready" ? distanceMeters(gps, selectedPoint) : null;

  function continueWith() {
    if (!selectedPoint || selectedMeters === null) return;
    const query = new URLSearchParams({ point: selectedPoint.id });
    if (dev) query.set("devGps", dev);
    if (!withinCheckInRadius(selectedMeters)) {
      router.push(`/check-in/longe?${query.toString()}`);
      return;
    }
    router.push(`/check-in/confirmar?${query.toString()}`);
  }

  return (
    <FlowFrame>
      {session.mode === "local" ? <p className="dev-banner -mx-4 mb-2">Modo local</p> : null}
      <FlowNav title="Fazer check-in" subtitle="Escolha o point onde você tá" backHref="/" />
      {gps.status === "loading" ? <p className="locrow">Procurando você…</p> : null}
      {gps.status === "ready" ? (
        <p className="locrow">
          <LocateFixed size={18} strokeWidth={2.25} aria-hidden="true" />
          Localização ativa · precisão boa
        </p>
      ) : null}
      {gps.status === "inaccurate" ? (
        <div className="alert">
          <p>Seu GPS tá meio perdido. Vá pra um lugar aberto e tente de novo.</p>
        </div>
      ) : null}
      {gps.status === "denied" ? (
        <div className="card mt-4 p-4" style={{ background: "var(--color-chuva-100)" }}>
          <p className="text-body text-tinta-900">
            Pra fazer check-in precisamos saber que você tá no point. Ative a localização.
          </p>
          <button type="button" className="btn p mt-3" onClick={() => window.location.reload()}>
            Ativar localização
          </button>
          <Link className="lnk" href="/">
            Agora não
          </Link>
        </div>
      ) : null}

      {gps.status === "ready" && nearest?.meters !== null && withinCheckInRadius(nearest.meters) ? (
        <button type="button" className="near w-full text-left" onClick={() => setPicked(nearest.point.id)}>
          <span className="rib">Mais perto de você</span>
          {selected === nearest.point.id ? (
            <span className="tick">
              <CircleCheck size={18} strokeWidth={2.5} aria-hidden="true" />
            </span>
          ) : null}
          <p className="n mt-2">{nearest.point.name}</p>
          <p className="k">{nearest.point.address}</p>
          <ForecastBadge pointId={nearest.point.id} weather={weather} />
          <div className="dist">
            <b>{formatDistance(nearest.meters)}</b>
            <span>
              <CircleCheck size={16} strokeWidth={2.25} aria-hidden="true" />
              você tá no point
            </span>
          </div>
          <p className="fr">
            {countCheckInsToday(session.checkIns, nearest.point.id, new Date().toISOString())}{" "}
            {countCheckInsToday(session.checkIns, nearest.point.id, new Date().toISOString()) === 1
              ? "pessoa aqui agora"
              : "pessoas aqui agora"}
          </p>
        </button>
      ) : null}

      <h2 className="s mt-6">
        Outros points <span className="text-small text-tinta-600">raio de {playConfig.checkInRadiusMeters} m</span>
      </h2>
      <div className="card mt-2">
        {(gps.status === "ready" && nearest && withinCheckInRadius(nearest.meters ?? Infinity) ? others : ranked).map(
          (row) => (
            <button
              key={row.point.id}
              type="button"
              className="prow w-full text-left"
              onClick={() => setPicked(row.point.id)}
            >
              <Image
                className="mini"
                alt=""
                width={52}
                height={52}
                unoptimized
                src={row.point.kind === "beach" ? "/ilustracoes/mini-point-praia.svg" : "/ilustracoes/mini-point-arena.svg"}
              />
              <span>
                <span className="n block">{row.point.name}</span>
                <span className="k block">{kindLabel(row.point.kind)} · {row.point.neighborhood}</span>
              </span>
              <span className="d">
                {row.meters === null ? "…" : formatDistance(row.meters)}
                {row.meters !== null && !withinCheckInRadius(row.meters) ? <small>fora do raio</small> : null}
              </span>
            </button>
          ),
        )}
      </div>

      <div className="mt-4">
        <button type="button" className="btn p" disabled={!selectedPoint} onClick={continueWith}>
          {selectedPoint ? `Continuar com ${selectedPoint.name}` : "Escolha um point"}
        </button>
      </div>
    </FlowFrame>
  );
}

export function CheckInConfirmScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const session = usePlaySession();
  const weather = useWeather();
  const point = getPoint(params.get("point") ?? "");
  const dev = params.get("devGps") === "far" ? "far" : params.get("devGps") === "near" ? "near" : null;
  const gps = useGps(dev, point ?? null);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);

  if (!point) return null;
  const place = point;
  if (gps.status !== "ready") {
    return (
      <FlowFrame>
        <FlowNav title="Confirmar check-in" subtitle="Conferindo onde você tá" backHref="/check-in" />
        <p className="lead">{gps.status === "denied" ? "Sem localização." : "Procurando você…"}</p>
      </FlowFrame>
    );
  }

  const here = gps;
  const meters = distanceMeters(here, point);
  const inside = withinCheckInRadius(meters);

  async function confirm() {
    if (!inside || !session.session) return;
    if (!navigator.onLine) {
      setOffline(true);
      return;
    }
    if (alreadyCheckedInToday(session.checkIns, place.id, session.session.id, new Date().toISOString())) {
      router.push(`/check-in/sucesso?point=${place.id}&repeat=1`);
      return;
    }
    setBusy(true);
    try {
      const verdict = weather.state.status === "ready" ? weather.state.data.points.find((item) => item.id === place.id)?.verdict.level ?? null : null;
      await session.addCheckIn({
        pointId: place.id,
        latitude: here.latitude,
        longitude: here.longitude,
        verdict,
        region: regionFromGps(here.latitude, here.longitude),
      });
      router.push(`/check-in/sucesso?point=${place.id}`);
    } catch {
      setOffline(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <FlowFrame>
      {offline ? <p className="offline-banner -mx-4 mb-3">Sem internet. Seu check-in não foi feito; tente de novo.</p> : null}
      <FlowNav title="Confirmar check-in" subtitle="Conferindo onde você tá" backHref="/check-in" />
      <CheckInMap point={point} user={gps} meters={meters} inside={inside} />
      <div className="card mt-3">
        <div className="okrow">
          <CircleCheck size={22} color="var(--color-otimo-700)" aria-hidden="true" />
          <span>
            <b>Você tá a {formatDistance(meters)} do point</b>
            {inside ? `Dentro do raio de ${playConfig.checkInRadiusMeters} m` : "Fora do raio"}
          </span>
        </div>
        <div className="okrow">
          <span>
            <b>Você ganha +{playConfig.pointsPerCheckIn} pts</b>
            Pra subir no ranking
          </span>
        </div>
        <div className="okrow">
          <span>
            <b>
              {countCheckInsToday(session.checkIns, point.id, new Date().toISOString())} pessoas aqui agora
            </b>
            Contagem só de check-ins de hoje
          </span>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <button type="button" className="btn p" disabled={!inside || busy} onClick={() => void confirm()}>
          {busy ? "Confirmando…" : "Confirmar check-in"}
          <em style={{ background: "var(--color-sol-400)", color: "var(--color-tinta-900)", borderRadius: 999, padding: "2px 10px", fontSize: 15 }}>
            +{playConfig.pointsPerCheckIn} pts
          </em>
        </button>
        <Link className="btn s" href="/check-in">
          Voltar
        </Link>
      </div>
    </FlowFrame>
  );
}

export function CheckInFarScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const point = getPoint(params.get("point") ?? "") ?? POINTS[0];
  const dev = params.get("devGps") === "far" ? "far" : params.get("devGps") === "near" ? "near" : null;
  const gps = useGps(dev, point);
  const meters = gps.status === "ready" ? distanceMeters(gps, point) : null;
  const tooFar = farScreenShowsTooFar(meters);

  useEffect(() => {
    if (meters === null || tooFar) return;
    const query = new URLSearchParams({ point: point.id });
    if (dev) query.set("devGps", dev);
    router.replace(`/check-in/confirmar?${query.toString()}`);
  }, [dev, meters, point.id, router, tooFar]);

  if (meters !== null && !tooFar) {
    return (
      <FlowFrame>
        <FlowNav title="Fazer check-in" subtitle={point.name} backHref="/check-in" />
        <p className="lead">Você tá a {formatCheckInDistance(meters)} do {point.name}. Dá pra fazer check-in.</p>
      </FlowFrame>
    );
  }

  return (
    <FlowFrame>
      <FlowNav title="Fazer check-in" subtitle={point.name} backHref="/check-in" />
      {gps.status === "ready" ? <CheckInMap point={point} user={gps} meters={meters ?? 0} inside={false} short /> : null}
      <div className="alert">
        <MapPinOff size={32} strokeWidth={2.25} aria-hidden="true" />
        <div>
          <b>Você tá longe demais do point</b>
          <p>
            Você tá a {meters === null ? "…" : formatCheckInDistance(meters)} do {point.name}. Chegue a até{" "}
            {playConfig.checkInRadiusMeters} m pra fazer check-in.
          </p>
        </div>
      </div>
      <div className="card mt-3 p-4 text-small text-tinta-700">
        Já tá no point? Ligue o GPS e a localização precisa, depois tente de novo.
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <button type="button" className="btn p" onClick={() => window.location.reload()}>
          <RefreshCw size={18} aria-hidden="true" />
          Tentar de novo
        </button>
        <Link className="btn s" href={`/jogar?point=${point.id}`}>
          Vou jogar mais tarde
        </Link>
        <Link className="lnk" href="/check-in">
          Escolher outro point
        </Link>
      </div>
    </FlowFrame>
  );
}

export function CheckInSuccessScreen() {
  const params = useSearchParams();
  const point = getPoint(params.get("point") ?? "") ?? POINTS[0];
  const session = usePlaySession();
  const game = useGame();
  const devSheet =
    devAuthEnabled({ nodeEnv: process.env.NODE_ENV, flag: process.env.NEXT_PUBLIC_DEV_AUTH }) &&
    params.get("celebrar") === "1";
  const now = useClientNow();
  const place = point.kind === "arena" ? "arena" : "praia";
  const stamp = now?.toISOString() ?? "";
  const total = stamp ? countCheckInsToday(session.checkIns, point.id, stamp) * playConfig.pointsPerCheckIn : 0;

  useEffect(() => {
    if (devSheet) return;
    game.noteCheckIn({ pointId: point.id, at: new Date().toISOString(), verdict: null });
  }, [devSheet, game.meId, game.noteCheckIn, point.id]);

  return (
    <FlowFrame>
      <div className="relative">
      <div className="flex h-12 items-center justify-end">
        <span className="pts">
          <MapPin size={18} aria-hidden="true" />
          {total} pts
        </span>
      </div>
      <section className="hero otimo">
        <div className="scene tall">
          <Image src={`/ilustracoes/cena-${place}-sol.svg`} alt="" fill unoptimized className="object-cover" />
          <span className="chipwin">+{playConfig.pointsPerCheckIn} pts</span>
        </div>
        <div className="hp">
          <p className="l">{point.name}</p>
          <h1 className="v">
            <CircleCheck size={28} aria-hidden="true" />
            Check-in feito!
          </h1>
          <p className="s">Você tá no point. Agora é só jogar.</p>
        </div>
      </section>
      <h2 className="s mt-5">Quem tá aqui</h2>
      <p className="lead">
        {!stamp
          ? "…"
          : countCheckInsToday(session.checkIns, point.id, stamp) === 0
            ? "Ninguém fez check-in agora."
            : countCheckInsToday(session.checkIns, point.id, stamp) === 1
              ? "1 pessoa fez check-in hoje."
              : `${countCheckInsToday(session.checkIns, point.id, stamp)} pessoas fizeram check-in hoje.`}
      </p>
      <div className="mt-4 flex flex-col gap-2">
        <Link className="btn p" href={`/placar?point=${point.id}`}>
          Registrar partida
        </Link>
        <Link className="btn s" href={`/points/${point.id}`}>
          Ver o point
        </Link>
        <Link className="btn s" href="/">
          Voltar pro início
        </Link>
      </div>
      {devSheet ? (
        <>
          <div className="dim" style={{ position: "fixed" }} />
          <section className="bsheet" style={{ position: "fixed" }} role="dialog" aria-label="Subiu de nível">
            <div className="grab" />
            <p className="lvp mx-auto">
              <MapPin size={16} aria-hidden="true" /> Nível 4 · Sol
            </p>
            <h2 className="big mt-3">Subiu de nível!</h2>
            <p className="lead">Você passou de 800 XP e ganhou a borda Sol.</p>
            <div className="card mt-3 p-3 text-left">
              <p className="text-micro text-tinta-600">CONQUISTA NOVA</p>
              <p className="text-h3">Primeiro check-in</p>
              <p className="text-caption text-tinta-700">Fazer o primeiro check-in</p>
              <p className="text-body-strong">+20</p>
            </div>
            <Link className="btn p mt-4" href="/perfil">
              Bora!
            </Link>
          </section>
        </>
      ) : (
        <LevelSheet />
      )}
      </div>
    </FlowFrame>
  );
}

function ForecastBadge({
  pointId,
  weather,
}: {
  pointId: string;
  weather: ReturnType<typeof useWeather>;
}) {
  if (weather.state.status !== "ready") return null;
  const forecast = weather.state.data.points.find((item) => item.id === pointId);
  if (!forecast) return null;
  return (
    <div className="mt-2">
      <BandBadge level={forecast.verdict.level} />
    </div>
  );
}
