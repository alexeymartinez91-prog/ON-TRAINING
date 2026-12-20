create table if not exists public.on_training_checkin_requests (
  id uuid primary key default gen_random_uuid(),
  client_user_id uuid not null unique references auth.users(id) on delete cascade,
  title text not null default 'Seguimiento solicitado por Óscar',
  instructions text,
  requested_items text[] not null default '{}',
  due_date date,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint on_training_checkin_request_title_len check (char_length(title) between 3 and 120),
  constraint on_training_checkin_request_items_count check (cardinality(requested_items) <= 12)
);
alter table public.on_training_checkin_requests enable row level security;
drop policy if exists on_training_checkin_requests_admin_all on public.on_training_checkin_requests;
create policy on_training_checkin_requests_admin_all on public.on_training_checkin_requests
for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists on_training_checkin_requests_client_read on public.on_training_checkin_requests;
create policy on_training_checkin_requests_client_read on public.on_training_checkin_requests
for select to authenticated using ((select auth.uid()) = client_user_id);
grant select, insert, update, delete on public.on_training_checkin_requests to authenticated;