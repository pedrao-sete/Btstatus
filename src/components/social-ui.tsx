"use client";

import { Star } from "lucide-react";
import Image from "next/image";
import { AvatarModular } from "@/components/avatar-modular";
import { ACHIEVEMENTS } from "@/lib/game";
import { levelForXp, sumXp } from "@/lib/game";
import type { DollId, SocialState } from "@/lib/demo-world";
import { useGame } from "@/components/game-provider";

export function LevelAvatar({
  doll,
  avatar,
  xp,
  size,
}: {
  doll: DollId | string;
  avatar?: string | null;
  xp: number;
  size: number;
}) {
  const level = levelForXp(xp).current.n;
  return (
    <span className="lv" style={{ ["--d" as string]: `${size}px` }}>
      <span className="b overflow-hidden rounded-full">
        <AvatarModular doll={doll} avatar={avatar ?? doll} size={Math.round(size * 0.8)} />
      </span>
      {size >= 44 ? (
        <Image className="r" src={`/bordas/borda-nivel-${level}.svg`} alt="" width={180} height={180} unoptimized />
      ) : null}
    </span>
  );
}

export function LevelPill({ xp }: { xp: number }) {
  const level = levelForXp(xp).current;
  return (
    <span className="lvp">
      <Star size={16} aria-hidden="true" />
      Nível {level.n} · {level.name}
    </span>
  );
}

export function playerXp(state: SocialState, id: string): number {
  return sumXp(state.xp, id);
}

export function LevelSheet() {
  const game = useGame();
  if (game.state.celebrations.length === 0) return null;
  const levelUp = game.state.celebrations.find((item) => item.kind === "level");
  const badges = game.state.celebrations.filter((item) => item.kind === "achievement");
  const xp = game.meId ? playerXp(game.state, game.meId) : 0;
  const level = levelForXp(xp).current;
  return (
    <>
      <div className="dim" style={{ position: "fixed" }} />
      <section className="bsheet" style={{ position: "fixed" }} role="dialog" aria-label={levelUp ? "Subiu de nível" : "Conquista nova"}>
        <div className="grab" />
        {levelUp && levelUp.kind === "level" ? (
          <>
            <LevelAvatar
              doll={game.state.profiles.find((profile) => profile.id === game.meId)?.doll ?? "rafa"}
              avatar={game.state.profiles.find((profile) => profile.id === game.meId)?.avatar}
              xp={xp}
              size={160}
            />
            <div className="mt-2">
              <LevelPill xp={xp} />
            </div>
            <h2 className="big mt-3">Subiu de nível!</h2>
            <p className="lead">
              Você passou de {level.xp} XP e ganhou a borda {level.name}.
            </p>
          </>
        ) : (
          <h2 className="big mt-3">Conquista nova!</h2>
        )}
        {badges.map((badge) => {
          if (badge.kind !== "achievement") return null;
          const def = ACHIEVEMENTS.find((item) => item.id === badge.id);
          if (!def) return null;
          return (
            <div key={def.id} className="card mt-3 p-3 text-left">
              <p className="text-micro text-tinta-600">CONQUISTA NOVA</p>
              <p className="text-h3">{def.name}</p>
              <p className="text-caption text-tinta-700">{def.rule}</p>
              <p className="text-body-strong">+20</p>
            </div>
          );
        })}
        <button type="button" className="btn p mt-4" onClick={game.dismissCelebrations}>
          Bora!
        </button>
        <a className="lnk" href="/perfil">
          Ver minhas conquistas
        </a>
      </section>
    </>
  );
}
