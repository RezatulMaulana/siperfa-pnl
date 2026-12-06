import Link from "next/link";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getDosenMonitoringComplaints } from "@/lib/dashboard-queries";
import MonitoringManager from "../monitoring-manager";

export const dynamic = "force-dynamic";

function MonitoringError() {
  return (
    <section className="dosen-error" role="alert">
      <h1>Monitoring belum dapat dimuat</h1>
      <p>
        Data pengaduan tidak tersedia saat ini. Muat ulang halaman untuk
        mencoba kembali.
      </p>
      <Link className="dosen-action dosen-action--secondary" href="/dosen/monitoring">
        Muat ulang monitoring
      </Link>
    </section>
  );
}

export default async function Page() {
  await requireDashboardRole("DOSEN");

  try {
    const complaints = await getDosenMonitoringComplaints();
    return <MonitoringManager complaints={complaints} />;
  } catch (error) {
    console.error("Gagal mengambil data monitoring dosen:", error);
    return <MonitoringError />;
  }
}
