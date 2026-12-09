/**
 * Play-hour verdict. These numbers are proposals — change them here.
 *
 * Bands are continuous: a value just above a cutoff falls in the next band.
 * Wind never reaches "não recomendado" by itself; above 35 km/h it stays
 * "arriscado". Cloud cover never goes past "bom".
 * A covered court ignores rain. Wind, temperature, and cloud still count.
 */

export const VERDICT_LEVELS = ["otimo", "bom", "arriscado", "nao_recomendado"] as const;

export type VerdictLevel = (typeof VERDICT_LEVELS)[number];

export const VERDICT_LABEL: Record<VerdictLevel, string> = {
  otimo: "ótimo pra play",
  bom: "bom pra play",
  arriscado: "arriscado",
  nao_recomendado: "não recomendado",
};

export const VERDICT_RANK: Record<VerdictLevel, number> = {
  otimo: 0,
  bom: 1,
  arriscado: 2,
  nao_recomendado: 3,
};

export const verdictRules = {
  windKmh: {
    otimoMax: 12,
    bomMax: 20,
    /** Above this would be "não recomendado", but wind is capped. */
    arriscadoMax: 35,
  },
  rainMmPerHour: {
    otimoMax: 0,
    bomMax: 0.2,
    /** Strictly below this is "arriscado"; this value and above is "não recomendado". */
    naoMin: 1,
  },
  tempC: {
    bomColdMin: 18,
    otimoMin: 22,
    otimoMax: 30,
    arriscadoHotMin: 35,
    naoMin: 38,
  },
  cloudCoverPercent: {
    otimoMax: 40,
  },
} as const;

export type PlaySample = {
  windKmh: number;
  rainMmPerHour: number;
  temperatureC: number;
  cloudCoverPercent: number;
};

export type VerdictFactor = "wind" | "rain" | "temperature" | "cloud";

export type VerdictResult = {
  level: VerdictLevel;
  label: string;
  factors: Record<VerdictFactor, VerdictLevel>;
  /** Factors that land on the final level. Empty when everything is ótimo. */
  limiting: VerdictFactor[];
  /** Rain is scored but left out of the final level when the court is covered. */
  ignored: VerdictFactor[];
};

export function worstLevel(levels: VerdictLevel[]): VerdictLevel {
  return levels.reduce((worst, level) =>
    VERDICT_RANK[level] > VERDICT_RANK[worst] ? level : worst,
  );
}

export function scoreWind(windKmh: number): VerdictLevel {
  const { otimoMax, bomMax } = verdictRules.windKmh;
  if (windKmh <= otimoMax) return "otimo";
  if (windKmh <= bomMax) return "bom";
  return "arriscado";
}

export function scoreRain(rainMmPerHour: number): VerdictLevel {
  const { otimoMax, bomMax, naoMin } = verdictRules.rainMmPerHour;
  if (rainMmPerHour <= otimoMax) return "otimo";
  if (rainMmPerHour <= bomMax) return "bom";
  if (rainMmPerHour < naoMin) return "arriscado";
  return "nao_recomendado";
}

export function scoreTemperature(temperatureC: number): VerdictLevel {
  const { bomColdMin, otimoMin, otimoMax, arriscadoHotMin, naoMin } = verdictRules.tempC;
  if (temperatureC >= naoMin) return "nao_recomendado";
  if (temperatureC >= arriscadoHotMin || temperatureC < bomColdMin) return "arriscado";
  if (temperatureC >= otimoMin && temperatureC <= otimoMax) return "otimo";
  return "bom";
}

export function scoreCloud(cloudCoverPercent: number): VerdictLevel {
  if (cloudCoverPercent <= verdictRules.cloudCoverPercent.otimoMax) return "otimo";
  return "bom";
}

export function verdictForSample(
  sample: PlaySample,
  options?: { covered?: boolean },
): VerdictResult {
  const covered = options?.covered ?? false;
  const factors: Record<VerdictFactor, VerdictLevel> = {
    wind: scoreWind(sample.windKmh),
    rain: scoreRain(sample.rainMmPerHour),
    temperature: scoreTemperature(sample.temperatureC),
    cloud: scoreCloud(sample.cloudCoverPercent),
  };
  const ignored: VerdictFactor[] = covered ? ["rain"] : [];
  const counted = (Object.keys(factors) as VerdictFactor[]).filter(
    (factor) => !ignored.includes(factor),
  );
  const level = worstLevel(counted.map((factor) => factors[factor]));
  const limiting =
    level === "otimo" ? [] : counted.filter((factor) => factors[factor] === level);

  return {
    level,
    label: VERDICT_LABEL[level],
    factors,
    limiting,
    ignored,
  };
}
