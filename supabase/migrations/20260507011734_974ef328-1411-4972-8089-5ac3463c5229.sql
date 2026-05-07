
-- 1) Hapus policy update lama yang terlalu longgar
DROP POLICY IF EXISTS "Profiles: own update" ON public.profiles;

-- 2) User boleh update profil sendiri TAPI hanya field non-sensitif
CREATE POLICY "Profiles: own update non-sensitive"
ON public.profiles FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- 3) Trigger: blok perubahan field sensitif kecuali oleh super_admin
CREATE OR REPLACE FUNCTION public.tg_protect_profile_sensitive()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'super_admin') THEN
    IF (NEW.is_approved IS DISTINCT FROM OLD.is_approved)
       OR (NEW.approved_at IS DISTINCT FROM OLD.approved_at)
       OR (NEW.approved_by IS DISTINCT FROM OLD.approved_by) THEN
      RAISE EXCEPTION 'Only super_admin can change approval status';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS protect_profile_sensitive ON public.profiles;
CREATE TRIGGER protect_profile_sensitive
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.tg_protect_profile_sensitive();

-- 4) Pasang trigger audit log (sebelumnya fungsi ada tapi belum di-attach)
DROP TRIGGER IF EXISTS log_approval_change ON public.profiles;
CREATE TRIGGER log_approval_change
AFTER UPDATE OF is_approved ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.tg_log_approval_change();
