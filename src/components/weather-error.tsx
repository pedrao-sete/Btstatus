"use client";

import { CloudOff } from "lucide-react";

export function WeatherError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-lg border-[1.5px] border-areia-200 bg-branco p-4 shadow-card"
    >
      <div className="flex items-start gap-3">
        <CloudOff className="mt-0.5 shrink-0 text-perigo-700" size={24} strokeWidth={2.25} aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-h3">Clima indisponível</p>
          <p className="mt-1 text-body text-tinta-700">
            Não deu para consultar o Open-Meteo. Nada aqui é previsão inventada.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 flex h-12 w-full items-center justify-center rounded-[14px] bg-mar-700 text-cta text-white"
      >
        Tentar de novo
      </button>
    </div>
  );
}
