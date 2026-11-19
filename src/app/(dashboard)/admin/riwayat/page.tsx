
import DashboardShell from "@/components/dashboard-shell";
import HistoryManager from "./history-manager";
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
  });

  const historyData = complaints.map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  }));

  return (
    <DashboardShell role="admin">
      <div className="page-head">
        <div>
          <div className="eyebrow">ARSIP DAN DOKUMENTASI</div>
          <h1>Riwayat Pengaduan</h1>
          <p>
            Telusuri seluruh riwayat pengaduan dan proses perbaikan
            fasilitas JTI PNL.
          </p>
        </div>
      </div>

      <HistoryManager complaints={historyData} />
    </DashboardShell>
  );
}
