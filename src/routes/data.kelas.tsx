import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppLayout, PageHeader } from "@/components/AppLayout";
import { useRequireAuth, FullScreenLoader } from "@/lib/use-require-auth";
import { MasterCrud } from "@/components/MasterCrud";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/data/kelas")({ component: Page });

function Page() {
  const { ready } = useRequireAuth(["super_admin", "badan_harian"]);
  const { role } = useAuth();
  const [jurusanOpts, setJurusanOpts] = useState<{ value: string; label: string }[]>([]);
  const [tahunOpts, setTahunOpts] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    if (!ready) return;
    Promise.all([
      supabase.from("jurusan").select("id, nama").order("nama"),
      supabase.from("tahun_ajaran").select("id, nama").order("nama", { ascending: false }),
    ]).then(([j, t]) => {
      setJurusanOpts((j.data ?? []).map(x => ({ value: x.id, label: x.nama })));
      setTahunOpts((t.data ?? []).map(x => ({ value: x.id, label: x.nama })));
    });
  }, [ready]);

  if (!ready) return <FullScreenLoader />;
  return (
    <AppLayout>
      <PageHeader title="Data Kelas" description="Kelola daftar kelas." />
      <MasterCrud
        table="kelas"
        title="Daftar Kelas"
        canWrite={role === "super_admin" || role === "badan_harian"}
        fields={[
          { name: "nama", label: "Nama Kelas", required: true, placeholder: "X TJKT 1" },
          { name: "tingkat", label: "Tingkat", type: "select", required: true, options: [
            { value: "X", label: "X (Sepuluh)" },
            { value: "XI", label: "XI (Sebelas)" },
            { value: "XII", label: "XII (Dua Belas)" },
          ]},
          { name: "jurusan_id", label: "Jurusan", type: "select", options: jurusanOpts },
          { name: "tahun_ajaran_id", label: "Tahun Ajaran", type: "select", options: tahunOpts },
          { name: "jumlah_siswa", label: "Jumlah Siswa", type: "number", placeholder: "30" },
        ]}
        columns={[
          { key: "nama", label: "Nama Kelas" },
          { key: "tingkat", label: "Tingkat" },
          { key: "jumlah_siswa", label: "Jumlah Siswa" },
        ]}
      />
    </AppLayout>
  );
}
