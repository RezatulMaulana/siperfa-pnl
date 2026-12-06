import type { ReactNode } from "react";
import StudentDashboardShell from "@/components/student-dashboard-shell";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import "@/app/student-dashboard.css";

export const dynamic = "force-dynamic";

export default async function MahasiswaLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireDashboardRole("MAHASISWA");

  return (
    <StudentDashboardShell
      accountName={user.name || "Mahasiswa"}
      accountEmail={user.email}
    >
      {children}
    </StudentDashboardShell>
  );
}
