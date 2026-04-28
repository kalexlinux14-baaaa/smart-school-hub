import { useEffect } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { useAuth, type AppRole } from "@/lib/auth-context";
import { Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function useRequireAuth(allowedRoles?: AppRole[]) {
  const { session, role, loading, profile, isApproved } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!session) {
      navigate({ to: "/login", replace: true });
    } else if (profile && !isApproved) {
      // tidak redirect — komponen menampilkan pending screen via PendingApprovalScreen
    } else if (allowedRoles && role && !allowedRoles.includes(role)) {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [session, role, loading, allowedRoles, navigate, profile, isApproved]);

  const ready =
    !loading &&
    !!session &&
    !!profile &&
    isApproved &&
    (!allowedRoles || (role && allowedRoles.includes(role)));

  return { session, role, loading, ready, isApproved, profile };
}

export function FullScreenLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-hero">
      <Loader2 className="h-10 w-10 animate-spin text-white" />
    </div>
  );
}

export function PendingApprovalScreen() {
  const { profile, signOut } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-hero p-4">
      <Card className="max-w-md w-full p-8 text-center shadow-elegant">
        <div className="mx-auto h-16 w-16 rounded-full bg-amber-100 flex items-center justify-center mb-4">
          <ShieldAlert className="h-8 w-8 text-amber-600" />
        </div>
        <h1 className="font-display font-bold text-2xl mb-2">Menunggu Persetujuan</h1>
        <p className="text-muted-foreground mb-6">
          Akun <strong>{profile?.email}</strong> berhasil dibuat. Mohon menunggu Super Admin
          menyetujui pendaftaran Anda sebelum bisa mengakses sistem.
        </p>
        <div className="flex flex-col gap-2">
          <Button onClick={() => window.location.reload()} className="bg-gradient-primary text-primary-foreground">
            Cek Ulang Status
          </Button>
          <Button variant="outline" onClick={signOut} asChild>
            <Link to="/login">Keluar</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
