alter table public.on_training_assigned_plans
  add column if not exists storage_path text,
  add column if not exists file_name text,
  add column if not exists mime_type text,
  add column if not exists size_bytes bigint;

alter table public.on_training_assigned_plans
  drop constraint if exists on_training_assigned_plans_pdf_size_check;

alter table public.on_training_assigned_plans
  add constraint on_training_assigned_plans_pdf_size_check
  check (size_bytes is null or (size_bytes > 0 and size_bytes <= 26214400));

create index if not exists on_training_assigned_plans_client_type_updated_idx
  on public.on_training_assigned_plans (client_user_id, plan_type, updated_at desc);
