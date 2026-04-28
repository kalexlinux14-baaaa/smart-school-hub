# 📘 Panduan Deploy Lokal — Sistem Monitoring Pembelajaran Harbas

> Dokumen ini membimbing Anda **dari nol** hingga aplikasi berjalan di komputer
> Anda sendiri (Linux atau macOS). Semua langkah otomatis — Anda hanya perlu
> menjalankan satu skrip dan menjawab beberapa pertanyaan.
>
> *by Alex © 2026*

---

## 1. Persiapan

### 1.1 Spesifikasi minimum
| Item | Minimum | Rekomendasi |
|------|---------|-------------|
| OS | Ubuntu 20.04+ / Debian 11+ / Fedora 37+ / macOS 12+ | Ubuntu 22.04 LTS |
| RAM | 4 GB | 8 GB |
| Disk | 5 GB | 20 GB |
| CPU | 2 core | 4 core |
| Internet | Diperlukan saat install (pull image) | — |

### 1.2 Prasyarat manual
Tidak ada. Skrip akan menginstall **Docker + Docker Compose** secara otomatis.
Untuk macOS Anda hanya perlu **Homebrew** terpasang sebelumnya.

### 1.3 Klon project
```bash
git clone <repo-anda>     # atau ekstrak ZIP
cd <folder-project>
```

---

## 2. Instalasi (one-run)

```bash
chmod +x script.sh
./script.sh install
```

Anda akan diminta menjawab beberapa pertanyaan. **Tekan ENTER** untuk pakai default
atau ketik nilai khusus:

| Pertanyaan | Default | Catatan |
|------------|---------|---------|
| Nama instansi | `SMK Harbas` | Tampil di Studio |
| Domain/host | `localhost` | Bisa IP LAN, mis. `192.168.1.10` |
| Port web app | `8080` | Web app diakses di port ini |
| Port API | `8000` | Endpoint REST/Auth/Storage |
| Port Studio | `3001` | Admin DB (untuk super admin teknis) |
| Direktori data | `./.data` | Lokasi volume Postgres + storage |
| Kuota storage/user | `50` MB | Limit upload file per pengguna |
| Email super-admin | `admin@harbas.local` | Akun pertama (jadi Super Admin otomatis) |
| Password Postgres | *(auto-acak)* | ENTER = generate aman 24-byte |
| Password super-admin | *(auto-acak)* | ENTER = generate aman 16-byte |
| Password Studio | *(auto-acak)* | ENTER = generate aman 16-byte |

> **Penting**: setelah selesai, password ditampilkan dan disimpan di `.env.local`
> dengan permission **600** (hanya pemilik baca). Catat di password manager Anda.

Skrip akan:
1. Deteksi OS & install Docker bila perlu.
2. Generate JWT secret + anon key + service-role key.
3. Buat `.env.local` (rahasia) dan `.env.production` (untuk build frontend).
4. Pull image: `postgres`, `gotrue`, `postgrest`, `storage-api`, `studio`, `kong`, `nginx`.
5. Build React app & jalankan stack via `docker compose up -d`.

⏱️ Waktu instalasi pertama: **3–8 menit** tergantung koneksi.

---

## 3. Membuat akun Super Admin

1. Buka <http://localhost:8080> (atau host yang Anda pilih).
2. Klik **Daftar**.
3. Isi email = email yang Anda set saat install (`ADMIN_EMAIL`), nama lengkap, password.
4. Klik **Daftar**. User pertama otomatis menjadi **Super Admin**.
5. Login → Anda masuk ke Dashboard.

User yang mendaftar setelahnya otomatis ber-role **Guru**. Super Admin bisa
mengubah role siapapun via menu **Data → Guru / Role**.

---

## 4. Operasi sehari-hari

| Aksi | Perintah |
|------|----------|
| Cek status container | `./script.sh status` |
| Lihat log realtime | `./script.sh logs` (atau `logs web` / `logs db`) |
| Hentikan stack | `./script.sh stop` |
| Mulai lagi | `./script.sh start` |
| Restart cepat | `./script.sh restart` |
| Backup DB + storage | `./script.sh backup` → `./backups/harbas-YYYYMMDD-HHMMSS.sql.gz` |
| Restore | `./script.sh restore ./backups/<file>.sql.gz` |
| Ganti password | `./script.sh password` |
| Atur storage | `./script.sh storage` |
| Reset data (kosongkan DB) | `./script.sh reset` |
| Uninstall total | `./script.sh uninstall` |
| Tes & audit | `./script.sh test` |

---

## 5. Mengakses dari LAN/Wi-Fi sekolah

Jika ingin diakses dari komputer lain di jaringan yang sama:
1. Saat install, jawab **Domain/host** dengan IP mesin server (`hostname -I` di Linux).
2. Pastikan firewall mengizinkan port `8080` & `8000`:
   ```bash
   sudo ufw allow 8080/tcp
   sudo ufw allow 8000/tcp
   ```
3. Akses dari client: `http://IP-SERVER:8080`.

---

## 6. Update aplikasi

```bash
git pull
./script.sh restart
```
Database tetap aman (volume terpisah). Bila ada perubahan schema, jalankan migrasi
SQL baru di `docker/init-db/` lalu `./script.sh reset` (HATI-HATI: hapus data) atau
apply manual via Studio.

---

## 7. Troubleshooting

### "Permission denied" saat menjalankan script.sh
```bash
chmod +x script.sh
```

### Docker tidak start setelah install (Linux)
```bash
sudo systemctl status docker
sudo systemctl start docker
```
Logout & login ulang agar grup `docker` aktif (atau pakai `sudo` sementara).

### Port sudah dipakai
Saat install pilih port lain. Atau matikan layanan yang pakai port:
```bash
sudo lsof -i :8080
```

### Lupa password admin
1. Buka Studio: <http://localhost:3001>
2. Login dengan `supabase` / `STUDIO_PASSWORD` di `.env.local`.
3. Authentication → Users → reset password user.

### Reset penuh
```bash
./script.sh uninstall
./script.sh install
```

### Cek kesehatan stack
```bash
./script.sh test
```

---

## 8. Produksi (opsional)

Untuk produksi sungguhan:
1. Pakai reverse proxy HTTPS (Caddy/Traefik/Nginx + Let's Encrypt) di depan port 8080/8000.
2. Set `SITE_URL` & `API_EXTERNAL_URL` ke `https://domain-anda`.
3. Pastikan firewall hanya buka 80/443 ke publik.
4. Jadwalkan `./script.sh backup` via cron harian.
5. Lihat [`SECURITY.md`](SECURITY.md) untuk hardening tambahan.

---

🎉 **Selesai!** Aplikasi siap digunakan. Untuk pertanyaan, lihat README atau hubungi pengembang.
