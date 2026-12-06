import Link from "next/link";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getUserNotifications } from "@/lib/dashboard-queries";
import TechnicianNotificationsManager from "../notifikasi-manager";

export const dynamic = "force-dynamic";

function NotificationsError() {
  return (
    <section className="teknisi-error" role="alert">
      <h1>Notifikasi belum dapat dimuat</h1>
      <p>
        Notifikasi akun tidak tersedia saat ini. Muat ulang halaman untuk
        mencoba kembali.
      </p>
      <Link
        className="teknisi-button teknisi-button--secondary"
        href="/teknisi/notifikasi"
      >
        Muat ulang notifikasi
      </Link>
    </section>
  );
}

export default async function TechnicianNotificationsPage() {
  const user = await requireDashboardRole("TEKNISI");

  try {
    const { notifications, unreadCount } = await getUserNotifications(user.id);

    return (
      <TechnicianNotificationsManager
        notifications={notifications}
        unreadCount={unreadCount}
      />
    );
  } catch (error) {
    console.error("Gagal mengambil notifikasi teknisi:", error);
    return <NotificationsError />;
  }
}
