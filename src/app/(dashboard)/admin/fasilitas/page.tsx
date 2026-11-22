import DashboardShell from "@/components/dashboard-shell";
import FacilityManager from "./facility-manager";
import { cookies, headers } from "next/headers";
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

  const requestHeaders = await headers();
  const host = requestHeaders.get("host");
  const protocol =
    requestHeaders.get("x-forwarded-proto") ||
    (process.env.VERCEL ? "https" : "http");

  if (!host) {
    throw new Error("Host request tidak ditemukan");
  }

  const response = await fetch(
    `${protocol}://${host}/api/fasilitas`,
    {
      method: "GET",
      headers: {
        cookie: requestHeaders.get("cookie") || "",
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Gagal mengambil data fasilitas: ${response.status}`
    );
  }

  const payload = await response.json();

  if (!Array.isArray(payload.facilities)) {
    throw new Error("Format data fasilitas tidak valid");
  }

  const items = payload.facilities.map((facility: any) => ({
    ...facility,
    createdAt: new Date(facility.createdAt).toISOString(),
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
