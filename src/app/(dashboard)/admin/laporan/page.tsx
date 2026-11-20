import DashboardShell from "@/components/dashboard-shell";
import ReportManager from "./report-manager";
import { verifyToken } from "@/lib/auth";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Page() {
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
    `${protocol}://${host}/api/pengaduan`,
    {
      method: "GET",
      headers: {
        cookie: requestHeaders.get("cookie") || "",
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error("Gagal mengambil data laporan pengaduan");
  }

  const complaints = await response.json();

  const reportData = complaints.map((item: any) => ({
    id: item.id,
    title: item.title,
    category: item.category,
    location: item.location,
    priority: item.priority,
    status: item.status,
    description: item.description,
    createdAt: new Date(item.createdAt).toISOString(),
    reporter: item.reporter,
    technician: item.technician,
    facility: item.facility
      ? { name: item.facility.name }
      : null,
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
