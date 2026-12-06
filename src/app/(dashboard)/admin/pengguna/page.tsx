import Link from "next/link";
import UserManager from "./user-manager";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getAdminUsers } from "@/lib/dashboard-queries";

export const dynamic = "force-dynamic";

export default async function Page() {
  const admin = await requireDashboardRole("ADMIN");

  const initialUsers = await getAdminUsers();

  return (
    <>
      <header className="admin-page-head">
        <div className="admin-page-head__copy">
          <nav className="admin-breadcrumb" aria-label="Breadcrumb">
            <Link href="/admin">Ringkasan</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Pengguna</span>
          </nav>
          <p className="admin-eyebrow">Manajemen akun</p>
          <h1>Data Pengguna</h1>
          <p className="admin-page-head__desc">
            Kelola akun, informasi pengguna, dan hak akses SIPERFA-PNL.
          </p>
        </div>
      </header>

      <UserManager
        initialUsers={initialUsers}
        currentAdminId={admin.id}
      />
    </>
  );
}
