import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Pencil, Trash2, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "number" | "select" | "checkbox";
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
};

interface Props {
  table: string;
  title: string;
  description?: string;
  fields: FieldDef[];
  columns: { key: string; label: string; render?: (row: Record<string, unknown>) => React.ReactNode }[];
  /** Allow user to perform write operations */
  canWrite: boolean;
}

export function MasterCrud({ table, title, description, fields, columns, canWrite }: Props) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [busy, setBusy] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from(table as never).select("*").order("created_at", { ascending: false });
    if (error) toast.error("Gagal memuat data", { description: error.message });
    setRows((data ?? []) as Record<string, unknown>[]);
    setSelected(new Set());
    setLoading(false);
  };

  useEffect(() => { load(); }, [table]);

  const refresh = async () => {
    await load();
    toast.success("Data dimuat ulang");
  };

  const openCreate = () => {
    setEditing(null);
    const empty: Record<string, unknown> = {};
    fields.forEach(f => { empty[f.name] = f.type === "checkbox" ? false : ""; });
    setForm(empty);
    setOpen(true);
  };

  const openEdit = (row: Record<string, unknown>) => {
    setEditing(row);
    const f: Record<string, unknown> = {};
    fields.forEach(fd => { f[fd.name] = row[fd.name] ?? (fd.type === "checkbox" ? false : ""); });
    setForm(f);
    setOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const payload: Record<string, unknown> = {};
    fields.forEach(f => {
      let v = form[f.name];
      if (f.type === "number" && v !== "" && v != null) v = Number(v);
      if (v === "") v = null;
      payload[f.name] = v;
    });

    const res = editing
      ? await supabase.from(table as never).update(payload as never).eq("id", editing.id as string)
      : await supabase.from(table as never).insert(payload as never);

    setBusy(false);
    if (res.error) {
      toast.error("Gagal menyimpan", { description: res.error.message });
    } else {
      toast.success(editing ? "Data diperbarui" : "Data ditambahkan");
      setOpen(false);
      load();
    }
  };

  const doDelete = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from(table as never).delete().eq("id", deleteId);
    if (error) toast.error("Gagal menghapus", { description: error.message });
    else { toast.success("Data dihapus"); load(); }
    setDeleteId(null);
  };

  const toggleAll = (checked: boolean) => {
    if (checked) setSelected(new Set(rows.map(r => r.id as string)));
    else setSelected(new Set());
  };

  const toggleOne = (id: string, checked: boolean) => {
    const next = new Set(selected);
    if (checked) next.add(id); else next.delete(id);
    setSelected(next);
  };

  const doBulkDelete = async () => {
    setBulkBusy(true);
    const ids = Array.from(selected);
    const { error } = await supabase.from(table as never).delete().in("id", ids);
    setBulkBusy(false);
    setBulkOpen(false);
    if (error) toast.error("Gagal hapus massal", { description: error.message });
    else { toast.success(`${ids.length} data dihapus`); load(); }
  };

  const allSelected = rows.length > 0 && selected.size === rows.length;
  const someSelected = selected.size > 0 && selected.size < rows.length;

  return (
    <Card className="p-6 shadow-card">
      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div>
          <h2 className="font-display font-semibold text-xl">{title}</h2>
          {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={refresh} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          {canWrite && selected.size > 0 && (
            <Button variant="destructive" onClick={() => setBulkOpen(true)}>
              <Trash2 className="h-4 w-4 mr-2" /> Hapus ({selected.size})
            </Button>
          )}
          {canWrite && (
            <Button onClick={openCreate} className="bg-gradient-primary text-primary-foreground">
              <Plus className="h-4 w-4 mr-2" /> Tambah
            </Button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              {canWrite && (
                <TableHead className="w-[40px]">
                  <Checkbox
                    checked={allSelected || (someSelected && "indeterminate")}
                    onCheckedChange={(c) => toggleAll(!!c)}
                    aria-label="Pilih semua"
                  />
                </TableHead>
              )}
              {columns.map(c => <TableHead key={c.key}>{c.label}</TableHead>)}
              {canWrite && <TableHead className="text-right w-[100px]">Aksi</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={columns.length + (canWrite ? 2 : 0)} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin inline" /></TableCell></TableRow>
            ) : rows.length === 0 ? (
              <TableRow><TableCell colSpan={columns.length + (canWrite ? 2 : 0)} className="text-center py-8 text-muted-foreground">Belum ada data</TableCell></TableRow>
            ) : rows.map(row => {
              const id = row.id as string;
              return (
                <TableRow key={id} data-state={selected.has(id) ? "selected" : undefined}>
                  {canWrite && (
                    <TableCell>
                      <Checkbox
                        checked={selected.has(id)}
                        onCheckedChange={(c) => toggleOne(id, !!c)}
                        aria-label="Pilih baris"
                      />
                    </TableCell>
                  )}
                  {columns.map(c => (
                    <TableCell key={c.key}>{c.render ? c.render(row) : String(row[c.key] ?? "-")}</TableCell>
                  ))}
                  {canWrite && (
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(row)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteId(id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit" : "Tambah"} {title}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            {fields.map(f => (
              <div key={f.name} className="space-y-2">
                <Label htmlFor={f.name}>{f.label}{f.required && <span className="text-destructive"> *</span>}</Label>
                {f.type === "select" ? (
                  <select
                    id={f.name}
                    required={f.required}
                    value={(form[f.name] as string) ?? ""}
                    onChange={e => setForm({ ...form, [f.name]: e.target.value })}
                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">— Pilih —</option>
                    {f.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : f.type === "checkbox" ? (
                  <div className="flex items-center gap-2">
                    <input
                      id={f.name}
                      type="checkbox"
                      checked={!!form[f.name]}
                      onChange={e => setForm({ ...form, [f.name]: e.target.checked })}
                      className="h-4 w-4 rounded border-input"
                    />
                    <span className="text-sm text-muted-foreground">{f.placeholder}</span>
                  </div>
                ) : (
                  <Input
                    id={f.name}
                    type={f.type ?? "text"}
                    required={f.required}
                    placeholder={f.placeholder}
                    value={(form[f.name] as string | number) ?? ""}
                    onChange={e => setForm({ ...form, [f.name]: e.target.value })}
                  />
                )}
              </div>
            ))}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
              <Button type="submit" disabled={busy} className="bg-gradient-primary text-primary-foreground">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={o => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus data?</AlertDialogTitle>
            <AlertDialogDescription>Tindakan ini tidak bisa dibatalkan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={doDelete} className="bg-destructive">Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus {selected.size} data?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda akan menghapus {selected.size} baris secara permanen. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkBusy}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={doBulkDelete} disabled={bulkBusy} className="bg-destructive">
              {bulkBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Hapus Semua"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
