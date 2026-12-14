-- ON TRAINING — migración Supabase/PostgreSQL (producción)
-- Estado: NO ejecutada contra un PostgreSQL real todavía. Revisar y probar
-- con dos usuarios (cliente y administrador) antes de abrir al público.
-- Replica el modelo de server/src/schema.ts, incluido is_test (modo prueba)
-- y admin_transfers (traspaso de administrador con código de un solo uso).

create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role text not null check (role in ('admin','client')),
  full_name text not null,
  phone text not null default '',
  active boolean not null default true,
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tagline text not null default '',
  description text not null default '',
  includes text not null default '',
  price_label text not null default '',
  price_eur numeric not null default 0,
  duration_months int not null default 0,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consultation_requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  full_name text not null,
  email text not null,
  phone text not null default '',
  age int,
  goal text not null default '',
  experience text not null default '',
  availability text not null default '',
  place text not null default '',
  service_id uuid references public.services(id),
  service_name text not null default '',
  extra text not null default '',
  health text not null default '',
  status text not null default 'nueva'
    check (status in ('nueva','contactada','en_revision','aceptada','descartada')),
  admin_notes text not null default '',
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id),
  full_name text not null,
  email text not null,
  phone text not null default '',
  goal text not null default '',
  status text not null default 'activo' check (status in ('activo','pausado','inactivo')),
  service_id uuid references public.services(id),
  start_date date,
  next_check_in date,
  end_date date,
  notes text not null default '',
  module_training boolean not null default true,
  module_nutrition boolean not null default true,
  payment_status text not null default 'pendiente'
    check (payment_status in ('pendiente','pagado','vencido')),
  payment_method text not null default '',
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exercises (
  id text primary key,
  name text not null,
  muscle_group text not null default '',
  equipment text not null default '',
  level text not null default 'Intermedio',
  source text not null default 'propio' check (source in ('catalogo','propio')),
  search_text text not null default '',
  default_sets text not null default '3',
  default_reps text not null default '8-12',
  rest_seconds int not null default 90,
  instructions text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index exercises_group_idx on public.exercises (muscle_group);
create index exercises_search_idx on public.exercises (search_text);

create table public.training_plans (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  title text not null,
  description text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.training_plans(id) on delete cascade,
  exercise_id text references public.exercises(id),
  exercise_name text not null,
  day_label text not null default 'Día 1',
  sets text not null default '3',
  reps text not null default '8-12',
  rest_seconds int not null default 90,
  notes text not null default '',
  rir text not null default '',
  sort_order int not null default 0
);

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  plan_id uuid references public.training_plans(id),
  title text not null,
  date date not null,
  duration_min int,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  title text not null,
  guidelines text not null default '',
  meals text not null default '',
  calories int, protein_g int, carbs_g int, fat_g int,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.progress_records (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  date date not null,
  weight_kg numeric, waist_cm numeric, chest_cm numeric,
  arm_cm numeric, thigh_cm numeric,
  photo_path text,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  scheduled_date date,
  status text not null default 'pendiente'
    check (status in ('pendiente','completada','cancelada')),
  client_notes text not null default '',
  coach_feedback text not null default '',
  photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  role_label text not null default '',
  text text not null,
  status text not null default 'borrador'
    check (status in ('borrador','aprobado','publicado')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  audience text not null check (audience in ('admin','client')),
  client_id uuid references public.clients(id) on delete cascade,
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.site_content (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  amount_eur numeric not null,
  method text not null default 'transferencia'
    check (method in ('transferencia','efectivo','otro')),
  paid_date date,
  period_start date,
  period_end date,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  sender text not null check (sender in ('admin','client')),
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  date date not null,
  compliance int not null default 3 check (compliance between 1 and 5),
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (client_id, date)
);

create table public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  exercise_name text not null,
  date date not null,
  weight_kg numeric,
  reps int,
  rpe numeric,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.plan_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  items_json jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.admin_transfers (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null,
  expires_at timestamptz not null,
  used boolean not null default false,
  created_at timestamptz not null default now()
);

-- Row Level Security: activar en todo. Las políticas finas se prueban con
-- usuarios reales: el cliente solo accede a filas de su propio client_id
-- (clients.profile_id = auth.uid()) y el administrador por rol en profiles,
-- comprobado siempre en servidor, nunca confiando en el frontend.
alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.consultation_requests enable row level security;
alter table public.clients enable row level security;
alter table public.exercises enable row level security;
alter table public.training_plans enable row level security;
alter table public.plan_items enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.nutrition_plans enable row level security;
alter table public.progress_records enable row level security;
alter table public.check_ins enable row level security;
alter table public.testimonials enable row level security;
alter table public.notifications enable row level security;
alter table public.site_content enable row level security;
alter table public.payments enable row level security;
alter table public.messages enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.exercise_logs enable row level security;
alter table public.plan_templates enable row level security;
alter table public.admin_transfers enable row level security;

-- Lectura pública: servicios activos, testimonios publicados, ejercicios.
create policy "servicios activos públicos" on public.services
  for select using (active);
create policy "testimonios publicados públicos" on public.testimonials
  for select using (status = 'publicado');
create policy "ejercicios públicos" on public.exercises
  for select using (true);
-- El resto de accesos pasa por el servidor con service_role y validación de
-- rol/propiedad en cada acción (mismo criterio que server/src/actions.ts).
