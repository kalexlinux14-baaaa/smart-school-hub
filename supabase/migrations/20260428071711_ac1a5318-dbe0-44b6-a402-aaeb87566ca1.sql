
CREATE OR REPLACE FUNCTION public.tg_log_approval_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor_id UUID := auth.uid();
  actor_email TEXT := NULL;
  actor_nama TEXT := NULL;
BEGIN
  IF actor_id IS NOT NULL THEN
    SELECT email, nama_lengkap INTO actor_email, actor_nama FROM public.profiles WHERE id = actor_id;
  END IF;

  IF (OLD.is_approved = false AND NEW.is_approved = true) THEN
    INSERT INTO public.approval_audit_log(target_user_id, target_email, target_nama, action, performed_by, performed_by_email, performed_by_nama)
    VALUES (NEW.id, NEW.email, NEW.nama_lengkap, 'approved', actor_id, actor_email, actor_nama);
  ELSIF (OLD.is_approved = true AND NEW.is_approved = false) THEN
    INSERT INTO public.approval_audit_log(target_user_id, target_email, target_nama, action, performed_by, performed_by_email, performed_by_nama)
    VALUES (NEW.id, NEW.email, NEW.nama_lengkap, 'revoked', actor_id, actor_email, actor_nama);
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.tg_log_approval_change() FROM PUBLIC, anon, authenticated;
