import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { AppLayout, PageHeader } from "@/components/AppLayout";
import { useRequireAuth, FullScreenLoader } from "@/lib/use-require-auth";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Loader2, RefreshCw, Check, X, ShieldCheck, UserCog, ClockIcon, History, UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/users")({ component: Page });

type AppRole = "super_admin" | "badan_harian" | "guru";

interface UserRow {
  id: string;
  nama_lengkap: string;
  email: string | null;
  nip: string | null;
  is_approved: boolean;
  approved_at: string | null;
  approved_by: string | null;
  approver_name?: string | null;
  created_at: string;
  role: AppRole | null;
}

interface AuditRow {
  id: string;
  target_user_id: string;
  target_email: string | null;
  target_nama: string | null;
  action: "approved" | "rejected" | "revoked" | "role_changed";
  performed_by: string | null;
  performed_by_email: string | null;
  performed_by_nama: string | null;
  details: { from?: string; to?: string } | null;
  created_at: string;
}

function Page() {
  const { ready } = useRequireAuth(["super_admin"]);
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"pending" | "approved" | "all">("pending");

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: profs, error: e1 }, { data: roles, error: e2 }, { data: logs }] = await Promise.all([
      supabase.from("profiles").select("id,nama_lengkap,email,nip,is_approved,approved_at,approved_by,created_at").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id, role"),
      supabase.from("approval_audit_log").select("*").order("created_at", { ascending: false }).limit(100),
    ]);
    if (e1 || e2) {
      toast.error("Gagal memuat user", { description: e1?.message ?? e2?.message });
      setLoading(false);
      return;
    }
    const roleMap = new Map<string, AppRole>();
    (roles ?? []).forEach((r) => roleMap.set(r.user_id, r.role as AppRole));
    const nameMap = new Map<string, string>();
    (profs ?? []).forEach((p) => nameMap.set(p.id, p.nama_lengkap));
    const merged: UserRow[] = (profs ?? []).map((p) => ({
      id: p.id,
      nama_lengkap: p.nama_lengkap,
      email: p.email,
      nip: p.nip,
      is_approved: p.is_approved,
      approved_at: p.approved_at,
      approved_by: p.approved_by ?? null,
      approver_name: p.approved_by ? nameMap.get(p.approved_by) ?? null : null,
      created_at: p.created_at,
      role: roleMap.get(p.id) ?? null,
    }));
    setUsers(merged);
    setAudit((logs ?? []) as AuditRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (ready) load();
  }, [ready, load]);

  if (!ready) return <FullScreenLoader />;

  const logAudit = async (target: UserRow, action: AuditRow["action"], details?: Record<string, unknown>) => {
    const myProfile = await supabase.from("profiles").select("nama_lengkap").eq("id", currentUser!.id).maybeSingle();
    const payload = {
      target_user_id: target.id,
      target_email: target.email,
      target_nama: target.nama_lengkap,
      action,
      performed_by: currentUser?.id ?? null,
      performed_by_email: currentUser?.email ?? null,
      performed_by_nama: myProfile.data?.nama_lengkap ?? null,
      details: (details ?? null) as never,
    };
    await supabase.from("approval_audit_log").insert(payload);
  };

  const approve = async (u: UserRow) => {
    setBusyId(u.id);
    const { error } = await supabase
      .from("profiles")
      .update({ is_approved: true, approved_at: new Date().toISOString(), approved_by: currentUser?.id ?? null })
      .eq("id", u.id);
    setBusyId(null);
    if (error) toast.error(error.message);
    else { toast.success("User disetujui"); load(); }
  };

  const revoke = async (u: UserRow) => {
    setBusyId(u.id);
    const { error } = await supabase
      .from("profiles")
      .update({ is_approved: false, approved_at: null, approved_by: null })
      .eq("id", u.id);
    setBusyId(null);
    if (error) toast.error(error.message);
    else { toast.success("Persetujuan dicabut"); load(); }
  };

  const changeRole = async (u: UserRow, newRole: AppRole) => {
    setBusyId(u.id);
    const oldRole = u.role;
    const { error: delErr } = await supabase.from("user_roles").delete().eq("user_id", u.id);
    if (delErr) { setBusyId(null); return toast.error(delErr.message); }
    const { error } = await supabase.from("user_roles").insert({ user_id: u.id, role: newRole });
    setBusyId(null);
    if (error) toast.error(error.message);
    else {
      await logAudit(u, "role_changed", { from: oldRole ?? "-", to: newRole });
      toast.success(`Role diubah ke ${newRole}`);
      load();
    }
  };

  const doReject = async () => {
    if (!rejectId) return;
    const target = users.find((x) => x.id === rejectId);
    setBusyId(rejectId);
    if (target) await logAudit(target, "rejected");
    await supabase.from("user_roles").delete().eq("user_id", rejectId);
    const { error } = await supabase.from("profiles").delete().eq("id", rejectId);
    setBusyId(null);
    setRejectId(null);
    if (error) toast.error(error.message);
    else { toast.success("Pendaftaran ditolak & dihapus"); load(); }
  };

  const filtered = users.filter((u) => {
    if (filter === "pending") return !u.is_approved;
    if (filter === "approved") return u.is_approved;
    return true;
  });

  const pendingCount = users.filter((u) => !u.is_approved).length;

  return (
    <AppLayout>
      <PageHeader
        title="Approval User"
        description="Setujui atau tolak pendaftaran user baru, atur role pengguna."
      />

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Daftar User</TabsTrigger>
          <TabsTrigger value="audit"><History className="h-4 w-4 mr-1.5" /> Audit Log</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-4">
          <div className="flex gap-2 mb-4 flex-wrap items-center">
            <Button variant={filter === "pending" ? "default" : "outline"} size="sm" onClick={() => setFilter("pending")}>
              <ClockIcon className="h-4 w-4 mr-2" /> Menunggu ({pendingCount})
            </Button>
            <Button variant={filter === "approved" ? "default" : "outline"} size="sm" onClick={() => setFilter("approved")}>
              <ShieldCheck className="h-4 w-4 mr-2" /> Disetujui
            </Button>
            <Button variant={filter === "all" ? "default" : "outline"} size="sm" onClick={() => setFilter("all")}>
              Semua
            </Button>
            <div className="flex-1" />
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
          </div>

          <Card className="p-0 overflow-hidden shadow-card">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Nama / Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Disetujui</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin inline" /></TableCell></TableRow>
                  ) : filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Tidak ada user di kategori ini</TableCell></TableRow>
                  ) : filtered.map((u) => {
                    const isMe = u.id === currentUser?.id;
                    return (
                      <TableRow key={u.id}>
                        <TableCell>
                          <div className="font-medium">{u.nama_lengkap}{isMe && <span className="ml-2 text-xs text-muted-foreground">(Anda)</span>}</div>
                          <div className="text-xs text-muted-foreground">{u.email}</div>
                        </TableCell>
                        <TableCell>
                          {u.is_approved ? (
                            <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 border-emerald-500/30">Disetujui</Badge>
                          ) : (
                            <Badge className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/15 border-amber-500/30">Menunggu</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {isMe ? (
                            <Badge variant="outline">{u.role ?? "-"}</Badge>
                          ) : (
                            <select
                              value={u.role ?? ""}
                              onChange={(e) => changeRole(u, e.target.value as AppRole)}
                              disabled={busyId === u.id}
                              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                            >
                              <option value="guru">Guru</option>
                              <option value="badan_harian">Badan Harian</option>
                              <option value="super_admin">Super Admin</option>
                            </select>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {u.approved_at ? (
                            <>
                              <div>{new Date(u.approved_at).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</div>
                              {u.approver_name && <div className="text-[10px]">oleh {u.approver_name}</div>}
                            </>
                          ) : <span className="italic">—</span>}
                        </TableCell>
                        <TableCell className="text-right">
                          {isMe ? (
                            <span className="text-xs text-muted-foreground italic">—</span>
                          ) : !u.is_approved ? (
                            <div className="flex justify-end gap-1">
                              <Button size="sm" onClick={() => approve(u)} disabled={busyId === u.id} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                                {busyId === u.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <><Check className="h-3 w-3 mr-1" /> Setujui</>}
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => setRejectId(u.id)} disabled={busyId === u.id}>
                                <X className="h-3 w-3 mr-1" /> Tolak
                              </Button>
                            </div>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => revoke(u)} disabled={busyId === u.id}>
                              {busyId === u.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <><UserCog className="h-3 w-3 mr-1" /> Cabut</>}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          <Card className="p-0 overflow-hidden shadow-card">
            <div className="p-4 border-b flex items-center justify-between">
              <div>
                <h3 className="font-display font-semibold">Riwayat Aksi Admin</h3>
                <p className="text-xs text-muted-foreground">100 entri terakhir — approve, reject, cabut, ubah role.</p>
              </div>
              <Button variant="outline" size="sm" onClick={load} disabled={loading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} /> Refresh
              </Button>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Waktu</TableHead>
                    <TableHead>Aksi</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>Oleh</TableHead>
                    <TableHead>Detail</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {audit.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Belum ada catatan audit</TableCell></TableRow>
                  ) : audit.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        {new Date(a.created_at).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}
                      </TableCell>
                      <TableCell><AuditBadge action={a.action} /></TableCell>
                      <TableCell>
                        <div className="font-medium text-sm">{a.target_nama ?? "-"}</div>
                        <div className="text-xs text-muted-foreground">{a.target_email ?? ""}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">{a.performed_by_nama ?? "-"}</div>
                        <div className="text-xs text-muted-foreground">{a.performed_by_email ?? ""}</div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {a.details?.from && a.details?.to
                          ? <>{a.details.from} → <span className="font-medium text-foreground">{a.details.to}</span></>
                          : <span className="italic">—</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <AlertDialog open={!!rejectId} onOpenChange={(o) => !o && setRejectId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tolak pendaftaran?</AlertDialogTitle>
            <AlertDialogDescription>
              Profil dan role user akan dihapus. Akun login (email) di sistem auth tetap ada,
              namun tidak bisa mengakses sistem sampai didaftarkan ulang.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={doReject} className="bg-destructive">Tolak & Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}

function AuditBadge({ action }: { action: AuditRow["action"] }) {
  const map: Record<AuditRow["action"], { label: string; cls: string; icon: typeof Check }> = {
    approved:     { label: "Approved",  cls: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30", icon: UserPlus },
    revoked:      { label: "Dicabut",   cls: "bg-orange-500/15 text-orange-700 border-orange-500/30",   icon: UserMinus },
    rejected:     { label: "Ditolak",   cls: "bg-red-500/15 text-red-700 border-red-500/30",            icon: X },
    role_changed: { label: "Ubah Role", cls: "bg-blue-500/15 text-blue-700 border-blue-500/30",         icon: UserCog },
  };
  const m = map[action];
  const Icon = m.icon;
  return <Badge className={`${m.cls} hover:${m.cls}`}><Icon className="h-3 w-3 mr-1" />{m.label}</Badge>;
}
