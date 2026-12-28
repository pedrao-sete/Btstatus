-- Optional profile fields and community aggregates. Idempotent.
-- Birth date and gender live in profile_private. Other signed-in users cannot read that table.
-- community_stats returns only aggregates, and only when at least 5 people are in the sample.

alter table public.check_ins add column if not exists region text;

create table if not exists public.profile_private (
  user_id uuid primary key references auth.users (id) on delete cascade,
  birth_date date,
  gender text check (gender is null or gender in ('mulher', 'homem', 'nao_binario', 'prefiro_nao_dizer')),
  play_category text check (play_category is null or play_category in ('iniciante', 'd', 'c', 'b', 'a', 'pro')),
  dominant_hand text check (dominant_hand is null or dominant_hand in ('destra', 'canhota', 'ambidestra')),
  court_preference text check (court_preference is null or court_preference in ('coberta', 'aberta', 'tanto_faz')),
  updated_at timestamptz not null default now()
);

alter table public.profile_private enable row level security;

drop policy if exists profile_private_own on public.profile_private;
create policy profile_private_own on public.profile_private
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.community_stats()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  min_sample int := 5;
  age_sample int;
  average_age int;
  region_sample int;
  top_region text;
  top_region_count int;
begin
  if auth.uid() is null then
    raise exception 'auth';
  end if;

  select count(*), round(avg(extract(year from age(birth_date))))::int
    into age_sample, average_age
  from public.profile_private
  where birth_date is not null;

  select count(*) into region_sample
  from public.check_ins
  where region is not null and region <> '';

  select region, count(*)
    into top_region, top_region_count
  from public.check_ins
  where region is not null and region <> ''
  group by region
  order by count(*) desc
  limit 1;

  return json_build_object(
    'age_sample', coalesce(age_sample, 0),
    'average_age', case when coalesce(age_sample, 0) >= min_sample then average_age else null end,
    'region_sample', coalesce(region_sample, 0),
    'top_region', case when coalesce(region_sample, 0) >= min_sample and coalesce(top_region_count, 0) >= min_sample then top_region else null end,
    'top_region_count', case when coalesce(region_sample, 0) >= min_sample and coalesce(top_region_count, 0) >= min_sample then top_region_count else null end
  );
end;
$$;

grant execute on function public.community_stats() to authenticated;
