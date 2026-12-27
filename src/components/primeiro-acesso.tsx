"use client";

import { AtSign, CircleCheck, LoaderCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FlowFrame } from "@/components/flow-nav";
import { useGame } from "@/components/game-provider";
import { usePlaySession } from "@/components/play-session";
import { DOLLS, EMPTY_PRIVATE, type DollId, type PrivateProfile } from "@/lib/demo-world";
import { nicknameProblem, nicknameSuggestions } from "@/lib/game";
import { PrivateFields } from "@/components/private-fields";
import { SESSION_EXPIRED_MESSAGE, profileSaveMessage } from "@/lib/profile-save";

export function PrimeiroAcessoScreen() {
  const game = useGame();
  const session = usePlaySession();
  const router = useRouter();
  const [apelido, setApelido] = useState("");
  const [doll, setDoll] = useState<DollId>(DOLLS[0].id);
  const [checked, setChecked] = useState<string | null>(null);
  const [priv, setPriv] = useState<PrivateProfile>(EMPTY_PRIVATE);
  const [showOptional, setShowOptional] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const issue = apelido ? nicknameProblem(apelido) : null;

  useEffect(() => {
    if (!saveError) return;
    errorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [saveError]);

  useEffect(() => {
    if (!apelido || issue) return;
    const timer = window.setTimeout(() => setChecked(apelido), 400);
    return () => window.clearTimeout(timer);
  }, [apelido, issue]);

  const phase = !apelido ? "idle" : issue ? "invalid" : checked === apelido ? (game.nickFree(apelido) ? "free" : "taken") : "checking";
  const problem = phase === "invalid" ? issue : phase === "taken" ? `@${apelido} já existe. Que tal um destes?` : null;

  const suggestions = phase === "taken" ? nicknameSuggestions(apelido, game.nickFree) : [];
  const ready = phase === "free" && Boolean(doll) && !saving;
  const label = saving ? "Salvando..." : !apelido || phase !== "free" ? "Escolha um apelido livre" : "Bora jogar!";
  const blockedReason =
    saving || ready
      ? null
      : !apelido
        ? "Digite um apelido livre para continuar."
        : phase === "checking"
          ? "Conferindo se o apelido está livre…"
          : phase !== "free"
            ? "Escolha um apelido livre para continuar."
            : null;

  async function saveAndGo() {
    if (!ready) return;
    setSaveError(null);
    if (!session.session || !game.meId) {
      setSaveError(SESSION_EXPIRED_MESSAGE);
      return;
    }
    setSaving(true);
    try {
      await game.saveProfile(apelido, doll);
      try {
        await game.savePrivate(priv);
      } catch {
        /* Optional private fields must not block the profile. */
      }
      router.replace("/perfil");
    } catch (error) {
      setSaveError(profileSaveMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <FlowFrame>
      {game.dev ? <p className="dev-banner -mx-4 mb-3">Modo local</p> : null}
      <h1 className="text-h1">Como te chamam?</h1>
      <p className="lead">Seu apelido aparece pros amigos e no ranking.</p>
      <div className={`field mt-4 ${phase === "taken" || phase === "invalid" ? "err" : ""} ${phase === "free" ? "ok" : ""}`}>
        <label htmlFor="apelido">Apelido</label>
        <span className="in w-full gap-2 focus-within:border-tinta-900">
          <AtSign size={18} className="shrink-0 select-none" aria-hidden="true" />
          <input
            id="apelido"
            className="min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-[17px] text-tinta-900 shadow-none outline-none focus:outline-none focus-visible:outline-none"
            style={{ outline: "none", boxShadow: "none" }}
            value={apelido}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(event) => setApelido(event.target.value.toLowerCase())}
          />
          {phase === "checking" ? <LoaderCircle className="shrink-0 animate-spin" size={20} aria-hidden="true" /> : null}
          {phase === "free" ? <CircleCheck className="shrink-0" size={20} color="var(--color-otimo-700)" aria-hidden="true" /> : null}
        </span>
        <p className="fine">3 a 20 caracteres: letras minúsculas, números, ponto e _</p>
        {phase === "free" ? <p className="help">@{apelido} tá livre</p> : null}
        {problem ? <p className="help">{problem}</p> : null}
        {suggestions.length > 0 ? (
          <div className="sugs">
            {suggestions.map((idea) => (
              <button key={idea} type="button" className="chip" onClick={() => setApelido(idea)}>
                @{idea}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <h2 className="s mt-6">Escolha seu boneco</h2>
      <p className="text-caption text-tinta-600">dá pra trocar depois</p>
      <div className="bng">
        {DOLLS.map((item) => (
          <button key={item.id} type="button" className={`bn ${doll === item.id ? "on" : ""}`} onClick={() => setDoll(item.id)}>
            <Image src={`/avatares/${item.id}-busto-128.png`} alt="" width={112} height={112} unoptimized />
            {item.name}
            {doll === item.id ? <span className="ck">✓</span> : null}
          </button>
        ))}
      </div>
      <button type="button" className="lnk mt-4" onClick={() => setShowOptional((open) => !open)}>
        {showOptional ? "Esconder dados opcionais" : "Dados opcionais, se quiser"}
      </button>
      {showOptional ? <PrivateFields value={priv} onChange={setPriv} /> : null}
      {blockedReason ? <p className="mt-4 text-small text-tinta-700">{blockedReason}</p> : null}
      {saveError ? (
        <div className="mt-4" role="alert" ref={errorRef}>
          <p className="help">{saveError}</p>
          {saveError === SESSION_EXPIRED_MESSAGE ? (
            <Link className="btn p mt-3" href="/entrar?next=/primeiro-acesso">
              Entrar de novo
            </Link>
          ) : null}
        </div>
      ) : null}
      <button
        type="button"
        className={`btn mt-4 ${ready ? "p" : "off"}`}
        disabled={!ready}
        onClick={() => {
          void saveAndGo();
        }}
      >
        {label}
      </button>
    </FlowFrame>
  );
}
