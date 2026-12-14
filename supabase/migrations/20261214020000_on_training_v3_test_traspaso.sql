-- ON TRAINING — delta v3 sobre las migraciones v2 del repositorio
-- (20261214000000_on_training_init.sql + 20261214010000_on_training_v2_planes_pagos.sql).
-- SOLO para quien ya ejecutó la ruta v2. Instalación nueva: ejecutar en su
-- lugar la consolidada 20261214_on_training.sql, nunca ambas rutas.
-- Estado: NO ejecutada contra un PostgreSQL real todavía (Supabase no está
-- conectado). Revisar y probar con dos usuarios antes de abrir al público.
-- Añade el modo prueba TEST (is_test), el traspaso de administrador
-- (admin_transfers) y los textos editables (site_content).

alter table public.profiles
  add column if not exists is_test boolean not null default false;
alter table public.clients
  add column if not exists is_test boolean not null default false;
alter table public.consultation_requests
  add column if not exists is_test boolean not null default false;

create table if not exists public.site_content (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_transfers (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null,
  expires_at timestamptz not null,
  used boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.site_content enable row level security;
alter table public.admin_transfers enable row level security;
-- Sin políticas públicas: site_content y admin_transfers solo se tocan desde
-- el servidor con service_role y validación de rol (igual que en
-- server/src/actions.ts). El código de traspaso se guarda hasheado, es de un
-- solo uso y caduca a los 7 días.
