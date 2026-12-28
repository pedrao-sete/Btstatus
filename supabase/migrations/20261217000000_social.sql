-- Entrega 3. One file. Paste the whole script in the Supabase SQL editor.
-- It is idempotent: safe to run again. Points are granted only by these functions,
-- not by the browser. Keep the numbers in step with src/lib/play-config.ts:
-- check_in 10, score_confirmed 5, win 3, intent_kept 5, achievement 20.
-- Levels: 0 Areia, 150 Onda, 400 Coqueiro, 800 Sol, 1500 Lenda da orla.
-- One confirmation, 48 hours, super tie-break allowed, non-friends off.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  apelido text not null,
  doll text not null check (
    char_length(doll) between 2 and 80
    and (
      doll in ('rafa', 'lu', 'carol', 'biel', 'bone-coral', 'viseira-azul', 'viseira-verde', 'viseira-amarela')
      or doll like 'm1.%'
    )
  ),
  created_at timestamptz not null default now(),
  constraint profiles_apelido_shape check (apelido ~ '^[a-z0-9._]{3,20}$')
);

create unique index if not exists profiles_apelido_lower on public.profiles (lower(apelido));

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  unique (from_id, to_id)
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  point_id text not null,
  format text not null check (format in ('one', 'bestof3')),
  us_ids uuid[] not null,
  them_ids uuid[] not null,
  recorded_by uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'expired', 'contested')),
  winner text check (winner in ('us', 'them')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  confirmed_by uuid references auth.users (id)
);

create table if not exists public.match_sets (
  match_id uuid not null references public.matches (id) on delete cascade,
  set_index int not null,
  us_games int not null,
  them_games int not null,
  primary key (match_id, set_index)
);

create table if not exists public.xp_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount int not null check (amount > 0),
  reason text not null check (reason in ('check_in', 'score', 'win', 'intent', 'achievement')),
  point_id text,
  source_id text not null,
  created_at timestamptz not null default now(),
  unique (user_id, reason, source_id)
);

create table if not exists public.achievements_unlocked (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table if not exists public.self_assessments (
  user_id uuid primary key references auth.users (id) on delete cascade,
  saque int not null check (saque between 1 and 3),
  defesa int not null check (defesa between 1 and 3),
  rede int not null check (rede between 1 and 3),
  resistencia int not null check (resistencia between 1 and 3),
  estilo text
);

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.matches enable row level security;
alter table public.match_sets enable row level security;
alter table public.xp_ledger enable row level security;
alter table public.achievements_unlocked enable row level security;
alter table public.self_assessments enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (true);
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists friendships_select on public.friendships;
create policy friendships_select on public.friendships for select to authenticated using (auth.uid() = from_id or auth.uid() = to_id);
drop policy if exists friendships_insert_own on public.friendships;
create policy friendships_insert_own on public.friendships for insert to authenticated with check (auth.uid() = from_id);
drop policy if exists friendships_update_recipient on public.friendships;
create policy friendships_update_recipient on public.friendships for update to authenticated using (auth.uid() = to_id) with check (auth.uid() = to_id);
drop policy if exists friendships_delete_party on public.friendships;
create policy friendships_delete_party on public.friendships for delete to authenticated using (auth.uid() = to_id or auth.uid() = from_id);

drop policy if exists matches_select on public.matches;
create policy matches_select on public.matches for select to authenticated using (auth.uid() = any (us_ids) or auth.uid() = any (them_ids));
drop policy if exists match_sets_select on public.match_sets;
create policy match_sets_select on public.match_sets for select to authenticated using (
  exists (select 1 from public.matches m where m.id = match_id and (auth.uid() = any (m.us_ids) or auth.uid() = any (m.them_ids)))
);

drop policy if exists xp_select on public.xp_ledger;
create policy xp_select on public.xp_ledger for select to authenticated using (true);
drop policy if exists achievements_select on public.achievements_unlocked;
create policy achievements_select on public.achievements_unlocked for select to authenticated using (true);
drop policy if exists assessment_select on public.self_assessments;
create policy assessment_select on public.self_assessments for select to authenticated using (true);
drop policy if exists assessment_upsert on public.self_assessments;
create policy assessment_upsert on public.self_assessments for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists assessment_update on public.self_assessments;
create policy assessment_update on public.self_assessments for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke insert, update, delete on public.xp_ledger from authenticated, anon;
revoke insert, update, delete on public.achievements_unlocked from authenticated, anon;
revoke insert, update, delete on public.matches from authenticated, anon;
revoke insert, update, delete on public.match_sets from authenticated, anon;

create or replace function public.grant_xp(
  p_user uuid,
  p_amount int,
  p_reason text,
  p_point text,
  p_source text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'XP só soma';
  end if;
  insert into public.xp_ledger (user_id, amount, reason, point_id, source_id)
  values (p_user, p_amount, p_reason, p_point, p_source)
  on conflict (user_id, reason, source_id) do nothing;
end;
$$;

create or replace function public.award_check_in_xp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  day_key text;
  already int;
begin
  day_key := to_char(new.created_at at time zone 'America/Sao_Paulo', 'YYYY-MM-DD');
  select count(*) into already
  from public.check_ins
  where user_id = new.user_id
    and point_id = new.point_id
    and id <> new.id
    and to_char(created_at at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') = day_key;
  if already = 0 then
    perform public.grant_xp(new.user_id, 10, 'check_in', new.point_id, new.id::text);
  end if;
  return new;
end;
$$;

drop trigger if exists check_ins_award_xp on public.check_ins;
create trigger check_ins_award_xp
  after insert on public.check_ins
  for each row execute function public.award_check_in_xp();

create or replace function public.register_match(
  p_point text,
  p_format text,
  p_us uuid[],
  p_them uuid[],
  p_sets jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
  row jsonb;
  idx int := 0;
begin
  if auth.uid() is null or not (auth.uid() = any (p_us)) then
    raise exception 'not a player';
  end if;
  if cardinality(p_us) <> 2 or cardinality(p_them) <> 2 then
    raise exception 'four players';
  end if;
  insert into public.matches (point_id, format, us_ids, them_ids, recorded_by, expires_at)
  values (p_point, p_format, p_us, p_them, auth.uid(), now() + interval '48 hours')
  returning id into new_id;
  for row in select * from jsonb_array_elements(p_sets)
  loop
    insert into public.match_sets (match_id, set_index, us_games, them_games)
    values (new_id, idx, (row->>'us')::int, (row->>'them')::int);
    idx := idx + 1;
  end loop;
  return new_id;
end;
$$;

create or replace function public.confirm_match(p_match uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.matches;
  player uuid;
  us_sets int;
  them_sets int;
  side text;
begin
  select * into m from public.matches where id = p_match for update;
  if m.id is null then
    raise exception 'missing';
  end if;
  if m.status <> 'pending' or m.expires_at < now() then
    update public.matches set status = 'expired' where id = p_match and status = 'pending' and expires_at < now();
    raise exception 'expired';
  end if;
  if not (auth.uid() = any (m.them_ids)) then
    raise exception 'not an opponent';
  end if;
  select count(*) filter (where us_games > them_games), count(*) filter (where them_games > us_games)
    into us_sets, them_sets
  from public.match_sets
  where match_id = p_match;
  side := case when us_sets > them_sets then 'us' else 'them' end;
  update public.matches
  set status = 'confirmed', confirmed_by = auth.uid(), winner = side
  where id = p_match;
  foreach player in array (m.us_ids || m.them_ids)
  loop
    perform public.grant_xp(player, 5, 'score', m.point_id, p_match::text);
  end loop;
  foreach player in array (case when side = 'us' then m.us_ids else m.them_ids end)
  loop
    perform public.grant_xp(player, 3, 'win', m.point_id, p_match::text);
  end loop;
end;
$$;

revoke all on function public.grant_xp(uuid, int, text, text, text) from public, anon, authenticated;
grant execute on function public.register_match(text, text, uuid[], uuid[], jsonb) to authenticated;
grant execute on function public.confirm_match(uuid) to authenticated;
