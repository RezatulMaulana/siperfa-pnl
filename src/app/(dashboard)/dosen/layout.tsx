import type { ReactNode } from "react";
import DosenDashboardShell from "@/components/dosen-dashboard-shell";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import "@/app/dosen-dashboard.css";

export const dynamic = "force-dynamic";

export default async function DosenLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireDashboardRole("DOSEN");

  return (
    <DosenDashboardShell
      accountName={user.name || "Dosen"}
      accountEmail={user.email}
    >
      {children}
    </DosenDashboardShell>
  );
}
