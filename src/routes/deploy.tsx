import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Terminal, Download, Server, ShieldCheck, Database, HardDrive } from "lucide-react";
import logo from "@/assets/logo-harbas.png";

export const Route = createFileRoute("/deploy")({
  component: DeployPage,
  head: () => ({
    meta: [
      { title: "Deploy Lokal — Harbas Monitoring" },
      { name: "description", content: "Panduan deploy sistem monitoring Harbas di server lokal sekolah dengan satu perintah." },
    ],
  }),
});

function DeployPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 md:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img src={logo} alt="Harbas" className="h-9 w-9 rounded-md" />
            <span className="text-sm font-bold">Harbas Monitoring</span>
          </Link>
          <Link to="/">
            <Button variant="ghost" size="sm"><ArrowLeft className="mr-1.5 h-4 w-4" /> Kembali</Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12 md:px-6 md:py-16">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Server className="h-3.5 w-3.5" /> Self-hosted
        </div>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Deploy Lokal — Satu Perintah</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Jalankan seluruh stack (PostgreSQL, Auth, REST, Storage, Studio, dan React app) di komputer
          sekolah Anda. Script auto-deteksi OS, install Docker bila perlu, lalu menyalakan stack.
        </p>

        {/* Quick start */}
        <section className="mt-10 rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <Terminal className="h-5 w-5 text-primary" /> Mulai cepat
          </h2>
          <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-4 text-sm text-zinc-100">
{`# 1. Klon project
git clone <repo-anda> && cd <repo>

# 2. Install (auto-deteksi Linux/macOS)
chmod +x script.sh
./script.sh install`}
          </pre>
          <p className="mt-3 text-sm text-muted-foreground">
            Setelah selesai, buka <code className="rounded bg-muted px-1.5 py-0.5 text-xs">http://localhost:8080</code>.
            User pertama yang mendaftar otomatis menjadi <strong>Super Admin</strong>.
          </p>
        </section>

        {/* Spesifikasi */}
        <section className="mt-8 grid gap-4 md:grid-cols-3">
          {specs.map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5">
              <s.icon className="h-5 w-5 text-primary" />
              <p className="mt-2 text-xs uppercase tracking-wide text-muted-foreground">{s.label}</p>
              <p className="mt-1 font-semibold">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.note}</p>
            </div>
          ))}
        </section>

        {/* Perintah */}
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold">Perintah lengkap</h2>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr><th className="px-4 py-2.5">Perintah</th><th className="px-4 py-2.5">Fungsi</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {commands.map(([cmd, fn]) => (
                  <tr key={cmd} className="bg-card">
                    <td className="px-4 py-2.5 font-mono text-xs text-primary">{cmd}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{fn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Step-by-step */}
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold">Langkah demi langkah</h2>
          <ol className="space-y-4">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4 rounded-xl border border-border bg-card p-5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {i + 1}
                </div>
                <div>
                  <p className="font-semibold">{s.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Keamanan ref */}
        <section className="mt-10 rounded-xl border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div>
              <p className="font-semibold text-emerald-900 dark:text-emerald-100">Keamanan tervalidasi</p>
              <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-200">
                Setelah install, jalankan <code className="rounded bg-white/70 px-1.5 py-0.5 text-xs dark:bg-black/30">./script.sh test</code> untuk
                mengaudit 9 lapisan keamanan (RLS, header HTTP, password strength, dependency, dst).
              </p>
            </div>
          </div>
        </section>

        <div className="mt-10 flex flex-wrap gap-3">
          <a href="https://github.com" target="_blank" rel="noreferrer">
            <Button><Download className="mr-2 h-4 w-4" /> Unduh Repo</Button>
          </a>
          <Link to="/login"><Button variant="outline">Coba Demo Online</Button></Link>
        </div>

        <p className="mt-12 text-center text-xs text-muted-foreground">
          Dokumen lengkap: <code>README.md</code>, <code>DEPLOY.md</code>, <code>SECURITY.md</code> — by Alex © 2026
        </p>
      </main>
    </div>
  );
}

const specs = [
  { icon: Server,    label: "OS", value: "Linux / macOS", note: "Auto-deteksi Ubuntu/Debian/Fedora" },
  { icon: Database,  label: "Database", value: "PostgreSQL 15", note: "Self-hosted, isolated network" },
  { icon: HardDrive, label: "Disk", value: "5–20 GB", note: "Termasuk image Docker" },
];

const commands: Array<[string, string]> = [
  ["./script.sh install", "Install awal (interaktif, atur password & storage)"],
  ["./script.sh start | stop | restart", "Kontrol stack"],
  ["./script.sh status", "Lihat status container"],
  ["./script.sh logs [service]", "Tail log realtime"],
  ["./script.sh password", "Ganti password DB / admin / Studio"],
  ["./script.sh storage", "Atur lokasi & kuota storage per user"],
  ["./script.sh backup", "Backup DB + storage ke ./backups/"],
  ["./script.sh restore <file>", "Restore dari file backup"],
  ["./script.sh reset", "Hapus data, simpan konfigurasi"],
  ["./script.sh uninstall", "Hapus SEMUA (container, volume, config)"],
  ["./script.sh test", "Test fitur + audit keamanan berlapis"],
];

const steps = [
  { title: "Persiapan", desc: "Sediakan komputer Linux/macOS dengan minimal 4 GB RAM, 5 GB disk, dan koneksi internet." },
  { title: "Klon & jalankan installer", desc: "git clone repo lalu chmod +x script.sh && ./script.sh install — script akan auto-install Docker bila perlu." },
  { title: "Konfigurasi interaktif", desc: "Tekan ENTER untuk default aman atau isi: nama instansi, port, lokasi data, kuota storage, password (auto-generate jika kosong)." },
  { title: "Daftar Super Admin", desc: "Buka http://localhost:8080, klik Daftar, isi email yang sama dengan ADMIN_EMAIL — user pertama otomatis Super Admin." },
  { title: "Audit keamanan", desc: "Jalankan ./script.sh test untuk verifikasi RLS, header HTTP, password strength, dependency vulnerability." },
  { title: "Backup terjadwal", desc: "Tambahkan ./script.sh backup ke cron harian. File tersimpan di ./backups/ dengan kompresi gzip." },
];
