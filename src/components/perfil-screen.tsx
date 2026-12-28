"use client";

import { Lock, Settings, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AvatarBuilder } from "@/components/avatar-builder";
import { dollFromAvatar, encodeAvatarConfig, resolveAvatarConfig, type AvatarConfig } from "@/lib/avatar-modular";
import { AppShell } from "@/components/app-shell";
import { useClientNow } from "@/components/use-client-now";
import { useGame } from "@/components/game-provider";
import { LevelAvatar, LevelPill, playerXp } from "@/components/social-ui";
import { Logo } from "@/components/logo";
import { profileById } from "@/lib/demo-world";
import { ACHIEVEMENTS, achievementProgress, inCurrentWeek, levelForXp, rankWeekly } from "@/lib/game";
import { getPoint } from "@/lib/points";

export function PerfilScreen() {
  const game = useGame();
  const now = useClientNow();
  const me = game.meId ? profileById(game.state, game.meId) : undefined;
  const [editing, setEditing] = useState(false);
  const [avatar, setAvatar] = useState<AvatarConfig | null>(null);
  const [avatarNote, setAvatarNote] = useState<string | null>(null);
  if (!me || !game.meId) {
    return (
      <AppShell>
        <div className="px-4 pt-4">
          <Logo />
          <h1 className="mt-3 text-h1">Perfil</h1>
          <p className="lead mt-2">Entre pra ver seu perfil.</p>
          <Link className="btn p mt-4" href="/entrar?next=/perfil">
            Entrar
          </Link>
        </div>
      </AppShell>
    );
  }
  const xp = playerXp(game.state, me.id);
  const level = levelForXp(xp);
  const week = now
    ? game.state.xp.filter((row) => row.playerId === me.id && inCurrentWeek(row.createdAt, now))
    : [];
  const weekPoints = week.reduce((sum, row) => sum + row.amount, 0);
  const friendIds = new Set(
    game.state.friends
      .filter((row) => row.status === "accepted" && (row.fromId === me.id || row.toId === me.id))
      .flatMap((row) => [row.fromId, row.toId]),
  );
  friendIds.add(me.id);
  const friendRank = now
    ? rankWeekly(
        game.state.xp.filter((row) => friendIds.has(row.playerId)),
        now,
      )
    : [];
  const mine = friendRank.find((row) => row.playerId === me.id);
  const counts = new Map<string, number>();
  for (const row of game.state.xp) {
    if (row.playerId === me.id && row.pointId && row.reason === "check_in") {
      counts.set(row.pointId, (counts.get(row.pointId) ?? 0) + 1);
    }
  }
  const favorites = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);
  const names = favorites
    .map(([id]) => {
      const point = getPoint(id);
      if (!point) return null;
      return `${point.kind === "arena" ? "na" : "no"} ${point.name}`;
    })
    .filter((name): name is string => Boolean(name));
  const history = [...game.state.xp.filter((row) => row.playerId === me.id)]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);
  const friends = game.state.friends.filter((row) => row.status === "accepted" && (row.fromId === me.id || row.toId === me.id)).length;
  const have = new Set(game.state.unlocked.filter((row) => row.playerId === me.id).map((row) => row.achievementId));
  const myChecks = game.state.recentCheckIns
    .filter((row) => row.playerId === me.id)
    .map((row) => ({ pointId: row.pointId, at: row.createdAt, verdict: row.verdict }));
  const progressInput = {
    checkIns: myChecks.length
      ? myChecks
      : game.state.xp
          .filter((row) => row.playerId === me.id && row.reason === "check_in")
          .map((row) => ({ pointId: row.pointId || "", at: row.createdAt, verdict: null })),
    confirmedMatches: game.state.matches.filter((match) => match.status === "confirmed" && [...match.us, ...match.them].includes(me.id)).length,
    wins: 0,
    chemistryAtLeast80: false,
    confirmedWithoutContest: game.state.matches.filter((match) => match.status === "confirmed" && [...match.us, ...match.them].includes(me.id)).length,
    contested: game.state.matches.filter((match) => match.status === "contested").length,
  };

  return (
    <AppShell>
      <div className="px-4 pt-4 pb-8">
        {game.dev ? <p className="dev-banner -mx-4 mb-3">Modo local — dados de exemplo</p> : null}
        <div className="flex h-12 items-center justify-between">
          <Logo />
          <Link href="/configuracoes" className="nbk" aria-label="Ajustes">
            <Settings size={22} aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-4 flex flex-col items-center text-center">
          <LevelAvatar doll={me.doll} avatar={me.avatar} xp={xp} size={160} />
          <div className="-mt-3">
            <LevelPill xp={xp} />
          </div>
          <h1 className="mt-3 text-[26px] leading-8 font-bold">@{me.apelido}</h1>
          <button
            type="button"
            className="lnk mt-1"
            onClick={() => {
              setAvatar(resolveAvatarConfig(me.avatar, me.doll));
              setEditing((open) => !open);
              setAvatarNote(null);
            }}
          >
            {editing ? "Fechar personagem" : "Editar personagem"}
          </button>
          {editing && avatar ? (
            <div className="mt-2 w-full text-left">
              <AvatarBuilder value={avatar} onChange={setAvatar} />
              <button
                type="button"
                className="btn p mt-3"
                onClick={() => {
                  void game
                    .saveProfile(me.apelido, dollFromAvatar(avatar), encodeAvatarConfig(avatar))
                    .then(() => {
                      setAvatarNote("Personagem salvo.");
                      setEditing(false);
                    })
                    .catch(() => setAvatarNote("Não deu pra salvar o personagem."));
                }}
              >
                Salvar personagem
              </button>
              {avatarNote ? <p className="mt-2 text-small text-tinta-700">{avatarNote}</p> : null}
            </div>
          ) : null}
          <p className="text-small text-tinta-700">
            {me.name}
            {names.length > 0 ? ` · joga ${names.join(" e ")}` : ""}
          </p>
        </div>
        <section className="card mt-4 p-4">
          <div className="flex items-center justify-between text-small font-semibold">
            <span>
              Nível {level.current.n} · {level.current.name}
            </span>
            <span>{level.next ? `Nível ${level.next.n} · ${level.next.name}` : "Nível máximo"}</span>
          </div>
          <div className="bar xp mt-2" aria-hidden="true">
            <i style={{ width: level.next ? `${Math.min(100, (level.into / level.span) * 100)}%` : "100%" }} />
          </div>
          <div className="barlab">
            <span>{xp.toLocaleString("pt-BR")} XP</span>
            <span>{level.next ? `faltam ${(level.next.xp - xp).toLocaleString("pt-BR")} XP` : "completo"}</span>
          </div>
          <div className="trio">
            <div>
              <b>{xp.toLocaleString("pt-BR")}</b>
              pontos no total
            </div>
            <div>
              <b>{weekPoints}</b>
              nesta semana
            </div>
            <div>
              <b>{mine ? `${mine.position}º` : "—"}</b>
              entre amigos
            </div>
          </div>
        </section>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link className="btn s" href="/amigos">
            Amigos · {friends}
          </Link>
          <Link className="btn s" href="/dupla">
            Dupla ideal
          </Link>
        </div>
        <h2 className="s mt-6">Points favoritos</h2>
        <div className="mt-2 flex flex-col gap-2">
          {favorites.map(([id, count]) => {
            const point = getPoint(id);
            if (!point) return null;
            const mini = point.kind === "beach" ? "/ilustracoes/mini-point-praia.svg" : "/ilustracoes/mini-point-arena.svg";
            return (
              <Link key={id} href={`/points/${id}`} className="card flex items-center gap-3 p-3">
                <Image src={mini} alt="" width={48} height={48} unoptimized />
                <span>
                  <span className="block text-[16px] font-semibold">{point.name}</span>
                  <span className="text-caption text-tinta-600">{count} check-ins</span>
                </span>
              </Link>
            );
          })}
        </div>
        <h2 className="s mt-6">
          Conquistas {have.size} de {ACHIEVEMENTS.length}
        </h2>
        <div className="cqg">
          {ACHIEVEMENTS.map((item) => {
            const got = have.has(item.id);
            return (
              <div key={item.id} className={`cq ${got ? "" : "lock"}`}>
                <span className="ib">
                  <Image src={`/icones/${item.icon}.svg`} alt="" width={64} height={64} unoptimized />
                  {got ? null : (
                    <span className="lk">
                      <Lock size={14} aria-hidden="true" />
                    </span>
                  )}
                </span>
                {item.name}
                {got ? null : (
                  <small>
                    {achievementProgress(item.id, progressInput).current}/{achievementProgress(item.id, progressInput).target}
                  </small>
                )}
              </div>
            );
          })}
        </div>
        <h2 className="s mt-6">Histórico</h2>
        <div className="card mt-2">
          {history.map((row) => (
            <div key={row.id} className="prs">
              <Star size={18} aria-hidden="true" />
              <span>
                <span className="nm block">{row.reason === "check_in" ? "Check-in" : "Pontos"}</span>
                <span className="sb2">{getPoint(row.pointId || "")?.name ?? "Santos"}</span>
              </span>
              <span className="rt">+{row.amount}</span>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
