import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import logoHarbas from "@/assets/logo-harbas.png";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const { session, signIn, signUp, signOut, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [namaLengkap, setNamaLengkap] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && session) navigate({ to: "/dashboard", replace: true });
  }, [session, loading, navigate]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) toast.error("Login gagal", { description: error });
    else toast.success("Selamat datang!");
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLengkap.trim()) return toast.error("Nama lengkap wajib diisi");
    setBusy(true);
    const { error } = await signUp(email, password, namaLengkap);
    if (error) {
      setBusy(false);
      return toast.error("Pendaftaran gagal", { description: error });
    }
    // Tunggu trigger DB selesai dan profile terbentuk
    await new Promise((r) => setTimeout(r, 600));
    // Cek apakah user sudah approved (user pertama auto-approve)
    const { data: prof } = await supabase
      .from("profiles")
      .select("is_approved")
      .eq("email", email)
      .maybeSingle();
    setBusy(false);
    if (prof?.is_approved) {
      toast.success("Akun berhasil dibuat! Anda adalah Super Admin.");
      // session sudah aktif, useEffect akan redirect ke dashboard
    } else {
      // sign out — user harus tunggu approval dulu
      await signOut();
      setTab("signin");
      setEmail(""); setPassword(""); setNamaLengkap("");
      toast.success("Pendaftaran berhasil!", {
        description: "Akun Anda menunggu persetujuan Super Admin sebelum bisa masuk.",
        duration: 8000,
      });
    }
  };

  return (
    <div className="min-h-screen flex bg-gradient-hero">
      {/* Left brand panel */}
      <div className="hidden lg:flex flex-1 flex-col justify-between p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="bg-white rounded-2xl p-2 shadow-elegant">
            <img src={logoHarbas} alt="Logo SMK Harapan Bangsa" className="h-14 w-14" />
          </div>
          <div>
            <div className="font-display font-bold text-xl">SMK Harapan Bangsa</div>
            <div className="text-sm text-white/70">Monitoring Pembelajaran</div>
          </div>
        </div>

        <div className="space-y-6 max-w-lg">
          <h1 className="font-display font-extrabold text-5xl leading-tight">
            Pantau jadwal & laporan pembelajaran secara <span className="text-accent">digital.</span>
          </h1>
          <p className="text-white/80 text-lg leading-relaxed">
            Sistem digital untuk mengelola jadwal pembelajaran, laporan harian guru,
            dan absensi kelas dalam satu platform terpadu.
          </p>
        </div>

        <div className="text-xs text-white/50">
          © {new Date().getFullYear()} SMK Harapan Bangsa. All rights reserved.
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="w-full max-w-md p-8 shadow-elegant">
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <img src={logoHarbas} alt="Logo" className="h-12 w-12" />
            <div>
              <div className="font-display font-bold">SMK Harapan Bangsa</div>
              <div className="text-xs text-muted-foreground">Monitoring Pembelajaran</div>
            </div>
          </div>

          <h2 className="font-display font-bold text-2xl mb-1">Selamat datang</h2>
          <p className="text-sm text-muted-foreground mb-6">Masuk untuk melanjutkan ke dashboard.</p>

          <Tabs value={tab} onValueChange={v => setTab(v as "signin" | "signup")}>
            <TabsList className="grid grid-cols-2 w-full mb-6">
              <TabsTrigger value="signin">Masuk</TabsTrigger>
              <TabsTrigger value="signup">Daftar</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email-in">Email</Label>
                  <Input id="email-in" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@sekolah.sch.id" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pw-in">Password</Label>
                  <Input id="pw-in" type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
                </div>
                <Button type="submit" className="w-full bg-gradient-primary text-primary-foreground" disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Masuk"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="nm">Nama Lengkap</Label>
                  <Input id="nm" required value={namaLengkap} onChange={e => setNamaLengkap(e.target.value)} placeholder="Mis. Hesti Aliyah Utami, S.Pd" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email-up">Email</Label>
                  <Input id="email-up" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pw-up">Password</Label>
                  <Input id="pw-up" type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} />
                </div>
                <Button type="submit" className="w-full bg-gradient-primary text-primary-foreground" disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Daftar Akun"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}
