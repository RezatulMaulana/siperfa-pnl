import DashboardShell from "@/components/dashboard-shell";
import MonitoringManager from "../monitoring-manager";
import { verifyToken } from "@/lib/auth";
import { cookies, headers } from "next/headers";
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

  const requestHeaders = await headers();
  const host = requestHeaders.get("host");
  const protocol =
    requestHeaders.get("x-forwarded-proto") ||
    (process.env.VERCEL ? "https" : "http");

  if (!host) {
    throw new Error("Host request tidak ditemukan");
  }

  const response = await fetch(
    `${protocol}://${host}/api/dosen/monitoring`,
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
      `Gagal mengambil data monitoring Dosen: ${response.status}`
    );
  }

  const payload = await response.json();

  if (!Array.isArray(payload.complaints)) {
    throw new Error("Format data monitoring Dosen tidak valid");
  }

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

      <MonitoringManager complaints={payload.complaints} />
    </DashboardShell>
  );
}
