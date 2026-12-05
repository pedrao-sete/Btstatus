-- Check-ins and intent-to-play. No profile, nickname, or friends tables.

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  point_id text not null,
  latitude double precision not null,
  longitude double precision not null,
  created_at timestamptz not null default now()
);

create table public.play_intents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  point_id text not null,
  starts_at timestamptz not null,
  notify boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.check_ins enable row level security;
alter table public.play_intents enable row level security;

create policy "check_ins_select_authenticated"
  on public.check_ins for select
  to authenticated
  using (true);

create policy "check_ins_insert_own"
  on public.check_ins for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "play_intents_select_authenticated"
  on public.play_intents for select
  to authenticated
  using (true);

create policy "play_intents_insert_own"
  on public.play_intents for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "play_intents_update_own"
  on public.play_intents for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "play_intents_delete_own"
  on public.play_intents for delete
  to authenticated
  using (auth.uid() = user_id);
