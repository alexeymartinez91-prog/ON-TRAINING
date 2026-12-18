-- ON TRAINING: respuestas a solicitudes personalizadas y archivos privados.
create table if not exists public.on_training_request_responses (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.on_training_checkin_requests(id) on delete cascade,
  client_user_id uuid not null references auth.users(id) on delete cascade,
  message text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists on_training_request_responses_request_idx
  on public.on_training_request_responses(request_id, created_at desc);

create table if not exists public.on_training_request_response_files (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null references public.on_training_request_responses(id) on delete cascade,
  client_user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 26214400),
  created_at timestamptz not null default now()
);
alter table public.on_training_request_responses enable row level security;
alter table public.on_training_request_response_files enable row level security;

drop policy if exists on_training_request_responses_admin_all on public.on_training_request_responses;
create policy on_training_request_responses_admin_all on public.on_training_request_responses
for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists on_training_request_responses_client_read on public.on_training_request_responses;
create policy on_training_request_responses_client_read on public.on_training_request_responses
for select to authenticated using ((select auth.uid()) = client_user_id);
drop policy if exists on_training_request_responses_client_insert on public.on_training_request_responses;
create policy on_training_request_responses_client_insert on public.on_training_request_responses
for insert to authenticated with check (
  (select auth.uid()) = client_user_id and exists (
    select 1 from public.on_training_checkin_requests r
    where r.id = request_id and r.client_user_id = (select auth.uid()) and r.is_active = true
  )
);

drop policy if exists on_training_request_response_files_admin_all on public.on_training_request_response_files;
create policy on_training_request_response_files_admin_all on public.on_training_request_response_files
for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists on_training_request_response_files_client_read on public.on_training_request_response_files;
create policy on_training_request_response_files_client_read on public.on_training_request_response_files
for select to authenticated using ((select auth.uid()) = client_user_id);
drop policy if exists on_training_request_response_files_client_insert on public.on_training_request_response_files;
create policy on_training_request_response_files_client_insert on public.on_training_request_response_files
for insert to authenticated with check (
  (select auth.uid()) = client_user_id and exists (
    select 1 from public.on_training_request_responses r
    where r.id = response_id and r.client_user_id = (select auth.uid())
  )
);
grant select, insert on public.on_training_request_responses to authenticated;
grant select, insert on public.on_training_request_response_files to authenticated;

create or replace function public.notify_admins_on_request_response()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare client_name text;
begin
  select full_name into client_name from public.on_training_client_profiles
  where client_user_id = new.client_user_id limit 1;
  insert into public.notifications (profile_id, type, title, body, related_entity, related_id)
  select p.id, 'request_response', 'Nueva respuesta de cliente',
    coalesce(client_name, 'Un cliente') || ' ha respondido a una solicitud y ha enviado información.',
    'on_training_request_responses', new.id
  from public.profiles p where p.role = 'admin' and p.is_active = true;
  return new;
end; $$;
revoke all on function public.notify_admins_on_request_response() from public, anon, authenticated;
drop trigger if exists trg_notify_admins_on_request_response on public.on_training_request_responses;
create trigger trg_notify_admins_on_request_response
after insert on public.on_training_request_responses
for each row execute function public.notify_admins_on_request_response();