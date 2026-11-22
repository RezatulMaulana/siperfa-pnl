import DashboardShell from "@/components/dashboard-shell";
import HistoryManager from "./history-manager";
import { verifyToken } from "@/lib/auth";
import { cookies, headers } from "next/headers";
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
    throw new Error(
      `Gagal mengambil riwayat pengaduan: ${response.status}`
    );
  }

  const complaints = await response.json();

  if (!Array.isArray(complaints)) {
    throw new Error("Format data riwayat tidak valid");
  }

  const historyData = complaints
    .map((item: any) => ({
      ...item,
      createdAt: new Date(item.createdAt).toISOString(),
      updatedAt: new Date(item.updatedAt).toISOString(),
    }))
    .sort(
      (a: any, b: any) =>
        new Date(b.updatedAt).getTime() -
        new Date(a.updatedAt).getTime()
    );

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
