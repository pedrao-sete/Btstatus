"use client";

import { useState } from "react";
import { AvatarModular } from "@/components/avatar-modular";
import { AVATAR_MANIFEST } from "@/lib/avatar-builder-assets";
import {
  hairOptions,
  outfitOptions,
  randomAvatarConfig,
  withGender,
  type AvatarConfig,
  type AvatarGender,
} from "@/lib/avatar-modular";

const TABS = [
  { id: "corpo", label: "Corpo" },
  { id: "cabelo", label: "Cabelo" },
  { id: "roupa", label: "Roupa" },
  { id: "extras", label: "Extras" },
  { id: "fundo", label: "Fundo" },
] as const;

type Tab = (typeof TABS)[number]["id"];

export function AvatarBuilder({
  value,
  onChange,
}: {
  value: AvatarConfig;
  onChange: (next: AvatarConfig) => void;
}) {
  const [tab, setTab] = useState<Tab>("corpo");

  return (
    <div className="mt-4">
      <div className="flex flex-col items-center">
        <div className="overflow-hidden rounded-full border-2 border-tinta-900 bg-areia-100">
          <AvatarModular config={value} size={148} title="Seu personagem" />
        </div>
        <button
          type="button"
          className="mt-3 flex h-12 items-center rounded-full border-[1.5px] border-tinta-900 bg-sol-400 px-5 text-small font-semibold"
          onClick={() => onChange(randomAvatarConfig())}
        >
          Aleatório
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Partes do personagem">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`flex h-12 shrink-0 items-center rounded-full px-4 text-small ${tab === item.id ? "border-[1.5px] border-tinta-900 bg-tinta-900 text-white" : "border-[1.5px] border-borda-forte bg-branco text-tinta-900"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="mt-3">
        {tab === "corpo" ? <BodyTab value={value} onChange={onChange} /> : null}
        {tab === "cabelo" ? <HairTab value={value} onChange={onChange} /> : null}
        {tab === "roupa" ? <OutfitTab value={value} onChange={onChange} /> : null}
        {tab === "extras" ? <ExtrasTab value={value} onChange={onChange} /> : null}
        {tab === "fundo" ? <BgTab value={value} onChange={onChange} /> : null}
      </div>
    </div>
  );
}

function BodyTab({ value, onChange }: { value: AvatarConfig; onChange: (next: AvatarConfig) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <ChoiceRow
        label="Gênero"
        options={[
          { id: "homem", label: "Homem" },
          { id: "mulher", label: "Mulher" },
        ]}
        selected={value.gender}
        onPick={(id) => onChange(withGender(value, id as AvatarGender))}
      />
      <ChoiceRow
        label="Tipo"
        options={AVATAR_MANIFEST.options.body.map((item) => ({
          id: item.id,
          label: value.gender === "mulher" ? item.labelMulher : item.label,
        }))}
        selected={value.body}
        onPick={(id) => onChange({ ...value, body: id as AvatarConfig["body"] })}
      />
      <Swatches
        label="Pele"
        colors={AVATAR_MANIFEST.palettes.skin.map((item) => ({ id: item.id, color: item.hex, label: item.label }))}
        selected={value.skin}
        onPick={(color) => onChange({ ...value, skin: color })}
      />
    </div>
  );
}

function HairTab({ value, onChange }: { value: AvatarConfig; onChange: (next: AvatarConfig) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <ChoiceRow
        label="Cabelo"
        options={hairOptions(value.gender).map((item) => ({ id: item.id, label: item.label }))}
        selected={value.hair}
        onPick={(id) => onChange({ ...value, hair: id })}
      />
      <Swatches
        label="Cor"
        colors={AVATAR_MANIFEST.palettes.hair.map((item) => ({ id: item.id, color: item.hex, label: item.label }))}
        selected={value.hairColor}
        onPick={(color) => onChange({ ...value, hairColor: color })}
      />
    </div>
  );
}

function OutfitTab({ value, onChange }: { value: AvatarConfig; onChange: (next: AvatarConfig) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <ChoiceRow
        label="Roupa"
        options={outfitOptions(value.gender).map((item) => ({ id: item.id, label: item.label }))}
        selected={value.outfit}
        onPick={(id) => onChange({ ...value, outfit: id })}
      />
      <div>
        <p className="text-caption text-tinta-600">Combinação</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {AVATAR_MANIFEST.palettes.outfit.map((item) => {
            const on = value.outfitPrimary === item.primary && value.outfitSecondary === item.secondary;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                aria-pressed={on}
                onClick={() => onChange({ ...value, outfitPrimary: item.primary, outfitSecondary: item.secondary })}
                className={`flex h-12 items-center gap-2 rounded-full border-[1.5px] px-3 text-small ${on ? "border-tinta-900 bg-tinta-900 text-white" : "border-borda-forte bg-branco"}`}
              >
                <span className="size-5 rounded-full border border-tinta-900" style={{ background: item.primary }} />
                <span className="size-5 rounded-full border border-tinta-900" style={{ background: item.secondary }} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ExtrasTab({ value, onChange }: { value: AvatarConfig; onChange: (next: AvatarConfig) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <ChoiceRow
        label="Óculos"
        options={AVATAR_MANIFEST.options.eyewear.map((item) => ({ id: item.id, label: item.label }))}
        selected={value.eyewear ?? "nenhum"}
        onPick={(id) => onChange({ ...value, eyewear: id === "nenhum" ? null : id })}
      />
      <ChoiceRow
        label="Boné ou viseira"
        options={AVATAR_MANIFEST.options.headwear.map((item) => ({ id: item.id, label: item.label }))}
        selected={value.headwear ?? "nenhum"}
        onPick={(id) => onChange({ ...value, headwear: id === "nenhum" ? null : id })}
      />
      <ChoiceRow
        label="Detalhe"
        options={AVATAR_MANIFEST.options.detail.map((item) => ({ id: item.id, label: item.label }))}
        selected={value.detail ?? "nenhum"}
        onPick={(id) => onChange({ ...value, detail: id === "nenhum" ? null : id })}
      />
      <ChoiceRow
        label="Raquete"
        options={[
          { id: "nao", label: "Sem raquete" },
          { id: "sim", label: "Com raquete" },
        ]}
        selected={value.racket ? "sim" : "nao"}
        onPick={(id) => onChange({ ...value, racket: id === "sim" ? "raquete" : null })}
      />
      <Swatches
        label="Cor dos acessórios e da raquete"
        colors={AVATAR_MANIFEST.palettes.racketAndAccent.map((item) => ({ id: item.id, color: item.hex, label: item.label }))}
        selected={value.accent}
        onPick={(color) => onChange({ ...value, accent: color, racketColor: color })}
      />
    </div>
  );
}

function BgTab({ value, onChange }: { value: AvatarConfig; onChange: (next: AvatarConfig) => void }) {
  return (
    <ChoiceRow
      label="Fundo"
      options={AVATAR_MANIFEST.options.bg.map((item) => ({ id: item.id, label: item.label }))}
      selected={value.bg ?? "nenhum"}
      onPick={(id) => onChange({ ...value, bg: id === "nenhum" ? null : id })}
    />
  );
}

function ChoiceRow({
  label,
  options,
  selected,
  onPick,
}: {
  label: string;
  options: { id: string; label: string }[];
  selected: string;
  onPick: (id: string) => void;
}) {
  return (
    <div>
      <p className="text-caption text-tinta-600">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === item.id}
            onClick={() => onPick(item.id)}
            className={`flex h-12 items-center rounded-full px-4 text-small ${selected === item.id ? "border-[1.5px] border-tinta-900 bg-tinta-900 text-white" : "border-[1.5px] border-borda-forte bg-branco text-tinta-900"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Swatches({
  label,
  colors,
  selected,
  onPick,
}: {
  label: string;
  colors: { id: string; color: string; label: string }[];
  selected: string;
  onPick: (color: string) => void;
}) {
  return (
    <div>
      <p className="text-caption text-tinta-600">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {colors.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            aria-pressed={selected === item.color}
            onClick={() => onPick(item.color)}
            className={`size-12 rounded-full border-2 ${selected === item.color ? "border-tinta-900 ring-2 ring-sol-400" : "border-borda-forte"}`}
            style={{ background: item.color }}
          />
        ))}
      </div>
    </div>
  );
}
