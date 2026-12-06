import type { ReactNode } from "react";
import TechnicianDashboardShell from "@/components/technician-dashboard-shell";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import "@/app/teknisi-dashboard.css";

export const dynamic = "force-dynamic";

export default async function TeknisiLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireDashboardRole("TEKNISI");

  return (
    <TechnicianDashboardShell
      accountName={user.name || "Teknisi"}
      accountEmail={user.email}
    >
      {children}
    </TechnicianDashboardShell>
  );
}
