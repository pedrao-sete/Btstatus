"use client";

import { Calendar, Link2, MapPin, Share2, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { FlowFrame, FlowNav } from "@/components/flow-nav";
import { useGame } from "@/components/game-provider";
import { LevelAvatar, playerXp } from "@/components/social-ui";
import { profileById, type SocialProfile } from "@/lib/demo-world";
import { levelForXp } from "@/lib/game";
import { playConfig } from "@/lib/play-config";
import { getPoint } from "@/lib/points";
import { APP_NAME } from "@/lib/brand";
import { usePlaySession } from "@/components/play-session";
import Link from "next/link";

export function AmigosScreen({ empty = false }: { empty?: boolean }) {
  const game = useGame();
  const session = usePlaySession();
  const me = game.meId;
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [found, setFound] = useState<SocialProfile | null>(null);
  const friends = game.state.friends.filter(
    (row) => row.status === "accepted" && me && (row.fromId === me || row.toId === me),
  );
  const pending = game.state.friends.filter((row) => row.status === "pending" && row.toId === me);
  const showEmpty = empty || friends.length === 0;
  const playing = game.state.presence.filter((row) => row.kind === "playing");
  const going = game.state.presence.filter((row) => row.kind === "intent");

  async function search() {
    const apelido = query.trim().toLowerCase();
    const profile = game.state.profiles.find((item) => item.apelido === apelido);
    setFound(profile ?? null);
    if (!profile) {
      setNotice("Ninguém com esse apelido");
      return;
    }
    const result = await game.sendRequest(apelido);
    if (result === "already") setNotice("Vocês já são amigos");
    else if (result === "sent") setNotice("pedido enviado");
    else if (result === "missing") setNotice("Ninguém com esse apelido");
    else setNotice(null);
  }

  async function share() {
    const payload = { title: APP_NAME, text: playConfig.invite.text, url: window.location.origin };
    if (navigator.share) {
      try {
        await navigator.share(payload);
        return;
      } catch {
        return;
      }
    }
    await navigator.clipboard.writeText(`${payload.text} ${payload.url}`);
    setToast("Link copiado");
  }

  if (!session.session) {
    return (
      <FlowFrame>
        <FlowNav title="Amigos" backHref="/" />
        <p className="lead">Entre pra adicionar amigos. Sem login, a lista fica vazia.</p>
        <Link className="btn p mt-4" href="/entrar?next=/amigos">
          Entrar
        </Link>
      </FlowFrame>
    );
  }

  return (
    <FlowFrame>
      {game.dev ? <p className="dev-banner -mx-4 mb-3">Modo local — dados de exemplo</p> : null}
      <FlowNav title="Amigos" backHref="/perfil" />
      {showEmpty ? (
        <>
          <h1 className="big mt-4 text-center">Bora chamar a galera?</h1>
          <p className="lead text-center">Com amigos você vê quem tá jogando e onde, e disputa o ranking com eles.</p>
        </>
      ) : null}
      <div className="mt-4 flex gap-2">
        <input
          className="in min-w-0 flex-1 rounded-[14px] border-2 border-borda-forte bg-branco px-4"
          placeholder="Adicionar por apelido"
          value={query}
          onChange={(event) => setQuery(event.target.value.toLowerCase())}
        />
        <button type="button" className="mbtn p" aria-label="Enviar pedido" onClick={() => void search()}>
          <UserPlus size={20} aria-hidden="true" />
        </button>
      </div>
      {notice ? <p className="mt-2 text-small text-tinta-700">{notice}</p> : null}
      {found && notice === "pedido enviado" ? (
        <div className="prs">
          <LevelAvatar doll={found.doll} avatar={found.avatar} xp={playerXp(game.state, found.id)} size={52} />
          <span className="nm">{found.name}</span>
        </div>
      ) : null}
      <button type="button" className="btn s mt-3" onClick={() => void share()}>
        <Link2 size={18} aria-hidden="true" />
        Convidar por link
      </button>
      {showEmpty ? (
        <section className="card mt-4 p-4">
          <p className="mt-3 text-body">{playConfig.invite.text}</p>
          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              className="btn s"
              onClick={() => {
                void navigator.clipboard.writeText(`${playConfig.invite.text} ${window.location.origin}`);
                setToast("Link copiado");
              }}
            >
              Copiar link
            </button>
            <button type="button" className="btn p" onClick={() => void share()}>
              <Share2 size={18} aria-hidden="true" />
              Compartilhar
            </button>
          </div>
        </section>
      ) : (
        <>
          {pending.length > 0 ? (
            <>
              <h2 className="s mt-5">Pedidos pendentes</h2>
              <div className="card mt-2">
                {pending.map((row) => {
                  const person = profileById(game.state, row.fromId);
                  if (!person) return null;
                  const xp = playerXp(game.state, person.id);
                  const level = levelForXp(xp).current;
                  return (
                    <div key={row.id} className="prs">
                      <LevelAvatar doll={person.doll} avatar={person.avatar} xp={xp} size={52} />
                      <span>
                        <span className="nm block">{person.name}</span>
                        <span className="sb2">
                          @{person.apelido} · Nível {level.n}
                        </span>
                      </span>
                      <button type="button" className="mbtn p" onClick={() => void game.accept(row.id)}>
                        Aceitar
                      </button>
                      <button type="button" className="nbk" aria-label="Recusar" onClick={() => void game.decline(row.id)}>
                        <X size={18} aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : null}
          <h2 className="s mt-5">Jogando agora</h2>
          <div className="card mt-2">
            {[...playing, ...going].map((row) => {
              const person = profileById(game.state, row.playerId);
              if (!person || person.id === me) return null;
              const point = getPoint(row.pointId);
              const hour = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23" }).format(new Date(row.at));
              return (
                <div key={`${row.playerId}-${row.kind}`} className="prs">
                  <LevelAvatar doll={person.doll} avatar={person.avatar} xp={playerXp(game.state, person.id)} size={52} />
                  <span>
                    <span className="nm">
                      {person.name}
                      {row.kind === "playing" ? <span className="now">agora</span> : null}
                    </span>
                    <span className="sb2">
                      {row.kind === "playing" ? <MapPin size={14} aria-hidden="true" /> : <Calendar size={14} aria-hidden="true" />}
                      {row.kind === "playing" ? `${point?.name} · desde ${hour}h` : `vai às ${hour}h · ${point?.name}`}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
      {toast ? <p className="mt-3 text-small text-otimo-700">{toast}</p> : null}
    </FlowFrame>
  );
}
