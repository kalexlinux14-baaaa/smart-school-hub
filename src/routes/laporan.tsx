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
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Loader2, Printer, Pencil, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import logoHarbas from "@/assets/logo-harbas.png";

export const Route = createFileRoute("/laporan")({ component: Page });

interface Row {
  id: string; tanggal: string; kelas_id: string; jurusan_id: string | null; guru_id: string | null; mata_pelajaran_id: string | null;
  jam: string | null; hal_buku: string | null; materi: string; tujuan_pembelajaran: string | null;
  hadir: number; alfa: number; izin: number; sakit: number;
  siswa_tidak_hadir: { nama: string; keterangan: string }[]; keterangan: string | null;
}
interface Opt { id: string; nama: string; }

function Page() {
  const { ready } = useRequireAuth();
  const { role } = useAuth();
  const canWrite = role === "super_admin" || role === "badan_harian" || role === "guru";

  const [rows, setRows] = useState<Row[]>([]);
  const [kelas, setKelas] = useState<Opt[]>([]);
  const [jurusan, setJurusan] = useState<Opt[]>([]);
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
  const [tidakHadirText, setTidakHadirText] = useState("");

  const load = async () => {
    setLoading(true);
    let q = supabase.from("laporan_harian").select("*").order("tanggal", { ascending: false });
    if (fTanggal) q = q.eq("tanggal", fTanggal);
    if (fKelas) q = q.eq("kelas_id", fKelas);
    if (fGuru) q = q.eq("guru_id", fGuru);
    if (fMapel) q = q.eq("mata_pelajaran_id", fMapel);
    const { data, error } = await q;
    if (error) toast.error(error.message);
    setRows((data ?? []) as unknown as Row[]);
    setLoading(false);
  };

  useEffect(() => {
    if (!ready) return;
    Promise.all([
      supabase.from("kelas").select("id, nama").order("nama"),
      supabase.from("jurusan").select("id, nama").order("nama"),
      supabase.from("profiles").select("id, nama_lengkap").order("nama_lengkap"),
      supabase.from("mata_pelajaran").select("id, nama").order("nama"),
    ]).then(([k, j, g, m]) => {
      setKelas((k.data ?? []) as Opt[]);
      setJurusan((j.data ?? []) as Opt[]);
      setGuru(((g.data ?? []) as { id: string; nama_lengkap: string }[]).map(p => ({ id: p.id, nama: p.nama_lengkap })));
      setMapel((m.data ?? []) as Opt[]);
    });
  }, [ready]);

  useEffect(() => { if (ready) load(); }, [ready, fTanggal, fKelas, fGuru, fMapel]);

  const namaMap = useMemo(() => ({
    kelas: new Map(kelas.map(k => [k.id, k.nama])),
    jurusan: new Map(jurusan.map(j => [j.id, j.nama])),
    guru: new Map(guru.map(g => [g.id, g.nama])),
    mapel: new Map(mapel.map(m => [m.id, m.nama])),
  }), [kelas, jurusan, guru, mapel]);

  const openCreate = () => { setEditing(null); setForm({ tanggal: today, hadir: 0, alfa: 0, izin: 0, sakit: 0, siswa_tidak_hadir: [] }); setTidakHadirText(""); setOpen(true); };
  const openEdit = (r: Row) => {
    setEditing(r); setForm(r);
    setTidakHadirText((r.siswa_tidak_hadir ?? []).map(s => `${s.nama}|${s.keterangan ?? ""}`).join("\n"));
    setOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const tidakHadir = tidakHadirText.split("\n").filter(l => l.trim()).map(l => {
      const [nama, keterangan = ""] = l.split("|");
      return { nama: nama.trim(), keterangan: keterangan.trim() };
    });
    const payload = { ...form, siswa_tidak_hadir: tidakHadir };
    Object.keys(payload).forEach(k => { if ((payload as Record<string, unknown>)[k] === "") (payload as Record<string, unknown>)[k] = null; });
    const res = editing
      ? await supabase.from("laporan_harian").update(payload).eq("id", editing.id)
      : await supabase.from("laporan_harian").insert(payload as never);
    setBusy(false);
    if (res.error) toast.error(res.error.message);
    else { toast.success("Tersimpan"); setOpen(false); load(); }
  };

  const del = async (id: string) => {
    if (!confirm("Hapus laporan ini?")) return;
    const { error } = await supabase.from("laporan_harian").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Dihapus"); load(); }
  };

  if (!ready) return <FullScreenLoader />;

  const tanggalFmt = fTanggal ? new Date(fTanggal).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "-";

  return (
    <AppLayout>
      <PageHeader
        title="Laporan Harian Pembelajaran"
        description="Catatan harian materi & kehadiran siswa per kelas."
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4 mr-2" />Cetak / PDF</Button>
            {canWrite && <Button onClick={openCreate} className="bg-gradient-primary text-primary-foreground"><Plus className="h-4 w-4 mr-2" />Tambah Laporan</Button>}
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
              <div className="font-display font-bold text-lg">LAPORAN HARIAN PEMBELAJARAN</div>
              <div className="text-sm">SMK HARAPAN BANGSA</div>
              <div className="text-sm">Tanggal: {tanggalFmt}</div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Tanggal</TableHead><TableHead>Kelas</TableHead><TableHead>Mapel</TableHead>
                <TableHead>Guru</TableHead><TableHead className="min-w-[200px]">Materi</TableHead>
                <TableHead>Hadir</TableHead><TableHead>A/I/S</TableHead>
                {canWrite && <TableHead className="no-print text-right">Aksi</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={canWrite ? 8 : 7} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin inline" /></TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={canWrite ? 8 : 7} className="text-center py-12 text-muted-foreground">
                  <FileText className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  Belum ada laporan pada filter ini
                </TableCell></TableRow>
              ) : rows.map(r => (
                <TableRow key={r.id}>
                  <TableCell>{r.tanggal}</TableCell>
                  <TableCell className="font-medium">{namaMap.kelas.get(r.kelas_id) ?? "-"}</TableCell>
                  <TableCell>{r.mata_pelajaran_id ? namaMap.mapel.get(r.mata_pelajaran_id) : "-"}</TableCell>
                  <TableCell>{r.guru_id ? namaMap.guru.get(r.guru_id) : "-"}</TableCell>
                  <TableCell className="max-w-xs truncate">{r.materi}</TableCell>
                  <TableCell><span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-xs font-medium">{r.hadir}</span></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{r.alfa}/{r.izin}/{r.sakit}</TableCell>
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
          <div><div className="mb-16">Ketua Kelas</div><div className="border-t pt-1 mx-8">(______________)</div></div>
          <div><div className="mb-16">Mengetahui,<br/>Wakil Kepala Sekolah</div><div className="border-t pt-1 mx-8">Hasan Basri, S.Ag, M.M</div></div>
          <div><div className="mb-16">Kepala Sekolah</div><div className="border-t pt-1 mx-8">Drs. Suwanto, SE, M.M</div></div>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit" : "Tambah"} Laporan Harian</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label>Tanggal *</Label><Input type="date" required value={form.tanggal ?? ""} onChange={e => setForm({ ...form, tanggal: e.target.value })} /></div>
            <div className="space-y-2"><Label>Jam</Label><Input placeholder="1 sd 4" value={form.jam ?? ""} onChange={e => setForm({ ...form, jam: e.target.value })} /></div>
            <div className="space-y-2"><Label>Kelas *</Label>
              <select required className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.kelas_id ?? ""} onChange={e => setForm({ ...form, kelas_id: e.target.value })}>
                <option value="">— Pilih —</option>{kelas.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
              </select>
            </div>
            <div className="space-y-2"><Label>Jurusan</Label>
              <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.jurusan_id ?? ""} onChange={e => setForm({ ...form, jurusan_id: e.target.value })}>
                <option value="">— Pilih —</option>{jurusan.map(j => <option key={j.id} value={j.id}>{j.nama}</option>)}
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
            <div className="space-y-2"><Label>Hal Buku</Label><Input value={form.hal_buku ?? ""} onChange={e => setForm({ ...form, hal_buku: e.target.value })} /></div>
            <div className="space-y-2"><Label>Keterangan</Label><Input value={form.keterangan ?? ""} onChange={e => setForm({ ...form, keterangan: e.target.value })} /></div>
            <div className="space-y-2 col-span-2"><Label>Materi *</Label><Textarea required rows={2} value={form.materi ?? ""} onChange={e => setForm({ ...form, materi: e.target.value })} /></div>
            <div className="space-y-2 col-span-2"><Label>Tujuan Pembelajaran</Label><Textarea rows={2} value={form.tujuan_pembelajaran ?? ""} onChange={e => setForm({ ...form, tujuan_pembelajaran: e.target.value })} /></div>
            <div className="grid grid-cols-4 gap-2 col-span-2">
              <div><Label className="text-xs">Hadir</Label><Input type="number" value={form.hadir ?? 0} onChange={e => setForm({ ...form, hadir: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Alfa</Label><Input type="number" value={form.alfa ?? 0} onChange={e => setForm({ ...form, alfa: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Izin</Label><Input type="number" value={form.izin ?? 0} onChange={e => setForm({ ...form, izin: Number(e.target.value) })} /></div>
              <div><Label className="text-xs">Sakit</Label><Input type="number" value={form.sakit ?? 0} onChange={e => setForm({ ...form, sakit: Number(e.target.value) })} /></div>
            </div>
            <div className="space-y-2 col-span-2">
              <Label>Siswa Tidak Hadir <span className="text-xs text-muted-foreground">(satu per baris, format: <code>Nama|Keterangan</code>)</span></Label>
              <Textarea rows={3} placeholder={"Andi Saputra|Sakit\nBudi Pratama|Izin"} value={tidakHadirText} onChange={e => setTidakHadirText(e.target.value)} />
            </div>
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
