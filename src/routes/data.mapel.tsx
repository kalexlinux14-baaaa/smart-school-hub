import { createFileRoute } from "@tanstack/react-router";
import { AppLayout, PageHeader } from "@/components/AppLayout";
import { useRequireAuth, FullScreenLoader } from "@/lib/use-require-auth";
import { MasterCrud } from "@/components/MasterCrud";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/data/mapel")({ component: Page });

function Page() {
  const { ready } = useRequireAuth(["super_admin", "badan_harian"]);
  const { role } = useAuth();
  if (!ready) return <FullScreenLoader />;
  return (
    <AppLayout>
      <PageHeader title="Mata Pelajaran" description="Kelola daftar mata pelajaran." />
      <MasterCrud
        table="mata_pelajaran"
        title="Daftar Mata Pelajaran"
        canWrite={role === "super_admin" || role === "badan_harian"}
        fields={[
          { name: "kode", label: "Kode", required: true, placeholder: "INF" },
          { name: "nama", label: "Nama Mata Pelajaran", required: true, placeholder: "Informatika" },
        ]}
        columns={[
          { key: "kode", label: "Kode" },
          { key: "nama", label: "Nama Mata Pelajaran" },
        ]}
      />
    </AppLayout>
  );
}
