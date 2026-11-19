
import DashboardShell from "@/components/dashboard-shell";
import ReportManager from "./report-manager";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Page() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) {
    redirect("/login");
  }

  const user = await verifyToken(token);

  if (!user || user.role !== "ADMIN") {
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
          name: true,
          email: true,
        },
      },
      facility: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const reportData = complaints.map((item) => ({
    id: item.id,
    title: item.title,
    category: item.category,
    location: item.location,
    priority: item.priority,
    status: item.status,
    description: item.description,
    createdAt: item.createdAt.toISOString(),
    reporter: item.reporter,
    technician: item.technician,
    facility: item.facility,
  }));

  return (
    <DashboardShell role="admin">
      <div className="page-head">
        <div>
          <div className="eyebrow">REKAPITULASI</div>
          <h1>Laporan Pengaduan</h1>
          <p>
            Ringkasan dan rekapitulasi penanganan kerusakan fasilitas JTI PNL.
          </p>
        </div>
      </div>

      <ReportManager complaints={reportData} />
    </DashboardShell>
  );
}
