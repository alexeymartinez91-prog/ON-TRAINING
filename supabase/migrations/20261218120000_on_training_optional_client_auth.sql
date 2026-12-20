-- ON TRAINING: permitir fichas de clientes sin cuenta Auth vinculada.
-- La restricción UNIQUE admite múltiples NULL en PostgreSQL; el id de la ficha
-- se usa para editar registros sin depender del UUID del usuario.
alter table public.on_training_client_profiles
  alter column client_user_id drop not null;
