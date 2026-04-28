import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth, type AppRole } from "@/lib/auth-context";
import { Loader2 } from "lucide-react";

export function useRequireAuth(allowedRoles?: AppRole[]) {
  const { session, role, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!session) {
      navigate({ to: "/login", replace: true });
    } else if (allowedRoles && role && !allowedRoles.includes(role)) {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [session, role, loading, allowedRoles, navigate]);

  return { session, role, loading, ready: !loading && !!session && (!allowedRoles || (role && allowedRoles.includes(role))) };
}

export function FullScreenLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-hero">
      <Loader2 className="h-10 w-10 animate-spin text-white" />
    </div>
  );
}
