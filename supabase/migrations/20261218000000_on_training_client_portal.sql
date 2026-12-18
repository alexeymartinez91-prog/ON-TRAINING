-- ON TRAINING — portal básico de clientes en Supabase.
-- Tablas aisladas del resto del proyecto y protegidas por RLS.
create table if not exists public.on_training_client_profiles (
  id uuid primary key default gen_random_uuid(),
  client_user_id uuid not null unique references auth.users(id) on delete cascade,
  client_code text unique,
  full_name text not null default '',
  email text not null default '',
  plan text not null check (plan in ('1','3','6','12')),
  start_date date,
  status text not null default 'active' check (status in ('active','paused','completed')),
  coach_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.on_training_progress_entries (
  id uuid primary key default gen_random_uuid(),
  client_user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  weight_kg numeric(6,2),
  waist_cm numeric(6,2),
  sessions integer not null default 0 check (sessions >= 0),
  notes text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists public.on_training_weekly_checkins (
  id uuid primary key default gen_random_uuid(),
  client_user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null default current_date,
  feeling text not null default '',
  compliance_percent integer check (compliance_percent between 0 and 100),
  notes text not null default '',
  created_at timestamptz not null default now()
);
create unique index if not exists on_training_progress_client_date_uidx
  on public.on_training_progress_entries(client_user_id, entry_date);
create index if not exists on_training_checkins_client_date_idx
  on public.on_training_weekly_checkins(client_user_id, checkin_date desc);
alter table public.on_training_client_profiles enable row level security;
alter table public.on_training_progress_entries enable row level security;
alter table public.on_training_weekly_checkins enable row level security;

drop policy if exists on_training_clients_read_own on public.on_training_client_profiles;
create policy on_training_clients_read_own on public.on_training_client_profiles
  for select to authenticated using ((select auth.uid()) = client_user_id);
drop policy if exists on_training_clients_admin_all on public.on_training_client_profiles;
create policy on_training_clients_admin_all on public.on_training_client_profiles
  for all to authenticated using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists on_training_progress_own on public.on_training_progress_entries;
create policy on_training_progress_own on public.on_training_progress_entries
  for all to authenticated using ((select auth.uid()) = client_user_id)
  with check ((select auth.uid()) = client_user_id);
drop policy if exists on_training_progress_admin_all on public.on_training_progress_entries;
create policy on_training_progress_admin_all on public.on_training_progress_entries
  for all to authenticated using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists on_training_checkins_own on public.on_training_weekly_checkins;
create policy on_training_checkins_own on public.on_training_weekly_checkins
  for all to authenticated using ((select auth.uid()) = client_user_id)
  with check ((select auth.uid()) = client_user_id);
drop policy if exists on_training_checkins_admin_all on public.on_training_weekly_checkins;
create policy on_training_checkins_admin_all on public.on_training_weekly_checkins
  for all to authenticated using ((select public.is_admin()))
  with check ((select public.is_admin()));
