import type { ReactNode } from "react";
import AdminDashboardShell from "@/components/admin-dashboard-shell";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import "@/app/admin-dashboard.css";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireDashboardRole("ADMIN");

  return (
    <AdminDashboardShell
      accountName={user.name || "Administrator"}
      accountEmail={user.email}
    >
      {children}
    </AdminDashboardShell>
  );
}
