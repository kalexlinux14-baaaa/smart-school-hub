
-- ============ ENUM ROLES ============
CREATE TYPE public.app_role AS ENUM ('super_admin', 'badan_harian', 'guru');

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama_lengkap TEXT NOT NULL,
  nip TEXT,
  email TEXT,
  no_hp TEXT,
  foto_url TEXT,
  face_descriptor JSONB,
  signature_data TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============ USER_ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ============ HAS_ROLE FUNCTION ============
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.app_role
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1
$$;

-- ============ MASTER: TAHUN AJARAN ============
CREATE TABLE public.tahun_ajaran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL UNIQUE,
  is_aktif BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tahun_ajaran ENABLE ROW LEVEL SECURITY;

-- ============ MASTER: JURUSAN ============
CREATE TABLE public.jurusan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.jurusan ENABLE ROW LEVEL SECURITY;

-- ============ MASTER: KELAS ============
CREATE TABLE public.kelas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  tingkat TEXT NOT NULL, -- X, XI, XII
  jurusan_id UUID REFERENCES public.jurusan(id) ON DELETE SET NULL,
  tahun_ajaran_id UUID REFERENCES public.tahun_ajaran(id) ON DELETE SET NULL,
  jumlah_siswa INTEGER DEFAULT 0,
  wali_kelas_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY;

-- ============ MASTER: MATA PELAJARAN ============
CREATE TABLE public.mata_pelajaran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.mata_pelajaran ENABLE ROW LEVEL SECURITY;

-- ============ JADWAL PEMBELAJARAN ============
CREATE TABLE public.jadwal_pembelajaran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tanggal DATE NOT NULL,
  kelas_id UUID NOT NULL REFERENCES public.kelas(id) ON DELETE CASCADE,
  guru_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  mata_pelajaran_id UUID REFERENCES public.mata_pelajaran(id) ON DELETE SET NULL,
  jam TEXT NOT NULL, -- e.g. "1 sd 4"
  waktu TEXT NOT NULL, -- e.g. "07:00 - 09:40"
  masuk_kelas TIME,
  keluar_kelas TIME,
  kehadiran TEXT, -- 'hadir', 'izin', 'sakit', 'alfa'
  keterangan TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.jadwal_pembelajaran ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_jadwal_tanggal ON public.jadwal_pembelajaran(tanggal);
CREATE INDEX idx_jadwal_guru ON public.jadwal_pembelajaran(guru_id);
CREATE INDEX idx_jadwal_kelas ON public.jadwal_pembelajaran(kelas_id);

-- ============ LAPORAN HARIAN ============
CREATE TABLE public.laporan_harian (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tanggal DATE NOT NULL,
  kelas_id UUID NOT NULL REFERENCES public.kelas(id) ON DELETE CASCADE,
  jurusan_id UUID REFERENCES public.jurusan(id) ON DELETE SET NULL,
  guru_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  mata_pelajaran_id UUID REFERENCES public.mata_pelajaran(id) ON DELETE SET NULL,
  jam TEXT,
  hal_buku TEXT,
  materi TEXT NOT NULL,
  tujuan_pembelajaran TEXT,
  hadir INTEGER DEFAULT 0,
  alfa INTEGER DEFAULT 0,
  izin INTEGER DEFAULT 0,
  sakit INTEGER DEFAULT 0,
  siswa_tidak_hadir JSONB DEFAULT '[]'::jsonb, -- [{nama, keterangan}, ...]
  keterangan TEXT,
  signature_data TEXT, -- base64 PNG signature
  face_verified BOOLEAN DEFAULT FALSE,
  verification_method TEXT, -- 'signature' | 'face'
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.laporan_harian ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_laporan_tanggal ON public.laporan_harian(tanggal);
CREATE INDEX idx_laporan_guru ON public.laporan_harian(guru_id);
CREATE INDEX idx_laporan_kelas ON public.laporan_harian(kelas_id);

-- ============ TRIGGER: updated_at ============
CREATE OR REPLACE FUNCTION public.tg_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE TRIGGER trg_jadwal_updated BEFORE UPDATE ON public.jadwal_pembelajaran FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE TRIGGER trg_laporan_updated BEFORE UPDATE ON public.laporan_harian FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- ============ TRIGGER: auto-create profile + first user = super_admin ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count INTEGER;
BEGIN
  INSERT INTO public.profiles (id, nama_lengkap, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nama_lengkap', NEW.email),
    NEW.email
  );

  SELECT COUNT(*) INTO user_count FROM auth.users;
  IF user_count = 1 THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'super_admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'guru');
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ RLS POLICIES ============

-- profiles
CREATE POLICY "Profiles: own read" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Profiles: admin & badan read all" ON public.profiles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'badan_harian'));
CREATE POLICY "Profiles: own update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());
CREATE POLICY "Profiles: admin manage" ON public.profiles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- user_roles (only super_admin manages)
CREATE POLICY "Roles: own read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Roles: admin read all" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Roles: admin manage" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- master tables: read = all authenticated, write = admin or badan
CREATE POLICY "Master read" ON public.tahun_ajaran FOR SELECT TO authenticated USING (true);
CREATE POLICY "Master write" ON public.tahun_ajaran FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));

CREATE POLICY "Master read" ON public.jurusan FOR SELECT TO authenticated USING (true);
CREATE POLICY "Master write" ON public.jurusan FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));

CREATE POLICY "Master read" ON public.kelas FOR SELECT TO authenticated USING (true);
CREATE POLICY "Master write" ON public.kelas FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));

CREATE POLICY "Master read" ON public.mata_pelajaran FOR SELECT TO authenticated USING (true);
CREATE POLICY "Master write" ON public.mata_pelajaran FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));

-- jadwal_pembelajaran
CREATE POLICY "Jadwal: admin/badan read all" ON public.jadwal_pembelajaran FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));
CREATE POLICY "Jadwal: guru read own" ON public.jadwal_pembelajaran FOR SELECT TO authenticated
  USING (guru_id = auth.uid());
CREATE POLICY "Jadwal: admin/badan write" ON public.jadwal_pembelajaran FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));

-- laporan_harian
CREATE POLICY "Laporan: admin/badan read all" ON public.laporan_harian FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));
CREATE POLICY "Laporan: guru read own" ON public.laporan_harian FOR SELECT TO authenticated
  USING (guru_id = auth.uid());
CREATE POLICY "Laporan: admin/badan write" ON public.laporan_harian FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'))
  WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'badan_harian'));
CREATE POLICY "Laporan: guru insert own" ON public.laporan_harian FOR INSERT TO authenticated
  WITH CHECK (guru_id = auth.uid());
CREATE POLICY "Laporan: guru update own" ON public.laporan_harian FOR UPDATE TO authenticated
  USING (guru_id = auth.uid());

-- ============ SEED DATA ============
INSERT INTO public.tahun_ajaran (nama, is_aktif) VALUES ('2025/2026', TRUE);

INSERT INTO public.jurusan (kode, nama) VALUES
  ('TJKT', 'Teknik Jaringan Komputer dan Telekomunikasi'),
  ('TKJ', 'Teknik Komputer dan Jaringan'),
  ('PKK', 'Produk Kreatif dan Kewirausahaan');

INSERT INTO public.mata_pelajaran (kode, nama) VALUES
  ('INF', 'Informatika'),
  ('KJD', 'Komputer & Jaringan Dasar'),
  ('BD', 'Basis Data'),
  ('DDG', 'Dasar Desain Grafis'),
  ('TJKN', 'TJKN'),
  ('AIJ', 'AIJ/PKPJ'),
  ('ASJ', 'ASJ'),
  ('PKK', 'PKK Praktek'),
  ('KJ', 'K. Jaringan');
