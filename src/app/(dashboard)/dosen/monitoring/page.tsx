
import DashboardShell from "@/components/dashboard-shell";
import MonitoringManager from "../monitoring-manager";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Page() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) redirect("/login");

  const user = await verifyToken(token);

  if (!user || user.role !== "DOSEN") {
    redirect("/login");
  }

  const complaints = await prisma.complaint.findMany({
    include: {
      reporter: {
        select: {
          name: true,
          email: true,
        },
      },
      technician: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      facility: {
        select: {
          id: true,
          name: true,
          category: true,
          location: true,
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

  const complaintData = complaints.map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    activities: item.activities.map((activity) => ({
      ...activity,
      createdAt: activity.createdAt.toISOString(),
    })),
  }));

  return (
    <DashboardShell role="dosen">
      <div className="page-head">
        <div>
          <div className="eyebrow">AREA DOSEN</div>
          <h1>Monitoring Pengaduan</h1>
          <p>
            Pantau perkembangan pengaduan dan perbaikan fasilitas kampus.
          </p>
        </div>
      </div>

      <MonitoringManager complaints={complaintData} />
    </DashboardShell>
  );
}
