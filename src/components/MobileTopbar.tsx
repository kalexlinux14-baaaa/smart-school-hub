import { Link, useLocation } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useAuth, ROLE_LABELS } from "@/lib/auth-context";
import logoHarbas from "@/assets/logo-harbas.png";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Users, GraduationCap, BookOpen, Building2, CalendarDays, FileText, ClipboardList, UserCircle, LogOut } from "lucide-react";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["super_admin", "badan_harian", "guru"] },
  { to: "/jadwal", label: "Jadwal", icon: CalendarDays, roles: ["super_admin", "badan_harian", "guru"] },
  { to: "/laporan", label: "Laporan Harian", icon: ClipboardList, roles: ["super_admin", "badan_harian", "guru"] },
  { to: "/data/guru", label: "Data Guru", icon: Users, roles: ["super_admin", "badan_harian"] },
  { to: "/data/kelas", label: "Data Kelas", icon: GraduationCap, roles: ["super_admin", "badan_harian"] },
  { to: "/data/jurusan", label: "Data Jurusan", icon: Building2, roles: ["super_admin", "badan_harian"] },
  { to: "/data/mapel", label: "Mata Pelajaran", icon: BookOpen, roles: ["super_admin", "badan_harian"] },
  { to: "/data/tahun-ajaran", label: "Tahun Ajaran", icon: FileText, roles: ["super_admin", "badan_harian"] },
  { to: "/profil", label: "Profil", icon: UserCircle, roles: ["super_admin", "badan_harian", "guru"] },
] as const;

export function MobileTopbar() {
  const [open, setOpen] = useState(false);
  const { profile, role, signOut } = useAuth();
  const location = useLocation();

  return (
    <>
      <header className="lg:hidden sticky top-0 z-30 bg-sidebar text-sidebar-foreground border-b border-sidebar-border px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src={logoHarbas} alt="Logo" className="h-8 w-8 bg-white rounded p-0.5" />
          <span className="font-display font-bold text-sm">SMK Harbas</span>
        </div>
        <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:bg-sidebar-accent" onClick={() => setOpen(true)}>
          <Menu className="h-5 w-5" />
        </Button>
      </header>

      {open && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50" onClick={() => setOpen(false)}>
          <div className="absolute right-0 top-0 h-full w-72 bg-sidebar text-sidebar-foreground p-4 flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <span className="font-display font-bold">Menu</span>
              <Button variant="ghost" size="icon" className="text-sidebar-foreground" onClick={() => setOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto">
              {NAV.filter(n => role && (n.roles as readonly string[]).includes(role)).map(item => {
                const Icon = item.icon;
                const active = location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium",
                      active ? "bg-sidebar-primary text-sidebar-primary-foreground" : "hover:bg-sidebar-accent"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-sidebar-border pt-3 space-y-2">
              <div className="px-2 text-sm">
                <div className="font-medium">{profile?.nama_lengkap}</div>
                <div className="text-xs text-sidebar-foreground/60">{role ? ROLE_LABELS[role] : ""}</div>
              </div>
              <button onClick={() => signOut()} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-sidebar-accent">
                <LogOut className="h-4 w-4" /> Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
