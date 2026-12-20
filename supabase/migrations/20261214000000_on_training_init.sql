-- ============================================================================
-- ON TRAINING — Migraciones Supabase / PostgreSQL
-- Plataforma de asesoramiento deportivo (entrenamiento · nutrición · resultados)
-- ----------------------------------------------------------------------------
-- Versión: 1.0.0 (migración inicial)
-- Cómo ejecutar: Supabase Dashboard → SQL Editor → pegar y ejecutar, o con la
-- CLI de Supabase guardando este archivo en supabase/migrations/.
-- Idempotencia: el script puede ejecutarse varias veces sin romper el esquema
-- (CREATE TABLE IF NOT EXISTS, CREATE OR REPLACE FUNCTION, DROP POLICY IF
-- EXISTS antes de cada CREATE POLICY, DROP TRIGGER IF EXISTS antes de crear).
-- Nota: CREATE TABLE IF NOT EXISTS no añade columnas nuevas a tablas ya
-- creadas; los cambios futuros de columnas deben ir en migraciones nuevas.
-- Seguridad: este archivo NO contiene claves ni secretos. Las claves viven en
-- variables de entorno del frontend/servidor (ver guia-despliegue-produccion.md).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. Extensiones
-- ----------------------------------------------------------------------------
-- pgcrypto aporta gen_random_uuid() para los identificadores UUID.
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 2. Tablas
-- Orden de creación según dependencias: profiles → clients → services →
-- consultation_requests → exercises → training_plans → training_plan_items →
-- workout_sessions → nutrition_plans → progress_records → check_ins →
-- testimonials → notifications.
-- ----------------------------------------------------------------------------

-- profiles: un registro por usuario de Supabase Auth (auth.users).
-- role solo puede ser 'admin' o 'client'. El primer administrador se promueve
-- manualmente con un UPDATE desde el SQL Editor (ver guía de despliegue).
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null unique,
  full_name   text,
  phone       text,
  avatar_url  text,
  role        text not null default 'client' check (role in ('admin', 'client')),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- clients: ficha deportiva del cliente. profile_id enlaza con su cuenta.
-- notes es visible para el propio cliente; las notas internas del entrenador
-- deben guardarse fuera de esta tabla o en check_ins.admin_feedback.
create table if not exists public.clients (
  id                   uuid primary key default gen_random_uuid(),
  profile_id           uuid not null unique references public.profiles (id) on delete cascade,
  goal                 text,
  experience_level     text check (experience_level in ('principiante', 'intermedio', 'avanzado')),
  training_location    text check (training_location in ('gimnasio', 'casa', 'mixto', 'otro')),
  weekly_availability  integer check (weekly_availability between 1 and 7),
  start_date           date,
  status               text not null default 'active' check (status in ('active', 'paused', 'finished', 'inactive')),
  notes                text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- services: servicios configurables por Oscar desde el panel (sin tocar código).
-- price_cents es opcional: si es NULL, la web muestra "consultar" o lo oculta.
-- modules indica qué módulos incluye el servicio (training / nutrition).
create table if not exists public.services (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  slug            text not null unique,
  description     text,
  price_cents     integer check (price_cents is null or price_cents >= 0),
  currency        text not null default 'EUR',
  billing_period  text check (billing_period in ('one_time', 'monthly', 'quarterly', 'custom')),
  features        jsonb not null default '[]'::jsonb,
  modules         jsonb not null default '{"training": true, "nutrition": false}'::jsonb,
  is_active       boolean not null default true,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- consultation_requests: solicitudes del formulario público de captación.
-- No se recoge información médica sensible en v1.
create table if not exists public.consultation_requests (
  id                   uuid primary key default gen_random_uuid(),
  full_name            text not null check (char_length(full_name) between 2 and 120),
  email                text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone                text,
  age                  integer check (age between 14 and 100),
  goal                 text,
  experience           text,
  weekly_availability  integer check (weekly_availability between 1 and 7),
  training_location    text,
  service_id           uuid references public.services (id) on delete set null,
  service_name_snapshot text,
  message              text check (message is null or char_length(message) <= 3000),
  status               text not null default 'new' check (status in ('new', 'contacted', 'converted', 'rejected', 'archived')),
  privacy_consent      boolean not null check (privacy_consent = true),
  admin_notes          text,
  client_id            uuid references public.clients (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- exercises: biblioteca de ejercicios reutilizable en las rutinas.
create table if not exists public.exercises (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  muscle_group  text,
  equipment     text,
  instructions  text,
  video_url     text,
  is_active     boolean not null default true,
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- training_plans: plan de entrenamiento asignado a un cliente.
create table if not exists public.training_plans (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references public.clients (id) on delete cascade,
  title       text not null,
  description text,
  status      text not null default 'draft' check (status in ('draft', 'active', 'completed', 'archived')),
  start_date  date,
  end_date    date check (end_date is null or start_date is null or end_date >= start_date),
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- training_plan_items: ejercicios dentro de un plan, con series/repeticiones/
-- descanso. day_label agrupa por día o sesión (p. ej. "Día A — Empuje").
create table if not exists public.training_plan_items (
  id               uuid primary key default gen_random_uuid(),
  training_plan_id uuid not null references public.training_plans (id) on delete cascade,
  exercise_id      uuid not null references public.exercises (id) on delete restrict,
  day_label        text not null default 'Sesión',
  sets             integer check (sets between 1 and 20),
  reps             text,
  rest_seconds     integer check (rest_seconds between 0 and 1800),
  notes            text,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- workout_sessions: registro de sesiones del cliente. exercises_log guarda el
-- detalle realizado (ejercicio, series, peso, repeticiones) en JSON.
create table if not exists public.workout_sessions (
  id               uuid primary key default gen_random_uuid(),
  client_id        uuid not null references public.clients (id) on delete cascade,
  training_plan_id uuid references public.training_plans (id) on delete set null,
  scheduled_date   date,
  completed_at     timestamptz,
  status           text not null default 'scheduled' check (status in ('scheduled', 'completed', 'skipped')),
  exercises_log    jsonb not null default '[]'::jsonb,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- nutrition_plans: plan nutricional asignado (solo si el servicio lo incluye).
create table if not exists public.nutrition_plans (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references public.clients (id) on delete cascade,
  title           text not null,
  guidelines      text,
  calories_target integer check (calories_target is null or calories_target between 800 and 8000),
  macros          jsonb,
  status          text not null default 'draft' check (status in ('draft', 'active', 'completed', 'archived')),
  start_date      date,
  end_date        date check (end_date is null or start_date is null or end_date >= start_date),
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- progress_records: mediciones y fotos de progreso. photo_path es la ruta
-- dentro del bucket privado de Storage (nunca una URL pública).
create table if not exists public.progress_records (
  id           uuid primary key default gen_random_uuid(),
  client_id    uuid not null references public.clients (id) on delete cascade,
  recorded_at  date not null default current_date,
  weight_kg    numeric(6,2) check (weight_kg is null or (weight_kg > 20 and weight_kg < 500)),
  measurements jsonb,
  photo_path   text,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- check_ins: revisiones periódicas. El cliente envía client_notes; el
-- administrador responde en admin_feedback (protegido por trigger).
create table if not exists public.check_ins (
  id             uuid primary key default gen_random_uuid(),
  client_id      uuid not null references public.clients (id) on delete cascade,
  scheduled_date date,
  submitted_at   timestamptz,
  status         text not null default 'pending' check (status in ('pending', 'submitted', 'reviewed', 'missed')),
  client_notes   text,
  admin_feedback text,
  reviewed_by    uuid references public.profiles (id) on delete set null,
  reviewed_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- testimonials: solo se publican con consent_confirmed = true (autorización
-- por escrito del cliente) e is_published = true. Nada de testimonios inventados.
create table if not exists public.testimonials (
  id                uuid primary key default gen_random_uuid(),
  client_id         uuid references public.clients (id) on delete set null,
  author_name       text not null,
  author_role       text,
  quote             text not null check (char_length(quote) <= 2000),
  rating            integer check (rating between 1 and 5),
  consent_confirmed boolean not null default false,
  is_published      boolean not null default false,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- notifications: avisos internos para un perfil (cliente o administrador).
-- Las inserciones del sistema se hacen con service_role desde el servidor,
-- que no está sujeto a RLS; el frontend nunca inserta notificaciones ajenas.
create table if not exists public.notifications (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.profiles (id) on delete cascade,
  type           text not null default 'info',
  title          text not null,
  body           text,
  is_read        boolean not null default false,
  related_entity text,
  related_id     uuid,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ----------------------------------------------------------------------------

-- Funciones auxiliares (después de crear las tablas que consultan).
-- 1. Funciones auxiliares
-- ----------------------------------------------------------------------------

-- Actualiza automáticamente updated_at en cada UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- is_admin(): ¿el usuario autenticado es administrador?
-- SECURITY DEFINER: lee la tabla profiles con privilegios del propietario de
-- la función, evitando recursión de RLS. El rol NUNCA se acepta desde el
-- frontend: siempre se lee de profiles en el servidor.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.is_active = true
  );
$$;

-- current_client_id(): id de la fila de clients del usuario autenticado.
-- Devuelve NULL si el usuario no es cliente (p. ej. el administrador).
create or replace function public.current_client_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select c.id
  from public.clients c
  where c.profile_id = auth.uid()
  limit 1;
$$;

-- ----------------------------------------------------------------------------

-- 3. Índices
-- ----------------------------------------------------------------------------
create index if not exists idx_clients_status on public.clients (status);
create index if not exists idx_services_active_order on public.services (is_active, sort_order);
create index if not exists idx_requests_status_created on public.consultation_requests (status, created_at desc);
create index if not exists idx_requests_email on public.consultation_requests (email);
create index if not exists idx_exercises_active on public.exercises (is_active);
create index if not exists idx_training_plans_client on public.training_plans (client_id, status);
create index if not exists idx_plan_items_plan on public.training_plan_items (training_plan_id, sort_order);
create index if not exists idx_sessions_client_date on public.workout_sessions (client_id, scheduled_date desc);
create index if not exists idx_nutrition_client on public.nutrition_plans (client_id, status);
create index if not exists idx_progress_client_date on public.progress_records (client_id, recorded_at desc);
create index if not exists idx_checkins_client_date on public.check_ins (client_id, scheduled_date desc);
create index if not exists idx_checkins_status on public.check_ins (status);
create index if not exists idx_testimonials_published on public.testimonials (is_published, sort_order);
create index if not exists idx_notifications_profile_read on public.notifications (profile_id, is_read, created_at desc);

-- ----------------------------------------------------------------------------
-- 4. Triggers de updated_at
-- ----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles','clients','services','consultation_requests','exercises',
    'training_plans','training_plan_items','workout_sessions',
    'nutrition_plans','progress_records','check_ins','testimonials',
    'notifications'
  ]
  loop
    execute format('drop trigger if exists trg_%s_updated_at on public.%I;', t, t);
    execute format(
      'create trigger trg_%s_updated_at before update on public.%I
         for each row execute function public.set_updated_at();', t, t);
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. Triggers de protección
-- ----------------------------------------------------------------------------

-- Impide que un cliente se ascienda a administrador o se reactive a sí mismo:
-- solo un administrador puede cambiar role o is_active.
create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if new.role is distinct from old.role
       or new.is_active is distinct from old.is_active then
      raise exception 'Solo un administrador puede cambiar el rol o el estado de la cuenta';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_guard on public.profiles;
create trigger trg_profiles_guard
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- Impide que un cliente modifique la respuesta del administrador en check_ins
-- o se marque a sí mismo como revisado.
create or replace function public.guard_checkin_admin_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if new.admin_feedback is distinct from old.admin_feedback
       or new.reviewed_by is distinct from old.reviewed_by
       or new.reviewed_at is distinct from old.reviewed_at
       or new.status = 'reviewed' then
      raise exception 'Solo un administrador puede completar la revisión';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_checkins_guard on public.check_ins;
create trigger trg_checkins_guard
  before update on public.check_ins
  for each row execute function public.guard_checkin_admin_fields();

-- ----------------------------------------------------------------------------
-- 6. Alta automática de perfil al registrarse en Supabase Auth
-- Todo usuario nuevo nace como 'client'. Oscar se promueve a 'admin' una sola
-- vez con el UPDATE indicado en la guía de despliegue.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'client'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 7. Row Level Security: activar en TODAS las tablas
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.services enable row level security;
alter table public.consultation_requests enable row level security;
alter table public.exercises enable row level security;
alter table public.training_plans enable row level security;
alter table public.training_plan_items enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.nutrition_plans enable row level security;
alter table public.progress_records enable row level security;
alter table public.check_ins enable row level security;
alter table public.testimonials enable row level security;
alter table public.notifications enable row level security;

-- ----------------------------------------------------------------------------
-- 8. Políticas RLS
-- Patrón general: el administrador tiene acceso total (política *_admin_all);
-- el cliente solo accede a filas cuyo client_id coincide con su ficha.
-- ----------------------------------------------------------------------------

-- profiles ------------------------------------------------------------------
drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- clients -------------------------------------------------------------------
drop policy if exists clients_admin_all on public.clients;
create policy clients_admin_all on public.clients
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists clients_select_own on public.clients;
create policy clients_select_own on public.clients
  for select to authenticated
  using (profile_id = auth.uid());

drop policy if exists clients_update_own on public.clients;
create policy clients_update_own on public.clients
  for update to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());
-- Nota: el cliente puede actualizar su ficha (objetivo, disponibilidad…).
-- La creación de fichas de cliente es solo del administrador (política admin).

-- services ------------------------------------------------------------------
drop policy if exists services_admin_all on public.services;
create policy services_admin_all on public.services
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists services_public_read on public.services;
create policy services_public_read on public.services
  for select to anon, authenticated
  using (is_active = true);

-- consultation_requests -----------------------------------------------------
drop policy if exists requests_admin_all on public.consultation_requests;
create policy requests_admin_all on public.consultation_requests
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Inserción pública desde el formulario: solo solicitudes nuevas, con
-- consentimiento, sin notas internas ni cliente asignado. La lectura queda
-- reservada al administrador (no hay política de SELECT para anon).
drop policy if exists requests_public_insert on public.consultation_requests;
create policy requests_public_insert on public.consultation_requests
  for insert to anon, authenticated
  with check (
    privacy_consent = true
    and status = 'new'
    and admin_notes is null
    and client_id is null
  );

-- exercises -----------------------------------------------------------------
drop policy if exists exercises_admin_all on public.exercises;
create policy exercises_admin_all on public.exercises
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists exercises_client_read on public.exercises;
create policy exercises_client_read on public.exercises
  for select to authenticated
  using (is_active = true);

-- training_plans ------------------------------------------------------------
drop policy if exists training_plans_admin_all on public.training_plans;
create policy training_plans_admin_all on public.training_plans
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists training_plans_client_read on public.training_plans;
create policy training_plans_client_read on public.training_plans
  for select to authenticated
  using (client_id = public.current_client_id());

-- training_plan_items -------------------------------------------------------
drop policy if exists plan_items_admin_all on public.training_plan_items;
create policy plan_items_admin_all on public.training_plan_items
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists plan_items_client_read on public.training_plan_items;
create policy plan_items_client_read on public.training_plan_items
  for select to authenticated
  using (
    exists (
      select 1 from public.training_plans tp
      where tp.id = training_plan_items.training_plan_id
        and tp.client_id = public.current_client_id()
    )
  );

-- workout_sessions ----------------------------------------------------------
drop policy if exists sessions_admin_all on public.workout_sessions;
create policy sessions_admin_all on public.workout_sessions
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists sessions_client_read on public.workout_sessions;
create policy sessions_client_read on public.workout_sessions
  for select to authenticated
  using (client_id = public.current_client_id());

drop policy if exists sessions_client_insert on public.workout_sessions;
create policy sessions_client_insert on public.workout_sessions
  for insert to authenticated
  with check (client_id = public.current_client_id());

drop policy if exists sessions_client_update on public.workout_sessions;
create policy sessions_client_update on public.workout_sessions
  for update to authenticated
  using (client_id = public.current_client_id())
  with check (client_id = public.current_client_id());

drop policy if exists sessions_client_delete on public.workout_sessions;
create policy sessions_client_delete on public.workout_sessions
  for delete to authenticated
  using (client_id = public.current_client_id());

-- nutrition_plans -----------------------------------------------------------
drop policy if exists nutrition_admin_all on public.nutrition_plans;
create policy nutrition_admin_all on public.nutrition_plans
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists nutrition_client_read on public.nutrition_plans;
create policy nutrition_client_read on public.nutrition_plans
  for select to authenticated
  using (client_id = public.current_client_id());

-- progress_records ----------------------------------------------------------
drop policy if exists progress_admin_all on public.progress_records;
create policy progress_admin_all on public.progress_records
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists progress_client_read on public.progress_records;
create policy progress_client_read on public.progress_records
  for select to authenticated
  using (client_id = public.current_client_id());

drop policy if exists progress_client_insert on public.progress_records;
create policy progress_client_insert on public.progress_records
  for insert to authenticated
  with check (client_id = public.current_client_id());

drop policy if exists progress_client_update on public.progress_records;
create policy progress_client_update on public.progress_records
  for update to authenticated
  using (client_id = public.current_client_id())
  with check (client_id = public.current_client_id());

drop policy if exists progress_client_delete on public.progress_records;
create policy progress_client_delete on public.progress_records
  for delete to authenticated
  using (client_id = public.current_client_id());

-- check_ins -----------------------------------------------------------------
drop policy if exists checkins_admin_all on public.check_ins;
create policy checkins_admin_all on public.check_ins
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists checkins_client_read on public.check_ins;
create policy checkins_client_read on public.check_ins
  for select to authenticated
  using (client_id = public.current_client_id());

drop policy if exists checkins_client_update on public.check_ins;
create policy checkins_client_update on public.check_ins
  for update to authenticated
  using (client_id = public.current_client_id())
  with check (client_id = public.current_client_id());
-- El trigger guard_checkin_admin_fields impide que el cliente toque la
-- respuesta del administrador aunque la política permita el UPDATE.

-- testimonials --------------------------------------------------------------
drop policy if exists testimonials_admin_all on public.testimonials;
create policy testimonials_admin_all on public.testimonials
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists testimonials_public_read on public.testimonials;
create policy testimonials_public_read on public.testimonials
  for select to anon, authenticated
  using (is_published = true and consent_confirmed = true);

-- notifications -------------------------------------------------------------
drop policy if exists notifications_admin_all on public.notifications;
create policy notifications_admin_all on public.notifications
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists notifications_own_read on public.notifications;
create policy notifications_own_read on public.notifications
  for select to authenticated
  using (profile_id = auth.uid());

drop policy if exists notifications_own_update on public.notifications;
create policy notifications_own_update on public.notifications
  for update to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

drop policy if exists notifications_own_delete on public.notifications;
create policy notifications_own_delete on public.notifications
  for delete to authenticated
  using (profile_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 9. Storage: bucket privado para fotos de progreso
-- Convención de rutas: "<profile_id>/<archivo>". Cada cliente solo accede a
-- su carpeta; el administrador accede a todas. El bucket es privado: las
-- fotos se sirven con URLs firmadas de corta duración desde el servidor.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('client-progress', 'client-progress', false)
on conflict (id) do nothing;

drop policy if exists storage_progress_admin_all on storage.objects;
create policy storage_progress_admin_all on storage.objects
  for all to authenticated
  using (bucket_id = 'client-progress' and public.is_admin())
  with check (bucket_id = 'client-progress' and public.is_admin());

drop policy if exists storage_progress_owner_read on storage.objects;
create policy storage_progress_owner_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'client-progress'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists storage_progress_owner_insert on storage.objects;
create policy storage_progress_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'client-progress'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists storage_progress_owner_update on storage.objects;
create policy storage_progress_owner_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'client-progress'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'client-progress'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists storage_progress_owner_delete on storage.objects;
create policy storage_progress_owner_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'client-progress'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ----------------------------------------------------------------------------
-- 10. Datos iniciales mínimos (opcionales, editables desde el panel)
-- Servicios de ejemplo SIN precios inventados: Oscar los edita o los borra.
-- ----------------------------------------------------------------------------
insert into public.services (name, slug, description, billing_period, modules, is_active, sort_order)
values
  ('Asesoría de entrenamiento', 'asesoria-entrenamiento',
   'Plan de entrenamiento personalizado con seguimiento y revisiones periódicas.',
   'monthly', '{"training": true, "nutrition": false}'::jsonb, false, 1),
  ('Asesoría integral', 'asesoria-integral',
   'Entrenamiento y nutrición con seguimiento completo y revisiones periódicas.',
   'monthly', '{"training": true, "nutrition": true}'::jsonb, false, 2)
on conflict (slug) do nothing;
-- Los servicios nacen desactivados (is_active = false) para que Oscar los
-- revise y active cuando confirme su oferta real.

-- ============================================================================
-- Fin de la migración 1.0.0
-- Siguiente paso manual: crear el usuario de Oscar en Auth y promoverlo:
--   update public.profiles set role = 'admin' where email = 'EMAIL_DE_OSCAR';
-- ============================================================================
