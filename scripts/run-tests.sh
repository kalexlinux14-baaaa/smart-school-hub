#!/usr/bin/env bash
###############################################################################
# Test runner — fitur + keamanan berlapis
# - Lint TypeScript
# - Build React (typecheck + bundle)
# - Vitest unit tests
# - Smoke test endpoint stack lokal (auth/rest/storage)
# - Security audit: npm audit, header check, RLS check, password policy, dst.
###############################################################################
set -Eeuo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
ROOT="$(pwd)"

GREEN=$'\e[32m'; RED=$'\e[31m'; YELLOW=$'\e[33m'; CYAN=$'\e[36m'; B=$'\e[1m'; R=$'\e[0m'
PASS=0; FAIL=0; WARN=0
ok()   { printf "  ${GREEN}✓${R} %s\n" "$1"; PASS=$((PASS+1)); }
fail() { printf "  ${RED}✗${R} %s\n" "$1"; FAIL=$((FAIL+1)); }
warn() { printf "  ${YELLOW}!${R} %s\n" "$1"; WARN=$((WARN+1)); }
hdr()  { printf "\n${B}${CYAN}▌ %s${R}\n" "$1"; }

# ──────────────────────────────────────────── 1. Static analysis
hdr "1/6 Lint & typecheck"
if command -v bun >/dev/null; then PM=bun; else PM=npm; fi
if $PM run lint >/tmp/lint.log 2>&1; then ok "ESLint passed"; else warn "ESLint warnings (lihat /tmp/lint.log)"; fi
if npx tsc --noEmit >/tmp/tsc.log 2>&1; then ok "TypeScript types OK"; else fail "TypeScript errors (lihat /tmp/tsc.log)"; fi

# ──────────────────────────────────────────── 2. Unit tests
hdr "2/6 Unit tests (Vitest)"
if $PM run test --silent >/tmp/vitest.log 2>&1; then
  ok "Unit tests passed"
else
  if grep -q "No test files found" /tmp/vitest.log 2>/dev/null; then
    warn "Tidak ada test files — lewati"
  else
    fail "Vitest gagal (lihat /tmp/vitest.log)"
  fi
fi

# ──────────────────────────────────────────── 3. Build
hdr "3/6 Production build"
if $PM run build >/tmp/build.log 2>&1; then ok "Build sukses"; else fail "Build gagal (lihat /tmp/build.log)"; fi

# ──────────────────────────────────────────── 4. Smoke tests stack lokal
hdr "4/6 Smoke test stack lokal"
ENV_FILE=".env.local"
if [[ ! -f "$ENV_FILE" ]]; then
  warn "Stack belum di-install (.env.local tidak ada). Jalankan ./script.sh install dulu."
else
  source "$ENV_FILE"
  base="http://${HOST}:${API_PORT}"
  for path in "/auth/v1/health" "/rest/v1/" "/storage/v1/status"; do
    if curl -fsS -m 5 "${base}${path}" -H "apikey: ${ANON_KEY}" >/dev/null 2>&1; then
      ok "Endpoint ${path} hidup"
    else
      fail "Endpoint ${path} tidak merespons"
    fi
  done
  # Web app
  if curl -fsS -m 5 "http://${HOST}:${WEB_PORT}/" >/dev/null; then ok "Web app reachable"; else fail "Web app down"; fi
fi

# ──────────────────────────────────────────── 5. Security: dependency audit
hdr "5/6 Dependency security audit"
if command -v npm >/dev/null; then
  if npm audit --omit=dev --audit-level=high >/tmp/audit.log 2>&1; then
    ok "Tidak ada vulnerability High/Critical"
  else
    warn "Ada vulnerability (lihat /tmp/audit.log)"
  fi
fi

# ──────────────────────────────────────────── 6. Security: konfigurasi
hdr "6/6 Security checklist berlapis"
[[ -f "$ENV_FILE" ]] && {
  perms=$(stat -c '%a' "$ENV_FILE" 2>/dev/null || stat -f '%A' "$ENV_FILE")
  [[ "$perms" == "600" ]] && ok ".env.local mode 600" || fail ".env.local mode $perms (harus 600)"
  source "$ENV_FILE"
  [[ ${#POSTGRES_PASSWORD} -ge 16 ]] && ok "Password Postgres ≥16 char" || fail "Password Postgres terlalu pendek"
  [[ ${#JWT_SECRET} -ge 32 ]]        && ok "JWT secret ≥32 char"        || fail "JWT secret lemah"
  [[ "$ADMIN_PASSWORD" != "admin"  && "$ADMIN_PASSWORD" != "password" ]] && ok "Admin password bukan default umum" || fail "Admin password lemah"
}

# Cek RLS enabled (jika stack hidup)
if [[ -f "$ENV_FILE" ]] && docker compose --env-file "$ENV_FILE" -f docker/docker-compose.yml ps db --format json 2>/dev/null | grep -q running; then
  bad=$(docker compose --env-file "$ENV_FILE" -f docker/docker-compose.yml exec -T db \
    psql -U postgres -tAc "SELECT count(*) FROM pg_tables WHERE schemaname='public' AND NOT rowsecurity;" 2>/dev/null || echo "?")
  [[ "$bad" == "0" ]] && ok "Semua tabel public memiliki RLS aktif" || fail "$bad tabel public TANPA RLS"
fi

# Cek security headers Nginx
if [[ -f "$ENV_FILE" ]]; then
  source "$ENV_FILE"
  hdrs=$(curl -sI "http://${HOST}:${WEB_PORT}/" 2>/dev/null || true)
  for h in "X-Frame-Options" "X-Content-Type-Options" "Content-Security-Policy" "Strict-Transport-Security" "Referrer-Policy"; do
    grep -qi "^$h:" <<<"$hdrs" && ok "Header $h terpasang" || warn "Header $h tidak ditemukan"
  done
fi

# Cek file rahasia tidak ter-commit
if git ls-files --error-unmatch .env.local 2>/dev/null; then
  fail ".env.local TER-COMMIT ke git!"
else
  ok ".env.local tidak ada di git"
fi

# ──────────────────────────────────────────── ringkasan
hdr "Hasil"
printf "  ${GREEN}Pass:%d${R}  ${YELLOW}Warn:%d${R}  ${RED}Fail:%d${R}\n" "$PASS" "$WARN" "$FAIL"
[[ $FAIL -eq 0 ]] && exit 0 || exit 1
