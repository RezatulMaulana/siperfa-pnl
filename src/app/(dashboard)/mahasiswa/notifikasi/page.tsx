import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getUserNotifications } from "@/lib/dashboard-queries";
import NotificationList from "./notification-list";

export const dynamic = "force-dynamic";

function NotificationLoadError() {
  return (
    <section className="student-error" role="alert">
      <p className="student-eyebrow">Notifikasi</p>
      <h1>Notifikasi belum dapat dimuat</h1>
      <p>
        Daftar notifikasi belum tersedia saat ini. Muat ulang halaman untuk
        mencoba kembali.
      </p>
      <div className="student-error__actions">
        <Link className="student-link" href="/mahasiswa/notifikasi">
          Muat ulang notifikasi <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export default async function NotificationPage() {
  const user = await requireDashboardRole("MAHASISWA");

  try {
    const { notifications } = await getUserNotifications(user.id);

    return (
      <div className="student-history-page">
        <nav className="student-breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/mahasiswa">Ringkasan</Link>
            </li>
            <li aria-current="page">Notifikasi</li>
          </ol>
        </nav>

        <header className="student-page-heading">
          <p className="student-eyebrow">Pemberitahuan akun</p>
          <h1>Notifikasi</h1>
          <p>
            Pantau informasi terbaru mengenai pengaduan fasilitas kampus yang
            dikirimkan ke akunmu.
          </p>
        </header>

        <NotificationList initialNotifications={notifications} />
      </div>
    );
  } catch (error) {
    console.error("Gagal mengambil notifikasi mahasiswa:", error);
    return <NotificationLoadError />;
  }
}
