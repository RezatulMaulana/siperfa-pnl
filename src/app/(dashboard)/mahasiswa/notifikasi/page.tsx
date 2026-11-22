
import DashboardShell from "@/components/dashboard-shell";
import { verifyToken } from "@/lib/auth";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import NotificationList from "./notification-list";

export const dynamic = "force-dynamic";

export default async function NotificationPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) redirect("/login");

  const payload = await verifyToken(token);

  if (
    !payload ||
    typeof payload.id !== "string" ||
    payload.role !== "MAHASISWA"
  ) {
    redirect("/login");
  }

  const h = await headers();
  const host = h.get("host");
  const protocol = h.get("x-forwarded-proto") || (process.env.VERCEL ? "https" : "http");

  if (!host) throw new Error("Host tidak ditemukan");

  const response = await fetch(`${protocol}://${host}/api/notifikasi`, {
    headers: { cookie: h.get("cookie") || "" },
    cache: "no-store",
  });

  if (!response.ok) throw new Error("Gagal mengambil notifikasi");

  const result = await response.json();
  if (!Array.isArray(result.notifications)) throw new Error("Format notifikasi tidak valid");

  const notifications = result.notifications;

  const initialNotifications = notifications.map((item: any) => ({
    id: item.id,
    title: item.title,
    message: item.message,
    type: item.type,
    isRead: item.isRead,
    createdAt: new Date(item.createdAt).toISOString(),
    complaint: item.complaint,
  }));

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Notifikasi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau informasi terbaru mengenai pengaduan fasilitas kampus.
          </p>
        </div>

        <NotificationList
          initialNotifications={initialNotifications}
        />
      </div>
    </DashboardShell>
  );
}



