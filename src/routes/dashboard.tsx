import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppLayout, PageHeader } from "@/components/AppLayout";
import { useRequireAuth, FullScreenLoader } from "@/lib/use-require-auth";
import { Card } from "@/components/ui/card";
import { useAuth, ROLE_LABELS } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { Users, GraduationCap, ClipboardList, CalendarDays } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
});

function DashboardPage() {
  const { ready } = useRequireAuth();
  const { profile, role } = useAuth();
  const [stats, setStats] = useState({ guru: 0, kelas: 0, jadwalHariIni: 0, laporanBulanIni: 0 });
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      setStatsLoading(true);
      const today = new Date().toISOString().slice(0, 10);
      const startMonth = new Date(); startMonth.setDate(1);
      try {
        const [g, k, j, l] = await Promise.all([
          supabase.from("user_roles").select("*", { count: "exact", head: true }).eq("role", "guru"),
          supabase.from("kelas").select("*", { count: "exact", head: true }),
          supabase.from("jadwal_pembelajaran").select("*", { count: "exact", head: true }).eq("tanggal", today),
          supabase.from("laporan_harian").select("*", { count: "exact", head: true }).gte("tanggal", startMonth.toISOString().slice(0, 10)),
        ]);
        if (cancelled) return;
        setStats({
          guru: g.count ?? 0,
          kelas: k.count ?? 0,
          jadwalHariIni: j.count ?? 0,
          laporanBulanIni: l.count ?? 0,
        });
      } catch {
        // ignore
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [ready]);

  if (!ready) return <FullScreenLoader />;

  const cards = [
    { label: "Total Guru", value: stats.guru, icon: Users, color: "bg-gradient-primary" },
    { label: "Total Kelas", value: stats.kelas, icon: GraduationCap, color: "bg-gradient-accent" },
    { label: "Jadwal Hari Ini", value: stats.jadwalHariIni, icon: CalendarDays, color: "bg-success" },
    { label: "Laporan Bulan Ini", value: stats.laporanBulanIni, icon: ClipboardList, color: "bg-warning" },
  ];

  return (
    <AppLayout>
      <PageHeader
        title={`Halo, ${profile?.nama_lengkap?.split(" ")[0] ?? "Pengguna"} 👋`}
        description={`Anda masuk sebagai ${role ? ROLE_LABELS[role] : ""}. Berikut ringkasan aktivitas pembelajaran.`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map(c => {
          const Icon = c.icon;
          return (
            <Card key={c.label} className="p-5 shadow-card overflow-hidden relative">
              <div className={`absolute -right-4 -top-4 h-20 w-20 rounded-full opacity-15 ${c.color}`} />
              <Icon className="h-6 w-6 text-primary mb-3" />
              <div className="text-3xl font-display font-bold">
                {statsLoading ? <span className="inline-block h-8 w-10 bg-muted rounded animate-pulse" /> : c.value}
              </div>
              <div className="text-xs text-muted-foreground mt-1">{c.label}</div>
            </Card>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-2">Aksi Cepat</h3>
          <p className="text-sm text-muted-foreground mb-4">Akses fitur utama sistem.</p>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/jadwal">
              <Button className="w-full justify-start bg-gradient-primary text-primary-foreground"><CalendarDays className="h-4 w-4 mr-2" />Lihat Jadwal</Button>
            </Link>
            <Link to="/laporan">
              <Button variant="outline" className="w-full justify-start"><ClipboardList className="h-4 w-4 mr-2" />Laporan Harian</Button>
            </Link>
            {(role === "super_admin" || role === "badan_harian") && (
              <>
                <Link to="/data/guru">
                  <Button variant="outline" className="w-full justify-start"><Users className="h-4 w-4 mr-2" />Data Guru</Button>
                </Link>
                <Link to="/data/kelas">
                  <Button variant="outline" className="w-full justify-start"><GraduationCap className="h-4 w-4 mr-2" />Data Kelas</Button>
                </Link>
              </>
            )}
          </div>
        </Card>

        <Card className="p-6 shadow-card bg-gradient-hero text-white">
          <h3 className="font-display font-semibold text-lg mb-2">Tentang Sistem</h3>
          <p className="text-sm text-white/80 leading-relaxed">
            Sistem Monitoring Pembelajaran SMK Harapan Bangsa menggantikan laporan manual dengan
            pencatatan digital yang dapat dicetak & diekspor PDF sesuai format resmi sekolah.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {["Multi-role", "Print-ready", "PDF Export", "Tanda tangan / Wajah"].map(b => (
              <span key={b} className="bg-white/15 backdrop-blur px-3 py-1 rounded-full text-xs border border-white/20">{b}</span>
            ))}
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
