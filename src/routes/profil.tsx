import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppLayout, PageHeader } from "@/components/AppLayout";
import { useRequireAuth, FullScreenLoader } from "@/lib/use-require-auth";
import { useAuth, ROLE_LABELS } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/profil")({ component: Page });

function Page() {
  const { ready } = useRequireAuth();
  const { profile, role, user, refreshProfile } = useAuth();
  const [form, setForm] = useState({ nama_lengkap: "", nip: "", no_hp: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile) setForm({ nama_lengkap: profile.nama_lengkap ?? "", nip: profile.nip ?? "", no_hp: profile.no_hp ?? "" });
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

  return (
    <AppLayout>
      <PageHeader title="Profil Saya" description="Perbarui data pribadi Anda." />
      <Card className="p-6 shadow-card max-w-2xl">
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
      <p className="text-xs text-muted-foreground mt-4">
        💡 Fitur tanda tangan digital & scan wajah akan tersedia di pembaruan berikutnya.
      </p>
    </AppLayout>
  );
}
