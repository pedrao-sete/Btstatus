-- profiles.doll guarda o boneco antigo ou a string compacta do personagem modular (m1...).
-- Idempotente. A coluna avatar_id não existe e não é criada aqui.

alter table public.profiles drop constraint if exists profiles_doll_check;

alter table public.profiles
  add constraint profiles_doll_check
  check (
    char_length(doll) between 2 and 80
    and (
      doll in ('rafa', 'lu', 'carol', 'biel', 'bone-coral', 'viseira-azul', 'viseira-verde', 'viseira-amarela')
      or doll like 'm1.%'
    )
  );
