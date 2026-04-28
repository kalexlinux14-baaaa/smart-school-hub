import { createFileRoute } from "@tanstack/react-router";
import { AppLayout, PageHeader } from "@/components/AppLayout";
import { useRequireAuth, FullScreenLoader } from "@/lib/use-require-auth";
import { MasterCrud } from "@/components/MasterCrud";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/data/jurusan")({ component: Page });

function Page() {
  const { ready } = useRequireAuth(["super_admin", "badan_harian"]);
  const { role } = useAuth();
  if (!ready) return <FullScreenLoader />;
  return (
    <AppLayout>
      <PageHeader title="Data Jurusan" description="Kelola jurusan / kompetensi keahlian." />
      <MasterCrud
        table="jurusan"
        title="Daftar Jurusan"
        canWrite={role === "super_admin" || role === "badan_harian"}
        fields={[
          { name: "kode", label: "Kode", required: true, placeholder: "TJKT" },
          { name: "nama", label: "Nama Jurusan", required: true, placeholder: "Teknik Jaringan Komputer dan Telekomunikasi" },
        ]}
        columns={[
          { key: "kode", label: "Kode" },
          { key: "nama", label: "Nama Jurusan" },
        ]}
      />
    </AppLayout>
  );
}
