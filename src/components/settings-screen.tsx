"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FlowFrame, FlowNav } from "@/components/flow-nav";
import { PrivateFields } from "@/components/private-fields";
import { useGame } from "@/components/game-provider";
import { usePlaySession } from "@/components/play-session";
import { EMPTY_PRIVATE, profileById, type PrivateProfile } from "@/lib/demo-world";
import { AvatarBuilder } from "@/components/avatar-builder";
import { dollFromAvatar, encodeAvatarConfig, resolveAvatarConfig, type AvatarConfig } from "@/lib/avatar-modular";
import { nicknameProblem, SKILL_LABEL, SKILLS, type Skill, type SkillLevel } from "@/lib/game";
import { POINTS } from "@/lib/points";

export function SettingsScreen() {
  const game = useGame();
  const session = usePlaySession();
  const router = useRouter();
  const me = game.meId ? profileById(game.state, game.meId) : undefined;
  const assessment = game.state.assessments.find((row) => row.playerId === game.meId);
  const [apelido, setApelido] = useState(me?.apelido ?? "");
  const [avatar, setAvatar] = useState<AvatarConfig>(() => resolveAvatarConfig(me?.avatar, me?.doll));
  const [skills, setSkills] = useState<Record<Skill, SkillLevel>>(
    assessment?.skills ?? { saque: 2, defesa: 2, rede: 2, resistencia: 2 },
  );
  const [priv, setPriv] = useState<PrivateProfile>(game.state.minePrivate ?? EMPTY_PRIVATE);
  const [note, setNote] = useState<string | null>(null);

  if (!session.session || !me) {
    return (
      <FlowFrame>
        <FlowNav title="Configurações" backHref="/perfil" />
        <p className="lead">Entre pra editar seu perfil.</p>
        <Link className="btn p mt-4" href="/entrar?next=/configuracoes">
          Entrar
        </Link>
      </FlowFrame>
    );
  }

  return (
    <FlowFrame>
      <FlowNav title="Configurações" backHref="/perfil" />
      <label className="field mt-4">
        <span>Apelido</span>
        <input className="in w-full" value={apelido} onChange={(event) => setApelido(event.target.value.toLowerCase())} />
      </label>
      <h2 className="s mt-5">Personagem</h2>
      <AvatarBuilder value={avatar} onChange={setAvatar} />
      <h2 className="s mt-5">Autoavaliação</h2>
      <p className="text-caption text-tinta-600">Não entra em pontos nem no ranking.</p>
      {SKILLS.map((skill) => (
        <div key={skill} className="mt-2 flex items-center justify-between gap-2">
          <span className="text-small">{SKILL_LABEL[skill]}</span>
          <span className="flex gap-1">
            {([1, 2, 3] as const).map((level) => (
              <button
                key={level}
                type="button"
                className={`chip ${skills[skill] === level ? "bg-tinta-900 text-white" : ""}`}
                onClick={() => setSkills((current) => ({ ...current, [skill]: level }))}
              >
                {level}
              </button>
            ))}
          </span>
        </div>
      ))}
      <h2 className="s mt-5">Point favorito</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {POINTS.map((point) => (
          <button
            key={point.id}
            type="button"
            className={`chip ${game.state.favoritePointId === point.id ? "bg-tinta-900 text-white" : ""}`}
            onClick={() => void game.setFavorite(point.id)}
          >
            {point.name}
          </button>
        ))}
      </div>
      <h2 className="s mt-5">Dados opcionais</h2>
      <PrivateFields value={priv} onChange={setPriv} />
      <button
        type="button"
        className="btn p mt-4"
        onClick={() => {
          const problem = nicknameProblem(apelido);
          if (problem) {
            setNote(problem);
            return;
          }
          void game
            .saveProfile(apelido, dollFromAvatar(avatar), encodeAvatarConfig(avatar))
            .then(() => game.savePrivate(priv))
            .then(() => {
              game.saveSkills(skills, assessment?.estilo ?? "");
              setNote("Salvo.");
            })
            .catch(() => setNote("Não deu pra salvar agora."));
        }}
      >
        Salvar
      </button>
      {note ? <p className="mt-2 text-small text-tinta-700">{note}</p> : null}
      <button
        type="button"
        className="btn s mt-4"
        onClick={() => {
          void session.signOut().then(() => router.replace("/"));
        }}
      >
        Sair da conta
      </button>
      <div className="mt-4 flex flex-col gap-2">
        <Link className="lnk" href="/termos">
          Termos de uso
        </Link>
        <Link className="lnk" href="/privacidade">
          Política de privacidade
        </Link>
      </div>
    </FlowFrame>
  );
}
