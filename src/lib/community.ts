/** Minimum people in a bucket before an aggregate is shown. Keeps one person from being identifiable. */
export const COMMUNITY_MIN_SAMPLE = 5;

export type CommunityStats = {
  ageSample: number;
  averageAge: number | null;
  regionSample: number;
  topRegion: string | null;
  topRegionCount: number | null;
};

export function ageYears(birthDate: string, now: Date): number | null {
  const born = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(born.getTime())) return null;
  let age = now.getFullYear() - born.getFullYear();
  const month = now.getMonth() - born.getMonth();
  if (month < 0 || (month === 0 && now.getDate() < born.getDate())) age -= 1;
  if (age < 0 || age > 120) return null;
  return age;
}

export function communityFromSamples(input: {
  ages: number[];
  regions: string[];
}): CommunityStats {
  const ageSample = input.ages.length;
  const averageAge =
    ageSample >= COMMUNITY_MIN_SAMPLE
      ? Math.round(input.ages.reduce((sum, age) => sum + age, 0) / ageSample)
      : null;
  const counts = new Map<string, number>();
  for (const region of input.regions) {
    if (!region) continue;
    counts.set(region, (counts.get(region) ?? 0) + 1);
  }
  let topRegion: string | null = null;
  let topRegionCount = 0;
  for (const [region, count] of counts) {
    if (count > topRegionCount) {
      topRegion = region;
      topRegionCount = count;
    }
  }
  const regionSample = input.regions.filter(Boolean).length;
  const regionReady = regionSample >= COMMUNITY_MIN_SAMPLE && topRegionCount >= COMMUNITY_MIN_SAMPLE;
  return {
    ageSample,
    averageAge,
    regionSample,
    topRegion: regionReady ? topRegion : null,
    topRegionCount: regionReady ? topRegionCount : null,
  };
}

/** Public profile rows must never carry birth date or gender. */
export function publicProfileSafe(row: Record<string, unknown>): boolean {
  return !("birth_date" in row) && !("birthDate" in row) && !("gender" in row);
}
