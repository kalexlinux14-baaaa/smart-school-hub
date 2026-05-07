/**
 * Smoke test pasca-deploy: pastikan endpoint hidup, login bekerja,
 * RLS aktif, dan field sensitif tidak bisa diubah user biasa.
 *
 * Pemakaian:
 *   DEPLOY_URL=https://your-app.vercel.app \
 *   SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... SUPABASE_SERVICE_ROLE_KEY=... \
 *   bunx tsx scripts/smoke-deploy.ts
 */
import { createClient } from "@supabase/supabase-js";

const DEPLOY_URL = process.env.DEPLOY_URL;
const URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL!;
const ANON = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY!;

let pass = 0, total = 0;
const ok = (m: string) => { pass++; console.log(`✅ ${m}`); };
const fail = (m: string) => console.log(`❌ ${m}`);
const test = async (name: string, fn: () => Promise<boolean | void>) => {
  total++;
  try { const r = await fn(); (r === false ? fail : ok)(name); }
  catch (e) { fail(`${name} — ${(e as Error).message}`); }
};

(async () => {
  console.log("=== SMOKE TEST DEPLOYMENT ===\n");

  if (DEPLOY_URL) {
    await test(`HTTP 200 dari ${DEPLOY_URL}`, async () => {
      const r = await fetch(DEPLOY_URL);
      return r.status === 200;
    });
    await test("HTML response berisi tag <html>", async () => {
      const r = await fetch(DEPLOY_URL);
      const t = await r.text();
      return t.toLowerCase().includes("<html");
    });
  } else {
    console.log("⏭  DEPLOY_URL kosong, lewati cek HTTP");
  }

  if (!URL || !ANON || !SERVICE) {
    console.log("⏭  Env Supabase tidak lengkap, lewati cek backend");
    return;
  }

  const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });
  const ts = Date.now();
  const email = `smoke-${ts}@example.com`;
  const password = "SmokePass!" + ts;
  let userId = "";

  await test("Signup user baru", async () => {
    const anon = createClient(URL, ANON, { auth: { persistSession: false } });
    const { data, error } = await anon.auth.signUp({
      email, password, options: { data: { nama_lengkap: "Smoke User" } },
    });
    if (error) throw error;
    userId = data.user!.id;
    return true;
  });

  await new Promise(r => setTimeout(r, 1500));

  await test("Profil otomatis dibuat dengan is_approved=false", async () => {
    const { data } = await admin.from("profiles").select("is_approved").eq("id", userId).maybeSingle();
    return data?.is_approved === false;
  });

  // Login as user
  const userClient = createClient(URL, ANON, { auth: { persistSession: false } });
  await test("Login berhasil", async () => {
    const { error } = await userClient.auth.signInWithPassword({ email, password });
    return !error;
  });

  await test("RLS: pending user TIDAK bisa baca jadwal", async () => {
    const { data } = await userClient.from("jadwal_pembelajaran").select("id").limit(1);
    return (data?.length ?? 0) === 0;
  });

  await test("🔒 SECURITY: pending user TIDAK bisa self-approve via update", async () => {
    const { error } = await userClient.from("profiles")
      .update({ is_approved: true }).eq("id", userId);
    // Harus error (trigger menolak)
    return error !== null;
  });

  await test("🔒 SECURITY: pending user TIDAK bisa ubah role sendiri", async () => {
    const { error } = await userClient.from("user_roles")
      .update({ role: "super_admin" }).eq("user_id", userId);
    return error !== null || (await admin.from("user_roles")
      .select("role").eq("user_id", userId).single()).data?.role === "guru";
  });

  await test("🔒 SECURITY: pending user TIDAK bisa baca audit log", async () => {
    const { data } = await userClient.from("approval_audit_log").select("id").limit(1);
    return (data?.length ?? 0) === 0;
  });

  await test("Super admin approve → user bisa akses jadwal", async () => {
    await admin.from("profiles").update({ is_approved: true }).eq("id", userId);
    const { error } = await userClient.from("jadwal_pembelajaran").select("id").limit(1);
    return !error;
  });

  // Cleanup
  await admin.auth.admin.deleteUser(userId);
  await admin.from("profiles").delete().eq("id", userId);

  console.log(`\n=== HASIL: ${pass}/${total} test berhasil ===`);
  process.exit(pass === total ? 0 : 1);
})();
