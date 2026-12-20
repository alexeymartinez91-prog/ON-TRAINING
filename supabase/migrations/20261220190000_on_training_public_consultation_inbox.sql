-- Public ON TRAINING consultation inbox.
-- Public visitors may submit a new request; only admins can read or manage requests.

ALTER TABLE public.consultation_requests
  ALTER COLUMN email DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS instagram text,
  ADD COLUMN IF NOT EXISTS training_material text,
  ADD COLUMN IF NOT EXISTS request_code text;

ALTER TABLE public.consultation_requests
  ADD CONSTRAINT consultation_requests_contact_method_check
  CHECK (email IS NOT NULL OR NULLIF(btrim(instagram), '') IS NOT NULL);

ALTER TABLE public.consultation_requests
  ADD CONSTRAINT consultation_requests_request_code_check
  CHECK (request_code IS NULL OR request_code ~ '^OT-[0-9]{6}$');

CREATE UNIQUE INDEX IF NOT EXISTS consultation_requests_request_code_uidx
  ON public.consultation_requests (request_code)
  WHERE request_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS consultation_requests_status_created_at_idx
  ON public.consultation_requests (status, created_at DESC);

DROP POLICY IF EXISTS requests_public_insert ON public.consultation_requests;
CREATE POLICY requests_public_insert
  ON public.consultation_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    privacy_consent = true
    AND status = 'new'
    AND admin_notes IS NULL
    AND client_id IS NULL
    AND request_code IS NOT NULL
    AND (email IS NOT NULL OR NULLIF(btrim(instagram), '') IS NOT NULL)
  );

CREATE OR REPLACE FUNCTION public.notify_admins_on_consultation_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  INSERT INTO public.notifications (profile_id, type, title, body, related_entity, related_id)
  SELECT p.id,
         'info',
         'Nueva solicitud de asesoría',
         NEW.full_name || ' · ' || COALESCE(NEW.service_name_snapshot, 'Información general'),
         'consultation_request',
         NEW.id
  FROM public.profiles AS p
  WHERE p.role = 'admin';

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_admins_on_consultation_request() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_consultation_request_notify_admins ON public.consultation_requests;
CREATE TRIGGER on_consultation_request_notify_admins
AFTER INSERT ON public.consultation_requests
FOR EACH ROW
EXECUTE FUNCTION public.notify_admins_on_consultation_request();
