import Link from "next/link";
import TechnicianMonitor from "./technician-monitor";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getAdminTechnicianMonitoring } from "@/lib/dashboard-queries";

export const dynamic = "force-dynamic";

export default async function MonitoringTeknisiPage() {
  await requireDashboardRole("ADMIN");

  const payload = await getAdminTechnicianMonitoring();

  return (
    <>
      <header className="admin-page-head">
        <div className="admin-page-head__copy">
          <nav className="admin-breadcrumb" aria-label="Breadcrumb">
            <Link href="/admin">Ringkasan</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Monitoring teknisi</span>
          </nav>
          <p className="admin-eyebrow">Pengawasan pekerjaan</p>
          <h1>Monitoring Teknisi</h1>
          <p className="admin-page-head__desc">
            Pantau pembagian tugas, progres perbaikan, dan laporan pekerjaan
            seluruh teknisi.
          </p>
        </div>
      </header>

      <TechnicianMonitor
        initialTechnicians={payload.technicians}
        initialTasks={payload.tasks}
      />
    </>
  );
}
