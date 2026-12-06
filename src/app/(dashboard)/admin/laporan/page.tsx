import Link from "next/link";
import ReportManager from "./report-manager";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getAdminReportComplaints } from "@/lib/dashboard-queries";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireDashboardRole("ADMIN");

  const reportData = await getAdminReportComplaints();

  return (
    <>
      <header className="admin-page-head">
        <div className="admin-page-head__copy">
          <nav className="admin-breadcrumb" aria-label="Breadcrumb">
            <Link href="/admin">Ringkasan</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Laporan</span>
          </nav>
          <p className="admin-eyebrow">Rekapitulasi</p>
          <h1>Laporan Pengaduan</h1>
          <p className="admin-page-head__desc">
            Ringkasan statistik, filter periode, dan rekapitulasi penanganan
            kerusakan fasilitas JTI PNL.
          </p>
        </div>
      </header>

      <ReportManager complaints={reportData} />
    </>
  );
}
