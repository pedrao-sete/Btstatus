"use client";

import { CircleAlert, Clock, Info, Mail, MailCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { FlowFrame, FlowNav } from "@/components/flow-nav";
import { usePlaySession } from "@/components/play-session";
import { emailLooksComplete } from "@/lib/auth-mode";
import { playConfig } from "@/lib/play-config";
import { readLocalDb } from "@/lib/local-store";

export function LoginScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const session = usePlaySession();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [googleError, setGoogleError] = useState(false);
  const [sending, setSending] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const onOff = () => setOffline(!navigator.onLine);
    onOff();
    window.addEventListener("offline", onOff);
    window.addEventListener("online", onOff);
    return () => {
      window.removeEventListener("offline", onOff);
      window.removeEventListener("online", onOff);
    };
  }, []);

  const mode = session.mode;
  const signInRef = useRef(session.signInWithGoogleCredential);
  useEffect(() => {
    signInRef.current = session.signInWithGoogleCredential;
  });

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (mode !== "supabase" || !clientId) return;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      const google = (window as unknown as { google?: GoogleAccounts }).google;
      if (!google) return;
      google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          try {
            await signInRef.current(response.credential);
            router.push(next);
          } catch {
            setGoogleError(true);
          }
        },
      });
      const host = document.getElementById("google-btn");
      if (host) {
        google.accounts.id.renderButton(host, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "signin_with",
          width: 358,
        });
      }
    };
    document.body.appendChild(script);
    return () => {
      script.remove();
    };
  }, [mode, next, router]);

  async function submitEmail() {
    setGoogleError(false);
    if (!emailLooksComplete(email)) {
      setError("Esse e-mail parece incompleto. Exemplo: nome@email.com");
      return;
    }
    setError(null);
    if (!navigator.onLine) {
      setOffline(true);
      return;
    }
    setSending(true);
    try {
      await session.sendMagicLink(email.trim());
      const query = new URLSearchParams({ email: email.trim(), next });
      router.push(`/entrar/link-enviado?${query.toString()}`);
    } catch {
      setError("Não deu pra enviar o link. Tente de novo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <FlowFrame>
      {offline ? (
        <p className="offline-banner -mx-4 mb-3">Sem internet. Confira a conexão e tente de novo.</p>
      ) : null}
      {session.mode === "local" ? (
        <p className="dev-banner -mx-4 mb-3">Modo local — sem Supabase e sem Google de verdade.</p>
      ) : null}
      <Logo />
      <div className="herologin">
        <Image className="bg" src="/ilustracoes/cena-praia-sol.svg" alt="" fill unoptimized />
        <span className="free">grátis</span>
      </div>
      <h1 className="big">Bora jogar?</h1>
      <p className="lead">Veja o clima de cada point, quem tá lá e marque seu horário.</p>

      <div className="mt-5 flex flex-col gap-3">
        {session.mode === "supabase" && process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? (
          <div id="google-btn" className="flex min-h-14 items-center justify-center" />
        ) : (
          <button
            type="button"
            className="btn g"
            disabled={session.mode === "unconfigured"}
            onClick={() => {
              if (session.mode !== "local") return;
              session.signInLocalGoogle();
              router.push(next);
            }}
          >
            Entrar com Google
          </button>
        )}
        {session.mode === "unconfigured" ? (
          <p className="fine">Login ainda não configurado. Falta o projeto Supabase.</p>
        ) : null}
        {googleError ? (
          <p className="fine" style={{ color: "var(--color-nao-700)" }}>
            Não deu pra entrar com o Google. Tente de novo ou use o e-mail.
          </p>
        ) : null}

        <div className="divider">ou</div>

        <div className={`field ${error ? "err" : ""}`}>
          <label htmlFor="email">Seu e-mail</label>
          <input
            id="email"
            className="in w-full"
            placeholder="nome@email.com"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
          />
          {error ? (
            <p className="help">
              <CircleAlert size={18} strokeWidth={2.25} aria-hidden="true" />
              {error}
            </p>
          ) : null}
        </div>

        <button type="button" className="btn p" disabled={sending} onClick={() => void submitEmail()}>
          <Mail size={20} strokeWidth={2.25} aria-hidden="true" />
          {sending ? "Enviando…" : "Receber link no e-mail"}
        </button>
        <p className="fine">Sem senha e sem cartão. Só pedimos seu e-mail.</p>
        <div className="links">
          <Link href="/termos">Termos de uso</Link>
          <Link href="/privacidade">Privacidade</Link>
        </div>
      </div>
    </FlowFrame>
  );
}

export function LinkSentScreen() {
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const next = params.get("next") || "/";
  const session = usePlaySession();
  const router = useRouter();
  const [left, setLeft] = useState(playConfig.magicLinkResendMs);
  const [sentAt, setSentAt] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLeft(Math.max(0, playConfig.magicLinkResendMs - (Date.now() - sentAt)));
    }, 250);
    return () => window.clearInterval(timer);
  }, [sentAt]);

  const seconds = Math.ceil(left / 1000);
  const label =
    seconds > 0 ? `Reenviar link em ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : "Reenviar link";

  return (
    <FlowFrame>
      {session.mode === "local" ? (
        <p className="dev-banner -mx-4 mb-3">Modo local — o link não sai deste aparelho.</p>
      ) : null}
      <FlowNav title="Entrar" backHref={`/entrar?next=${encodeURIComponent(next)}`} />
      <div className="bigic mt-6" style={{ background: "var(--color-turquesa-100)" }}>
        <MailCheck size={56} strokeWidth={2.25} color="var(--color-bom-700)" aria-hidden="true" />
      </div>
      <h1 className="big" style={{ textAlign: "center" }}>
        Confira seu e-mail
      </h1>
      <p className="lead" style={{ textAlign: "center" }}>
        Mandamos um link pra <b>{email || "seu e-mail"}</b>. Toque nele neste celular pra entrar.
      </p>
      <div className="card tipcard mt-4">
        <p className="tip">
          <Clock size={20} strokeWidth={2.25} aria-hidden="true" />
          <span>O link vale por 15 minutos.</span>
        </p>
        <p className="tip">
          <Info size={20} strokeWidth={2.25} aria-hidden="true" />
          <span>Não chegou? Olhe a caixa de spam e a aba Promoções.</span>
        </p>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <a className="btn p" href="mailto:">
          Abrir app de e-mail
        </a>
        <button
          type="button"
          className={seconds > 0 ? "btn off" : "btn s"}
          disabled={seconds > 0}
          onClick={() => {
            void session.sendMagicLink(email);
            setSentAt(Date.now());
          }}
        >
          {label}
        </button>
        <Link className="lnk" href={`/entrar?next=${encodeURIComponent(next)}`}>
          Usar outro e-mail
        </Link>
        {session.mode === "local" ? (
          <button
            type="button"
            className="btn s"
            onClick={() => {
              const pending = readLocalDb().pending;
              if (!pending) return;
              router.push(`/entrar/callback?token=${pending.token}&next=${encodeURIComponent(next)}`);
            }}
          >
            Modo local: abrir o link neste aparelho
          </button>
        ) : null}
      </div>
    </FlowFrame>
  );
}

export function CallbackScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const session = usePlaySession();
  const status = params.get("status");
  const token = params.get("token");
  const next = params.get("next") || "/";
  const [view, setView] = useState<"working" | "expired" | "other" | "error">(
    status === "expired" ? "expired" : "working",
  );
  const finished = useRef(false);

  useEffect(() => {
    if (finished.current || status === "expired" || !session.ready) return;
    if (session.mode === "local" && token) {
      finished.current = true;
      const result = session.completeLocalLink(token);
      if (result === "ok") router.replace(next);
      else queueMicrotask(() => setView(result === "expired" ? "expired" : "other"));
      return;
    }
    if (session.mode === "supabase" && session.session) {
      finished.current = true;
      router.replace(next);
    }
  }, [next, router, session, status, token]);

  if (view === "expired") {
    return (
      <FlowFrame>
        <FlowNav title="Entrar" backHref="/entrar" />
        <h1 className="big">Esse link venceu</h1>
        <p className="lead">Peça um novo.</p>
        <Link className="btn p mt-6" href="/entrar">
          Receber novo link
        </Link>
      </FlowFrame>
    );
  }

  if (view === "other") {
    return (
      <FlowFrame>
        <FlowNav title="Entrar" backHref="/entrar" />
        <h1 className="big">Abra o link neste celular</h1>
        <p className="lead">Abra o link neste celular pra entrar.</p>
      </FlowFrame>
    );
  }

  return (
    <FlowFrame>
      <p className="lead">Entrando…</p>
    </FlowFrame>
  );
}

type GoogleAccounts = {
  accounts: {
    id: {
      initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void;
      renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
    };
  };
};
