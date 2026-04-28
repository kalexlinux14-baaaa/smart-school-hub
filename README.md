<div align="center">

<img src="public/logo-harbas.png" width="120" alt="Harbas"/>

# Sistem Monitoring Pembelajaran Harbas

**Aplikasi web untuk mengganti laporan pembelajaran manual menjadi sistem otomatis.**
Mengelola jadwal materi pembelajaran, laporan harian, absensi, tanda tangan digital,
verifikasi wajah, serta cetak/export PDF — dalam satu platform.

[![Deploy lokal](https://img.shields.io/badge/deploy-1%20perintah-success)]()
[![Stack](https://img.shields.io/badge/stack-React%20%2B%20Postgres%20%2B%20Docker-blue)]()
[![Lisensi](https://img.shields.io/badge/license-Proprietary-lightgrey)]()

</div>

---

## Apa ini?

**Sistem Monitoring Pembelajaran Harbas** adalah aplikasi web untuk sekolah (SMK/SMA/MA)
yang mendigitalkan proses pelaporan kegiatan belajar mengajar harian. Menggantikan buku
jurnal kelas manual dengan sistem otomatis yang **tercatat, terverifikasi, dan bisa
dicetak/export PDF kapan saja**.

### 🎯 Tujuan
- Hapus pencatatan manual berbasis kertas.
- Pastikan akuntabilitas (tanda tangan digital + opsi verifikasi wajah).
- Memudahkan rekap & audit per periode/kelas/guru/mapel.

### 👥 Role pengguna
| Role | Kemampuan |
|------|-----------|
| **Super Admin** | Atur semua data, user, role, master data, dashboard global. |
| **Badan Harian** | Input jadwal & laporan harian semua kelas, master data. |
| **Guru** | Lihat jadwal & laporan miliknya, tanda tangan / scan wajah saat mengisi. |

### ✨ Fitur utama
- 🔐 Login per role + RLS (Row-Level Security) berlapis
- 📅 Jadwal materi pembelajaran (filter tanggal/kelas/guru/mapel)
- 📝 Laporan harian: materi, tujuan, kehadiran (hadir/izin/sakit/alfa), siswa tidak hadir, keterangan
- ✍️ Tanda tangan digital (signature pad) **atau** verifikasi wajah (face-api.js) — bisa pilih
- 🖨️ Cetak langsung & export PDF format standar sekolah Indonesia
- 📊 Dashboard statistik per role
- 🗂️ Master data: Guru, Kelas, Jurusan, Mata Pelajaran, Tahun Ajaran
- 🌐 Bahasa Indonesia, responsive (mobile + desktop)

---

## 🚀 Mulai cepat (lokal, satu perintah)

Prasyarat: **Linux atau macOS**, akses terminal, dan internet (untuk pull image Docker).
Script akan **install Docker otomatis** jika belum ada.

```bash
git clone <repo-anda>
cd <repo>
chmod +x script.sh
./script.sh install
```

Setelah selesai, buka:

| Layanan | URL |
|--------|-----|
| Web app | <http://localhost:8080> |
| API | <http://localhost:8000> |
| Studio (admin DB) | <http://localhost:3001> |

User pertama yang mendaftar otomatis menjadi **Super Admin**.

> Panduan lengkap step-by-step ada di [`DEPLOY.md`](DEPLOY.md).

### Perintah lain
```bash
./script.sh start | stop | restart | status | logs [service]
./script.sh password         # ganti password DB / admin / Studio
./script.sh storage          # atur lokasi & kuota storage
./script.sh backup           # backup DB + storage ke ./backups/
./script.sh restore <file>   # restore
./script.sh reset            # hapus data, simpan config
./script.sh uninstall        # hapus SEMUA (container, volume, config)
./script.sh test             # jalankan test suite & security audit
./script.sh help
```

---

## 🛠️ Stack teknologi
- **Frontend**: React 19, TanStack Start, TanStack Router, Tailwind CSS v4, shadcn/ui
- **Backend self-hosted**: PostgreSQL 15, GoTrue (auth), PostgREST, Storage API, Kong gateway
- **Admin DB**: Supabase Studio
- **Web server**: Nginx (security headers, gzip, rate limit)
- **Containerisasi**: Docker + Docker Compose v2
- **PDF**: jsPDF + html2canvas
- **Verifikasi wajah**: face-api.js (opsional, di-browser)
- **Tanda tangan**: react-signature-canvas

---

## 📂 Struktur
```
.
├── script.sh                 # one-run installer / manager
├── docker/
│   ├── docker-compose.yml    # stack lokal
│   ├── Dockerfile.web        # build React + Nginx
│   ├── nginx.conf            # security headers + SPA fallback
│   ├── kong.yml              # gateway routes
│   └── init-db/              # bootstrap roles, schema, RLS
├── scripts/run-tests.sh      # test + security audit
├── tests/                    # Vitest tests
├── src/                      # source React app
├── public/                   # favicon, logo, og-image
├── README.md
├── DEPLOY.md                 # tutorial deploy step-by-step
└── SECURITY.md               # arsitektur keamanan berlapis
```

---

## 🔒 Keamanan berlapis
Lihat [`SECURITY.md`](SECURITY.md) untuk detail. Ringkasan:
1. **Network** — DB tidak ekspos ke host, Kong sebagai gateway.
2. **Transport** — Header HSTS, CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy.
3. **Auth** — JWT HS256, refresh token rotation, password ≥8 char, rate limit login.
4. **Authorization** — RLS Postgres + role table terpisah (anti privilege escalation).
5. **Input** — Validasi Zod client+server, encoding URL.
6. **Secrets** — `.env.local` mode 600, JWT secret 32-byte, password auto-generate base64.
7. **Audit** — `./script.sh test` → lint, typecheck, dependency audit, header check, RLS check.

---

## 📜 Lisensi & Kredit

**by Alex © 2026** — All rights reserved.

Logo "Harbas" milik institusi terkait. Library open-source mengikuti lisensi masing-masing
(MIT/Apache-2.0/PostgreSQL License).
