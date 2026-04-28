-- Schema aplikasi Harbas — disalin dari migrasi Lovable agar deploy lokal
-- siap pakai tanpa langkah manual.

-- enum role
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('super_admin','badan_harian','guru');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY,
  nama_lengkap text NOT NULL,
  nip text, email text, no_hp text, foto_url text,
  face_descriptor jsonb, signature_data text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

CREATE TABLE IF NOT EXISTS public.tahun_ajaran (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL, is_aktif boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.jurusan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kode text NOT NULL, nama text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kelas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL, tingkat text NOT NULL,
  jurusan_id uuid, tahun_ajaran_id uuid, wali_kelas_id uuid,
  jumlah_siswa integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.mata_pelajaran (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kode text NOT NULL, nama text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.jadwal_pembelajaran (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tanggal date NOT NULL, kelas_id uuid NOT NULL,
  guru_id uuid, mata_pelajaran_id uuid,
  jam text NOT NULL, waktu text NOT NULL,
  masuk_kelas time, keluar_kelas time,
  kehadiran text, keterangan text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.laporan_harian (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tanggal date NOT NULL, kelas_id uuid NOT NULL,
  jurusan_id uuid, guru_id uuid, mata_pelajaran_id uuid,
  jam text, hal_buku text,
  materi text NOT NULL, tujuan_pembelajaran text,
  hadir int DEFAULT 0, alfa int DEFAULT 0, izin int DEFAULT 0, sakit int DEFAULT 0,
  siswa_tidak_hadir jsonb DEFAULT '[]'::jsonb,
  keterangan text, signature_data text,
  face_verified boolean DEFAULT false, verification_method text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- security helpers
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role);
$$;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.app_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1;
$$;

-- enable RLS
ALTER TABLE public.profiles            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tahun_ajaran        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jurusan             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kelas               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mata_pelajaran      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jadwal_pembelajaran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.laporan_harian      ENABLE ROW LEVEL SECURITY;

-- Policies (mirror dari Lovable Cloud)
DROP POLICY IF EXISTS "Profiles: own read"               ON public.profiles;
CREATE POLICY "Profiles: own read"   ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
DROP POLICY IF EXISTS "Profiles: own update"             ON public.profiles;
CREATE POLICY "Profiles: own update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());
DROP POLICY IF EXISTS "Profiles: admin manage"           ON public.profiles;
CREATE POLICY "Profiles: admin manage" ON public.profiles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin')) WITH CHECK (public.has_role(auth.uid(),'super_admin'));
DROP POLICY IF EXISTS "Profiles: admin & badan read all" ON public.profiles;
CREATE POLICY "Profiles: admin & badan read all" ON public.profiles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));

DROP POLICY IF EXISTS "Roles: own read"   ON public.user_roles;
CREATE POLICY "Roles: own read"   ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS "Roles: admin read all" ON public.user_roles;
CREATE POLICY "Roles: admin read all" ON public.user_roles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin'));
DROP POLICY IF EXISTS "Roles: admin manage" ON public.user_roles;
CREATE POLICY "Roles: admin manage" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin')) WITH CHECK (public.has_role(auth.uid(),'super_admin'));

-- Master tables (read = all auth, write = admin/badan)
DO $$ DECLARE t text;
BEGIN FOR t IN SELECT unnest(ARRAY['tahun_ajaran','jurusan','kelas','mata_pelajaran']) LOOP
  EXECUTE format('DROP POLICY IF EXISTS "Master read"  ON public.%I', t);
  EXECUTE format('CREATE POLICY "Master read"  ON public.%I FOR SELECT TO authenticated USING (true)', t);
  EXECUTE format('DROP POLICY IF EXISTS "Master write" ON public.%I', t);
  EXECUTE format($f$CREATE POLICY "Master write" ON public.%I FOR ALL TO authenticated
    USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'))
    WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'))$f$, t);
END LOOP; END $$;

-- Jadwal
DROP POLICY IF EXISTS "Jadwal: admin/badan read all" ON public.jadwal_pembelajaran;
CREATE POLICY "Jadwal: admin/badan read all" ON public.jadwal_pembelajaran FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));
DROP POLICY IF EXISTS "Jadwal: guru read own" ON public.jadwal_pembelajaran;
CREATE POLICY "Jadwal: guru read own" ON public.jadwal_pembelajaran FOR SELECT TO authenticated
  USING (guru_id = auth.uid());
DROP POLICY IF EXISTS "Jadwal: admin/badan write" ON public.jadwal_pembelajaran;
CREATE POLICY "Jadwal: admin/badan write" ON public.jadwal_pembelajaran FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));

-- Laporan
DROP POLICY IF EXISTS "Laporan: admin/badan read all" ON public.laporan_harian;
CREATE POLICY "Laporan: admin/badan read all" ON public.laporan_harian FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));
DROP POLICY IF EXISTS "Laporan: guru read own"   ON public.laporan_harian;
CREATE POLICY "Laporan: guru read own"   ON public.laporan_harian FOR SELECT TO authenticated USING (guru_id = auth.uid());
DROP POLICY IF EXISTS "Laporan: guru insert own" ON public.laporan_harian;
CREATE POLICY "Laporan: guru insert own" ON public.laporan_harian FOR INSERT TO authenticated WITH CHECK (guru_id = auth.uid());
DROP POLICY IF EXISTS "Laporan: guru update own" ON public.laporan_harian;
CREATE POLICY "Laporan: guru update own" ON public.laporan_harian FOR UPDATE TO authenticated USING (guru_id = auth.uid());
DROP POLICY IF EXISTS "Laporan: admin/badan write" ON public.laporan_harian;
CREATE POLICY "Laporan: admin/badan write" ON public.laporan_harian FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.tg_set_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
DO $$ DECLARE t text;
BEGIN FOR t IN SELECT unnest(ARRAY['profiles','jadwal_pembelajaran','laporan_harian']) LOOP
  EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I', t);
  EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at()', t);
END LOOP; END $$;

-- Auto-create profile + role saat user baru
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c int;
BEGIN
  INSERT INTO public.profiles(id, nama_lengkap, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nama_lengkap', NEW.email), NEW.email);
  SELECT count(*) INTO c FROM auth.users;
  IF c = 1 THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'super_admin');
  ELSE
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'guru');
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
