"use client";

import { Crown } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { useClientNow } from "@/components/use-client-now";
import { useGame } from "@/components/game-provider";
import { Logo } from "@/components/logo";
import { LevelAvatar, playerXp } from "@/components/social-ui";
import { profileById } from "@/lib/demo-world";
import { levelForXp, rankWeekly, weekLabel } from "@/lib/game";
import { playConfig } from "@/lib/play-config";
import { POINTS } from "@/lib/points";

export function RankingScreen() {
  const game = useGame();
  const [scope, setScope] = useState<"amigos" | "santos">("santos");
  const [pointId, setPointId] = useState<string | null>(null);
  const me = game.meId;
  const now = useClientNow();
  const label = now ? weekLabel(now) : { range: "…", closes: "fecha dom, 23h59" };
  const friendIds = useMemo(() => {
    const ids = new Set<string>();
    if (me) ids.add(me);
    for (const row of game.state.friends) {
      if (row.status !== "accepted" || !me) continue;
      if (row.fromId === me || row.toId === me) {
        ids.add(row.fromId);
        ids.add(row.toId);
      }
    }
    return ids;
  }, [game.state.friends, me]);
  const pool = game.state.xp.filter((row) => (scope === "amigos" ? friendIds.has(row.playerId) : true));
  const rows = now ? rankWeekly(pool, now, pointId ?? undefined) : [];
  const top = [rows[1], rows[0], rows[2]];
  const rest = rows.slice(3);
  const mine = rows.find((row) => row.playerId === me);
  const ahead = mine ? rows.filter((row) => row.position === mine.position - 1)[0] : undefined;

  if (!me) {
    return (
      <AppShell>
        <div className="px-4 pt-4">
          <Logo />
          <h1 className="mt-3 text-h1">Ranking da semana</h1>
          <p className="lead mt-2">Entre pra ver o ranking. Sem login, não há pontuação pra mostrar.</p>
          <Link className="btn p mt-4" href="/entrar?next=/ranking">
            Entrar
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="relative px-4 pt-4 pb-28">
        {game.dev ? <p className="dev-banner -mx-4 mb-3">Modo local — dados de exemplo</p> : null}
        <Logo />
        <div className="mt-3 flex items-end justify-between gap-3">
          <div>
            <h1 className="text-h1">Ranking da semana</h1>
            <p className="text-caption text-tinta-600">
              {label.range} · {label.closes}
            </p>
          </div>
          <Link className="lnk" href="/ranking/como-ganho">
            Como pontuar?
          </Link>
        </div>
        <div className="mt-3 flex h-12 rounded-[14px] border-2 border-borda-forte p-1" role="group" aria-label="Filtro do ranking">
          {(["amigos", "santos"] as const).map((item) => (
            <button
              key={item}
              type="button"
              className={`flex-1 rounded-[10px] font-semibold ${scope === item ? "bg-mar-700 text-white" : ""}`}
              onClick={() => setScope(item)}
            >
              {item === "amigos" ? "Amigos" : "Santos"}
            </button>
          ))}
        </div>
        <div className="chiprow mt-3" role="group" aria-label="Point do ranking">
          <button type="button" className={`chip ${pointId ? "" : "on"}`} onClick={() => setPointId(null)}>
            Todos os points
          </button>
          {POINTS.map((point) => (
            <button key={point.id} type="button" className={`chip ${pointId === point.id ? "on" : ""}`} onClick={() => setPointId(point.id)}>
              {point.name.replace(" de Beach Tennis", "").replace(" Oficial", "").replace("Point do ", "").replace("Arena ", "")}
            </button>
          ))}
        </div>
        {rows.length === 0 ? (
          <div className="mt-6">
            <p className="lead">Ninguém pontuou ainda esta semana. Faça um check-in e saia na frente.</p>
            <Link className="btn p mt-4" href="/check-in">
              Fazer check-in
            </Link>
          </div>
        ) : (
          <>
            <div className="podium">
              {top.map((row, index) => {
                if (!row) return <div key={index} className="pod" />;
                const person = profileById(game.state, row.playerId);
                if (!person) return null;
                const place = index === 1 ? 1 : index === 0 ? 2 : 3;
                const height = place === 1 ? 92 : place === 2 ? 64 : 46;
                const avatar = place === 1 ? 72 : 60;
                return (
                  <div key={row.playerId} className="pod">
                    {place === 1 ? <Crown size={18} aria-hidden="true" /> : <span className="h-[18px]" />}
                    <LevelAvatar doll={person.doll} avatar={person.avatar} xp={playerXp(game.state, person.id)} size={avatar} />
                    <p className="nm">{person.id === me ? "Você" : person.name}</p>
                    <p className="pp">{row.points} pts</p>
                    <div className="blk" style={{ height, background: "var(--color-sol-200)" }}>
                      <span>
                        {place}º
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="card mt-2">
              {rest.map((row) => {
                const person = profileById(game.state, row.playerId);
                if (!person) return null;
                const level = levelForXp(playerXp(game.state, person.id)).current;
                const mineRow = person.id === me;
                return (
                  <div key={row.playerId} className="rk" style={mineRow && scope === "amigos" ? { background: "var(--color-mar-50)" } : undefined}>
                    <span className="pos">{row.position}º</span>
                    <LevelAvatar doll={person.doll} avatar={person.avatar} xp={playerXp(game.state, person.id)} size={44} />
                    <span>
                      <span className="nm block">{mineRow ? "Você" : person.name}</span>
                      <span className="text-caption text-tinta-700">
                        Nível {level.n} · {level.name}
                      </span>
                    </span>
                    <span className="pt">
                      {row.points} <small>pts</small>
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}
        {scope === "santos" && mine && rows.findIndex((row) => row.playerId === me) >= 6 ? (
          <div className="mine p-3" style={{ position: "fixed", bottom: 92, left: "50%", width: "min(398px, calc(100% - 24px))", transform: "translateX(-50%)" }}>
            <p className="text-body-strong">
              {mine.position}º · Você · de {rows.length}
            </p>
            <p className="sb2">
              {ahead ? `faltam ${Math.max(0, ahead.points - mine.points)} pts pro ${ahead.position}º` : "você lidera"} · {mine.points} pts
            </p>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}

export function PontosScreen() {
  const rows = [
    ["Check-in no point", `+${playConfig.points.checkIn}`, "1 por point por dia"],
    ["Placar confirmado", `+${playConfig.points.scoreConfirmed}`, "vale pros 4 jogadores"],
    ["Vitória confirmada", `+${playConfig.points.win}`, "extra pra dupla vencedora"],
    ["Cumpriu o vou jogar", `+${playConfig.points.intentKept}`, "intenção e check-in no mesmo dia"],
    ["Conquista nova", `+${playConfig.points.achievement}`, "uma vez por conquista"],
  ];
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] bg-areia-50 px-4 pt-3 pb-8">
      <Link className="lnk" href="/ranking">
        Voltar
      </Link>
      <h1 className="text-h1 mt-3">Como ganho pontos</h1>
      <div className="card mt-3">
        {rows.map(([name, value, rule]) => (
          <div key={name} className="rule">
            <span>
              <b>{name}</b>
              <span className="d">{rule}</span>
            </span>
            <span className="v">{value}</span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-small text-tinta-700">Não contam pontos: autoavaliação de jogo e placar que ninguém confirmou.</p>
      <p className="mt-2 text-small text-tinta-700">O ranking zera toda segunda, 0h. Seus pontos somam XP, e XP nunca zera.</p>
      <div className="card mt-4">
        {playConfig.levels.map((level) => (
          <div key={level.n} className="lvl">
            <img src={`/bordas/borda-nivel-${level.n}.svg`} alt="" />
            <span>
              Nível {level.n} · {level.name}
              <span className="block text-caption text-tinta-600">{level.xp} XP</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
