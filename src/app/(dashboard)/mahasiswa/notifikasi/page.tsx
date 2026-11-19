
import DashboardShell from "@/components/dashboard-shell";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { cookies } from "next/headers";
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

  const notifications = await prisma.notification.findMany({
    where: {
      userId: payload.id,
    },
    include: {
      complaint: {
        select: {
          id: true,
          title: true,
          status: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const initialNotifications = notifications.map((item) => ({
    id: item.id,
    title: item.title,
    message: item.message,
    type: item.type,
    isRead: item.isRead,
    createdAt: item.createdAt.toISOString(),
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
