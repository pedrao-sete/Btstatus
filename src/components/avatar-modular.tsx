"use client";

import { useId, type CSSProperties } from "react";
import { AVATAR_VIEWBOX, BG_CLIP_ID } from "@/lib/avatar-builder-assets";
import { resolveAvatarConfig, resolveAvatarLayers, type AvatarConfig } from "@/lib/avatar-modular";

export function AvatarModular({
  config,
  avatar,
  doll,
  size,
  title,
}: {
  config?: AvatarConfig;
  avatar?: string | null;
  doll?: string | null;
  size: number;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const resolved = config ?? resolveAvatarConfig(avatar, doll);
  const clipId = `${BG_CLIP_ID}-${uid}`;
  const layers = resolveAvatarLayers(resolved, clipId);
  const style = {
    width: size,
    height: size,
    display: "block",
    ["--skin"]: resolved.skin,
    ["--hair"]: resolved.hairColor,
    ["--outfit-primary"]: resolved.outfitPrimary,
    ["--outfit-secondary"]: resolved.outfitSecondary,
    ["--accent"]: resolved.accent,
    ["--racket"]: resolved.racketColor,
  } as CSSProperties;

  return (
    <svg viewBox={AVATAR_VIEWBOX} width={size} height={size} role="img" aria-label={title ?? "Personagem"} style={style}>
      {layers.map((layer) => (
        <g key={layer.id} dangerouslySetInnerHTML={{ __html: layer.html }} />
      ))}
    </svg>
  );
}
