export const SESSION_EXPIRED_MESSAGE = "Sua sessão expirou — entre novamente";

export type SaveErrorLike = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

export function asSaveError(error: unknown): SaveErrorLike {
  if (!error || typeof error !== "object") {
    return { message: typeof error === "string" ? error : "Não deu pra salvar agora." };
  }
  const value = error as SaveErrorLike;
  return {
    code: value.code,
    message: value.message,
    details: value.details,
    hint: value.hint,
  };
}

/** Optional columns or tables that production may not have migrated yet. */
export function missingOptionalSchema(error: unknown): boolean {
  const value = asSaveError(error);
  if (!value.code && !value.message) return false;
  return (
    value.code === "42P01" ||
    value.code === "42703" ||
    value.code === "PGRST202" ||
    value.code === "PGRST204" ||
    value.code === "PGRST205" ||
    /does not exist|schema cache|could not find|column/i.test(value.message ?? "")
  );
}

export function profileSaveMessage(error: unknown): string {
  const value = asSaveError(error);
  const detail = [value.code, value.message].filter(Boolean).join(": ");
  const text = `${value.code ?? ""} ${value.message ?? ""} ${value.details ?? ""}`.toLowerCase();

  if (value.message === SESSION_EXPIRED_MESSAGE) return SESSION_EXPIRED_MESSAGE;
  if (/jwt|session|not authenticated|invalid claim|401/.test(text) || value.code === "PGRST301") {
    return SESSION_EXPIRED_MESSAGE;
  }
  if (value.code === "23505" || /duplicate|already exists|unique/.test(text)) {
    return detail ? `Esse apelido já está em uso. ${detail}` : "Esse apelido já está em uso.";
  }
  if (detail) return `Não deu pra salvar o perfil. ${detail}`;
  return "Não deu pra salvar o perfil. Tente de novo.";
}

export function withSavedProfile<T extends { id: string; apelido: string; name: string; doll: string }>(
  profiles: T[],
  profile: T,
): T[] {
  return profiles.some((item) => item.id === profile.id)
    ? profiles.map((item) => (item.id === profile.id ? { ...item, ...profile, name: item.name || profile.apelido } : item))
    : [...profiles, profile];
}
