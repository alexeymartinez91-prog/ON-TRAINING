create table if not exists public.on_training_assigned_plans (
  id uuid primary key default gen_random_uuid(),
  client_user_id uuid not null references auth.users(id) on delete cascade,
  plan_type text not null check (plan_type in ('training','nutrition')),
  title text not null check (char_length(title) between 3 and 140),
  description text not null default '',
  content text not null default '',
  status text not null default 'draft' check (status in ('draft','active','archived')),
  start_date date,
  end_date date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint on_training_assigned_plans_dates_check check (end_date is null or start_date is null or end_date >= start_date)
);
create index if not exists on_training_assigned_plans_client_type_idx
  on public.on_training_assigned_plans (client_user_id, plan_type, status, updated_at desc);
alter table public.on_training_assigned_plans enable row level security;
revoke all on public.on_training_assigned_plans from anon;
grant select, insert, update, delete on public.on_training_assigned_plans to authenticated;
drop policy if exists "on_training_plans_admin_all" on public.on_training_assigned_plans;
create policy "on_training_plans_admin_all"
  on public.on_training_assigned_plans for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
drop policy if exists "on_training_plans_client_read_active" on public.on_training_assigned_plans;
create policy "on_training_plans_client_read_active"
  on public.on_training_assigned_plans for select to authenticated
  using (client_user_id = (select auth.uid()) and status = 'active');
