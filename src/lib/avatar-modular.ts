import { AVATAR_MANIFEST, AVATAR_SVG_LAYERS, BG_CLIP_ID, type AvatarLayerPath } from "./avatar-builder-assets";
import type { DollId } from "./demo-world";

export type AvatarGender = "homem" | "mulher";
export type AvatarBody = "magro" | "medio" | "forte";

export type AvatarConfig = {
  gender: AvatarGender;
  body: AvatarBody;
  hair: string;
  outfit: string;
  bg: string | null;
  racket: "raquete" | null;
  eyewear: string | null;
  headwear: string | null;
  detail: string | null;
  skin: string;
  hairColor: string;
  outfitPrimary: string;
  outfitSecondary: string;
  accent: string;
  racketColor: string;
};

export type AvatarLayer = {
  id: string;
  path: AvatarLayerPath;
  html: string;
};

const GENDERS: AvatarGender[] = ["homem", "mulher"];
const BODIES: AvatarBody[] = ["magro", "medio", "forte"];

export const DEFAULT_AVATAR: AvatarConfig = {
  gender: "homem",
  body: "medio",
  hair: "surfista",
  outfit: "regata",
  bg: "sol",
  racket: "raquete",
  eyewear: null,
  headwear: "bone",
  detail: null,
  skin: "#E8B48A",
  hairColor: "#3B2820",
  outfitPrimary: "#FF6B4A",
  outfitSecondary: "#0A4A8F",
  accent: "#0F5FB0",
  racketColor: "#FFC21A",
};

const LEGACY: Record<string, AvatarConfig> = {
  rafa: { ...DEFAULT_AVATAR, hair: "curto", headwear: "bone", bg: "sol" },
  "bone-coral": { ...DEFAULT_AVATAR, hair: "curto", headwear: "bone", bg: "sol" },
  lu: {
    ...DEFAULT_AVATAR,
    gender: "mulher",
    hair: "rabo",
    outfit: "top-saia",
    headwear: "viseira",
    outfitPrimary: "#0F5FB0",
    outfitSecondary: "#FFC21A",
    bg: "mar",
  },
  "viseira-azul": {
    ...DEFAULT_AVATAR,
    gender: "mulher",
    hair: "rabo",
    outfit: "top-saia",
    headwear: "viseira",
    outfitPrimary: "#0F5FB0",
    outfitSecondary: "#FFC21A",
    bg: "mar",
  },
  carol: {
    ...DEFAULT_AVATAR,
    gender: "mulher",
    hair: "chanel",
    outfit: "regata-shorts",
    headwear: "viseira",
    outfitPrimary: "#2E7D3C",
    outfitSecondary: "#FF6B4A",
    bg: "areia",
  },
  "viseira-verde": {
    ...DEFAULT_AVATAR,
    gender: "mulher",
    hair: "chanel",
    outfit: "regata-shorts",
    headwear: "viseira",
    outfitPrimary: "#2E7D3C",
    outfitSecondary: "#FF6B4A",
    bg: "areia",
  },
  biel: {
    ...DEFAULT_AVATAR,
    hair: "fade",
    outfit: "camiseta",
    headwear: "viseira",
    outfitPrimary: "#FFC21A",
    outfitSecondary: "#0A4A8F",
    bg: "quadra",
  },
  "viseira-amarela": {
    ...DEFAULT_AVATAR,
    hair: "fade",
    outfit: "camiseta",
    headwear: "viseira",
    outfitPrimary: "#FFC21A",
    outfitSecondary: "#0A4A8F",
    bg: "quadra",
  },
};

function hairIds(gender: AvatarGender): string[] {
  return AVATAR_MANIFEST.options.hair[gender].map((item) => item.id);
}

function outfitIds(gender: AvatarGender): string[] {
  return AVATAR_MANIFEST.options.outfit[gender].map((item) => item.id);
}

function paletteIndex(list: readonly { hex?: string; primary?: string }[], value: string, key: "hex" | "primary"): number {
  const index = list.findIndex((item) => item[key] === value);
  return index >= 0 ? index : 0;
}

function paletteHex(list: readonly { hex: string }[], index: number, fallback: string): string {
  return list[index]?.hex ?? fallback;
}

export function hairOptions(gender: AvatarGender) {
  return AVATAR_MANIFEST.options.hair[gender];
}

export function outfitOptions(gender: AvatarGender) {
  return AVATAR_MANIFEST.options.outfit[gender];
}

export function withGender(config: AvatarConfig, gender: AvatarGender): AvatarConfig {
  if (config.gender === gender) return config;
  return {
    ...config,
    gender,
    hair: hairIds(gender)[0] ?? config.hair,
    outfit: outfitIds(gender)[0] ?? config.outfit,
  };
}

export function normalizeAvatarConfig(input: Partial<AvatarConfig> | null | undefined): AvatarConfig {
  const gender: AvatarGender = input?.gender === "mulher" ? "mulher" : "homem";
  const body: AvatarBody = input?.body === "magro" || input?.body === "forte" ? input.body : "medio";
  const hairs = hairIds(gender);
  const outfits = outfitIds(gender);
  const bg = input?.bg && AVATAR_MANIFEST.options.bg.some((item) => item.id === input.bg && item.path) ? input.bg : null;
  return {
    gender,
    body,
    hair: input?.hair && hairs.includes(input.hair) ? input.hair : hairs[0],
    outfit: input?.outfit && outfits.includes(input.outfit) ? input.outfit : outfits[0],
    bg,
    racket: input?.racket === "raquete" ? "raquete" : null,
    eyewear: input?.eyewear && AVATAR_MANIFEST.options.eyewear.some((item) => item.id === input.eyewear && item.path) ? input.eyewear : null,
    headwear: input?.headwear && AVATAR_MANIFEST.options.headwear.some((item) => item.id === input.headwear && item.path) ? input.headwear : null,
    detail: input?.detail && AVATAR_MANIFEST.options.detail.some((item) => item.id === input.detail && (item.path || "pathTemplate" in item)) ? input.detail : null,
    skin: input?.skin || DEFAULT_AVATAR.skin,
    hairColor: input?.hairColor || DEFAULT_AVATAR.hairColor,
    outfitPrimary: input?.outfitPrimary || DEFAULT_AVATAR.outfitPrimary,
    outfitSecondary: input?.outfitSecondary || DEFAULT_AVATAR.outfitSecondary,
    accent: input?.accent || DEFAULT_AVATAR.accent,
    racketColor: input?.racketColor || DEFAULT_AVATAR.racketColor,
  };
}

export function legacyAvatarConfig(id: string | null | undefined): AvatarConfig {
  if (id && LEGACY[id]) return { ...LEGACY[id] };
  return { ...DEFAULT_AVATAR };
}

export function dollFromAvatar(config: AvatarConfig): DollId {
  if (config.gender === "mulher") return config.outfitPrimary === "#2E7D3C" ? "carol" : "lu";
  return config.outfitPrimary === "#FFC21A" ? "biel" : "rafa";
}

export function encodeAvatarConfig(config: AvatarConfig): string {
  const safe = normalizeAvatarConfig(config);
  const hair = Math.max(0, hairIds(safe.gender).indexOf(safe.hair));
  const outfit = Math.max(0, outfitIds(safe.gender).indexOf(safe.outfit));
  const bg = safe.bg === "sol" ? 1 : safe.bg === "mar" ? 2 : safe.bg === "areia" ? 3 : safe.bg === "quadra" ? 4 : 0;
  const eyewear = safe.eyewear === "oculos-esportivo" ? 1 : safe.eyewear === "oculos-redondo" ? 2 : 0;
  const headwear = safe.headwear === "viseira" ? 1 : safe.headwear === "bone" ? 2 : 0;
  const detail = safe.detail === "protetor-nasal" ? 1 : safe.detail === "munhequeira" ? 2 : 0;
  const body = safe.body === "magro" ? 1 : safe.body === "forte" ? 3 : 2;
  return [
    "m1",
    safe.gender === "mulher" ? "m" : "h",
    body,
    hair,
    outfit,
    bg,
    safe.racket ? 1 : 0,
    eyewear,
    headwear,
    detail,
    paletteIndex(AVATAR_MANIFEST.palettes.skin, safe.skin, "hex"),
    paletteIndex(AVATAR_MANIFEST.palettes.hair, safe.hairColor, "hex"),
    paletteIndex(AVATAR_MANIFEST.palettes.outfit, safe.outfitPrimary, "primary"),
    paletteIndex(AVATAR_MANIFEST.palettes.racketAndAccent, safe.accent, "hex"),
    paletteIndex(AVATAR_MANIFEST.palettes.racketAndAccent, safe.racketColor, "hex"),
  ].join(".");
}

export function decodeAvatarConfig(value: string | null | undefined): AvatarConfig {
  if (!value) return legacyAvatarConfig(null);
  if (!value.startsWith("m1.")) return legacyAvatarConfig(value);
  const parts = value.split(".");
  if (parts.length !== 15) return legacyAvatarConfig(null);
  const gender: AvatarGender = parts[1] === "m" ? "mulher" : "homem";
  const bodyNum = Number(parts[2]);
  const body: AvatarBody = bodyNum === 1 ? "magro" : bodyNum === 3 ? "forte" : "medio";
  const hair = hairIds(gender)[Number(parts[3])] ?? hairIds(gender)[0];
  const outfit = outfitIds(gender)[Number(parts[4])] ?? outfitIds(gender)[0];
  const bgNum = Number(parts[5]);
  const bg = bgNum === 1 ? "sol" : bgNum === 2 ? "mar" : bgNum === 3 ? "areia" : bgNum === 4 ? "quadra" : null;
  const eyeNum = Number(parts[7]);
  const headNum = Number(parts[8]);
  const detailNum = Number(parts[9]);
  const outfitPalette = AVATAR_MANIFEST.palettes.outfit[Number(parts[12])] ?? AVATAR_MANIFEST.palettes.outfit[0];
  return normalizeAvatarConfig({
    gender,
    body,
    hair,
    outfit,
    bg,
    racket: parts[6] === "1" ? "raquete" : null,
    eyewear: eyeNum === 1 ? "oculos-esportivo" : eyeNum === 2 ? "oculos-redondo" : null,
    headwear: headNum === 1 ? "viseira" : headNum === 2 ? "bone" : null,
    detail: detailNum === 1 ? "protetor-nasal" : detailNum === 2 ? "munhequeira" : null,
    skin: paletteHex(AVATAR_MANIFEST.palettes.skin, Number(parts[10]), DEFAULT_AVATAR.skin),
    hairColor: paletteHex(AVATAR_MANIFEST.palettes.hair, Number(parts[11]), DEFAULT_AVATAR.hairColor),
    outfitPrimary: outfitPalette.primary,
    outfitSecondary: outfitPalette.secondary,
    accent: paletteHex(AVATAR_MANIFEST.palettes.racketAndAccent, Number(parts[13]), DEFAULT_AVATAR.accent),
    racketColor: paletteHex(AVATAR_MANIFEST.palettes.racketAndAccent, Number(parts[14]), DEFAULT_AVATAR.racketColor),
  });
}

export function resolveAvatarConfig(avatar: string | null | undefined, doll?: string | null): AvatarConfig {
  if (avatar?.startsWith("m1.")) return decodeAvatarConfig(avatar);
  if (avatar) return legacyAvatarConfig(avatar);
  return legacyAvatarConfig(doll);
}

function layerHtml(path: string, clipId?: string): string {
  const html = AVATAR_SVG_LAYERS[path as AvatarLayerPath];
  if (!html) return "";
  return clipId ? html.replaceAll(BG_CLIP_ID, clipId) : html;
}

export function avatarLayerPaths(config: AvatarConfig): string[] {
  return resolveAvatarLayers(config).map((layer) => layer.path);
}

export function resolveAvatarLayers(config: AvatarConfig, clipId = BG_CLIP_ID): AvatarLayer[] {
  const safe = normalizeAvatarConfig(config);
  const hair = AVATAR_MANIFEST.options.hair[safe.gender].find((item) => item.id === safe.hair);
  const paths: { id: string; path: string | null }[] = [
    { id: "bg", path: safe.bg ? `bg/${safe.bg}.svg` : null },
    { id: "racket", path: safe.racket ? "racket/raquete.svg" : null },
    { id: "hair-back", path: hair?.back ?? null },
    { id: "body", path: `body/${safe.gender}-${safe.body}.svg` },
    { id: "face", path: `face/${safe.gender}.svg` },
    { id: "outfit", path: `outfit/${safe.gender}-${safe.body}-${safe.outfit}.svg` },
    { id: "hair", path: `hair/${safe.gender}-${safe.hair}.svg` },
    {
      id: "eyewear",
      path: safe.eyewear ? (AVATAR_MANIFEST.options.eyewear.find((item) => item.id === safe.eyewear)?.path ?? null) : null,
    },
    {
      id: "headwear",
      path: safe.headwear ? (AVATAR_MANIFEST.options.headwear.find((item) => item.id === safe.headwear)?.path ?? null) : null,
    },
    {
      id: "detail",
      path:
        safe.detail === "munhequeira"
          ? `accessories/munhequeira-${safe.gender}-${safe.body}.svg`
          : safe.detail
            ? (AVATAR_MANIFEST.options.detail.find((item) => item.id === safe.detail)?.path ?? null)
            : null,
    },
  ];
  return paths.flatMap((item) => {
    if (!item.path) return [];
    const html = layerHtml(item.path, item.id === "bg" ? clipId : undefined);
    if (!html) return [];
    return [{ id: item.id, path: item.path as AvatarLayerPath, html }];
  });
}

export function randomAvatarConfig(random: () => number = Math.random): AvatarConfig {
  const gender = GENDERS[Math.floor(random() * GENDERS.length)] ?? "homem";
  const body = BODIES[Math.floor(random() * BODIES.length)] ?? "medio";
  const hairs = hairIds(gender);
  const outfits = outfitIds(gender);
  const skins = AVATAR_MANIFEST.palettes.skin;
  const hairColors = AVATAR_MANIFEST.palettes.hair;
  const outfitsPalette = AVATAR_MANIFEST.palettes.outfit;
  const accents = AVATAR_MANIFEST.palettes.racketAndAccent;
  const outfit = outfitsPalette[Math.floor(random() * outfitsPalette.length)] ?? outfitsPalette[0];
  const bgs = [null, "sol", "mar", "areia", "quadra"];
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)] ?? list[0];
  return normalizeAvatarConfig({
    gender,
    body,
    hair: pick(hairs),
    outfit: pick(outfits),
    bg: pick(bgs),
    racket: random() > 0.35 ? "raquete" : null,
    eyewear: pick([null, "oculos-esportivo", "oculos-redondo"]),
    headwear: pick([null, "viseira", "bone"]),
    detail: pick([null, "protetor-nasal", "munhequeira"]),
    skin: pick(skins).hex,
    hairColor: pick(hairColors).hex,
    outfitPrimary: outfit.primary,
    outfitSecondary: outfit.secondary,
    accent: pick(accents).hex,
    racketColor: pick(accents).hex,
  });
}

const AVATAR_STORE = "bpp-avatar-v1";

export function readStoredAvatar(userId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(AVATAR_STORE) || "{}") as Record<string, string>;
    return parsed[userId] ?? null;
  } catch {
    return null;
  }
}

export function writeStoredAvatar(userId: string, encoded: string) {
  if (typeof window === "undefined") return;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(AVATAR_STORE) || "{}") as Record<string, string>;
    parsed[userId] = encoded;
    window.localStorage.setItem(AVATAR_STORE, JSON.stringify(parsed));
  } catch {
    /* Storage can be blocked; the in-memory profile still updates. */
  }
}
