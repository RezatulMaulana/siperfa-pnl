
import DashboardShell from "@/components/dashboard-shell";
import FacilityManager from "./facility-manager";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function FasilitasPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) redirect("/login");

  const user = await verifyToken(token);

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

  const facilities = await prisma.facility.findMany({
    include: {
      _count: {
        select: {
          complaints: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const items = facilities.map((facility) => ({
    ...facility,
    createdAt: facility.createdAt.toISOString(),
  }));

  return (
    <DashboardShell role="admin">
      <div className="mb-6">
        <div className="page-head">
          <div>
            <div className="eyebrow">INVENTARIS KAMPUS</div>
            <h1>Data Fasilitas</h1>
            <p>
              Kelola inventaris, lokasi, dan kondisi fasilitas
              Jurusan Teknologi Informasi dan Komputer.
            </p>
          </div>
        </div>
      </div>

      <FacilityManager initialFacilities={items} />
    </DashboardShell>
  );
}
