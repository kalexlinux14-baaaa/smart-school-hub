import type { ReactNode } from "react";
import { AppSidebar } from "./AppSidebar";
import { MobileTopbar } from "./MobileTopbar";
import { useAuth } from "@/lib/auth-context";
import { PendingApprovalScreen } from "@/lib/use-require-auth";

export function AppLayout({ children }: { children: ReactNode }) {
  const { session, profile, isApproved } = useAuth();

  // Sudah login tapi belum diapprove → block dengan pending screen
  if (session && profile && !isApproved) {
    return <PendingApprovalScreen />;
  }

  return (
    <div className="min-h-screen flex bg-background">
      <AppSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <MobileTopbar />
        <main className="flex-1 p-4 lg:p-8 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
      <div>
        <h1 className="text-2xl lg:text-3xl font-display font-bold text-foreground">{title}</h1>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      {action}
    </div>
  );
}
