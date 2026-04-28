import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppLayout, PageHeader } from "@/components/AppLayout";
import { useRequireAuth, FullScreenLoader } from "@/lib/use-require-auth";
import { useAuth, ROLE_LABELS } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Loader2, ShieldCheck, ShieldOff, KeyRound, RefreshCw, ScanFace, Trash2, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/profil")({ component: Page });

function Page() {
  const { ready } = useRequireAuth();
  const { profile, role, user, refreshProfile } = useAuth();
  const [form, setForm] = useState({ nama_lengkap: "", nip: "", no_hp: "" });
  const [busy, setBusy] = useState(false);
  const [approverName, setApproverName] = useState<string | null>(null);

  useEffect(() => {
    if (profile) setForm({ nama_lengkap: profile.nama_lengkap ?? "", nip: profile.nip ?? "", no_hp: profile.no_hp ?? "" });
  }, [profile]);

  // Ambil nama admin yang menyetujui (jika ada)
  useEffect(() => {
    const approvedBy = (profile as { approved_by?: string | null } | null)?.approved_by;
    if (!approvedBy) { setApproverName(null); return; }
    supabase.from("profiles").select("nama_lengkap").eq("id", approvedBy).maybeSingle()
      .then(({ data }) => setApproverName(data?.nama_lengkap ?? null));
  }, [profile]);

  if (!ready) return <FullScreenLoader />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from("profiles").update(form).eq("id", user!.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success("Profil diperbarui"); refreshProfile(); }
  };

  const isApproved = (profile as { is_approved?: boolean } | null)?.is_approved ?? false;
  const approvedAt = (profile as { approved_at?: string | null } | null)?.approved_at;

  return (
    <AppLayout>
      <PageHeader title="Profil Saya" description="Perbarui data pribadi & pengaturan keamanan akun." />

      {/* Status Persetujuan */}
      <Card className={`p-4 mb-4 max-w-2xl border-l-4 ${isApproved ? "border-l-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20" : "border-l-amber-500 bg-amber-50/50 dark:bg-amber-950/20"}`}>
        <div className="flex items-start gap-3">
          {isApproved
            ? <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5" />
            : <Clock className="h-5 w-5 text-amber-600 mt-0.5" />}
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display font-semibold">Status Akun:</span>
              {isApproved
                ? <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-emerald-500/30">Approved</Badge>
                : <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 border-amber-500/30">Pending</Badge>}
            </div>
            {isApproved && approvedAt ? (
              <p className="text-xs text-muted-foreground mt-1">
                Disetujui pada{" "}
                <span className="font-medium text-foreground">
                  {new Date(approvedAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}
                </span>
                {approverName && <> oleh <span className="font-medium text-foreground">{approverName}</span></>}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground mt-1">
                Akun Anda menunggu persetujuan Super Admin sebelum dapat mengakses fitur sistem.
              </p>
            )}
          </div>
        </div>
      </Card>

      <Tabs defaultValue="data" className="max-w-2xl">
        <TabsList>
          <TabsTrigger value="data">Data Pribadi</TabsTrigger>
          <TabsTrigger value="password">Ganti Password</TabsTrigger>
          <TabsTrigger value="2fa">Keamanan 2FA</TabsTrigger>
          <TabsTrigger value="face">Scan Wajah</TabsTrigger>
        </TabsList>

        <TabsContent value="data" className="mt-4">
          <Card className="p-6 shadow-card">
            <form onSubmit={submit} className="space-y-4">
              <div className="flex items-center gap-4 mb-4">
                <div className="h-16 w-16 rounded-full bg-gradient-primary flex items-center justify-center text-white text-2xl font-display font-bold">
                  {profile?.nama_lengkap?.charAt(0) ?? "?"}
                </div>
                <div>
                  <div className="font-display font-semibold text-lg">{profile?.nama_lengkap}</div>
                  <div className="text-sm text-muted-foreground">{user?.email}</div>
                  <div className="text-xs mt-1 inline-block px-2 py-0.5 rounded-full bg-accent/15 text-accent font-medium">{role ? ROLE_LABELS[role] : ""}</div>
                </div>
              </div>
              <div className="space-y-2"><Label>Nama Lengkap</Label><Input value={form.nama_lengkap} onChange={e => setForm({ ...form, nama_lengkap: e.target.value })} /></div>
              <div className="space-y-2"><Label>NIP</Label><Input value={form.nip} onChange={e => setForm({ ...form, nip: e.target.value })} /></div>
              <div className="space-y-2"><Label>No. HP</Label><Input value={form.no_hp} onChange={e => setForm({ ...form, no_hp: e.target.value })} /></div>
              <Button type="submit" disabled={busy} className="bg-gradient-primary text-primary-foreground">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan Perubahan"}
              </Button>
            </form>
          </Card>
        </TabsContent>

        <TabsContent value="password" className="mt-4">
          <ChangePasswordCard />
        </TabsContent>

        <TabsContent value="2fa" className="mt-4">
          <TwoFactorCard />
        </TabsContent>

        <TabsContent value="face" className="mt-4">
          <FaceScanCard />
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
}

// ============= Face Scan (face-api.js) =============
function FaceScanCard() {
  const { user, profile, refreshProfile } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loadingModels, setLoadingModels] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [modelsReady, setModelsReady] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [confirmReenroll, setConfirmReenroll] = useState(false);
  const [pendingDescriptor, setPendingDescriptor] = useState<number[] | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const hasFace = !!(profile as { face_descriptor?: number[] | null } | null)?.face_descriptor;

  useEffect(() => {
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setStreaming(false);
  };

  const loadModels = async (): Promise<boolean> => {
    if (modelsReady) return true;
    setLoadingModels(true);
    setModelError(null);
    try {
      const faceapi = await import("face-api.js");
      const MODEL_URL = "/models";
      // Timeout 15 detik
      const withTimeout = <T,>(p: Promise<T>) => Promise.race<T>([
        p,
        new Promise<T>((_, rej) => setTimeout(() => rej(new Error("Timeout: model AI terlalu lama dimuat (>15s).")), 15000)),
      ]);
      await withTimeout(Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]));
      setModelsReady(true);
      return true;
    } catch (e) {
      const msg = (e as Error).message;
      setModelError(msg);
      toast.error("Gagal memuat model AI wajah", { description: msg });
      return false;
    } finally {
      setLoadingModels(false);
    }
  };

  const startCamera = async () => {
    const ok = await loadModels();
    if (!ok) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 360, facingMode: "user" } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStreaming(true);
    } catch (e) {
      toast.error("Tidak bisa mengakses kamera", { description: (e as Error).message });
    }
  };

  const persistDescriptor = async (descriptor: number[]) => {
    if (!user) return;
    const { error } = await supabase
      .from("profiles")
      .update({ face_descriptor: descriptor })
      .eq("id", user.id);
    if (error) {
      toast.error("Gagal menyimpan", { description: error.message });
      return;
    }
    toast.success("Wajah berhasil terdaftar & tersimpan aman");
    stopCamera();
    refreshProfile();
  };

  const captureAndSave = async () => {
    if (!videoRef.current || !user) return;
    setBusy(true);
    try {
      const faceapi = await import("face-api.js");
      const detection = await faceapi
        .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        toast.error("Wajah tidak terdeteksi. Pastikan pencahayaan cukup & wajah menghadap kamera.");
        return;
      }
      const descriptor = Array.from(detection.descriptor);

      // Validasi: hanya boleh sekali. Jika sudah ada, minta konfirmasi.
      if (hasFace) {
        setPendingDescriptor(descriptor);
        setConfirmReenroll(true);
        return;
      }
      await persistDescriptor(descriptor);
    } finally {
      setBusy(false);
    }
  };

  const confirmReplace = async () => {
    if (!pendingDescriptor) return;
    setBusy(true);
    try {
      await persistDescriptor(pendingDescriptor);
    } finally {
      setBusy(false);
      setConfirmReenroll(false);
      setPendingDescriptor(null);
    }
  };

  const removeFace = async () => {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({ face_descriptor: null })
      .eq("id", user.id);
    setBusy(false);
    if (error) toast.error(error.message);
    else { toast.success("Data wajah dihapus"); refreshProfile(); }
  };

  return (
    <Card className="p-6 shadow-card">
      <div className="flex items-center gap-2 mb-2">
        <ScanFace className="h-5 w-5 text-primary" />
        <h3 className="font-display font-semibold text-lg">Pendaftaran Wajah</h3>
        {hasFace && <Badge className="ml-2 bg-emerald-500/15 text-emerald-700 border-emerald-500/30">Terdaftar</Badge>}
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Daftarkan wajah Anda untuk verifikasi presensi. Data yang disimpan adalah <span className="font-medium text-foreground">descriptor matematis 128-dimensi</span>{" "}
        (bukan foto wajah Anda) — tidak dapat direkonstruksi kembali menjadi gambar dan hanya dapat diakses oleh akun Anda sendiri (dijaga oleh Row-Level Security).
      </p>

      <div className="space-y-4">
        <div className="bg-muted rounded-lg overflow-hidden aspect-video flex items-center justify-center relative">
          {streaming ? (
            <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
          ) : loadingModels ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-muted">
              <div className="h-12 w-12 rounded-full bg-primary/20 animate-pulse flex items-center justify-center">
                <Loader2 className="h-6 w-6 text-primary animate-spin" />
              </div>
              <div className="space-y-2 w-2/3 max-w-xs">
                <div className="h-3 bg-primary/15 rounded animate-pulse" />
                <div className="h-3 bg-primary/10 rounded animate-pulse w-4/5 mx-auto" />
              </div>
              <p className="text-xs text-muted-foreground">Memuat model AI wajah… (maks 15 detik)</p>
            </div>
          ) : modelError ? (
            <div className="text-center p-6 max-w-sm">
              <ShieldOff className="h-10 w-10 mx-auto mb-2 text-destructive" />
              <p className="text-sm font-medium text-destructive mb-1">Gagal memuat model AI</p>
              <p className="text-xs text-muted-foreground mb-3">{modelError}</p>
              <Button size="sm" variant="outline" onClick={() => { setModelError(null); loadModels(); }}>
                <RefreshCw className="h-4 w-4 mr-2" /> Coba lagi
              </Button>
            </div>
          ) : (
            <div className="text-center text-muted-foreground p-6">
              <ScanFace className="h-12 w-12 mx-auto mb-2 opacity-40" />
              <p className="text-sm">Klik &quot;Mulai Kamera&quot; untuk mendaftarkan wajah</p>
            </div>
          )}
        </div>

        <div className="flex gap-2 flex-wrap">
          {!streaming ? (
            <Button onClick={startCamera} disabled={loadingModels} className="bg-gradient-primary text-primary-foreground">
              {loadingModels ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Memuat model AI…</> : <><ScanFace className="h-4 w-4 mr-2" /> Mulai Kamera</>}
            </Button>
          ) : (
            <>
              <Button onClick={captureAndSave} disabled={busy} className="bg-gradient-primary text-primary-foreground">
                {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <><CheckCircle2 className="h-4 w-4 mr-2" /> Capture & Simpan</>}
              </Button>
              <Button variant="outline" onClick={stopCamera} disabled={busy}>Stop Kamera</Button>
            </>
          )}
          {modelError && !streaming && !loadingModels && (
            <Button variant="outline" onClick={() => { setModelError(null); loadModels(); }}>
              <RefreshCw className="h-4 w-4 mr-2" /> Coba lagi muat model
            </Button>
          )}
          {hasFace && (
            <Button variant="outline" onClick={removeFace} disabled={busy} className="text-destructive hover:text-destructive">
              <Trash2 className="h-4 w-4 mr-2" /> Hapus Data Wajah
            </Button>
          )}
        </div>
      </div>

      <AlertDialog open={confirmReenroll} onOpenChange={(o) => { if (!o) { setConfirmReenroll(false); setPendingDescriptor(null); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ganti Data Wajah?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda sudah memiliki data wajah terdaftar. Melanjutkan akan <span className="font-medium text-foreground">menimpa</span> descriptor wajah lama dengan yang baru. Lanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={confirmReplace} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ya, Ganti"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function ChangePasswordCard() {
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8) return toast.error("Password baru minimal 8 karakter");
    if (newPwd !== confirmPwd) return toast.error("Konfirmasi password tidak cocok");
    if (!user?.email) return toast.error("Email tidak ditemukan");

    setBusy(true);
    // Re-auth dengan password lama
    const { error: authErr } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPwd,
    });
    if (authErr) {
      setBusy(false);
      return toast.error("Password saat ini salah");
    }
    const { error } = await supabase.auth.updateUser({ password: newPwd });
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Password berhasil diubah");
      setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
    }
  };

  return (
    <Card className="p-6 shadow-card">
      <div className="flex items-center gap-2 mb-4">
        <KeyRound className="h-5 w-5 text-primary" />
        <h3 className="font-display font-semibold text-lg">Ganti Password</h3>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label>Password Saat Ini</Label>
          <Input type="password" required value={currentPwd} onChange={e => setCurrentPwd(e.target.value)} autoComplete="current-password" />
        </div>
        <div className="space-y-2">
          <Label>Password Baru</Label>
          <Input type="password" required minLength={8} value={newPwd} onChange={e => setNewPwd(e.target.value)} autoComplete="new-password" />
          <p className="text-xs text-muted-foreground">Minimal 8 karakter. Disarankan kombinasi huruf besar, kecil, angka, & simbol.</p>
        </div>
        <div className="space-y-2">
          <Label>Konfirmasi Password Baru</Label>
          <Input type="password" required minLength={8} value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} autoComplete="new-password" />
        </div>
        <Button type="submit" disabled={busy} className="bg-gradient-primary text-primary-foreground">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ubah Password"}
        </Button>
      </form>
    </Card>
  );
}

function TwoFactorCard() {
  const [factors, setFactors] = useState<{ id: string; status: string; friendly_name?: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState<{ factorId: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [unenrollId, setUnenrollId] = useState<string | null>(null);

  const loadFactors = async () => {
    setLoading(true);
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) toast.error(error.message);
    else {
      const totp = (data?.totp ?? []).map(f => ({ id: f.id, status: f.status, friendly_name: f.friendly_name ?? undefined }));
      setFactors(totp);
    }
    setLoading(false);
  };

  useEffect(() => { loadFactors(); }, []);

  const verified = factors.filter(f => f.status === "verified");

  const startEnroll = async () => {
    setBusy(true);
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `Authenticator ${Date.now()}`,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    if (data) setEnrolling({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  };

  const verifyEnroll = async () => {
    if (!enrolling) return;
    setBusy(true);
    const { data: chal, error: chalErr } = await supabase.auth.mfa.challenge({ factorId: enrolling.factorId });
    if (chalErr || !chal) { setBusy(false); return toast.error(chalErr?.message ?? "Gagal challenge"); }
    const { error } = await supabase.auth.mfa.verify({
      factorId: enrolling.factorId,
      challengeId: chal.id,
      code,
    });
    setBusy(false);
    if (error) return toast.error("Kode salah, coba lagi");
    toast.success("2FA berhasil diaktifkan");
    setEnrolling(null); setCode("");
    loadFactors();
  };

  const cancelEnroll = async () => {
    if (enrolling) await supabase.auth.mfa.unenroll({ factorId: enrolling.factorId });
    setEnrolling(null); setCode("");
    loadFactors();
  };

  const doUnenroll = async () => {
    if (!unenrollId) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId: unenrollId });
    setBusy(false);
    setUnenrollId(null);
    if (error) toast.error(error.message);
    else { toast.success("2FA dinonaktifkan"); loadFactors(); }
  };

  if (loading) return (
    <Card className="p-6 shadow-card flex items-center justify-center">
      <Loader2 className="h-5 w-5 animate-spin" />
    </Card>
  );

  return (
    <Card className="p-6 shadow-card">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          {verified.length > 0
            ? <ShieldCheck className="h-5 w-5 text-accent" />
            : <ShieldOff className="h-5 w-5 text-muted-foreground" />}
          <h3 className="font-display font-semibold text-lg">Two-Factor Authentication (2FA)</h3>
        </div>
        <Button variant="outline" size="sm" onClick={loadFactors}>
          <RefreshCw className="h-4 w-4 mr-2" /> Refresh
        </Button>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        <span className="font-medium text-foreground">2FA bersifat opsional.</span> Anda tetap bisa masuk hanya dengan email & password,
        namun mengaktifkan 2FA menambah lapisan keamanan ekstra menggunakan aplikasi authenticator
        (Google Authenticator, Authy, 1Password, dll).
      </p>

      {enrolling ? (
        <div className="space-y-4 border rounded-lg p-4 bg-muted/30">
          <div>
            <p className="text-sm font-medium mb-2">1. Scan QR Code dengan aplikasi authenticator Anda:</p>
            <div className="bg-white p-3 rounded-md inline-block">
              <img src={enrolling.qr} alt="QR 2FA" className="w-48 h-48" />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Atau masukkan kode manual: <code className="bg-background px-2 py-0.5 rounded font-mono">{enrolling.secret}</code>
            </p>
          </div>
          <div className="space-y-2">
            <Label>2. Masukkan 6 digit kode dari aplikasi:</Label>
            <Input
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              maxLength={6}
              placeholder="123456"
              inputMode="numeric"
              className="font-mono text-lg tracking-widest text-center max-w-[200px]"
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={verifyEnroll} disabled={busy || code.length !== 6} className="bg-gradient-primary text-primary-foreground">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verifikasi & Aktifkan"}
            </Button>
            <Button variant="outline" onClick={cancelEnroll} disabled={busy}>Batal</Button>
          </div>
        </div>
      ) : verified.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 border rounded-lg bg-accent/5">
            <div>
              <div className="font-medium text-accent flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" /> 2FA Aktif
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {verified.length} faktor terdaftar
              </p>
            </div>
            <Button variant="destructive" size="sm" onClick={() => setUnenrollId(verified[0].id)}>
              Nonaktifkan
            </Button>
          </div>
        </div>
      ) : (
        <Button onClick={startEnroll} disabled={busy} className="bg-gradient-primary text-primary-foreground">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ShieldCheck className="h-4 w-4 mr-2" /> Aktifkan 2FA</>}
        </Button>
      )}

      <AlertDialog open={!!unenrollId} onOpenChange={o => !o && setUnenrollId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Nonaktifkan 2FA?</AlertDialogTitle>
            <AlertDialogDescription>
              Akun Anda akan kehilangan lapisan keamanan tambahan. Anda dapat mengaktifkan kembali kapan saja.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={doUnenroll} disabled={busy} className="bg-destructive">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Nonaktifkan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
