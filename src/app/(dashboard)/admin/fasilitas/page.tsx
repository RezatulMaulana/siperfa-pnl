import Link from "next/link";
import FacilityManager from "./facility-manager";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getAdminFacilities } from "@/lib/dashboard-queries";

export const dynamic = "force-dynamic";

export default async function FasilitasPage() {
  await requireDashboardRole("ADMIN");

  const items = await getAdminFacilities();

  return (
    <>
      <header className="admin-page-head">
        <div className="admin-page-head__copy">
          <nav className="admin-breadcrumb" aria-label="Breadcrumb">
            <Link href="/admin">Ringkasan</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Fasilitas</span>
          </nav>
          <p className="admin-eyebrow">Inventaris kampus</p>
          <h1>Data Fasilitas</h1>
          <p className="admin-page-head__desc">
            Kelola inventaris, kategori, lokasi, dan kondisi fasilitas Jurusan
            Teknologi Informasi dan Komputer.
          </p>
        </div>
      </header>

      <FacilityManager initialFacilities={items} />
    </>
  );
}
