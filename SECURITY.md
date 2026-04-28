# 🛡️ Arsitektur Keamanan Berlapis — Harbas Monitoring

> Sistem ini menerapkan **defense-in-depth**: serangan harus menembus banyak lapisan
> sebelum mencapai data. Setiap lapisan diuji oleh `./script.sh test`.
>
> *by Alex © 2026*

---

## Lapisan 1 — Network

| Kontrol | Implementasi |
|---------|--------------|
| DB tidak ekspos ke host | `docker-compose.yml` tidak mempublish port Postgres |
| Komunikasi antar service | Network internal Docker (`harbas` bridge) |
| Single entrypoint API | Kong gateway port 8000 (Auth/REST/Storage di belakang) |
| Web app port terpisah | Nginx port 8080 |

## Lapisan 2 — Transport / HTTP

Header keamanan (di `docker/nginx.conf`):
- `Strict-Transport-Security: max-age=31536000; includeSubDomains` (HSTS)
- `Content-Security-Policy` ketat (default-src 'self', frame-ancestors 'self')
- `X-Frame-Options: SAMEORIGIN`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: geolocation=(), microphone=(), camera=(self)`
- `server_tokens off` — sembunyikan versi Nginx

Rate limit reverse-proxy: **30 req/s** per IP, burst 50, zona 10 MB.

## Lapisan 3 — Authentication

| Kontrol | Detail |
|---------|--------|
| JWT | HS256, secret 32-byte (256-bit), exp 1 jam |
| Refresh token | Rotation aktif, reuse interval 10 detik |
| Password minimum | 8 karakter (GoTrue `GOTRUE_PASSWORD_MIN_LENGTH=8`) |
| Brute force | GoTrue rate limit + Nginx rate limit |
| Anonymous sign-in | DISABLED |
| Email confirmation | Auto-confirm (lokal) — set `GOTRUE_MAILER_AUTOCONFIRM=false` di produksi dengan SMTP |

## Lapisan 4 — Authorization (RLS)

**Row-Level Security** aktif di **semua tabel public**. Diverifikasi otomatis di test:
```sql
SELECT count(*) FROM pg_tables WHERE schemaname='public' AND NOT rowsecurity;
-- Harus = 0
```

Role disimpan di **tabel terpisah** `user_roles` (BUKAN di `profiles`) untuk
mencegah privilege escalation. Cek role memakai `SECURITY DEFINER` function
`has_role(uid, role)` agar tidak terjebak loop RLS.

| Tabel | Read | Write |
|-------|------|-------|
| `profiles` | Self / admin / badan_harian | Self update / super_admin manage |
| `user_roles` | Self / super_admin | super_admin only |
| Master data | Semua authenticated | super_admin / badan_harian |
| `jadwal_pembelajaran` | admin/badan all + guru own | admin/badan |
| `laporan_harian` | admin/badan all + guru own | admin/badan + guru insert/update own |

## Lapisan 5 — Input Validation

- **Client** & **server** pakai `zod` dengan batas panjang & sanitisasi.
- URL parameter selalu pakai `encodeURIComponent`.
- HTML user **TIDAK PERNAH** dirender via `dangerouslySetInnerHTML`.
- File upload dibatasi `STORAGE_QUOTA_MB` (default 50 MB) di Storage API.

Contoh schema laporan:
```ts
z.object({
  materi: z.string().trim().min(1).max(2000),
  tujuan_pembelajaran: z.string().trim().max(2000).optional(),
  keterangan: z.string().trim().max(1000).optional(),
})
```

## Lapisan 6 — Secrets Management

| Item | Strategi |
|------|---------|
| `.env.local` | Permission **600** (hanya pemilik baca) |
| Password DB / admin / Studio | Auto-generate `openssl rand -base64 24` |
| JWT secret | 32-byte hex (256 bit entropy) |
| `.env.local` & `.env.production` | Otomatis di `.gitignore` |
| Service-role key | TIDAK pernah di-bundle ke client |

## Lapisan 7 — Container Hardening

- Image base **alpine** (minimal surface)
- Nginx: non-root user, `tini` sebagai init
- Healthcheck di Postgres & web
- `restart: unless-stopped` (auto-recover)
- Storage volume terpisah dari image (data persisten survive update)

## Lapisan 8 — Monitoring & Audit

`./script.sh test` menjalankan:
1. **Lint + typecheck** — bug statis
2. **Vitest** — unit + smoke + security tests
3. **`npm audit --audit-level=high`** — dependency vulnerability
4. **Build production** — pastikan deploy-able
5. **Smoke endpoint** — auth/rest/storage/web hidup
6. **RLS check** — query Postgres pastikan semua tabel ter-RLS
7. **Header check** — verifikasi semua security header terpasang
8. **File secret check** — `.env.local` tidak ter-commit + permission 600
9. **Password strength** — minimum length checks

## Lapisan 9 — Backup & Recovery

- `./script.sh backup` → `pg_dump --clean --if-exists | gzip` + tar storage
- Disimpan di `./backups/` (set permission 600 oleh admin)
- Rekomendasi cron harian + offsite copy

---

## ✅ Checklist deploy produksi

- [ ] HTTPS via reverse proxy (Caddy/Traefik) dengan Let's Encrypt
- [ ] Email confirmation diaktifkan (`GOTRUE_MAILER_AUTOCONFIRM=false`) + SMTP
- [ ] Backup harian + offsite storage
- [ ] Firewall: hanya 80/443 publik, 22 dibatasi IP
- [ ] Update image bulanan: `docker compose pull && script.sh restart`
- [ ] Audit log Postgres (pgAudit) di-enable
- [ ] Monitoring uptime (Uptime Kuma / Healthchecks.io)
- [ ] Rotasi password 90 hari (`./script.sh password`)
- [ ] Test pemulihan dari backup minimal 1× per kuartal

---

## 🚨 Pelaporan kerentanan

Temukan masalah keamanan? **JANGAN** buka issue publik. Hubungi pengembang
langsung dengan deskripsi reproduksi.

---

*Dokumen ini hidup — perbarui setiap kali ada perubahan arsitektur atau dependensi
baru.*
