import Link from "next/link";
import ComplaintManager from "./complaint-manager";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getAdminComplaintsAndTechnicians } from "@/lib/dashboard-queries";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ detail?: string | string[] }>;
}) {
  await requireDashboardRole("ADMIN");

  const resolvedParams = await searchParams;
  const rawDetail = resolvedParams.detail;
  const initialSelectedId = Array.isArray(rawDetail)
    ? rawDetail[0] || null
    : rawDetail || null;

  const { complaints, technicians } = await getAdminComplaintsAndTechnicians();

  return (
    <>
      <header className="admin-page-head">
        <div className="admin-page-head__copy">
          <nav className="admin-breadcrumb" aria-label="Breadcrumb">
            <Link href="/admin">Ringkasan</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Pengaduan</span>
          </nav>
          <p className="admin-eyebrow">Manajemen data</p>
          <h1>Data Pengaduan</h1>
          <p className="admin-page-head__desc">
            Verifikasi pengaduan masuk, tentukan status penanganan, tugaskan
            teknisi, dan catat tanggapan administrator.
          </p>
        </div>
      </header>

      <ComplaintManager
        complaints={complaints}
        technicians={technicians}
        initialSelectedId={initialSelectedId}
      />
    </>
  );
}
