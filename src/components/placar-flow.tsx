"use client";

import { Hourglass, Swords, Trophy } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FlowFrame, FlowNav } from "@/components/flow-nav";
import { useGame } from "@/components/game-provider";
import { LevelAvatar, LevelSheet, playerXp } from "@/components/social-ui";
import { profileById } from "@/lib/demo-world";
import { matchWinner, setError, type SetScore } from "@/lib/game";
import { getPoint } from "@/lib/points";
import { correctionDraft } from "@/lib/score-draft";

function friendsHere(pointId: string, me: string, game: ReturnType<typeof useGame>) {
  const ids = new Set(
    game.state.friends
      .filter((row) => row.status === "accepted" && (row.fromId === me || row.toId === me))
      .flatMap((row) => [row.fromId, row.toId]),
  );
  ids.delete(me);
  return game.state.presence
    .filter((row) => row.pointId === pointId && row.kind === "playing" && ids.has(row.playerId))
    .map((row) => profileById(game.state, row.playerId))
    .filter((person) => person != null);
}

export function PlacarRegistrarScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const game = useGame();
  const point = getPoint(params.get("point") ?? "arena-santista");
  const me = game.meId;
  const available = point && me ? friendsHere(point.id, me, game) : [];
  const [partnerPick, setPartner] = useState("");
  const [aPick, setA] = useState("");
  const [bPick, setB] = useState("");
  const partner = partnerPick || available[0]?.id || "";
  const a = aPick || available[1]?.id || "";
  const b = bPick || available[2]?.id || "";
  const [format, setFormat] = useState<"one" | "bestof3">("one");
  const [sets, setSets] = useState<SetScore[]>([{ us: 0, them: 0 }]);
  const [error, setErrorMessage] = useState<string | null>(null);
  const correcting = game.state.matches.find((item) => item.id === params.get("corrigir"));

  useEffect(() => {
    if (!correcting) return;
    const draft = correctionDraft(correcting);
    const timer = window.setTimeout(() => {
      setFormat(draft.format);
      setSets(draft.sets);
      setPartner(draft.us[1] === me ? draft.us[0] : draft.us[1]);
      setA(draft.them[0]);
      setB(draft.them[1]);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [correcting, me]);

  function bump(index: number, side: "us" | "them", delta: number) {
    setSets((current) => current.map((set, i) => (i === index ? { ...set, [side]: Math.max(0, set[side] + delta) } : set)));
  }

  const touched = sets.some((set) => set.us + set.them > 0);
  const problem = touched ? setError(sets, format) : "incompleto";
  const winner = sets.some((set) => set.us + set.them > 0) && !problem ? matchWinner(sets) : null;

  return (
    <FlowFrame>
      <div className="relative">
        <FlowNav title="Registrar partida" subtitle={point ? `${point.name} · hoje` : ""} backHref="/check-in/sucesso" />
        <div className="teams">
          <div className="team eu">
            <p className="tl">Sua dupla</p>
            <div className="ps">
              {me ? <LevelAvatar doll={profileById(game.state, me)?.doll ?? "rafa"} avatar={profileById(game.state, me)?.avatar} xp={playerXp(game.state, me)} size={52} /> : null}
              {partner ? <LevelAvatar doll={profileById(game.state, partner)?.doll ?? "lu"} avatar={profileById(game.state, partner)?.avatar} xp={playerXp(game.state, partner)} size={52} /> : <span className="add">+</span>}
            </div>
            <p className="pn">{profileById(game.state, partner)?.name ?? "parceiro"}</p>
          </div>
          <span className="vs">×</span>
          <div className="team">
            <p className="tl">Adversários</p>
            <div className="ps">
              {a ? <LevelAvatar doll={profileById(game.state, a)?.doll ?? "biel"} avatar={profileById(game.state, a)?.avatar} xp={playerXp(game.state, a)} size={52} /> : <span className="add">+</span>}
              {b ? <LevelAvatar doll={profileById(game.state, b)?.doll ?? "lu"} avatar={profileById(game.state, b)?.avatar} xp={playerXp(game.state, b)} size={52} /> : <span className="add">+</span>}
            </div>
            <p className="pn">{[a, b].map((id) => profileById(game.state, id)?.name).filter(Boolean).join(" e ") || "escolha"}</p>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          {available.map((person) => (
            <button key={person.id} type="button" className="chip" onClick={() => (partner ? (a ? setB(person.id) : setA(person.id)) : setPartner(person.id))}>
              {person.name}
            </button>
          ))}
        </div>
        <div className="mt-4 flex h-12 rounded-[14px] border-2 border-borda-forte p-1">
          {(["one", "bestof3"] as const).map((item) => (
            <button key={item} type="button" className={`flex-1 rounded-[10px] font-semibold ${format === item ? "bg-mar-700 text-white" : ""}`} onClick={() => setFormat(item)}>
              {item === "one" ? "1 set" : "Melhor de 3 sets"}
            </button>
          ))}
        </div>
        {sets.map((set, index) => (
          <div key={index} className="setrow card mt-3">
            <span className="sl">Set {index + 1}</span>
            <Stepper label="Vocês" value={set.us} onMinus={() => bump(index, "us", -1)} onPlus={() => bump(index, "us", 1)} />
            <Stepper label="Eles" value={set.them} onMinus={() => bump(index, "them", -1)} onPlus={() => bump(index, "them", 1)} />
          </div>
        ))}
        <p className="mt-2 text-caption text-tinta-600">até 6 games · 6 a 6 vai pro tie-break</p>
        {winner ? (
          <p className={`res mt-3 ${winner === "us" ? "win" : "loss"}`}>
            {winner === "us" ? <Trophy size={16} aria-hidden="true" /> : <Swords size={16} aria-hidden="true" />}
            {winner === "us" ? "Vitória de vocês" : "Derrota de vocês"} · {sets.map((set) => `${set.us}–${set.them}`).join(", ")}
          </p>
        ) : null}
        {error || (touched && problem) ? <p className="mt-3 text-small text-nao-700">{error || problem}</p> : null}
        <p className="mt-3 text-small text-tinta-700">A confirmação de um adversário libera os pontos. Só conta depois de confirmado.</p>
        <button
          type="button"
          className="btn p mt-4"
          disabled={Boolean(problem) || !me || !partner || !a || !b}
          onClick={() => {
            if (!me || problem) return;
            const save = correcting
              ? game.correctMatch(correcting.id, sets).then(() => correcting.id)
              : game.registerMatch({ pointId: point?.id ?? "arena-santista", format, sets, us: [me, partner], them: [a, b] });
            void save.then((id) => {
              if (!id) setErrorMessage("Set termina em 6 com 2 de vantagem, ou 7–5 / 7–6.");
              else router.push(`/placar/enviado?id=${id}`);
            });
          }}
        >
          Registrar placar
        </button>
        <Link className="lnk" href="/">
          Agora não
        </Link>
      </div>
    </FlowFrame>
  );
}

function Stepper({ label, value, onMinus, onPlus }: { label: string; value: number; onMinus: () => void; onPlus: () => void }) {
  return (
    <span className="stp">
      <button type="button" className="stp-btn sb" aria-label={`Diminuir ${label}`} onClick={onMinus}>
        −
      </button>
      <span>
        <b>{value}</b>
        <small>{label}</small>
      </span>
      <button type="button" className="stp-btn sb" aria-label={`Aumentar ${label}`} onClick={onPlus}>
        +
      </button>
    </span>
  );
}

export function PlacarEnviadoScreen() {
  const params = useSearchParams();
  const game = useGame();
  const match = game.state.matches.find((item) => item.id === params.get("id"));
  const names = (ids: string[]) => ids.map((id) => profileById(game.state, id)?.name).filter(Boolean).join(" e ");
  return (
    <FlowFrame>
      <FlowNav title="Placar enviado" backHref="/" />
      {match ? (
        <>
          <div className="card mt-4 p-4 text-center">
            <p>{names(match.us)} × {names(match.them)}</p>
            <p className="score mt-2">
              {match.sets[0]?.us} <i>×</i> {match.sets[0]?.them}
            </p>
            <p className="res win mt-2">
              <Trophy size={16} aria-hidden="true" /> Vitória de vocês
            </p>
            <p className="st2 pend mt-3">
              <Hourglass size={14} aria-hidden="true" /> pendente
            </p>
          </div>
          <div className="card mt-3">
            <p className="tli">
              <span className="ci ok">✓</span>
              <span>
                <b>Você registrou o placar</b>
                hoje
              </span>
            </p>
            <p className="tli">
              <span className="ci wait">
                <Hourglass size={14} aria-hidden="true" />
              </span>
              <span>
                <b>Aguardando confirmação</b>
                o pedido vale por 48 horas
              </span>
            </p>
          </div>
          <p className="mt-3 text-small text-tinta-700">Depois da confirmação: +5 pts pelo placar e +3 pela vitória.</p>
        </>
      ) : (
        <p className="lead">Não achei esse placar.</p>
      )}
      <Link className="btn p mt-4" href="/">
        Voltar pro início
      </Link>
      {match?.status === "pending" ? (
        <Link className="lnk" href={`/placar?point=${match.pointId}&corrigir=${match.id}`}>
          Corrigir placar
        </Link>
      ) : null}
    </FlowFrame>
  );
}

export function PlacarConfirmarScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const game = useGame();
  const match = game.state.matches.find((item) => item.id === params.get("id"));
  const recorder = match ? profileById(game.state, match.recordedBy) : undefined;
  const meOnThem = match && game.meId ? match.them.includes(game.meId) : true;
  const left = meOnThem ? match?.sets[0]?.them : match?.sets[0]?.us;
  const right = meOnThem ? match?.sets[0]?.us : match?.sets[0]?.them;
  const loss = meOnThem ? (match ? matchWinner(match.sets) === "us" : false) : false;
  return (
    <FlowFrame>
      <div className="relative">
        <FlowNav title="Confirmar placar" backHref="/" />
        <h1 className="text-h2 mt-4">{recorder?.name ?? "Alguém"} registrou uma partida com você. Tá certo?</h1>
        {match ? (
          <div className="card mt-4 p-4 text-center">
            <p className="score">
              {left} <i>×</i> {right}
            </p>
            <p className={`res mt-2 ${loss ? "loss" : "win"}`}>{loss ? "Derrota de vocês" : "Vitória de vocês"}</p>
            <p className="st2 pend mt-3">aguardando você</p>
          </div>
        ) : null}
        <button
          type="button"
          className="btn p mt-4"
          onClick={() => {
            if (!match) return;
            void game.confirmMatch(match.id).then(() => router.push("/"));
          }}
        >
          Confirmar placar
        </button>
        <Link className="btn s mt-2" href={`/placar?point=${match?.pointId ?? "arena-santista"}`}>
          Não foi esse placar
        </Link>
        <LevelSheet />
      </div>
    </FlowFrame>
  );
}
