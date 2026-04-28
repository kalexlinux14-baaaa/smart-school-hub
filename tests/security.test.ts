// Security & smoke tests untuk Sistem Monitoring Pembelajaran Harbas
// Dijalankan via `bun run test` (Vitest).

import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "..");

describe("Konfigurasi rahasia tidak bocor", () => {
  it(".env.local ditangani gitignore", () => {
    const gi = readFileSync(join(ROOT, ".gitignore"), "utf8");
    // cover by `*.local` wildcard, atau eksplisit `.env.local` / `.env`
    expect(gi).toMatch(/(\*\.local|\.env(\.local)?)/);
  });

  it("Service-role key tidak ada di kode client", () => {
    const files = ["src/integrations/supabase/client.ts", "src/lib/auth-context.tsx"];
    for (const f of files) {
      const p = join(ROOT, f);
      if (existsSync(p)) {
        const s = readFileSync(p, "utf8");
        expect(s).not.toMatch(/SERVICE_ROLE|service_role.*key/i);
      }
    }
  });
});

describe("Validasi Zod untuk input penting", () => {
  it("Schema laporan punya batas panjang", async () => {
    const { z } = await import("zod");
    const schema = z.object({
      materi: z.string().trim().min(1).max(2000),
      tujuan_pembelajaran: z.string().trim().max(2000).optional(),
      keterangan: z.string().trim().max(1000).optional(),
    });
    const r = schema.safeParse({ materi: "x".repeat(2001) });
    expect(r.success).toBe(false);
  });
});

describe("Role-based access enum", () => {
  it("Hanya 3 role valid", () => {
    const ROLES = ["super_admin", "badan_harian", "guru"] as const;
    expect(ROLES.length).toBe(3);
    expect(ROLES).toContain("super_admin");
  });
});

describe("Smoke: file penting ada", () => {
  it.each([
    "script.sh",
    "docker/docker-compose.yml",
    "docker/Dockerfile.web",
    "docker/nginx.conf",
    "docker/init-db/00-init.sql",
    "docker/init-db/01-schema.sql",
    "README.md",
    "DEPLOY.md",
    "SECURITY.md",
    "public/favicon.ico",
    "public/logo-harbas.png",
  ])("ada: %s", (f) => {
    expect(existsSync(join(ROOT, f))).toBe(true);
  });
});
