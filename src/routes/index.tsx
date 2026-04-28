import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  ClipboardCheck,
  ShieldCheck,
  Printer,
  ScanFace,
  Users,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  Server,
} from "lucide-react";
import logo from "@/assets/logo-harbas.png";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();
  const [autoRedirected, setAutoRedirected] = useState(false);

  // Auto-redirect hanya jika sudah login
  useEffect(() => {
    if (loading || autoRedirected) return;
    if (session) {
      setAutoRedirected(true);
      navigate({ to: "/dashboard", replace: true });
    }
  }, [session, loading, navigate, autoRedirected]);

  return (
    <div className="min-h-screen bg-background">
      {/* ─── NAV ─── */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img src={logo} alt="Harbas" className="h-9 w-9 rounded-md" />
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-bold tracking-tight">Harbas Monitoring</span>
              <span className="text-[11px] text-muted-foreground">Sistem Pembelajaran</span>
            </div>
          </Link>
          <nav className="hidden items-center gap-6 md:flex">
            <a href="#fitur" className="text-sm text-muted-foreground hover:text-foreground">Fitur</a>
            <a href="#role" className="text-sm text-muted-foreground hover:text-foreground">Role</a>
            <a href="#keamanan" className="text-sm text-muted-foreground hover:text-foreground">Keamanan</a>
            <Link to="/deploy" className="text-sm text-muted-foreground hover:text-foreground">Deploy</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login">
              <Button size="sm">
                Masuk <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ─── HERO ─── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-90" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.15),transparent_60%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 md:px-6 md:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="text-white">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Versi 1.0 — siap deploy lokal
              </div>
              <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl lg:text-6xl">
                Monitoring Pembelajaran<br />
                <span className="text-amber-300">tanpa kertas, otomatis & aman.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base text-white/80 md:text-lg">
                Gantikan jurnal kelas manual dengan sistem digital: jadwal, laporan
                harian, kehadiran, tanda tangan & verifikasi wajah, cetak/PDF — semua
                dalam satu platform untuk SMK Harapan Bangsa.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/login">
                  <Button size="lg" className="bg-white text-primary hover:bg-white/90">
                    Mulai Sekarang <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/deploy">
                  <Button size="lg" variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
                    <Server className="mr-2 h-4 w-4" /> Deploy Lokal
                  </Button>
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/70">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-300" /> One-run installer</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-300" /> RLS berlapis</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-300" /> Export PDF</span>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-4 rounded-3xl bg-white/10 blur-2xl" />
              <div className="relative rounded-2xl border border-white/20 bg-white/95 p-6 shadow-2xl">
                <div className="mb-4 flex items-center justify-between border-b pb-3">
                  <div className="flex items-center gap-2">
                    <img src={logo} alt="" className="h-8 w-8" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">Laporan Harian</p>
                      <p className="text-[10px] text-muted-foreground">SMK Harapan Bangsa</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-700">Tersimpan</span>
                </div>
                <dl className="space-y-2 text-xs text-foreground">
                  {[
                    ["Tanggal", "28 April 2026"],
                    ["Kelas", "XII RPL 1"],
                    ["Mata Pelajaran", "Pemrograman Web"],
                    ["Materi", "Komponen React & State Management"],
                    ["Kehadiran", "32 hadir · 1 izin · 0 alfa"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-start justify-between gap-3 border-b border-dashed border-muted py-1.5">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="text-right font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-3 flex items-center justify-between rounded-md bg-muted/50 p-2 text-[11px]">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <ScanFace className="h-3.5 w-3.5" /> Wajah terverifikasi
                  </span>
                  <span className="font-semibold text-primary">✓ Bu Sari</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FITUR ─── */}
      <section id="fitur" className="mx-auto max-w-7xl px-4 py-20 md:px-6">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Semua kebutuhan jurnal kelas</h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            Dari input jadwal sampai cetak PDF — dirancang untuk alur kerja sekolah Indonesia.
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="group rounded-xl border border-border bg-card p-6 transition-all hover:-translate-y-1 hover:shadow-lg">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── ROLE ─── */}
      <section id="role" className="bg-muted/30 py-20">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Tiga peran, satu sistem</h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
              Akses & izin diatur otomatis berdasarkan peran pengguna.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {roles.map((r) => (
              <div key={r.title} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl ${r.color}`}>
                  <r.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold">{r.title}</h3>
                <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  {r.items.map((i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> {i}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── KEAMANAN ─── */}
      <section id="keamanan" className="mx-auto max-w-7xl px-4 py-20 md:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Defense in depth
            </div>
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Keamanan berlapis 9 tingkat</h2>
            <p className="mt-4 text-muted-foreground">
              Setiap akses melewati banyak lapisan kontrol — dari network, transport,
              autentikasi JWT, otorisasi RLS Postgres, validasi input Zod, hingga
              audit otomatis. Test suite memverifikasi semuanya dalam satu perintah.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
              {[
                "Network isolation",
                "HSTS + CSP",
                "JWT rotation",
                "Row-Level Security",
                "Zod validation",
                "Secret 600 mode",
                "Container hardening",
                "Audit otomatis",
                "Backup & restore",
              ].map((s) => (
                <div key={s} className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="relative rounded-2xl border border-border bg-card p-6 shadow-sm">
            <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-5 text-xs text-zinc-100">
{`$ ./script.sh test

▌ 1/6 Lint & typecheck
  ✓ ESLint passed
  ✓ TypeScript types OK
▌ 2/6 Unit tests (Vitest)
  ✓ 15 passed
▌ 3/6 Production build
  ✓ Build sukses
▌ 4/6 Smoke test stack lokal
  ✓ /auth/v1/health hidup
  ✓ /rest/v1/ hidup
  ✓ /storage/v1/status hidup
  ✓ Web app reachable
▌ 5/6 Dependency security audit
  ✓ Tidak ada vulnerability High/Critical
▌ 6/6 Security checklist berlapis
  ✓ .env.local mode 600
  ✓ Password Postgres ≥16 char
  ✓ JWT secret ≥32 char
  ✓ Semua tabel public memiliki RLS aktif
  ✓ Header X-Frame-Options terpasang
  ✓ Header CSP terpasang
  ✓ Header HSTS terpasang

  Pass:23  Warn:0  Fail:0`}
            </pre>
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="bg-gradient-hero py-16 text-white">
        <div className="mx-auto max-w-4xl px-4 text-center md:px-6">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Siap modernisasi laporan sekolah?</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">
            Daftar akun pertama (otomatis jadi Super Admin) atau ikuti panduan
            deploy lokal untuk menjalankan di server sekolah Anda.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/login">
              <Button size="lg" className="bg-white text-primary hover:bg-white/90">Masuk / Daftar</Button>
            </Link>
            <Link to="/deploy">
              <Button size="lg" variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
                Panduan Deploy
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground md:flex-row md:px-6">
          <div className="flex items-center gap-2">
            <img src={logo} alt="" className="h-6 w-6" />
            <span>Harbas Monitoring · by Alex © 2026</span>
          </div>
          <div className="flex gap-5">
            <Link to="/login" className="hover:text-foreground">Masuk</Link>
            <Link to="/deploy" className="hover:text-foreground">Deploy</Link>
            <a href="https://github.com" className="hover:text-foreground">Source</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

const features = [
  { icon: Calendar,       title: "Jadwal Pembelajaran", desc: "Input & filter jadwal per tanggal, kelas, guru, dan mata pelajaran." },
  { icon: ClipboardCheck, title: "Laporan Harian",      desc: "Catat materi, tujuan, kehadiran, siswa tidak hadir & keterangan." },
  { icon: ScanFace,       title: "Tanda Tangan / Wajah", desc: "Pilih signature pad atau verifikasi wajah real-time saat absen." },
  { icon: Printer,        title: "Cetak & Export PDF",  desc: "Format standar Indonesia, langsung print atau download PDF." },
  { icon: ShieldCheck,    title: "Keamanan Berlapis",   desc: "RLS Postgres, JWT rotation, audit otomatis 9 lapisan." },
  { icon: BookOpen,       title: "Master Data Lengkap", desc: "Guru, kelas, jurusan, mata pelajaran, tahun ajaran." },
];

const roles = [
  { icon: ShieldCheck, color: "bg-rose-600",  title: "Super Admin",  items: ["Atur semua data & user", "Kelola role & izin", "Dashboard global"] },
  { icon: Users,       color: "bg-blue-600",  title: "Badan Harian", items: ["Input jadwal semua kelas", "Input laporan harian", "Kelola master data"] },
  { icon: BookOpen,    color: "bg-emerald-600", title: "Guru",       items: ["Lihat jadwal sendiri", "Lihat laporan miliknya", "Tanda tangan / scan wajah"] },
];
