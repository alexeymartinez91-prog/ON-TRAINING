-- ON TRAINING: permitir varias solicitudes de seguimiento por cliente.
-- El historial y las respuestas anteriores se conservan.
ALTER TABLE public.on_training_checkin_requests
  DROP CONSTRAINT IF EXISTS on_training_checkin_requests_client_user_id_key;

CREATE INDEX IF NOT EXISTS on_training_checkin_requests_client_active_created_idx
  ON public.on_training_checkin_requests (client_user_id, is_active, created_at DESC);

COMMENT ON TABLE public.on_training_checkin_requests IS
  'Historial de solicitudes de seguimiento; un cliente puede tener varias solicitudes activas o archivadas.';
