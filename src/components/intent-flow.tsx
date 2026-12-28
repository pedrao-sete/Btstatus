"use client";

import { BellRing, CalendarCheck, Pencil, Share2, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BandBadge, ConditionIcon } from "@/components/band-ui";
import { FlowFrame, FlowNav } from "@/components/flow-nav";
import { usePlaySession } from "@/components/play-session";
import { useClientNow } from "@/components/use-client-now";
import { bandClass, sceneSrc } from "@/lib/band";
import { getPoint, POINTS, type Point } from "@/lib/points";
import { playConfig } from "@/lib/play-config";
import { countIntentsAt } from "@/lib/presence";
import { verdictForSample, type VerdictLevel } from "@/lib/verdict-rules";
import type { HourPoint } from "@/lib/weather";

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function saoPauloParts(date: Date) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((part) => [part.type, part.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
  };
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return utc.toISOString().slice(0, 10);
}

function weekdayLabel(date: string, today: string): string {
  if (date === today) return "Hoje";
  if (date === addDays(today, 1)) return "Amanhã";
  const [year, month, day] = date.split("-").map(Number);
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

function slotIso(date: string, hour: number): string {
  return new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)), hour + 3)).toISOString();
}

type Series = { id: string; hours: HourPoint[] };

export function IntentWhenScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const preset = params.get("point");
  const [series, setSeries] = useState<Series[] | null>(null);
  const [failed, setFailed] = useState(false);
  const now = useClientNow();
  const today = now ? saoPauloParts(now) : null;
  const days = today ? [0, 1, 2, 3, 4].map((offset) => addDays(today.date, offset)) : [];
  const [day, setDay] = useState(params.get("day") || "");
  const [hour, setHour] = useState<number | null>(params.get("hour") ? Number(params.get("hour")) : null);

  useEffect(() => {
    let cancel = false;
    fetch("/api/weather?days=5", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("weather");
        return response.json() as Promise<{ series?: Series[] }>;
      })
      .then((data) => {
        if (cancel) return;
        if (!data.series) throw new Error("series");
        setSeries(data.series);
      })
      .catch(() => {
        if (!cancel) setFailed(true);
      });
    return () => {
      cancel = true;
    };
  }, []);

  const todayDate = today?.date ?? "";
  const todayHour = today?.hour ?? 0;
  const focus = (preset ? series?.find((item) => item.id === preset) : undefined) ?? series?.[0];
  const focusCovered = preset ? getPoint(preset)?.covered === true : false;
  const source = focus?.hours.filter((item) => item.date === day) ?? [];
  const hours = source.filter(
    (item) => (day === todayDate ? item.hour >= todayHour : item.hour >= 7) && item.hour <= 20,
  );

  const selected = hours.find((item) => item.hour === hour) ?? null;

  function levelOf(item: HourPoint): VerdictLevel {
    return verdictForSample(
      {
        windKmh: item.windKmh,
        rainMmPerHour: item.rainMmPerHour,
        temperatureC: item.temperatureC,
        cloudCoverPercent: item.cloudCoverPercent,
      },
      { covered: focusCovered },
    ).level;
  }

  return (
    <FlowFrame>
      <FlowNav title="Vou jogar" subtitle="Passo 1 de 2 · quando?" backHref={preset ? `/points/${preset}` : "/"} />
      {failed ? (
        <p className="lead">Não deu pra consultar o clima. Sem horário inventado.</p>
      ) : null}
      <h2 className="s mt-4">Dia</h2>
      <div className="days">
        {days.map((date) => {
          const sample = focus?.hours.find((item) => item.date === date && item.hour === 15) ?? focus?.hours.find((item) => item.date === date);
          const level = sample ? levelOf(sample) : null;
          return (
            <button key={date} type="button" className={`day ${day === date ? "on" : ""}`} onClick={() => { setDay(date); setHour(null); }}>
              {weekdayLabel(date, todayDate)}
              <b>{Number(date.slice(8, 10))}</b>
              {sample && level ? (
                <>
                  <ConditionIcon rainMmPerHour={sample.rainMmPerHour} cloudCoverPercent={sample.cloudCoverPercent} size={20} />
                </>
              ) : null}
            </button>
          );
        })}
      </div>
      <h2 className="s mt-5">Horário</h2>
      <div className="slots">
        {hours.map((item) => {
          const level = levelOf(item);
          return (
            <button key={item.hour} type="button" className={`slot ${bandClass(level)} ${hour === item.hour ? "on" : ""}`} onClick={() => setHour(item.hour)}>
              <span className="a">
                {item.hour}h
                <ConditionIcon rainMmPerHour={item.rainMmPerHour} cloudCoverPercent={item.cloudCoverPercent} size={18} />
              </span>
              <span className="b">{Math.round(item.temperatureC)}°</span>
            </button>
          );
        })}
      </div>
      {selected ? (
        <div className="sumline">
          <BandBadge level={levelOf(selected)} />
          <span className="t">
            {weekdayLabel(day, todayDate)}, {selected.hour}h · {Math.round(selected.temperatureC)}° ·{" "}
            {selected.rainMmPerHour > 0.2 ? `chuva ${selected.rainMmPerHour.toFixed(1).replace(".", ",")} mm/h` : "sem chuva"}
          </span>
        </div>
      ) : null}
      <p className="card mt-3 p-3 text-small text-tinta-700">Se o tempo piorar pro seu horário, a gente avisa.</p>
      <button
        type="button"
        className="btn p mt-4"
        disabled={!selected}
        onClick={() => {
          if (!selected) return;
          const query = new URLSearchParams({ day, hour: String(selected.hour) });
          if (preset) query.set("point", preset);
          router.push(`/jogar/onde?${query.toString()}`);
        }}
      >
        Escolher o point
      </button>
    </FlowFrame>
  );
}

export function IntentWhereScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const session = usePlaySession();
  const now = useClientNow();
  const todayDate = now ? saoPauloParts(now).date : "";
  const day = params.get("day") || todayDate;
  const hour = Number(params.get("hour") ?? "17");
  const startsAt = slotIso(day, hour);
  const [openId, setOpenId] = useState<string | null>(params.get("point"));
  const [series, setSeries] = useState<Series[] | null>(null);

  useEffect(() => {
    fetch("/api/weather?days=5", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { series?: Series[] }) => setSeries(data.series ?? null))
      .catch(() => setSeries(null));
  }, []);

  const ranked = [...POINTS].sort(
    (a, b) => countIntentsAt(session.intents, b.id, startsAt) - countIntentsAt(session.intents, a.id, startsAt),
  );

  async function mark() {
    if (!openId || !session.session) {
      router.push(`/entrar?next=${encodeURIComponent(`/jogar/onde?day=${day}&hour=${hour}`)}`);
      return;
    }
    const id = await session.addIntent({ pointId: openId, startsAt, notify: false });
    router.push(`/jogar/confirmada?id=${id}`);
  }

  async function share(point: Point) {
    const url = `${window.location.origin}/points/${point.id}`;
    const payload = { title: playConfig.share.title, text: playConfig.share.text, url };
    if (navigator.share) {
      try {
        await navigator.share(payload);
        return;
      } catch {
        return;
      }
    }
    await navigator.clipboard.writeText(`${payload.text} ${url}`);
  }

  return (
    <FlowFrame>
      <FlowNav title="Vou jogar" subtitle="Passo 2 de 2 · onde?" backHref={`/jogar?day=${day}&hour=${hour}`} />
      <Link className="chip mt-2 inline-flex" href={`/jogar?day=${day}&hour=${hour}`}>
        {day && day === todayDate ? "Hoje" : day || "…"}, {hour}h <Pencil size={16} aria-hidden="true" />
      </Link>
      <h2 className="s mt-4">Escolha o point</h2>
      {ranked.map((point) => {
        const count = countIntentsAt(session.intents, point.id, startsAt);
        const sample = series?.find((item) => item.id === point.id)?.hours.find((item) => item.date === day && item.hour === hour);
        const level = sample
          ? verdictForSample(
              {
                windKmh: sample.windKmh,
                rainMmPerHour: sample.rainMmPerHour,
                temperatureC: sample.temperatureC,
                cloudCoverPercent: sample.cloudCoverPercent,
              },
              { covered: point.covered },
            ).level
          : null;
        const open = openId === point.id;
        return (
          <button key={point.id} type="button" className={`rad w-full text-left ${open ? "on" : ""}`} onClick={() => setOpenId(point.id)}>
            <span className="r1">
              <span className="dotr">{open ? "✓" : ""}</span>
              <span className="n">{point.name}</span>
              <span className="vao">
                <Users size={16} aria-hidden="true" />
                {count === 0 ? "0 vão" : count === 1 ? "1 vai" : `${count} vão`}
              </span>
            </span>
            <span className="r2">
              <span className="k">{point.address}</span>
              {level ? <BandBadge level={level} /> : null}
            </span>
            {open ? (
              <span className="ex block">
                {count === 0 ? (
                  <span className="vz">
                    <Users size={22} aria-hidden="true" />
                    <span>
                      <b>Ninguém marcou ainda</b>
                      Seja o primeiro. Seus amigos vão ver que você vai.
                      <button type="button" className="btn s" onClick={(event) => { event.stopPropagation(); void share(point); }}>
                        <Share2 size={16} aria-hidden="true" />
                        Chamar amigos
                      </button>
                    </span>
                  </span>
                ) : (
                  <span className="fr">{count === 1 ? "1 pessoa marcou esse horário." : `${count} pessoas marcaram esse horário.`}</span>
                )}
              </span>
            ) : null}
          </button>
        );
      })}
      <div className="mt-4">
        <p className="sumbar">
          <b>{getPoint(openId ?? "")?.name ?? "Escolha um point"}</b>
          {" · "}
          {day && day === todayDate ? "Hoje" : day || "…"}, {hour}h
        </p>
        <button type="button" className="btn p" disabled={!openId} onClick={() => void mark()}>
          <CalendarCheck size={18} aria-hidden="true" />
          Marcar que eu vou
        </button>
      </div>
    </FlowFrame>
  );
}

export function IntentDoneScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const session = usePlaySession();
  const intent = session.intents.find((item) => item.id === params.get("id"));
  const point = getPoint(intent?.pointId ?? "");
  const [ask, setAsk] = useState(false);

  if (!intent || !point) {
    return (
      <FlowFrame>
        <p className="lead">Não achei essa ida.</p>
        <Link className="btn p mt-4" href="/">
          Voltar pro início
        </Link>
      </FlowFrame>
    );
  }

  const when = new Date(intent.startsAt);
  const place = point.kind === "arena" ? "arena" : "praia";
  const count = countIntentsAt(session.intents, point.id, intent.startsAt);

  return (
    <FlowFrame>
      <section className="hero azul">
        <div className="scene tall">
          <Image src={sceneSrc(place, 0, 20)} alt="" fill unoptimized className="object-cover" />
        </div>
        <div className="hp">
          <p className="l">Sua ida tá marcada</p>
          <h1 className="v">Bora, tá marcado!</h1>
          <p className="s">Seus amigos vão ver que você vai.</p>
        </div>
      </section>
      <div className="card mt-4">
        <div className="okrow">
          <span>
            <b>
              {when.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })}
            </b>
            {when.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" })}
          </span>
        </div>
        <div className="okrow">
          <span>
            <b>{point.name}</b>
            {point.address} · {point.neighborhood}
          </span>
        </div>
        <div className="okrow">
          <span>
            <b>{count === 1 ? "Só você marcou" : `${count} pessoas nesse horário`}</b>
          </span>
        </div>
      </div>
      <button
        type="button"
        className="card tog mt-3 w-full text-left"
        onClick={() => {
          const next = !intent.notify;
          if (next && typeof Notification !== "undefined") void Notification.requestPermission();
          void session.setIntentNotify(intent.id, next);
        }}
      >
        <BellRing size={22} aria-hidden="true" />
        <span>
          <b>Me avisar 1h antes</b>
          <span>Clima e quem vai</span>
        </span>
        <span className="sw" style={{ background: intent.notify ? "var(--color-mar-700)" : "var(--color-areia-200)" }} />
      </button>
      <Link className="btn p mt-4" href="/">
        Voltar pro início
      </Link>
      <button type="button" className="lnk nao" onClick={() => setAsk(true)}>
        Cancelar minha ida
      </button>
      {ask ? (
        <div className="card mt-2 p-4">
          <p className="text-body">Cancelar sua ida? Seus amigos vão deixar de ver que você vai.</p>
          <button
            type="button"
            className="btn p mt-3"
            onClick={() => {
              void session.removeIntent(intent.id).then(() => router.push("/"));
            }}
          >
            Cancelar
          </button>
        </div>
      ) : null}
    </FlowFrame>
  );
}
