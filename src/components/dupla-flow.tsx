"use client";

import { BarChart3, Pencil } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useGame } from "@/components/game-provider";
import { AvatarModular } from "@/components/avatar-modular";
import { LevelAvatar, playerXp } from "@/components/social-ui";
import { profileById, type SocialMatch, type SocialProfile } from "@/lib/demo-world";
import {
  SKILL_LABEL,
  SKILL_WORD,
  SKILLS,
  chemistryBand,
  chemistryBasis,
  chemistryPercent,
  pairProfile,
  pairStrengths,
  type Skill,
  type SkillLevel,
} from "@/lib/game";
import { APP_NAME } from "@/lib/brand";

function together(matches: SocialMatch[], a: string, b: string) {
  return matches.filter((match) => {
    if (match.status !== "confirmed") return false;
    const sides = [match.us, match.them];
    return sides.some((side) => side.includes(a) && side.includes(b));
  });
}

function pairRecord(matches: SocialMatch[], a: string, b: string) {
  const rows = together(matches, a, b);
  let wins = 0;
  let streak = 0;
  let best = 0;
  for (const match of rows) {
    const side = match.us.includes(a) ? "us" : "them";
    const won = match.sets.filter((set) => (side === "us" ? set.us > set.them : set.them > set.us)).length > match.sets.length / 2;
    if (won) {
      wins += 1;
      streak += 1;
      best = Math.max(best, streak);
    } else streak = 0;
  }
  return { games: rows.length, wins, streak: best };
}

function Head({ step }: { step: 1 | 2 | 3 }) {
  const labels = ["Parceiro", "Química", "Convite"];
  return (
    <>
      <div className="dhead">
        <Image src="/ilustracoes/cena-praia-sol.svg" alt="" width={390} height={100} unoptimized />
        <Link className="nbk" href="/perfil" aria-label="Voltar">
          ←
        </Link>
        <span className="pill">{APP_NAME}</span>
      </div>
      <div className="stepper">
        {labels.map((label, index) => (
          <div key={label} className={index + 1 < step ? "done" : index + 1 === step ? "cur" : ""}>
            <span className="c">{index + 1}</span>
            {label}
          </div>
        ))}
      </div>
    </>
  );
}

export function DuplaEscolherScreen() {
  const game = useGame();
  const router = useRouter();
  const me = game.meId;
  const [picked, setPicked] = useState<string | null>(null);
  const friends = game.state.friends
    .filter((row) => row.status === "accepted" && me && (row.fromId === me || row.toId === me))
    .map((row) => profileById(game.state, row.fromId === me ? row.toId : row.fromId))
    .filter((person): person is SocialProfile => Boolean(person));
  const person = friends.find((item) => item.id === picked);

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] bg-areia-50 px-4 pb-8">
      {game.dev ? <p className="dev-banner">Modo local — dados de exemplo</p> : null}
      <Head step={1} />
      <h1 className="text-h2 mt-4">Escolha o parceiro</h1>
      {game.state.duoInvites
        .filter((row) => row.to_id === me && row.status === "pending")
        .map((row) => {
          const from = profileById(game.state, row.from_id);
          return (
            <div key={row.id} className="card mt-3 p-3">
              <p className="text-body">{from?.name ?? "Alguém"} te chamou pra dupla.</p>
              <div className="mt-2 flex gap-2">
                <button type="button" className="btn p" onClick={() => void game.respondDuoInvite(row.id, "accepted")}>
                  Aceitar
                </button>
                <button type="button" className="btn s" onClick={() => void game.respondDuoInvite(row.id, "declined")}>
                  Recusar
                </button>
              </div>
            </div>
          );
        })}
      {friends.length === 0 ? <p className="lead">Você ainda não tem amigos pra formar dupla.</p> : null}
      {friends.map((friend) => {
        const record = me ? pairRecord(game.state.matches, me, friend.id) : { games: 0, wins: 0, streak: 0 };
        const on = picked === friend.id;
        return (
          <button key={friend.id} type="button" className={`pick w-full text-left ${on ? "on" : ""}`} onClick={() => setPicked(friend.id)}>
            <LevelAvatar doll={friend.doll} avatar={friend.avatar} xp={playerXp(game.state, friend.id)} size={52} />
            <span>
              <span className="nm block">{friend.name}</span>
              <span className={`jj ${record.games ? "" : "z"}`}>
                {record.games ? `${record.games} jogos juntos` : "nunca jogaram juntos"}
              </span>
            </span>
            <span className="dotr">{on ? "✓" : ""}</span>
          </button>
        );
      })}
      <button
        type="button"
        className={`btn mt-4 ${person ? "p" : "off"}`}
        disabled={!person}
        onClick={() => person && router.push(`/dupla/quimica?com=${person.id}`)}
      >
        {person ? `Ver química com ${person.name}` : "Escolha um parceiro"}
      </button>
    </div>
  );
}

export function DuplaQuimicaScreen() {
  const params = useSearchParams();
  const path = usePathname();
  const game = useGame();
  const me = game.meId ? profileById(game.state, game.meId) : undefined;
  const partner = profileById(game.state, path.endsWith("/vazio") ? "carol" : params.get("com") ?? "julia");
  const record = me && partner ? pairRecord(game.state.matches, me.id, partner.id) : { games: 0, wins: 0, streak: 0 };
  const percent = chemistryPercent(record.wins, record.games);
  const mine = game.state.assessments.find((row) => row.playerId === me?.id);
  const theirs = game.state.assessments.find((row) => row.playerId === partner?.id);
  const empty = percent === null;

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] bg-areia-50 px-4 pb-8">
      <Head step={2} />
      {me && partner ? (
        <div className="pcards">
          <PlayerCard person={me} who="VOCÊ" mine />
          <PlayerCard person={partner} who={partner.name} />
        </div>
      ) : null}
      <section className={`qcard card ${empty ? "dashcard" : ""}`}>
        <div className="qh">
          <span className="tile">
            <BarChart3 size={22} aria-hidden="true" />
          </span>
          <span>
            <span className="lab">Química</span>
            <span className={`selo ${empty ? "sem" : "med"}`}>{empty ? "SEM DADOS" : "MEDIDO"}</span>
          </span>
        </div>
        {percent === null ? (
          <>
            <p className="qn">{record.games}/3</p>
            <p className="text-body">Joguem 3 partidas juntos pra ver a química.</p>
            <p className="orig">{chemistryBasis(record.games)}</p>
            <Link className="btn s mt-3" href="/check-in">
              Ir pro check-in
            </Link>
          </>
        ) : (
          <>
            <p className="qn">{percent}%</p>
            <p className="qt">{chemistryBand(percent)}</p>
            <div className="bar mt-3">
              <i style={{ width: `${percent}%` }} />
              <u style={{ left: "40%" }} />
              <u style={{ left: "60%" }} />
              <u style={{ left: "80%" }} />
            </div>
            <p className="orig">
              <BarChart3 size={16} aria-hidden="true" />
              <span>
                {chemistryBasis(record.games)} registrados juntos
              </span>
            </p>
            <div className="trio">
              <div>
                <b>{record.games}</b>jogos juntos
              </div>
              <div>
                <b>{record.wins}</b>vitórias
              </div>
              <div>
                <b>{record.streak}</b>vitórias seguidas
              </div>
            </div>
          </>
        )}
      </section>
      <h2 className="s mt-5">Como cada um se avalia</h2>
      <div className="dashcard mt-2">
        <div className="skh">
          <span className="flex-1" />
          <span className="col">Você</span>
          <span className="col">{partner?.name}</span>
        </div>
        {SKILLS.map((skill) => (
          <div key={skill} className="skr">
            <span className="sk">{SKILL_LABEL[skill]}</span>
            <SkillPips level={mine?.skills[skill]} tone="eu" />
            <SkillPips level={theirs?.skills[skill]} tone="pa" />
          </div>
        ))}
      </div>
      {mine && theirs ? (
        <>
          {pairStrengths(mine.skills, theirs.skills).map((row) => (
            <div key={row.skill} className="fort dashcard">
              <span>
                <b>{SKILL_LABEL[row.skill]}</b>
                <span>
                  Você: {SKILL_WORD[row.mine]} · {partner?.name}: {SKILL_WORD[row.theirs]}
                </span>
              </span>
            </div>
          ))}
          <div className="perf">
            <span>
              <span className="lab">Perfil da dupla</span>
              <b>{pairProfile(mine.skills, theirs.skills)}</b>
              <span className="selo auto">
                <Pencil size={12} aria-hidden="true" /> autoavaliação
              </span>
            </span>
          </div>
        </>
      ) : (
        <p className="infoaz">Pontos fortes e perfil da dupla aparecem quando os dois fizerem a autoavaliação.</p>
      )}
      {partner ? (
        <Link className={`btn p mt-4`} href={empty ? `/dupla/confirmar?com=${partner.id}` : `/dupla/confirmar?com=${partner.id}`}>
          {empty ? "Formar dupla mesmo assim" : "Formar dupla"}
        </Link>
      ) : null}
    </div>
  );
}

function PlayerCard({ person, who, mine = false }: { person: SocialProfile; who: string; mine?: boolean }) {
  return (
    <article className="pc2">
      <div className="art">
        <Image className="bg" src="/ilustracoes/cena-praia-sol.svg" alt="" width={171} height={108} unoptimized />
        <span className="body">
          <AvatarModular doll={person.doll} avatar={person.avatar} size={104} />
        </span>
      </div>
      <div className={`band ${mine ? "eu" : "pa"}`}>{who}</div>
      <div className="bd">
        <p className="text-body-strong">{person.name}</p>
      </div>
    </article>
  );
}

function SkillPips({ level, tone }: { level: SkillLevel | undefined; tone: "eu" | "pa" }) {
  return (
    <span className="col">
      <span className={`pips ${tone}`}>
        {[1, 2, 3].map((pip) => (
          <i key={pip} className={level && pip <= level ? "on" : ""} />
        ))}
      </span>
      <span className="w">{level ? SKILL_WORD[level] : "sem resposta"}</span>
    </span>
  );
}

export function DuplaConfirmarScreen() {
  const params = useSearchParams();
  const game = useGame();
  const me = game.meId ? profileById(game.state, game.meId) : undefined;
  const partner = profileById(game.state, params.get("com") ?? "");
  const record = me && partner ? pairRecord(game.state.matches, me.id, partner.id) : { games: 0, wins: 0, streak: 0 };
  const percent = chemistryPercent(record.wins, record.games);
  const [sent, setSent] = useState(false);
  const existing = game.state.duoInvites.find(
    (row) => me && partner && ((row.from_id === me.id && row.to_id === partner.id) || (row.from_id === partner.id && row.to_id === me.id)),
  );
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] bg-areia-50 px-4 pb-8">
      <Head step={3} />
      {me && partner ? (
        <>
          <div className="duoart card mt-4">
            <Image className="bg" src="/ilustracoes/cena-praia-sol.svg" alt="" width={390} height={150} unoptimized />
            <span className="body" style={{ left: 40 }}>
              <AvatarModular doll={me.doll} avatar={me.avatar} size={140} />
            </span>
            <span className="body" style={{ right: 40 }}>
              <AvatarModular doll={partner.doll} avatar={partner.avatar} size={140} />
            </span>
          </div>
          <h1 className="mt-3 text-center text-[26px] leading-8 font-bold">
            {me.name} + {partner.name}
          </h1>
          <div className="card mt-3">
            <div className="srow">
              <span>
                <b>Química · {percent === null ? `${record.games}/3` : `${percent}%`}</b>
                <span>{percent === null ? "sem dados ainda" : chemistryBand(percent)}</span>
                <span className="selo med">MEDIDO</span>
              </span>
            </div>
          </div>
          <p className="infoaz">
            {partner.name} recebe o convite e escolhe aceitar ou recusar. O convite vale por <b>48 horas</b>. A dupla só vale depois do aceite.
          </p>
          {sent || existing?.status === "pending" ? <p className="mt-3 text-small text-otimo-700">Convite enviado. Vale por 48 horas.</p> : null}
          {existing?.status === "accepted" ? <p className="mt-3 text-small text-otimo-700">Convite aceito.</p> : null}
          {existing?.status === "declined" ? <p className="mt-3 text-small text-tinta-700">Convite recusado.</p> : null}
          <button
            type="button"
            className="btn p mt-4"
            onClick={() => {
              void game.sendDuoInvite(partner.id).then(() => setSent(true));
            }}
          >
            Enviar convite à {partner.name}
          </button>
          <Link className="lnk" href={`/dupla/quimica?com=${partner.id}`}>
            Voltar
          </Link>
        </>
      ) : (
        <p className="lead">Escolha um parceiro primeiro.</p>
      )}
    </div>
  );
}

export function usePartnerRecord() {
  const params = useSearchParams();
  const game = useGame();
  return useMemo(() => {
    const me = game.meId;
    const id = params.get("com");
    if (!me || !id) return null;
    return pairRecord(game.state.matches, me, id);
  }, [game.meId, game.state.matches, params]);
}
