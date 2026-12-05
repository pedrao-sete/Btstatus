import type { VerdictLevel } from "./verdict-rules";

/**
 * On-screen copy for the four bands. Scoring stays in verdict-rules.ts.
 * These strings are the approved masculine labels ("pro", not "pra").
 */
export const BAND_LABEL: Record<VerdictLevel, string> = {
  otimo: "ótimo pro play",
  bom: "bom pro play",
  arriscado: "arriscado",
  nao_recomendado: "não recomendado",
};

export const BAND_METER: Record<VerdictLevel, 1 | 2 | 3 | 4> = {
  otimo: 4,
  bom: 3,
  arriscado: 2,
  nao_recomendado: 1,
};

export type BandClass = "otimo" | "bom" | "arriscado" | "nao";

export function bandClass(level: VerdictLevel): BandClass {
  if (level === "nao_recomendado") return "nao";
  return level;
}

export function sceneName(rainMmPerHour: number, cloudCoverPercent: number): "sol" | "nublado" | "chuva" {
  if (rainMmPerHour > 0.2) return "chuva";
  if (cloudCoverPercent > 40) return "nublado";
  return "sol";
}

export function sceneSrc(place: "praia" | "arena", rainMmPerHour: number, cloudCoverPercent: number): string {
  return `/ilustracoes/cena-${place}-${sceneName(rainMmPerHour, cloudCoverPercent)}.svg`;
}
