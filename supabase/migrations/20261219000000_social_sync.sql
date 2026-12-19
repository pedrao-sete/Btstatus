-- Entrega 3 sync extras. Paste the whole file in the Supabase SQL editor.
-- Idempotent: safe to run again.
-- The 20261217000000_social.sql schema already covers profiles, friendships,
-- matches, XP, and achievements. This file adds only what that schema cannot store:
-- the verdict saved with a check-in, duo invites, score correction, and a
-- server function that grants intent points and achievement points.

alter table public.check_ins add column if not exists verdict text;
alter table public.profiles add column if not exists favorite_point_id text;

-- Public feed. Anon can read check-ins and public profile fields, never GPS,
-- email, or profile_private. Confirmed matches are readable by the community.
drop policy if exists check_ins_select_anon on public.check_ins;
create policy check_ins_select_anon on public.check_ins for select to anon using (true);
drop policy if exists profiles_select_anon on public.profiles;
create policy profiles_select_anon on public.profiles for select to anon using (true);
drop policy if exists matches_select_public on public.matches;
create policy matches_select_public on public.matches for select to anon, authenticated
  using (status = 'confirmed');

revoke select on public.check_ins from anon;
grant select (id, user_id, point_id, created_at) on public.check_ins to anon;
revoke select on public.profiles from anon;
grant select (user_id, apelido, doll) on public.profiles to anon;
revoke select on public.matches from anon;
grant select (id, point_id, format, us_ids, them_ids, status, winner, created_at) on public.matches to anon;
revoke all on public.profile_private from anon;

-- Friends can read confirmed scores of people they play with in the feed.
-- Until this policy exists, the feed still shows friends' check-ins and intents.
drop policy if exists matches_select on public.matches;
create policy matches_select on public.matches for select to authenticated using (
  auth.uid() = any (us_ids)
  or auth.uid() = any (them_ids)
  or exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and (
        (f.from_id = auth.uid() and (f.to_id = any (us_ids) or f.to_id = any (them_ids)))
        or (f.to_id = auth.uid() and (f.from_id = any (us_ids) or f.from_id = any (them_ids)))
      )
  )
);
drop policy if exists match_sets_select on public.match_sets;
create policy match_sets_select on public.match_sets for select to authenticated using (
  exists (
    select 1 from public.matches m
    where m.id = match_id
      and (
        auth.uid() = any (m.us_ids)
        or auth.uid() = any (m.them_ids)
        or exists (
          select 1 from public.friendships f
          where f.status = 'accepted'
            and (
              (f.from_id = auth.uid() and (f.to_id = any (m.us_ids) or f.to_id = any (m.them_ids)))
              or (f.to_id = auth.uid() and (f.from_id = any (m.us_ids) or f.from_id = any (m.them_ids)))
            )
        )
      )
  )
);

create table if not exists public.duo_invites (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.duo_invites enable row level security;

drop policy if exists duo_select on public.duo_invites;
create policy duo_select on public.duo_invites for select to authenticated
  using (auth.uid() = from_id or auth.uid() = to_id);
drop policy if exists duo_insert on public.duo_invites;
create policy duo_insert on public.duo_invites for insert to authenticated
  with check (auth.uid() = from_id and from_id <> to_id);
drop policy if exists duo_update on public.duo_invites;
create policy duo_update on public.duo_invites for update to authenticated
  using (auth.uid() = to_id or auth.uid() = from_id)
  with check (auth.uid() = to_id or auth.uid() = from_id);

create or replace function public.correct_match(p_match uuid, p_sets jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.matches;
  row jsonb;
  idx int := 0;
begin
  select * into m from public.matches where id = p_match for update;
  if m.id is null or m.recorded_by <> auth.uid() or m.status <> 'pending' then
    raise exception 'cannot correct';
  end if;
  delete from public.match_sets where match_id = p_match;
  for row in select * from jsonb_array_elements(p_sets)
  loop
    insert into public.match_sets (match_id, set_index, us_games, them_games)
    values (p_match, idx, (row->>'us')::int, (row->>'them')::int);
    idx := idx + 1;
  end loop;
end;
$$;

create or replace function public.refresh_progress()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  check_count int;
  otimo_count int;
  match_count int;
  win_count int;
  clean_count int;
  contest_count int;
  point_count int;
  best_point int;
  early boolean;
begin
  if uid is null then
    raise exception 'auth';
  end if;

  insert into public.xp_ledger (user_id, amount, reason, point_id, source_id)
  select c.user_id, 5, 'intent', c.point_id, i.id::text
  from public.check_ins c
  join public.play_intents i
    on i.user_id = c.user_id
   and i.point_id = c.point_id
   and (i.starts_at at time zone 'America/Sao_Paulo')::date = (c.created_at at time zone 'America/Sao_Paulo')::date
  where c.user_id = uid
  on conflict (user_id, reason, source_id) do nothing;

  select count(*) into check_count from public.check_ins where user_id = uid;
  select count(*) into otimo_count from public.check_ins where user_id = uid and verdict = 'otimo';
  select count(*) into match_count
    from public.matches
    where status = 'confirmed' and (uid = any (us_ids) or uid = any (them_ids));
  select count(*) into win_count
    from public.matches
    where status = 'confirmed'
      and ((winner = 'us' and uid = any (us_ids)) or (winner = 'them' and uid = any (them_ids)));
  select count(*) into clean_count
    from public.matches
    where status = 'confirmed' and (uid = any (us_ids) or uid = any (them_ids));
  select count(*) into contest_count
    from public.matches
    where status = 'contested' and (uid = any (us_ids) or uid = any (them_ids));
  select count(distinct point_id) into point_count from public.check_ins where user_id = uid;
  select coalesce(max(n), 0) into best_point from (
    select count(*) as n from public.check_ins where user_id = uid group by point_id
  ) grouped;
  select exists (
    select 1 from public.check_ins
    where user_id = uid
      and extract(hour from created_at at time zone 'America/Sao_Paulo') < 8
  ) into early;

  if check_count >= 1 then
    insert into public.achievements_unlocked (user_id, achievement_id) values (uid, 'primeiro-check-in') on conflict do nothing;
  end if;
  if best_point >= 5 then
    insert into public.achievements_unlocked (user_id, achievement_id) values (uid, 'fiel') on conflict do nothing;
  end if;
  if otimo_count >= 5 then
    insert into public.achievements_unlocked (user_id, achievement_id) values (uid, 'leu-o-tempo') on conflict do nothing;
  end if;
  if win_count >= 1 then
    insert into public.achievements_unlocked (user_id, achievement_id) values (uid, 'primeira-vitoria') on conflict do nothing;
  end if;
  if match_count >= 10 then
    insert into public.achievements_unlocked (user_id, achievement_id) values (uid, 'dez-partidas') on conflict do nothing;
  end if;
  if point_count >= 5 then
    insert into public.achievements_unlocked (user_id, achievement_id) values (uid, 'orla') on conflict do nothing;
  end if;
  if early then
    insert into public.achievements_unlocked (user_id, achievement_id) values (uid, 'cedo') on conflict do nothing;
  end if;
  if clean_count >= 10 and contest_count = 0 then
    insert into public.achievements_unlocked (user_id, achievement_id) values (uid, 'jogo-limpo') on conflict do nothing;
  end if;

  insert into public.xp_ledger (user_id, amount, reason, point_id, source_id)
  select uid, 20, 'achievement', null, 'ach:' || achievement_id
  from public.achievements_unlocked
  where user_id = uid
  on conflict (user_id, reason, source_id) do nothing;
end;
$$;

grant execute on function public.correct_match(uuid, jsonb) to authenticated;
grant execute on function public.refresh_progress() to authenticated;
