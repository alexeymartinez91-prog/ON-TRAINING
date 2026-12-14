-- ON TRAINING v2 — planes/precios reales, pagos manuales, check-ins, mensajes,
-- fotos de progreso, plantillas y registros de sesión/nutrición.
-- Ejecutar DESPUÉS de 20261214000000_on_training_init.sql.
-- NOTA: revisado estructuralmente; aún no ejecutado contra un PostgreSQL real.
-- Probar primero en un proyecto Supabase de prueba.

-- ---------------------------------------------------------------------------
-- Servicios / planes reales de Óscar (2026-12-14)
-- ---------------------------------------------------------------------------
insert into public.services (name, description, duration_months, price_eur, active)
values
  ('Asesoría 1:1 · 1 mes',  'Asesoría online personalizada 1:1: entrenamiento, nutrición y seguimiento.', 1,  70,  true),
  ('Asesoría 1:1 · 3 meses','Asesoría online personalizada 1:1: entrenamiento, nutrición y seguimiento.', 3,  180, true),
  ('Asesoría 1:1 · 6 meses','Asesoría online personalizada 1:1: entrenamiento, nutrición y seguimiento.', 6,  350, true),
  ('Asesoría 1:1 · 1 año',  'Asesoría online personalizada 1:1: entrenamiento, nutrición y seguimiento.', 12, 500, true)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Pagos manuales (transferencia bancaria o efectivo; sin pasarela online)
-- ---------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  amount_eur numeric(10,2) not null check (amount_eur >= 0),
  method text not null check (method in ('transferencia','efectivo')),
  status text not null default 'pendiente' check (status in ('pendiente','pagado','vencido','anulado')),
  paid_at date,
  period_start date,
  period_end date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists payments_client_idx on public.payments(client_id);
create index if not exists payments_period_end_idx on public.payments(period_end);

-- ---------------------------------------------------------------------------
-- Check-ins semanales del cliente
-- ---------------------------------------------------------------------------
create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  week_of date not null,
  weight_kg numeric(6,2),
  waist_cm numeric(6,2),
  energy smallint check (energy between 1 and 10),
  adherence smallint check (adherence between 1 and 10),
  feelings text,
  questions text,
  photo_path text,
  coach_reply text,
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  unique (client_id, week_of)
);

-- ---------------------------------------------------------------------------
-- Mensajes cliente <-> Óscar
-- ---------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  sender_role text not null check (sender_role in ('client','admin')),
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists messages_client_idx on public.messages(client_id, created_at);

-- ---------------------------------------------------------------------------
-- Progreso: medidas y fotos privadas
-- ---------------------------------------------------------------------------
create table if not exists public.progress_records (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  recorded_on date not null default current_date,
  weight_kg numeric(6,2),
  waist_cm numeric(6,2),
  chest_cm numeric(6,2),
  arm_cm numeric(6,2),
  thigh_cm numeric(6,2),
  photo_path text,
  notes text,
  created_at timestamptz not null default now()
);

-- Bucket privado para fotos de progreso (crear también desde el panel si falta)
insert into storage.buckets (id, name, public)
values ('client-progress', 'client-progress', false)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Plantillas de planes de entrenamiento
-- ---------------------------------------------------------------------------
create table if not exists public.plan_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  structure jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Sesiones de entrenamiento y registro por ejercicio
-- ---------------------------------------------------------------------------
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  plan_id uuid references public.training_plans(id) on delete set null,
  day_label text,
  performed_on date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions(id) on delete cascade,
  exercise_id uuid references public.exercises(id) on delete set null,
  set_number smallint not null default 1,
  weight_kg numeric(7,2),
  reps smallint,
  rpe numeric(3,1) check (rpe between 1 and 10),
  estimated_1rm_kg numeric(7,2),
  created_at timestamptz not null default now()
);
create index if not exists exercise_logs_session_idx on public.exercise_logs(session_id);

-- ---------------------------------------------------------------------------
-- Nutrición: planes y cumplimiento diario
-- ---------------------------------------------------------------------------
create table if not exists public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  calories_kcal integer,
  protein_g integer,
  carbs_g integer,
  fat_g integer,
  meals jsonb not null default '[]'::jsonb,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  logged_on date not null default current_date,
  adherence smallint check (adherence between 1 and 10),
  notes text,
  created_at timestamptz not null default now(),
  unique (client_id, logged_on)
);

-- ---------------------------------------------------------------------------
-- Notificaciones internas
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- RLS: activar en todas las tablas nuevas
-- ---------------------------------------------------------------------------
alter table public.payments enable row level security;
alter table public.check_ins enable row level security;
alter table public.messages enable row level security;
alter table public.progress_records enable row level security;
alter table public.plan_templates enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.exercise_logs enable row level security;
alter table public.nutrition_plans enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.notifications enable row level security;

-- Políticas: el admin (is_admin()) gestiona todo; cada cliente solo ve lo suyo.
-- Se asume profiles.id = auth.uid() y clients.profile_id enlaza cliente<->perfil.
create policy payments_admin_all on public.payments
  for all using (public.is_admin()) with check (public.is_admin());
create policy payments_client_read on public.payments
  for select using (exists (select 1 from public.clients c where c.id = payments.client_id and c.profile_id = auth.uid()));

create policy check_ins_admin_all on public.check_ins
  for all using (public.is_admin()) with check (public.is_admin());
create policy check_ins_client_rw on public.check_ins
  for all using (exists (select 1 from public.clients c where c.id = check_ins.client_id and c.profile_id = auth.uid()))
  with check (exists (select 1 from public.clients c where c.id = check_ins.client_id and c.profile_id = auth.uid()));

create policy messages_admin_all on public.messages
  for all using (public.is_admin()) with check (public.is_admin());
create policy messages_client_rw on public.messages
  for all using (exists (select 1 from public.clients c where c.id = messages.client_id and c.profile_id = auth.uid()))
  with check (exists (select 1 from public.clients c where c.id = messages.client_id and c.profile_id = auth.uid()));

create policy progress_admin_all on public.progress_records
  for all using (public.is_admin()) with check (public.is_admin());
create policy progress_client_rw on public.progress_records
  for all using (exists (select 1 from public.clients c where c.id = progress_records.client_id and c.profile_id = auth.uid()))
  with check (exists (select 1 from public.clients c where c.id = progress_records.client_id and c.profile_id = auth.uid()));

create policy templates_admin_all on public.plan_templates
  for all using (public.is_admin()) with check (public.is_admin());

create policy sessions_admin_all on public.workout_sessions
  for all using (public.is_admin()) with check (public.is_admin());
create policy sessions_client_rw on public.workout_sessions
  for all using (exists (select 1 from public.clients c where c.id = workout_sessions.client_id and c.profile_id = auth.uid()))
  with check (exists (select 1 from public.clients c where c.id = workout_sessions.client_id and c.profile_id = auth.uid()));

create policy exercise_logs_admin_all on public.exercise_logs
  for all using (public.is_admin()) with check (public.is_admin());
create policy exercise_logs_client_rw on public.exercise_logs
  for all using (exists (select 1 from public.workout_sessions s join public.clients c on c.id = s.client_id where s.id = exercise_logs.session_id and c.profile_id = auth.uid()))
  with check (exists (select 1 from public.workout_sessions s join public.clients c on c.id = s.client_id where s.id = exercise_logs.session_id and c.profile_id = auth.uid()));

create policy nutrition_plans_admin_all on public.nutrition_plans
  for all using (public.is_admin()) with check (public.is_admin());
create policy nutrition_plans_client_read on public.nutrition_plans
  for select using (exists (select 1 from public.clients c where c.id = nutrition_plans.client_id and c.profile_id = auth.uid()));

create policy nutrition_logs_admin_all on public.nutrition_logs
  for all using (public.is_admin()) with check (public.is_admin());
create policy nutrition_logs_client_rw on public.nutrition_logs
  for all using (exists (select 1 from public.clients c where c.id = nutrition_logs.client_id and c.profile_id = auth.uid()))
  with check (exists (select 1 from public.clients c where c.id = nutrition_logs.client_id and c.profile_id = auth.uid()));

create policy notifications_owner_rw on public.notifications
  for all using (profile_id = auth.uid() or public.is_admin())
  with check (profile_id = auth.uid() or public.is_admin());

-- Storage: fotos de progreso privadas por carpeta de cliente (client_id/...)
create policy progress_photos_client_rw on storage.objects
  for all using (
    bucket_id = 'client-progress'
    and exists (select 1 from public.clients c where c.profile_id = auth.uid() and (storage.foldername(name))[1] = c.id::text)
  )
  with check (
    bucket_id = 'client-progress'
    and exists (select 1 from public.clients c where c.profile_id = auth.uid() and (storage.foldername(name))[1] = c.id::text)
  );
create policy progress_photos_admin_all on storage.objects
  for all using (bucket_id = 'client-progress' and public.is_admin())
  with check (bucket_id = 'client-progress' and public.is_admin());
