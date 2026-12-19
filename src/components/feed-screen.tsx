"use client";

import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { usePlaySession } from "@/components/play-session";
import { Logo } from "@/components/logo";
import { LevelAvatar, playerXp } from "@/components/social-ui";
import { profileById } from "@/lib/demo-world";
import { buildFeed } from "@/lib/feed";
import { COMMUNITY_MIN_SAMPLE } from "@/lib/community";

export function FeedScreen() {
  const session = usePlaySession();
  const game = useGame();
  const signedIn = Boolean(session.session);
  const feed = signedIn ? buildFeed(game.state, game.meId) : [];
  const friendCount = game.meId
    ? game.state.friends.filter((row) => row.status === "accepted" && (row.fromId === game.meId || row.toId === game.meId)).length
    : 0;

  return (
    <AppShell>
      <div className="px-4 pt-4 pb-8">
        <div className="flex h-12 items-center">
          <Logo />
        </div>
        <h1 className="text-h1 mt-3">Feed</h1>
        <p className="lead">O que seus amigos fizeram de verdade: check-in, partida e intenção de jogar.</p>

        {!session.ready || !game.ready ? <p className="mt-4 text-small text-tinta-600">Carregando…</p> : null}

        {session.ready && game.ready && !signedIn ? (
          <section className="card mt-4 p-4">
            <p className="text-body">Entre pra ver a atividade dos seus amigos. Sem login, o feed fica vazio.</p>
            <Link className="btn p mt-3" href="/entrar?next=/">
              Entrar
            </Link>
            <Link className="btn s mt-2" href="/points">
              Ver os points
            </Link>
          </section>
        ) : null}

        {session.ready && game.ready && signedIn && friendCount === 0 ? (
          <section className="card mt-4 p-4">
            <p className="text-body">Você ainda não tem amigos no app. Sem amizade aceita, não há atividade pra mostrar.</p>
            <Link className="btn p mt-3" href="/amigos">
              Adicionar amigos
            </Link>
            <Link className="btn s mt-2" href="/points">
              Ver os points
            </Link>
          </section>
        ) : null}

        {session.ready && game.ready && signedIn && friendCount > 0 && feed.length === 0 ? (
          <section className="card mt-4 p-4">
            <p className="text-body">Seus amigos ainda não fizeram check-in, não registraram partida e não marcaram jogo.</p>
            <Link className="btn s mt-3" href="/points">
              Ver os points
            </Link>
          </section>
        ) : null}

        {feed.length > 0 ? (
          <ul className="mt-4 flex flex-col gap-3">
            {feed.map((item) => {
              const person = profileById(game.state, item.playerId);
              return (
                <li key={item.id} className={`card p-3.5 ${item.highlight ? "border-sol-400" : ""}`}>
                  <div className="flex items-start gap-3">
                    {person ? <LevelAvatar doll={person.doll} xp={playerXp(game.state, person.id)} size={52} /> : null}
                    <div>
                      <p className="text-body">{item.text}</p>
                      {item.highlight ? <p className="mt-1 text-caption text-tinta-700">No seu point favorito</p> : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}

        {signedIn ? <CommunityCard /> : null}

        <div className="mt-6 flex flex-col gap-2">
          <Link className="btn p" href="/check-in">
            Fazer check-in
          </Link>
          <Link className="btn s" href="/points">
            Ver clima dos points
          </Link>
        </div>
      </div>
    </AppShell>
  );
}

function CommunityCard() {
  const game = useGame();
  const stats = game.community;
  return (
    <section className="card mt-5 p-4">
      <h2 className="text-h3">A galera</h2>
      <p className="mt-1 text-caption text-tinta-600">Só números somados. Ninguém aparece com idade ou gênero.</p>
      {game.communityNote ? <p className="mt-2 text-small text-tinta-700">{game.communityNote}</p> : null}
      {!game.communityNote && stats && stats.averageAge === null ? (
        <p className="mt-2 text-small text-tinta-700">
          Ainda não há dados suficientes pra média de idade. Precisa de pelo menos {COMMUNITY_MIN_SAMPLE} pessoas que informaram a data, e hoje são {stats.ageSample}.
        </p>
      ) : null}
      {!game.communityNote && stats?.averageAge !== null && stats?.averageAge !== undefined ? (
        <p className="mt-2 text-body">Média de idade de quem informou: {stats.averageAge} anos.</p>
      ) : null}
      {!game.communityNote && stats && !stats.topRegion ? (
        <p className="mt-2 text-small text-tinta-700">
          Ainda não há dados suficientes pra região mais ativa. Precisa de pelo menos {COMMUNITY_MIN_SAMPLE} check-ins com região.
        </p>
      ) : null}
      {!game.communityNote && stats?.topRegion ? (
        <p className="mt-2 text-body">Região com mais check-ins: {stats.topRegion}.</p>
      ) : null}
    </section>
  );
}
