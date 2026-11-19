
import DashboardShell from "@/components/dashboard-shell";
import ComplaintHistory from "./complaint-history";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PengaduanSayaPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) redirect("/login");

  const user = await verifyToken(token);

  if (!user || typeof user.id !== "string") {
    redirect("/login");
  }

  const data = await prisma.complaint.findMany({
    where: {
      reporterId: user.id,
    },
    include: {
      technician: {
        select: {
          name: true,
        },
      },
      activities: {
        orderBy: {
          createdAt: "asc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const items = data.map((item) => ({
    id: item.id.slice(0, 8).toUpperCase(),
    databaseId: item.id,

    title: item.title,
    category: item.category,
    description: item.description,
    photoUrl: item.photoUrl,
    location: item.location,
    priority: item.priority,
    status: item.status,
    response: item.response,
    technicianReport: item.technicianReport,
    technicianName: item.technician?.name ?? null,

    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),

    activities: item.activities.map((activity) => ({
      id: activity.id,
      title: activity.title,
      description: activity.description,
      type: activity.type,
      actorName: activity.actorName,
      actorRole: activity.actorRole,
      createdAt: activity.createdAt.toISOString(),
    })),
  }));

  return (
    <DashboardShell role="mahasiswa">
      <div className="page-head">
        <div>
          <div className="eyebrow">RIWAYAT PELAPORAN</div>
          <h1>Pengaduan Saya</h1>
          <p>
            Lihat riwayat, pantau status, dan periksa tanggapan
            admin serta laporan pengerjaan teknisi.
          </p>
        </div>
      </div>

      <ComplaintHistory items={items} />
    </DashboardShell>
  );
}
