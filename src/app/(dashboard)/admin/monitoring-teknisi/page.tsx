import DashboardShell from "@/components/dashboard-shell";
import TechnicianMonitor from "./technician-monitor";
import { cookies, headers } from "next/headers";
import { verifyToken } from "@/lib/auth";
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

  const requestHeaders = await headers();
  const host = requestHeaders.get("host");
  const protocol =
    requestHeaders.get("x-forwarded-proto") ||
    (process.env.VERCEL ? "https" : "http");

  if (!host) {
    throw new Error("Host request tidak ditemukan");
  }

  const response = await fetch(
    `${protocol}://${host}/api/admin/monitoring-teknisi`,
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
      `Gagal mengambil data monitoring teknisi: ${response.status}`
    );
  }

  const payload = await response.json();

  if (
    !Array.isArray(payload.technicians) ||
    !Array.isArray(payload.tasks)
  ) {
    throw new Error("Format data monitoring teknisi tidak valid");
  }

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
        initialTechnicians={payload.technicians}
        initialTasks={payload.tasks}
      />
    </DashboardShell>
  );
}
