"use client";

import type { PrivateProfile } from "@/lib/demo-world";

const GENDERS = [
  ["mulher", "Mulher"],
  ["homem", "Homem"],
  ["nao_binario", "Não binário"],
  ["prefiro_nao_dizer", "Prefiro não dizer"],
] as const;
const CATEGORIES = [
  ["iniciante", "Iniciante"],
  ["d", "D"],
  ["c", "C"],
  ["b", "B"],
  ["a", "A"],
  ["pro", "Pro"],
] as const;
const HANDS = [
  ["destra", "Destra"],
  ["canhota", "Canhota"],
  ["ambidestra", "Ambidestra"],
] as const;
const COURTS = [
  ["coberta", "Coberta"],
  ["aberta", "Aberta"],
  ["tanto_faz", "Tanto faz"],
] as const;

export function PrivateFields({
  value,
  onChange,
}: {
  value: PrivateProfile;
  onChange: (next: PrivateProfile) => void;
}) {
  return (
    <div className="mt-4 flex flex-col gap-4">
      <p className="text-small text-tinta-700">Tudo aqui é opcional. Categoria é autoavaliação e não entra em pontos nem no ranking.</p>
      <label className="field">
        <span>Data de nascimento</span>
        <input
          className="in w-full"
          type="date"
          value={value.birthDate ?? ""}
          onChange={(event) => onChange({ ...value, birthDate: event.target.value || null })}
        />
      </label>
      <Choice label="Gênero" options={GENDERS} value={value.gender} onChange={(gender) => onChange({ ...value, gender })} />
      <Choice
        label="Categoria que você se considera"
        options={CATEGORIES}
        value={value.playCategory}
        onChange={(playCategory) => onChange({ ...value, playCategory })}
      />
      <Choice label="Mão dominante" options={HANDS} value={value.dominantHand} onChange={(dominantHand) => onChange({ ...value, dominantHand })} />
      <Choice
        label="Quadra preferida"
        options={COURTS}
        value={value.courtPreference}
        onChange={(courtPreference) => onChange({ ...value, courtPreference })}
      />
    </div>
  );
}

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T | null;
  onChange: (value: T | null) => void;
}) {
  return (
    <fieldset>
      <legend className="text-small font-semibold text-tinta-700">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(([id, text]) => (
          <button
            key={id}
            type="button"
            className={`chip ${value === id ? "bg-tinta-900 text-white" : ""}`}
            aria-pressed={value === id}
            onClick={() => onChange(value === id ? null : id)}
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
