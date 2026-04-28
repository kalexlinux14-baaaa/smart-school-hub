
-- 1. Audit log table
CREATE TABLE IF NOT EXISTS public.approval_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_user_id UUID NOT NULL,
  target_email TEXT,
  target_nama TEXT,
  action TEXT NOT NULL CHECK (action IN ('approved','rejected','revoked','role_changed')),
  performed_by UUID,
  performed_by_email TEXT,
  performed_by_nama TEXT,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_target ON public.approval_audit_log(target_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.approval_audit_log(created_at DESC);

ALTER TABLE public.approval_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Audit: super_admin read" ON public.approval_audit_log;
CREATE POLICY "Audit: super_admin read"
ON public.approval_audit_log FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Audit: super_admin insert" ON public.approval_audit_log;
CREATE POLICY "Audit: super_admin insert"
ON public.approval_audit_log FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'super_admin') AND performed_by = auth.uid());

-- 2. Trigger otomatis: catat saat profiles.is_approved berubah
CREATE OR REPLACE FUNCTION public.tg_log_approval_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor_id UUID := auth.uid();
  actor_profile RECORD;
BEGIN
  IF actor_id IS NOT NULL THEN
    SELECT email, nama_lengkap INTO actor_profile FROM public.profiles WHERE id = actor_id;
  END IF;

  IF (OLD.is_approved = false AND NEW.is_approved = true) THEN
    INSERT INTO public.approval_audit_log(target_user_id, target_email, target_nama, action, performed_by, performed_by_email, performed_by_nama)
    VALUES (NEW.id, NEW.email, NEW.nama_lengkap, 'approved', actor_id, actor_profile.email, actor_profile.nama_lengkap);
  ELSIF (OLD.is_approved = true AND NEW.is_approved = false) THEN
    INSERT INTO public.approval_audit_log(target_user_id, target_email, target_nama, action, performed_by, performed_by_email, performed_by_nama)
    VALUES (NEW.id, NEW.email, NEW.nama_lengkap, 'revoked', actor_id, actor_profile.email, actor_profile.nama_lengkap);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_approval ON public.profiles;
CREATE TRIGGER trg_log_approval
AFTER UPDATE OF is_approved ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.tg_log_approval_change();

-- 3. Fix SECURITY DEFINER linter warnings
-- handle_new_user is only meant to run via auth.users trigger, never callable from API
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- has_role and is_approved are used in RLS policies; they need to be SECURITY DEFINER
-- but should not be callable by users directly - revoke EXECUTE from authenticated/anon
-- (RLS policies invoke them with elevated privilege regardless)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_approved(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_my_role() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.tg_log_approval_change() FROM PUBLIC, anon, authenticated;

-- get_my_role is called by client; recreate as SECURITY INVOKER so it runs as caller
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1
$$;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;

-- 4. Ensure auth.users trigger exists (in case not previously created)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
