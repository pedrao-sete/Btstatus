"use client";

import { CloudRain, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { usePlaySession } from "@/components/play-session";
import { useClientNow } from "@/components/use-client-now";
import { browserSupabase } from "@/lib/supabase-browser";
import {
  crowdHeadline,
  crowdPill,
  readLocalReports,
  summarizeReports,
  writeLocalReport,
  type WeatherCondition,
  type WeatherReport,
  type WeatherSummary,
} from "@/lib/weather-reports";

export function useCrowdReports() {
  const [reports, setReports] = useState<WeatherReport[]>([]);
  const [tableReady, setTableReady] = useState(true);

  const reload = useCallback(async () => {
    try {
      const response = await fetch("/api/weather-reports", { cache: "no-store" });
      const data = (await response.json()) as { reports?: WeatherReport[]; tableReady?: boolean };
      const remote = data.reports ?? [];
      const local = readLocalReports();
      setTableReady(data.tableReady !== false);
      setReports(data.tableReady === false ? local : mergeReports(remote, local));
    } catch {
      setTableReady(false);
      setReports(readLocalReports());
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { reports, tableReady, reload, setReports };
}

export function CrowdPill({ summary }: { summary: WeatherSummary | null }) {
  if (!summary) return null;
  return (
    <p className="mt-2 inline-flex max-w-full rounded-full border-2 border-tinta-900 bg-sol-100 px-2.5 py-1 text-[13px] leading-4 font-bold text-tinta-900">
      {crowdPill(summary)}
    </p>
  );
}

export function CrowdWeather({
  pointId,
  reports,
  onReports,
}: {
  pointId: string;
  reports: WeatherReport[];
  onReports: (reports: WeatherReport[]) => void;
}) {
  const session = usePlaySession();
  const router = useRouter();
  const [note, setNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const now = useClientNow();
  const summary = now ? summarizeReports(reports, pointId, now) : null;

  async function send(condition: WeatherCondition) {
    if (!session.session) {
      setNote("Entre pra avisar a galera como tá aí");
      router.push(`/entrar?next=${encodeURIComponent(`/points/${pointId}`)}`);
      return;
    }
    setSaving(true);
    setNote(null);
    const localReport: WeatherReport = {
      id: `local-${session.session.id}-${pointId}`,
      pointId,
      userId: session.session.id,
      condition,
      createdAt: new Date().toISOString(),
    };
    try {
      const token = (await browserSupabase()?.auth.getSession())?.data.session?.access_token;
      const response = await fetch("/api/weather-reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ pointId, condition }),
      });
      const data = (await response.json()) as { saved?: boolean; tableReady?: boolean };
      if (data.tableReady === false) {
        onReports(writeLocalReport(localReport));
        setNote("Salvo só aqui por enquanto — falta rodar a migration no Supabase");
        return;
      }
      if (!response.ok || !data.saved) {
        setNote("Não deu pra avisar a galera agora.");
        return;
      }
      const refreshed = await fetch(`/api/weather-reports?pointId=${encodeURIComponent(pointId)}`, { cache: "no-store" });
      const payload = (await refreshed.json()) as { reports?: WeatherReport[] };
      const others = reports.filter((item) => item.pointId !== pointId);
      onReports([...others, ...(payload.reports ?? [])]);
    } catch {
      onReports(writeLocalReport(localReport));
      setNote("Salvo só aqui por enquanto — falta rodar a migration no Supabase");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card p-4">
      <h2 className="text-h3">Na areia agora</h2>
      {summary ? (
        <p className="mt-2 text-body-strong text-tinta-900">{crowdHeadline(summary)}</p>
      ) : (
        <p className="mt-2 text-small text-tinta-700">Ainda não tem relato da galera nesta última hora.</p>
      )}
      <p className="mt-3 text-small font-semibold text-tinta-900">Tá lá agora? Avisa a galera:</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void send("sol")}
          className="flex min-h-12 items-center justify-center gap-1 rounded-[14px] border-2 border-tinta-900 bg-sol-100 px-1.5 text-[13px] leading-4 font-bold whitespace-nowrap text-tinta-900"
        >
          <Sun size={18} strokeWidth={2.25} aria-hidden="true" />
          Tá sol / jogável
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => void send("chuva")}
          className="flex min-h-12 items-center justify-center gap-1 rounded-[14px] border-2 border-tinta-900 bg-chuva-100 px-1.5 text-[13px] leading-4 font-bold whitespace-nowrap text-tinta-900"
        >
          <CloudRain size={18} strokeWidth={2.25} aria-hidden="true" />
          Tá chovendo
        </button>
      </div>
      {note ? <p className="mt-2 text-small text-tinta-700">{note}</p> : null}
    </section>
  );
}

function mergeReports(remote: WeatherReport[], local: WeatherReport[]): WeatherReport[] {
  const seen = new Set(remote.map((item) => `${item.userId}:${item.pointId}`));
  return [...remote, ...local.filter((item) => !seen.has(`${item.userId}:${item.pointId}`))];
}
