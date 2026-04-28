import { Link, useLocation } from "@tanstack/react-router";
import { LayoutDashboard, Users, GraduationCap, BookOpen, Building2, CalendarDays, FileText, LogOut, ClipboardList, UserCircle, ShieldCheck } from "lucide-react";
import { useAuth, ROLE_LABELS } from "@/lib/auth-context";
import logoHarbas from "@/assets/logo-harbas.png";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["super_admin", "badan_harian", "guru"] },
  { to: "/jadwal", label: "Jadwal Pembelajaran", icon: CalendarDays, roles: ["super_admin", "badan_harian", "guru"] },
  { to: "/laporan", label: "Laporan Harian", icon: ClipboardList, roles: ["super_admin", "badan_harian", "guru"] },
  { to: "/data/guru", label: "Data Guru", icon: Users, roles: ["super_admin", "badan_harian"] },
  { to: "/data/kelas", label: "Data Kelas", icon: GraduationCap, roles: ["super_admin", "badan_harian"] },
  { to: "/data/jurusan", label: "Data Jurusan", icon: Building2, roles: ["super_admin", "badan_harian"] },
  { to: "/data/mapel", label: "Mata Pelajaran", icon: BookOpen, roles: ["super_admin", "badan_harian"] },
  { to: "/data/tahun-ajaran", label: "Tahun Ajaran", icon: FileText, roles: ["super_admin", "badan_harian"] },
  { to: "/admin/users", label: "Approval User", icon: ShieldCheck, roles: ["super_admin"] },
  { to: "/profil", label: "Profil Saya", icon: UserCircle, roles: ["super_admin", "badan_harian", "guru"] },
] as const;

export function AppSidebar() {
  const { profile, role, signOut } = useAuth();
  const location = useLocation();

  return (
    <aside className="hidden lg:flex w-72 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="p-6 border-b border-sidebar-border flex items-center gap-3">
        <div className="bg-white rounded-xl p-1.5 shadow-elegant">
          <img src={logoHarbas} alt="Logo SMK Harapan Bangsa" className="h-10 w-10 object-contain" />
        </div>
        <div>
          <div className="font-display font-bold text-base leading-tight">SMK Harapan Bangsa</div>
          <div className="text-xs text-sidebar-foreground/60">Monitoring Pembelajaran</div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {NAV.filter(n => role && (n.roles as readonly string[]).includes(role)).map(item => {
          const Icon = item.icon;
          const active = location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-card"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border space-y-3">
        <div className="flex items-center gap-3 px-2">
          <div className="h-9 w-9 rounded-full bg-sidebar-primary flex items-center justify-center text-sidebar-primary-foreground font-semibold text-sm">
            {profile?.nama_lengkap?.charAt(0) ?? "?"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium truncate">{profile?.nama_lengkap}</div>
            <div className="text-xs text-sidebar-foreground/60">{role ? ROLE_LABELS[role] : ""}</div>
          </div>
        </div>
        <button
          onClick={() => signOut()}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
        >
          <LogOut className="h-4 w-4" /> Keluar
        </button>
      </div>
    </aside>
  );
}
