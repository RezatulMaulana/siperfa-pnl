
import type { ReactNode } from "react";
import { getSessionUser } from "@/lib/session";
import AdminDashboardShell from "./admin-dashboard-shell";
import DosenDashboardShell from "./dosen-dashboard-shell";
import TechnicianDashboardShell from "./technician-dashboard-shell";
import StudentDashboardShell from "./student-dashboard-shell";
import Navbar from "./navbar";
import Sidebar from "./sidebar";

export default async function DashboardShell({
  children,
  role = "mahasiswa",
}: {
  children: ReactNode;
  role?: string;
}) {
  const session = await getSessionUser();
  const accountName = session?.name || "Pengguna";

  if (role.toUpperCase() === "ADMIN") {
    return (
      <AdminDashboardShell accountName={accountName}>
        {children}
      </AdminDashboardShell>
    );
  }

  if (role.toUpperCase() === "MAHASISWA") {
    return (
      <StudentDashboardShell accountName={accountName}>
        {children}
      </StudentDashboardShell>
    );
  }

  if (role.toUpperCase() === "DOSEN") {
    return (
      <DosenDashboardShell accountName={accountName}>
        {children}
      </DosenDashboardShell>
    );
  }

  if (role.toUpperCase() === "TEKNISI") {
    return (
      <TechnicianDashboardShell accountName={accountName}>
        {children}
      </TechnicianDashboardShell>
    );
  }

  return (
    <div className="shell">
      <Sidebar role={role} />
      <main className="main">
        <Navbar role={role} />
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
