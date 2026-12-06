import Link from "next/link";
import HistoryManager from "./history-manager";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getAdminHistoryComplaints } from "@/lib/dashboard-queries";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireDashboardRole("ADMIN");

  const historyData = await getAdminHistoryComplaints();

  return (
    <>
      <header className="admin-page-head">
        <div className="admin-page-head__copy">
          <nav className="admin-breadcrumb" aria-label="Breadcrumb">
            <Link href="/admin">Ringkasan</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Riwayat</span>
          </nav>
          <p className="admin-eyebrow">Arsip dan dokumentasi</p>
          <h1>Riwayat Pengaduan</h1>
          <p className="admin-page-head__desc">
            Telusuri seluruh arsip pengaduan, dokumentasi perbaikan, serta
            ekspor riwayat penanganan fasilitas JTI PNL.
          </p>
        </div>
      </header>

      <HistoryManager complaints={historyData} />
    </>
  );
}
