import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppLayout, PageHeader } from "@/components/AppLayout";
import { useRequireAuth, FullScreenLoader } from "@/lib/use-require-auth";
import { useAuth, ROLE_LABELS, type AppRole } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/data/guru")({ component: Page });

interface GuruRow {
  id: string;
  nama_lengkap: string;
  nip: string | null;
  email: string | null;
  no_hp: string | null;
  role: AppRole | null;
}

function Page() {
  const { ready } = useRequireAuth(["super_admin", "badan_harian"]);
  const { role: myRole } = useAuth();
  const [rows, setRows] = useState<GuruRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data: profs, error } = await supabase.from("profiles").select("id, nama_lengkap, nip, email, no_hp");
    if (error) { toast.error(error.message); setLoading(false); return; }
    const { data: roles } = await supabase.from("user_roles").select("user_id, role");
    const roleMap = new Map((roles ?? []).map(r => [r.user_id, r.role as AppRole]));
    setRows((profs ?? []).map(p => ({ ...p, role: roleMap.get(p.id) ?? null })));
    setLoading(false);
  };

  useEffect(() => { if (ready) load(); }, [ready]);

  const changeRole = async (userId: string, newRole: AppRole) => {
    const { error: delErr } = await supabase.from("user_roles").delete().eq("user_id", userId);
    if (delErr) return toast.error(delErr.message);
    const { error } = await supabase.from("user_roles").insert({ user_id: userId, role: newRole });
    if (error) toast.error(error.message);
    else { toast.success("Role diperbarui"); load(); }
  };

  if (!ready) return <FullScreenLoader />;
  return (
    <AppLayout>
      <PageHeader title="Data Guru & Pengguna" description="Kelola pengguna sistem dan role mereka." />
      <Card className="p-6 shadow-card">
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Nama Lengkap</TableHead>
                <TableHead>NIP</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>No. HP</TableHead>
                <TableHead>Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin inline" /></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Belum ada pengguna</TableCell></TableRow>
              ) : rows.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.nama_lengkap}</TableCell>
                  <TableCell>{r.nip ?? "-"}</TableCell>
                  <TableCell>{r.email ?? "-"}</TableCell>
                  <TableCell>{r.no_hp ?? "-"}</TableCell>
                  <TableCell>
                    {myRole === "super_admin" ? (
                      <select
                        value={r.role ?? ""}
                        onChange={e => changeRole(r.id, e.target.value as AppRole)}
                        className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                      >
                        <option value="super_admin">Super Admin</option>
                        <option value="badan_harian">Badan Harian</option>
                        <option value="guru">Guru</option>
                      </select>
                    ) : (
                      <span className="text-xs px-2 py-1 rounded-full bg-secondary">{r.role ? ROLE_LABELS[r.role] : "-"}</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-muted-foreground mt-4">
          Pengguna baru mendaftar lewat halaman <strong>Daftar</strong>. Super Admin dapat mengubah role di sini.
        </p>
      </Card>
    </AppLayout>
  );
}
