import { createFileRoute } from "@tanstack/react-router";
import { AppLayout, PageHeader } from "@/components/AppLayout";
import { useRequireAuth, FullScreenLoader } from "@/lib/use-require-auth";
import { MasterCrud } from "@/components/MasterCrud";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/data/tahun-ajaran")({ component: Page });

function Page() {
  const { ready } = useRequireAuth(["super_admin", "badan_harian"]);
  const { role } = useAuth();
  if (!ready) return <FullScreenLoader />;
  return (
    <AppLayout>
      <PageHeader title="Tahun Ajaran" description="Kelola tahun ajaran sekolah." />
      <MasterCrud
        table="tahun_ajaran"
        title="Daftar Tahun Ajaran"
        canWrite={role === "super_admin" || role === "badan_harian"}
        fields={[
          { name: "nama", label: "Nama Tahun Ajaran", required: true, placeholder: "2025/2026" },
          { name: "is_aktif", label: "Status", type: "checkbox", placeholder: "Tahun ajaran aktif" },
        ]}
        columns={[
          { key: "nama", label: "Nama" },
          { key: "is_aktif", label: "Aktif", render: r => r.is_aktif ? <span className="px-2 py-0.5 rounded-full bg-success/15 text-success text-xs font-medium">Aktif</span> : <span className="text-muted-foreground text-xs">Tidak aktif</span> },
        ]}
      />
    </AppLayout>
  );
}
