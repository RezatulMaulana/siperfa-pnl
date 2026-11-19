
import DashboardShell from "@/components/dashboard-shell";
import TechnicianMonitor from "./technician-monitor";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function MonitoringTeknisiPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) {
    redirect("/login");
  }

  const user = await verifyToken(token);

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  const [technicians, complaints] = await Promise.all([
    prisma.user.findMany({
      where: { role: "TEKNISI" },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
      orderBy: { name: "asc" },
    }),

    prisma.complaint.findMany({
      where: {
        technicianId: { not: null },
      },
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
            name: true,
            location: true,
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
    }),
  ]);

  const technicianData = technicians.map((technician) => {
    const assignedTasks = complaints.filter(
      (item) => item.technicianId === technician.id
    );

    return {
      ...technician,
      createdAt: technician.createdAt.toISOString(),
      total: assignedTasks.length,
      menunggu: assignedTasks.filter(
        (item) => item.status === "MENUNGGU"
      ).length,
      diproses: assignedTasks.filter(
        (item) => item.status === "DIPROSES"
      ).length,
      selesai: assignedTasks.filter(
        (item) => item.status === "SELESAI"
      ).length,
      ditolak: assignedTasks.filter(
        (item) => item.status === "DITOLAK"
      ).length,
    };
  });

  const taskData = complaints.map((item) => ({
    id: item.id,
    title: item.title,
    category: item.category,
    description: item.description,
    location: item.location,
    priority: item.priority,
    status: item.status,
    technicianReport: item.technicianReport,
    response: item.response,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    reporterName: item.reporter.name,
    reporterEmail: item.reporter.email,
    technicianId: item.technician?.id ?? "",
    technicianName: item.technician?.name ?? "Belum ditugaskan",
    technicianEmail: item.technician?.email ?? "",
    facilityName: item.facility?.name ?? "",
    facilityLocation: item.facility?.location ?? "",
  }));

  return (
    <DashboardShell role="admin">
      <div className="page-head">
        <div>
          <div className="eyebrow">PENGAWASAN PEKERJAAN</div>
          <h1>Monitoring Teknisi</h1>
          <p>
            Pantau pembagian tugas, progres perbaikan, dan laporan
            pekerjaan seluruh teknisi.
          </p>
        </div>
      </div>

      <TechnicianMonitor
        initialTechnicians={technicianData}
        initialTasks={taskData}
      />
    </DashboardShell>
  );
}
