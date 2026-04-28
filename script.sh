#!/usr/bin/env bash
###############################################################################
# Sistem Monitoring Pembelajaran Harbas — One-Run Local Deployer
# by Alex © 2026
#
# Auto-detect OS (Linux / macOS), install Docker bila perlu, lalu jalankan
# stack lengkap (Postgres + Auth + REST + Storage + Studio + React app)
# via Docker Compose.
#
# Usage:
#   ./script.sh install         # interactive installer (default)
#   ./script.sh start           # start stack
#   ./script.sh stop            # stop stack
#   ./script.sh restart         # restart stack
#   ./script.sh status          # show container status
#   ./script.sh logs [service]  # tail logs
#   ./script.sh password        # ganti password admin / db
#   ./script.sh storage         # konfigurasi lokasi & kuota storage
#   ./script.sh backup          # backup database + storage ke ./backups/
#   ./script.sh restore <file>  # restore dari backup
#   ./script.sh reset           # hapus data, simpan config
#   ./script.sh uninstall       # hapus SEMUA (container, volume, config)
#   ./script.sh test            # jalankan test suite & security checks
#   ./script.sh help
###############################################################################
set -Eeuo pipefail

# ──────────────────────────────────────────────────────────── colors & helpers
RED=$'\e[31m'; GREEN=$'\e[32m'; YELLOW=$'\e[33m'; BLUE=$'\e[34m'
BOLD=$'\e[1m'; DIM=$'\e[2m'; RESET=$'\e[0m'
log()   { printf "%s[INFO]%s %s\n"  "$BLUE"   "$RESET" "$*"; }
ok()    { printf "%s[ OK ]%s %s\n"  "$GREEN"  "$RESET" "$*"; }
warn()  { printf "%s[WARN]%s %s\n"  "$YELLOW" "$RESET" "$*"; }
err()   { printf "%s[FAIL]%s %s\n"  "$RED"    "$RESET" "$*" >&2; }
hr()    { printf "%s────────────────────────────────────────────────────────────%s\n" "$DIM" "$RESET"; }
banner(){
  cat <<'EOF'

  ██╗  ██╗ █████╗ ██████╗ ██████╗  █████╗ ███████╗
  ██║  ██║██╔══██╗██╔══██╗██╔══██╗██╔══██╗██╔════╝
  ███████║███████║██████╔╝██████╔╝███████║███████╗
  ██╔══██║██╔══██║██╔══██╗██╔══██╗██╔══██║╚════██║
  ██║  ██║██║  ██║██║  ██║██████╔╝██║  ██║███████║
  ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═════╝ ╚═╝  ╚═╝╚══════╝
   Sistem Monitoring Pembelajaran  ·  by Alex © 2026
EOF
}

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"
ENV_FILE="$ROOT_DIR/.env.local"
COMPOSE_FILE="$ROOT_DIR/docker/docker-compose.yml"
BACKUP_DIR="$ROOT_DIR/backups"
DATA_DIR_DEFAULT="$ROOT_DIR/.data"

# ─────────────────────────────────────────────────────────── OS detection
detect_os() {
  case "$(uname -s)" in
    Linux*)  OS=linux ;;
    Darwin*) OS=macos ;;
    MINGW*|MSYS*|CYGWIN*) OS=windows ;;
    *) OS=unknown ;;
  esac
  if [[ "$OS" == "linux" && -f /etc/os-release ]]; then
    . /etc/os-release; DISTRO="${ID:-unknown}"
  else
    DISTRO=""
  fi
  log "OS terdeteksi: $OS ${DISTRO:+($DISTRO)}"
}

require_cmd() { command -v "$1" >/dev/null 2>&1; }

ensure_docker() {
  if require_cmd docker && docker info >/dev/null 2>&1; then
    ok "Docker sudah terpasang & berjalan"
    return
  fi
  warn "Docker belum tersedia. Mencoba install otomatis…"
  case "$OS" in
    linux)
      if [[ "$DISTRO" =~ (ubuntu|debian) ]]; then
        sudo apt-get update -y
        sudo apt-get install -y ca-certificates curl gnupg
        sudo install -m 0755 -d /etc/apt/keyrings
        curl -fsSL https://download.docker.com/linux/${DISTRO}/gpg | \
          sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
        echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
https://download.docker.com/linux/${DISTRO} $(. /etc/os-release && echo $VERSION_CODENAME) stable" \
          | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
        sudo apt-get update -y
        sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
        sudo systemctl enable --now docker
        sudo usermod -aG docker "$USER" || true
      elif [[ "$DISTRO" =~ (fedora|rhel|centos|rocky|almalinux) ]]; then
        sudo dnf install -y dnf-plugins-core
        sudo dnf config-manager --add-repo https://download.docker.com/linux/fedora/docker-ce.repo
        sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
        sudo systemctl enable --now docker
      else
        err "Distro $DISTRO tidak didukung otomatis. Install Docker manual: https://docs.docker.com/engine/install/"
        exit 1
      fi
      ;;
    macos)
      if require_cmd brew; then
        brew install --cask docker
        warn "Buka Docker Desktop sekali lalu jalankan ulang script ini."
        exit 0
      else
        err "Homebrew belum ada. Install dari https://brew.sh lalu ulangi."
        exit 1
      fi
      ;;
    *) err "OS $OS tidak didukung."; exit 1 ;;
  esac
  ok "Docker terpasang"
}

ensure_compose() {
  if docker compose version >/dev/null 2>&1; then
    ok "Docker Compose v2 tersedia"
  else
    err "docker compose tidak tersedia"; exit 1
  fi
}

# ─────────────────────────────────────────────────────────── secret helpers
rand_hex()    { openssl rand -hex "${1:-32}"; }
rand_b64()    { openssl rand -base64 "${1:-48}" | tr -d '\n=+/'; }
prompt_pwd()  {
  local var="$1" label="$2" default="$3" pwd1 pwd2
  while true; do
    read -rsp "  $label [enter=acak aman]: " pwd1; echo
    if [[ -z "$pwd1" ]]; then printf -v "$var" '%s' "$default"; return; fi
    read -rsp "  Konfirmasi: " pwd2; echo
    [[ "$pwd1" == "$pwd2" ]] && { printf -v "$var" '%s' "$pwd1"; return; }
    err "Tidak cocok, ulangi."
  done
}

# JWT generator (HS256) untuk anon & service_role keys
generate_jwt() {
  local secret="$1" role="$2"
  local header='{"alg":"HS256","typ":"JWT"}'
  local iat=$(date +%s)
  local exp=$((iat + 60*60*24*365*10))   # 10 tahun
  local payload="{\"role\":\"${role}\",\"iss\":\"supabase-local\",\"iat\":${iat},\"exp\":${exp}}"
  b64() { openssl base64 -e -A | tr '+/' '-_' | tr -d '='; }
  local h p s
  h=$(printf '%s' "$header" | b64)
  p=$(printf '%s' "$payload" | b64)
  s=$(printf '%s' "${h}.${p}" | openssl dgst -sha256 -hmac "$secret" -binary | b64)
  printf '%s.%s.%s' "$h" "$p" "$s"
}

# ─────────────────────────────────────────────────────────── installer
do_install() {
  banner; hr
  detect_os
  ensure_docker
  ensure_compose

  if [[ -f "$ENV_FILE" ]]; then
    warn "$ENV_FILE sudah ada."
    read -rp "  Tulis ulang konfigurasi? [y/N]: " yn
    [[ "${yn,,}" != "y" ]] && { log "Lewati setup .env."; bring_up; return; }
  fi

  hr; log "${BOLD}Konfigurasi awal${RESET}"
  read -rp "  Nama instansi [SMK Harbas]: " ORG; ORG="${ORG:-SMK Harbas}"
  read -rp "  Domain/host [localhost]: " HOST; HOST="${HOST:-localhost}"
  read -rp "  Port web app [8080]: " WEB_PORT; WEB_PORT="${WEB_PORT:-8080}"
  read -rp "  Port API (PostgREST) [8000]: " API_PORT; API_PORT="${API_PORT:-8000}"
  read -rp "  Port Studio (admin DB) [3001]: " STUDIO_PORT; STUDIO_PORT="${STUDIO_PORT:-3001}"
  read -rp "  Direktori data [$DATA_DIR_DEFAULT]: " DATA_DIR; DATA_DIR="${DATA_DIR:-$DATA_DIR_DEFAULT}"
  read -rp "  Kuota storage per user (MB) [50]: " STORAGE_QUOTA; STORAGE_QUOTA="${STORAGE_QUOTA:-50}"
  read -rp "  Email super-admin pertama [admin@harbas.local]: " ADMIN_EMAIL; ADMIN_EMAIL="${ADMIN_EMAIL:-admin@harbas.local}"

  hr; log "${BOLD}Password (kosongkan untuk auto-generate aman)${RESET}"
  prompt_pwd POSTGRES_PASSWORD "Password PostgreSQL"      "$(rand_b64 24)"
  prompt_pwd ADMIN_PASSWORD    "Password super-admin app" "$(rand_b64 16)"
  prompt_pwd STUDIO_PASSWORD   "Password Studio (admin)"  "$(rand_b64 16)"

  JWT_SECRET="$(rand_hex 32)"
  ANON_KEY=$(generate_jwt "$JWT_SECRET" "anon")
  SERVICE_ROLE_KEY=$(generate_jwt "$JWT_SECRET" "service_role")

  mkdir -p "$DATA_DIR"/{db,storage,backups}
  mkdir -p "$BACKUP_DIR"

  cat > "$ENV_FILE" <<EOF
# Generated $(date -Iseconds) — JANGAN commit ke git
ORG_NAME="$ORG"
HOST=$HOST
WEB_PORT=$WEB_PORT
API_PORT=$API_PORT
STUDIO_PORT=$STUDIO_PORT
DATA_DIR=$DATA_DIR
STORAGE_QUOTA_MB=$STORAGE_QUOTA

POSTGRES_PASSWORD=$POSTGRES_PASSWORD
POSTGRES_DB=postgres
POSTGRES_USER=postgres

JWT_SECRET=$JWT_SECRET
ANON_KEY=$ANON_KEY
SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY

ADMIN_EMAIL=$ADMIN_EMAIL
ADMIN_PASSWORD=$ADMIN_PASSWORD
STUDIO_PASSWORD=$STUDIO_PASSWORD

SITE_URL=http://$HOST:$WEB_PORT
API_EXTERNAL_URL=http://$HOST:$API_PORT
EOF
  chmod 600 "$ENV_FILE"
  ok "Konfigurasi tersimpan di $ENV_FILE (mode 600)"

  # buat .env untuk frontend build
  cat > "$ROOT_DIR/.env.production" <<EOF
VITE_SUPABASE_URL=http://$HOST:$API_PORT
VITE_SUPABASE_PUBLISHABLE_KEY=$ANON_KEY
VITE_SUPABASE_PROJECT_ID=local
EOF

  bring_up
  hr
  ok "Selesai!"
  echo "  Web app  : http://$HOST:$WEB_PORT"
  echo "  API      : http://$HOST:$API_PORT"
  echo "  Studio   : http://$HOST:$STUDIO_PORT  (user: supabase / pass: di .env.local)"
  echo "  Admin    : $ADMIN_EMAIL"
  echo "  Backups  : $BACKUP_DIR"
  hr
}

bring_up() {
  log "Build & start container…"
  docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d --build
  ok "Stack berjalan"
}

do_start()   { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d; ok "Started"; }
do_stop()    { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" stop;  ok "Stopped"; }
do_restart() { do_stop; do_start; }
do_status()  { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" ps; }
do_logs()    { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" logs -f --tail=200 "${1:-}"; }

do_password() {
  hr; log "Atur ulang password"
  source "$ENV_FILE"
  echo "  1) Password PostgreSQL"
  echo "  2) Password super-admin app"
  echo "  3) Password Studio"
  read -rp "Pilih [1-3]: " p
  case "$p" in
    1) prompt_pwd new "Password PostgreSQL baru" "$(rand_b64 24)"
       sed -i.bak "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$new|" "$ENV_FILE"
       docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T db \
         psql -U postgres -c "ALTER USER postgres WITH PASSWORD '$new';"
       do_restart ;;
    2) prompt_pwd new "Password super-admin baru" "$(rand_b64 16)"
       sed -i.bak "s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$new|" "$ENV_FILE"
       warn "Ubah password user di Studio atau halaman profil app." ;;
    3) prompt_pwd new "Password Studio baru" "$(rand_b64 16)"
       sed -i.bak "s|^STUDIO_PASSWORD=.*|STUDIO_PASSWORD=$new|" "$ENV_FILE"
       do_restart ;;
  esac
  ok "Password diperbarui"
}

do_storage() {
  hr; log "Konfigurasi storage"
  source "$ENV_FILE"
  echo "  Lokasi sekarang : $DATA_DIR"
  echo "  Kuota /user     : ${STORAGE_QUOTA_MB} MB"
  read -rp "  Lokasi baru [enter=skip]: " new_dir
  read -rp "  Kuota MB baru [enter=skip]: " new_q
  [[ -n "$new_dir" ]] && { mkdir -p "$new_dir"/{db,storage}; sed -i.bak "s|^DATA_DIR=.*|DATA_DIR=$new_dir|" "$ENV_FILE"; }
  [[ -n "$new_q"   ]] && sed -i.bak "s|^STORAGE_QUOTA_MB=.*|STORAGE_QUOTA_MB=$new_q|" "$ENV_FILE"
  do_restart
  ok "Storage diperbarui"
}

do_backup() {
  source "$ENV_FILE"
  mkdir -p "$BACKUP_DIR"
  local ts; ts=$(date +%Y%m%d-%H%M%S)
  local file="$BACKUP_DIR/harbas-$ts.sql.gz"
  log "Backup database → $file"
  docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T db \
    pg_dump -U postgres --clean --if-exists postgres | gzip > "$file"
  if [[ -d "$DATA_DIR/storage" ]]; then
    tar -czf "$BACKUP_DIR/storage-$ts.tar.gz" -C "$DATA_DIR" storage
  fi
  ok "Backup selesai: $file"
}

do_restore() {
  local file="${1:-}"
  [[ -z "$file" || ! -f "$file" ]] && { err "File backup tidak ditemukan"; exit 1; }
  source "$ENV_FILE"
  warn "Ini akan MENIMPA database saat ini."
  read -rp "  Ketik 'YA' untuk lanjut: " c
  [[ "$c" != "YA" ]] && { log "Batal"; return; }
  gunzip -c "$file" | docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T db \
    psql -U postgres postgres
  ok "Restore selesai"
}

do_reset() {
  warn "Ini akan MENGHAPUS SEMUA DATA tapi mempertahankan konfigurasi."
  read -rp "  Ketik 'RESET' untuk lanjut: " c
  [[ "$c" != "RESET" ]] && { log "Batal"; return; }
  source "$ENV_FILE"
  docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" down -v
  rm -rf "$DATA_DIR"/{db,storage}
  mkdir -p "$DATA_DIR"/{db,storage}
  bring_up
  ok "Reset selesai"
}

do_uninstall() {
  warn "Ini akan menghapus container, volume, .env.local, dan SEMUA data."
  read -rp "  Ketik 'HAPUS SEMUA' untuk konfirmasi: " c
  [[ "$c" != "HAPUS SEMUA" ]] && { log "Batal"; return; }
  if [[ -f "$ENV_FILE" ]]; then
    source "$ENV_FILE"
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" down -v --remove-orphans || true
    [[ -n "${DATA_DIR:-}" && -d "$DATA_DIR" ]] && rm -rf "$DATA_DIR"
  fi
  rm -f "$ENV_FILE" "$ROOT_DIR/.env.production" "$ENV_FILE.bak" 2>/dev/null || true
  ok "Uninstall selesai. Backup di $BACKUP_DIR (jika ada) tetap aman."
}

do_test() {
  hr; log "Menjalankan test suite & security check"
  bash "$ROOT_DIR/scripts/run-tests.sh"
}

do_help() {
  banner
  sed -n '14,30p' "$0"
}

# ─────────────────────────────────────────────────────────── dispatcher
cmd="${1:-install}"
case "$cmd" in
  install)   do_install ;;
  start)     do_start ;;
  stop)      do_stop ;;
  restart)   do_restart ;;
  status)    do_status ;;
  logs)      shift; do_logs "${1:-}" ;;
  password)  do_password ;;
  storage)   do_storage ;;
  backup)    do_backup ;;
  restore)   shift; do_restore "${1:-}" ;;
  reset)     do_reset ;;
  uninstall) do_uninstall ;;
  test)      do_test ;;
  help|-h|--help) do_help ;;
  *) err "Perintah tidak dikenal: $cmd"; do_help; exit 1 ;;
esac
