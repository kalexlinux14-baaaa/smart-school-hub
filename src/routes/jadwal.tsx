import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppLayout, PageHeader } from "@/components/AppLayout";
import { useRequireAuth, FullScreenLoader } from "@/lib/use-require-auth";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Loader2, Printer, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import logoHarbas from "@/assets/logo-harbas.png";

export const Route = createFileRoute("/jadwal")({ component: Page });

interface Row { id: string; tanggal: string; kelas_id: string; guru_id: string | null; mata_pelajaran_id: string | null; jam: string; waktu: string; masuk_kelas: string | null; keluar_kelas: string | null; kehadiran: string | null; keterangan: string | null; }
interface Opt { id: string; nama: string; }

function Page() {
  const { ready } = useRequireAuth();
  const { role } = useAuth();
  const canWrite = role === "super_admin" || role === "badan_harian";

  const [rows, setRows] = useState<Row[]>([]);
  const [kelas, setKelas] = useState<Opt[]>([]);
  const [guru, setGuru] = useState<Opt[]>([]);
  const [mapel, setMapel] = useState<Opt[]>([]);
  const [loading, setLoading] = useState(true);

  const today = new Date().toISOString().slice(0, 10);
  const [fTanggal, setFTanggal] = useState(today);
  const [fKelas, setFKelas] = useState("");
  const [fGuru, setFGuru] = useState("");
  const [fMapel, setFMapel] = useState("");

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Partial<Row>>({});
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    let q = supabase.from("jadwal_pembelajaran").select("*").order("waktu");
    if (fTanggal) q = q.eq("tanggal", fTanggal);
    if (fKelas) q = q.eq("kelas_id", fKelas);
    if (fGuru) q = q.eq("guru_id", fGuru);
    if (fMapel) q = q.eq("mata_pelajaran_id", fMapel);
    const { data, error } = await q;
    if (error) toast.error(error.message);
    setRows((data ?? []) as Row[]);
    setLoading(false);
  };

  useEffect(() => {
    if (!ready) return;
    Promise.all([
      supabase.from("kelas").select("id, nama").order("nama"),
      supabase.from("profiles").select("id, nama_lengkap").order("nama_lengkap"),
      supabase.from("mata_pelajaran").select("id, nama").order("nama"),
    ]).then(([k, g, m]) => {
      setKelas((k.data ?? []) as Opt[]);
      setGuru(((g.data ?? []) as { id: string; nama_lengkap: string }[]).map(p => ({ id: p.id, nama: p.nama_lengkap })));
      setMapel((m.data ?? []) as Opt[]);
    });
  }, [ready]);

  useEffect(() => { if (ready) load(); }, [ready, fTanggal, fKelas, fGuru, fMapel]);

  const namaMap = useMemo(() => ({
    kelas: new Map(kelas.map(k => [k.id, k.nama])),
    guru: new Map(guru.map(g => [g.id, g.nama])),
    mapel: new Map(mapel.map(m => [m.id, m.nama])),
  }), [kelas, guru, mapel]);

  const openCreate = () => { setEditing(null); setForm({ tanggal: fTanggal || today }); setOpen(true); };
  const openEdit = (r: Row) => { setEditing(r); setForm(r); setOpen(true); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const payload = { ...form };
    Object.keys(payload).forEach(k => { if ((payload as Record<string, unknown>)[k] === "") (payload as Record<string, unknown>)[k] = null; });
    const res = editing
      ? await supabase.from("jadwal_pembelajaran").update(payload).eq("id", editing.id)
      : await supabase.from("jadwal_pembelajaran").insert(payload as never);
    setBusy(false);
    if (res.error) toast.error(res.error.message);
    else { toast.success("Tersimpan"); setOpen(false); load(); }
  };

  const del = async (id: string) => {
    if (!confirm("Hapus jadwal ini?")) return;
    const { error } = await supabase.from("jadwal_pembelajaran").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Dihapus"); load(); }
  };

  if (!ready) return <FullScreenLoader />;

  const tanggalFmt = fTanggal ? new Date(fTanggal).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "-";

  return (
    <AppLayout>
      <PageHeader
        title="Jadwal Pembelajaran"
        description="Jadwal materi pembelajaran SMK Harapan Bangsa."
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4 mr-2" />Cetak</Button>
            {canWrite && <Button onClick={openCreate} className="bg-gradient-primary text-primary-foreground"><Plus className="h-4 w-4 mr-2" />Tambah Jadwal</Button>}
          </div>
        }
      />

      <Card className="p-4 mb-4 shadow-card no-print">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div><Label className="text-xs">Tanggal</Label><Input type="date" value={fTanggal} onChange={e => setFTanggal(e.target.value)} /></div>
          <div><Label className="text-xs">Kelas</Label>
            <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={fKelas} onChange={e => setFKelas(e.target.value)}>
              <option value="">Semua kelas</option>{kelas.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
            </select>
          </div>
          <div><Label className="text-xs">Guru</Label>
            <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={fGuru} onChange={e => setFGuru(e.target.value)}>
              <option value="">Semua guru</option>{guru.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
            </select>
          </div>
          <div><Label className="text-xs">Mata Pelajaran</Label>
            <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={fMapel} onChange={e => setFMapel(e.target.value)}>
              <option value="">Semua mapel</option>{mapel.map(m => <option key={m.id} value={m.id}>{m.nama}</option>)}
            </select>
          </div>
        </div>
      </Card>

      <Card className="p-6 shadow-card print-area">
        <div className="text-center mb-6 hidden print:block">
          <div className="flex items-center justify-center gap-3 mb-2">
            <img src={logoHarbas} alt="Logo" className="h-14 w-14" />
            <div>
              <div className="font-display font-bold text-lg">JADWAL MATERI PEMBELAJARAN</div>
              <div className="text-sm">SMK HARAPAN BANGSA</div>
              <div className="text-sm">{tanggalFmt}</div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="bg-success/15">
                <TableHead>Kelas</TableHead><TableHead>Jam</TableHead><TableHead>Waktu</TableHead>
                <TableHead>Nama Guru</TableHead><TableHead>Mata Pelajaran</TableHead>
                <TableHead>Masuk</TableHead><TableHead>Keluar</TableHead>
                <TableHead>Kehadiran</TableHead><TableHead>Keterangan</TableHead>
                {canWrite && <TableHead className="no-print text-right">Aksi</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={canWrite ? 10 : 9} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin inline" /></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={canWrite ? 10 : 9} className="text-center py-8 text-muted-foreground">Belum ada jadwal pada filter ini</TableCell></TableRow>
              ) : rows.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{namaMap.kelas.get(r.kelas_id) ?? "-"}</TableCell>
                  <TableCell>{r.jam}</TableCell>
                  <TableCell>{r.waktu}</TableCell>
                  <TableCell>{r.guru_id ? namaMap.guru.get(r.guru_id) : "-"}</TableCell>
                  <TableCell>{r.mata_pelajaran_id ? namaMap.mapel.get(r.mata_pelajaran_id) : "-"}</TableCell>
                  <TableCell>{r.masuk_kelas ?? ""}</TableCell>
                  <TableCell>{r.keluar_kelas ?? ""}</TableCell>
                  <TableCell>{r.kehadiran ?? ""}</TableCell>
                  <TableCell>{r.keterangan ?? ""}</TableCell>
                  {canWrite && (
                    <TableCell className="text-right no-print">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => del(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="hidden print:grid grid-cols-3 gap-8 mt-12 text-center text-sm">
          <div><div className="mb-16">Mengetahui,</div><div className="border-t pt-1 mx-8">Petugas Piket Harian</div></div>
          <div><div className="mb-16">Petugas 1:</div><div className="border-t pt-1 mx-8">(______________)</div></div>
          <div><div className="mb-16">Petugas 2:</div><div className="border-t pt-1 mx-8">(______________)</div></div>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit" : "Tambah"} Jadwal</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Tanggal *</Label><Input type="date" required value={form.tanggal ?? ""} onChange={e => setForm({ ...form, tanggal: e.target.value })} /></div>
            <div className="space-y-2"><Label>Kelas *</Label>
              <select required className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.kelas_id ?? ""} onChange={e => setForm({ ...form, kelas_id: e.target.value })}>
                <option value="">— Pilih —</option>{kelas.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
              </select>
            </div>
            <div className="space-y-2"><Label>Guru</Label>
              <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.guru_id ?? ""} onChange={e => setForm({ ...form, guru_id: e.target.value })}>
                <option value="">— Pilih —</option>{guru.map(g => <option key={g.id} value={g.id}>{g.nama}</option>)}
              </select>
            </div>
            <div className="space-y-2"><Label>Mata Pelajaran</Label>
              <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.mata_pelajaran_id ?? ""} onChange={e => setForm({ ...form, mata_pelajaran_id: e.target.value })}>
                <option value="">— Pilih —</option>{mapel.map(m => <option key={m.id} value={m.id}>{m.nama}</option>)}
              </select>
            </div>
            <div className="space-y-2"><Label>Jam *</Label><Input required placeholder="1 sd 4" value={form.jam ?? ""} onChange={e => setForm({ ...form, jam: e.target.value })} /></div>
            <div className="space-y-2"><Label>Waktu *</Label><Input required placeholder="07:00 - 09:40" value={form.waktu ?? ""} onChange={e => setForm({ ...form, waktu: e.target.value })} /></div>
            <div className="space-y-2"><Label>Masuk Kelas</Label><Input type="time" value={form.masuk_kelas ?? ""} onChange={e => setForm({ ...form, masuk_kelas: e.target.value })} /></div>
            <div className="space-y-2"><Label>Keluar Kelas</Label><Input type="time" value={form.keluar_kelas ?? ""} onChange={e => setForm({ ...form, keluar_kelas: e.target.value })} /></div>
            <div className="space-y-2"><Label>Kehadiran</Label>
              <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.kehadiran ?? ""} onChange={e => setForm({ ...form, kehadiran: e.target.value })}>
                <option value="">—</option><option value="hadir">Hadir</option><option value="izin">Izin</option><option value="sakit">Sakit</option><option value="alfa">Alfa</option>
              </select>
            </div>
            <div className="space-y-2 col-span-2"><Label>Keterangan</Label><Input placeholder="Praktek di lab" value={form.keterangan ?? ""} onChange={e => setForm({ ...form, keterangan: e.target.value })} /></div>
            <DialogFooter className="col-span-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
              <Button type="submit" disabled={busy} className="bg-gradient-primary text-primary-foreground">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
