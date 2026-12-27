import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AVATAR_SVG_LAYERS } from "./avatar-builder-assets";
import {
  DEFAULT_AVATAR,
  avatarLayerPaths,
  decodeAvatarConfig,
  encodeAvatarConfig,
  legacyAvatarConfig,
  resolveAvatarLayers,
} from "./avatar-modular";

describe("modular avatar", () => {
  it("round-trips a compact avatar string", () => {
    const encoded = encodeAvatarConfig({
      ...DEFAULT_AVATAR,
      gender: "mulher",
      body: "forte",
      hair: "coque",
      outfit: "macaquinho",
      bg: "quadra",
      detail: "munhequeira",
      eyewear: "oculos-redondo",
    });
    assert.match(encoded, /^m1\./);
    assert.ok(encoded.length < 80);
    assert.deepEqual(decodeAvatarConfig(encoded), decodeAvatarConfig(encodeAvatarConfig(decodeAvatarConfig(encoded))));
    assert.equal(decodeAvatarConfig(encoded).hair, "coque");
    assert.equal(decodeAvatarConfig(encoded).detail, "munhequeira");
  });

  it("maps legacy doll ids and bone-coral to a modular config", () => {
    assert.equal(legacyAvatarConfig("rafa").headwear, "bone");
    assert.equal(legacyAvatarConfig("bone-coral").gender, "homem");
    assert.equal(legacyAvatarConfig("lu").gender, "mulher");
    assert.equal(decodeAvatarConfig("carol").outfit, "regata-shorts");
    assert.equal(decodeAvatarConfig("desconhecido").gender, "homem");
  });

  it("resolves body, face, and outfit layers for every gender and body", () => {
    for (const gender of ["homem", "mulher"] as const) {
      for (const body of ["magro", "medio", "forte"] as const) {
        const paths = avatarLayerPaths({
          ...DEFAULT_AVATAR,
          gender,
          body,
          hair: gender === "homem" ? "curto" : "chanel",
          outfit: gender === "homem" ? "regata" : "top-saia",
          bg: null,
          racket: null,
          headwear: null,
        });
        assert.ok(paths.includes(`body/${gender}-${body}.svg`));
        assert.ok(paths.includes(`face/${gender}.svg`));
        assert.ok(paths.includes(`outfit/${gender}-${body}-${gender === "homem" ? "regata" : "top-saia"}.svg`));
        for (const path of paths) assert.ok(path in AVATAR_SVG_LAYERS, path);
      }
    }
  });

  it("always uses the parametric munhequeira layer", () => {
    const layers = resolveAvatarLayers({
      ...DEFAULT_AVATAR,
      gender: "mulher",
      body: "magro",
      hair: "rabo",
      outfit: "top-saia",
      detail: "munhequeira",
    });
    assert.ok(layers.some((layer) => layer.path === "accessories/munhequeira-mulher-magro.svg"));
    assert.equal(layers.some((layer) => layer.path === "accessories/munhequeira.svg"), false);
    const order = layers.map((layer) => layer.id);
    assert.deepEqual(order, ["bg", "racket", "hair-back", "body", "face", "outfit", "hair", "headwear", "detail"]);
  });
});
