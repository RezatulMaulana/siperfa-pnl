
import DashboardShell from "@/components/dashboard-shell";
import ComplaintManager from "./complaint-manager";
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

  const [complaints, technicians] = await Promise.all([
    prisma.complaint.findMany({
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
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    }),

    prisma.user.findMany({
      where: {
        role: "TEKNISI",
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
      orderBy: {
        name: "asc",
      },
    }),
  ]);

  const complaintData = complaints.map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  }));

  return (
    <DashboardShell role="admin">
      <div className="page-head">
        <div>
          <div className="eyebrow">MANAJEMEN DATA</div>
          <h1>Data Pengaduan</h1>
          <p>
            Verifikasi dan pantau seluruh pengaduan kerusakan fasilitas.
          </p>
        </div>
      </div>

      <ComplaintManager
        complaints={complaintData}
        technicians={technicians}
      />
    </DashboardShell>
  );
}
