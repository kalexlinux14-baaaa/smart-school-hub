-- 1) Tambah kolom approval di profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_approved boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS approved_by uuid;

-- 2) Helper SECURITY DEFINER: cek apakah user sudah approved (anti-recursion)
CREATE OR REPLACE FUNCTION public.is_approved(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT is_approved FROM public.profiles WHERE id = _user_id), false)
$$;

-- 3) Update trigger handle_new_user: user pertama auto-approve + super_admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count INTEGER;
  is_first BOOLEAN;
BEGIN
  SELECT COUNT(*) INTO user_count FROM auth.users;
  is_first := (user_count = 1);

  INSERT INTO public.profiles (id, nama_lengkap, email, is_approved, approved_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nama_lengkap', NEW.email),
    NEW.email,
    is_first,
    CASE WHEN is_first THEN now() ELSE NULL END
  );

  IF is_first THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'super_admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'guru');
  END IF;

  RETURN NEW;
END;
$$;

-- 4) Pastikan trigger terpasang
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5) Update RLS: semua tabel data hanya untuk approved users
-- jadwal_pembelajaran
DROP POLICY IF EXISTS "Jadwal: admin/badan read all" ON public.jadwal_pembelajaran;
DROP POLICY IF EXISTS "Jadwal: admin/badan write" ON public.jadwal_pembelajaran;
DROP POLICY IF EXISTS "Jadwal: guru read own" ON public.jadwal_pembelajaran;

CREATE POLICY "Jadwal: admin/badan read all"
ON public.jadwal_pembelajaran FOR SELECT TO authenticated
USING (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)));

CREATE POLICY "Jadwal: admin/badan write"
ON public.jadwal_pembelajaran FOR ALL TO authenticated
USING (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)))
WITH CHECK (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)));

CREATE POLICY "Jadwal: guru read own"
ON public.jadwal_pembelajaran FOR SELECT TO authenticated
USING (public.is_approved(auth.uid()) AND guru_id = auth.uid());

-- laporan_harian
DROP POLICY IF EXISTS "Laporan: admin/badan read all" ON public.laporan_harian;
DROP POLICY IF EXISTS "Laporan: admin/badan write" ON public.laporan_harian;
DROP POLICY IF EXISTS "Laporan: guru insert own" ON public.laporan_harian;
DROP POLICY IF EXISTS "Laporan: guru read own" ON public.laporan_harian;
DROP POLICY IF EXISTS "Laporan: guru update own" ON public.laporan_harian;

CREATE POLICY "Laporan: admin/badan read all"
ON public.laporan_harian FOR SELECT TO authenticated
USING (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)));

CREATE POLICY "Laporan: admin/badan write"
ON public.laporan_harian FOR ALL TO authenticated
USING (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)))
WITH CHECK (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)));

CREATE POLICY "Laporan: guru read own"
ON public.laporan_harian FOR SELECT TO authenticated
USING (public.is_approved(auth.uid()) AND guru_id = auth.uid());

CREATE POLICY "Laporan: guru insert own"
ON public.laporan_harian FOR INSERT TO authenticated
WITH CHECK (public.is_approved(auth.uid()) AND guru_id = auth.uid());

CREATE POLICY "Laporan: guru update own"
ON public.laporan_harian FOR UPDATE TO authenticated
USING (public.is_approved(auth.uid()) AND guru_id = auth.uid());

-- Master tables (jurusan, kelas, mata_pelajaran, tahun_ajaran): approved-only read
DROP POLICY IF EXISTS "Master read" ON public.jurusan;
DROP POLICY IF EXISTS "Master write" ON public.jurusan;
CREATE POLICY "Master read" ON public.jurusan FOR SELECT TO authenticated
USING (public.is_approved(auth.uid()));
CREATE POLICY "Master write" ON public.jurusan FOR ALL TO authenticated
USING (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)))
WITH CHECK (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)));

DROP POLICY IF EXISTS "Master read" ON public.kelas;
DROP POLICY IF EXISTS "Master write" ON public.kelas;
CREATE POLICY "Master read" ON public.kelas FOR SELECT TO authenticated
USING (public.is_approved(auth.uid()));
CREATE POLICY "Master write" ON public.kelas FOR ALL TO authenticated
USING (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)))
WITH CHECK (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)));

DROP POLICY IF EXISTS "Master read" ON public.mata_pelajaran;
DROP POLICY IF EXISTS "Master write" ON public.mata_pelajaran;
CREATE POLICY "Master read" ON public.mata_pelajaran FOR SELECT TO authenticated
USING (public.is_approved(auth.uid()));
CREATE POLICY "Master write" ON public.mata_pelajaran FOR ALL TO authenticated
USING (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)))
WITH CHECK (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)));

DROP POLICY IF EXISTS "Master read" ON public.tahun_ajaran;
DROP POLICY IF EXISTS "Master write" ON public.tahun_ajaran;
CREATE POLICY "Master read" ON public.tahun_ajaran FOR SELECT TO authenticated
USING (public.is_approved(auth.uid()));
CREATE POLICY "Master write" ON public.tahun_ajaran FOR ALL TO authenticated
USING (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)))
WITH CHECK (public.is_approved(auth.uid()) AND (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'badan_harian'::app_role)));