-- Relatos reais da galera: sol ou chuva em um point.
-- Idempotente. Cole no SQL editor do Supabase.

create table if not exists public.point_weather_reports (
  id uuid primary key default gen_random_uuid(),
  point_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  condition text not null check (condition in ('sol', 'chuva')),
  created_at timestamptz not null default now()
);

create index if not exists point_weather_reports_point_created
  on public.point_weather_reports (point_id, created_at desc);

alter table public.point_weather_reports enable row level security;

drop policy if exists point_weather_reports_select on public.point_weather_reports;
create policy point_weather_reports_select
  on public.point_weather_reports for select
  to anon, authenticated
  using (true);

drop policy if exists point_weather_reports_insert on public.point_weather_reports;
create policy point_weather_reports_insert
  on public.point_weather_reports for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Troca o relato do mesmo usuário no mesmo point dentro de 15 minutos.
drop policy if exists point_weather_reports_update on public.point_weather_reports;
create policy point_weather_reports_update
  on public.point_weather_reports for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select on public.point_weather_reports to anon, authenticated;
grant insert, update on public.point_weather_reports to authenticated;
