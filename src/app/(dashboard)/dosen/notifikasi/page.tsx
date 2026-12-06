import Link from "next/link";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getUserNotifications } from "@/lib/dashboard-queries";
import NotificationsManager from "../notifikasi-manager";

export const dynamic = "force-dynamic";

function NotificationsError() {
  return (
    <section className="dosen-error" role="alert">
      <h1>Notifikasi belum dapat dimuat</h1>
      <p>
        Notifikasi akun tidak tersedia saat ini. Muat ulang halaman untuk
        mencoba kembali.
      </p>
      <Link className="dosen-action dosen-action--secondary" href="/dosen/notifikasi">
        Muat ulang notifikasi
      </Link>
    </section>
  );
}

export default async function NotificationsPage() {
  const user = await requireDashboardRole("DOSEN");

  try {
    const { notifications, unreadCount } = await getUserNotifications(user.id);

    return (
      <NotificationsManager
        notifications={notifications}
        unreadCount={unreadCount}
      />
    );
  } catch (error) {
    console.error("Gagal mengambil notifikasi dosen:", error);
    return <NotificationsError />;
  }
}
