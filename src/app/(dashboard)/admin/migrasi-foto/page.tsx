import Link from "next/link";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import MigratePhotosForm from "./migrate-photos-form";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireDashboardRole("ADMIN");

  return (
    <>
      <header className="admin-page-head">
        <div className="admin-page-head__copy">
          <nav className="admin-breadcrumb" aria-label="Breadcrumb">
            <Link href="/admin">Ringkasan</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Migrasi foto</span>
          </nav>
          <p className="admin-eyebrow">Pemeliharaan sistem</p>
          <h1>Migrasi Foto Pengaduan</h1>
          <p className="admin-page-head__desc">
            Pindahkan foto lama dari folder lokal ke penyimpanan privat Supabase
            Storage.
          </p>
        </div>
      </header>

      <MigratePhotosForm />
    </>
  );
}
