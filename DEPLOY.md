# Deployment

## Opsi 1: Lovable (paling mudah, direkomendasikan)

Klik tombol **Publish** di pojok kanan atas editor. Env var Supabase otomatis ter-inject, tidak perlu setup apapun.

---

## Opsi 2: Vercel

Template ini dibangun di atas TanStack Start (Cloudflare preset bawaan Lovable). Untuk Vercel kita pakai output statis SPA + Supabase sebagai backend.

### Langkah

1. **Import repo** di Vercel.
2. **Build settings:**
   - Framework preset: **Vite**
   - Build command: `bun run build`
   - Output directory: `dist` (default Vite)
   - Install command: `bun install`
3. **Environment Variables** (Settings → Environment Variables) — tambahkan **untuk Production, Preview, dan Development**:

   | Name | Value | Catatan |
   |------|-------|---------|
   | `VITE_SUPABASE_URL` | `https://myczjtqfhfryurlxvrep.supabase.co` | Wajib (frontend) |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | (lihat `.env` lokal) | Wajib (frontend) |
   | `VITE_SUPABASE_PROJECT_ID` | `myczjtqfhfryurlxvrep` | Opsional |
   | `SUPABASE_URL` | sama dengan VITE_SUPABASE_URL | Fallback SSR |
   | `SUPABASE_PUBLISHABLE_KEY` | sama dengan VITE_SUPABASE_PUBLISHABLE_KEY | Fallback SSR |

   ⚠️ **JANGAN** masukkan `SUPABASE_SERVICE_ROLE_KEY` ke Vercel kecuali Anda menambahkan server function. Service role bypass RLS.

4. **SPA Rewrites** — buat `vercel.json` di root (sudah dibuat otomatis):
   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/" }] }
   ```
5. **Deploy** lalu jalankan smoke test:
   ```bash
   DEPLOY_URL=https://your-app.vercel.app \
   SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... SUPABASE_SERVICE_ROLE_KEY=... \
   bunx tsx scripts/smoke-deploy.ts
   ```

### Verifikasi pasca-deploy

Smoke test memverifikasi:
- ✅ Halaman dimuat (HTTP 200)
- ✅ Signup → profil otomatis pending
- ✅ Login bekerja
- ✅ RLS memblokir user pending
- 🔒 User pending **tidak bisa** self-approve
- 🔒 User pending **tidak bisa** ubah role sendiri
- 🔒 User pending **tidak bisa** baca audit log
- ✅ Super admin approve → akses dipulihkan

---

## Opsi 3: Lokal (development)

```bash
./script.sh start
```

---

## Audit Keamanan (sudah di-patch)

| Kontrol | Status |
|---------|--------|
| RLS aktif di semua tabel | ✅ |
| Trigger `protect_profile_sensitive` blok self-approve | ✅ |
| Trigger `log_approval_change` audit otomatis | ✅ |
| Fungsi RLS pakai `SECURITY INVOKER` | ✅ |
| Fungsi trigger di-`REVOKE EXECUTE` dari publik | ✅ |
| Validasi input pakai zod (server functions) | ✅ |
| Tidak ada service-role key di bundle frontend | ✅ |
| Supabase linter | ✅ 0 warning |
