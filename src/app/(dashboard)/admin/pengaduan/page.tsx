import DashboardShell from "@/components/dashboard-shell";
import ComplaintManager from "./complaint-manager";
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

  const cookieHeader = requestHeaders.get("cookie") || "";
  const baseUrl = `${protocol}://${host}`;

  const [complaintsResponse, usersResponse] = await Promise.all([
    fetch(`${baseUrl}/api/pengaduan`, {
      method: "GET",
      headers: { cookie: cookieHeader },
      cache: "no-store",
    }),
    fetch(`${baseUrl}/api/pengguna`, {
      method: "GET",
      headers: { cookie: cookieHeader },
      cache: "no-store",
    }),
  ]);

  if (!complaintsResponse.ok) {
    throw new Error(
      `Gagal mengambil data pengaduan: ${complaintsResponse.status}`
    );
  }

  if (!usersResponse.ok) {
    throw new Error(
      `Gagal mengambil data teknisi: ${usersResponse.status}`
    );
  }

  const [complaints, usersPayload] = await Promise.all([
    complaintsResponse.json(),
    usersResponse.json(),
  ]);

  if (!Array.isArray(complaints)) {
    throw new Error("Format data pengaduan tidak valid");
  }

  if (!Array.isArray(usersPayload.users)) {
    throw new Error("Format data pengguna tidak valid");
  }

  const technicians = usersPayload.users
    .filter((item: any) => item.role === "TEKNISI")
    .map((item: any) => ({
      id: item.id,
      name: item.name,
      email: item.email,
    }));

  const complaintData = complaints.map((item: any) => ({
    ...item,
    createdAt: new Date(item.createdAt).toISOString(),
    updatedAt: new Date(item.updatedAt).toISOString(),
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
