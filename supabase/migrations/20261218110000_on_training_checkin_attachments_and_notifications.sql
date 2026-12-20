-- ON TRAINING: adjuntos privados y aviso interno al entrenador
create table if not exists public.on_training_checkin_files (
  id uuid primary key default gen_random_uuid(),
  checkin_id uuid not null references public.on_training_weekly_checkins(id) on delete cascade,
  client_user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 26214400),
  created_at timestamptz not null default now()
);
alter table public.on_training_checkin_files enable row level security;
drop policy if exists on_training_checkin_files_admin_all on public.on_training_checkin_files;
create policy on_training_checkin_files_admin_all on public.on_training_checkin_files for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists on_training_checkin_files_client_read on public.on_training_checkin_files;
create policy on_training_checkin_files_client_read on public.on_training_checkin_files for select to authenticated using ((select auth.uid()) = client_user_id);
drop policy if exists on_training_checkin_files_client_insert on public.on_training_checkin_files;
create policy on_training_checkin_files_client_insert on public.on_training_checkin_files for insert to authenticated with check ((select auth.uid()) = client_user_id and exists (select 1 from public.on_training_weekly_checkins c where c.id = checkin_id and c.client_user_id = (select auth.uid())));
drop policy if exists on_training_checkin_files_client_delete on public.on_training_checkin_files;
create policy on_training_checkin_files_client_delete on public.on_training_checkin_files for delete to authenticated using ((select auth.uid()) = client_user_id);
update storage.buckets set public = false, file_size_limit = 26214400, allowed_mime_types = array['image/jpeg','image/png','image/webp','image/heic','video/mp4','video/quicktime','application/pdf'] where id = 'client-progress';
create or replace function public.notify_admins_on_training_checkin()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare client_name text;
begin
  select full_name into client_name from public.on_training_client_profiles where client_user_id = new.client_user_id limit 1;
  insert into public.notifications (profile_id, type, title, body, related_entity, related_id)
  select p.id, 'checkin', 'Nuevo seguimiento recibido', coalesce(client_name, 'Un cliente') || ' ha enviado su seguimiento semanal.', 'on_training_weekly_checkins', new.id
  from public.profiles p where p.role = 'admin' and p.is_active = true;
  return new;
end; $$;
revoke all on function public.notify_admins_on_training_checkin() from public, anon, authenticated;
drop trigger if exists trg_notify_admins_on_training_checkin on public.on_training_weekly_checkins;
create trigger trg_notify_admins_on_training_checkin after insert on public.on_training_weekly_checkins for each row execute function public.notify_admins_on_training_checkin();
grant select, insert, delete on public.on_training_checkin_files to authenticated;
