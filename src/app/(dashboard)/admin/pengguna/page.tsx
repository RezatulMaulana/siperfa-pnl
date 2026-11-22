import DashboardShell from "@/components/dashboard-shell";
import UserManager from "./user-manager";
import { cookies, headers } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Page() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) {
    redirect("/login");
  }

  const admin = await verifyToken(token);

  if (!admin || admin.role !== "ADMIN" || typeof admin.id !== "string") {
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
    `${protocol}://${host}/api/pengguna`,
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
      `Gagal mengambil data pengguna: ${response.status}`
    );
  }

  const payload = await response.json();

  if (!Array.isArray(payload.users)) {
    throw new Error("Format data pengguna tidak valid");
  }

  const initialUsers = payload.users.map((user: any) => ({
    ...user,
    createdAt: new Date(user.createdAt).toISOString(),
  }));

  return (
    <DashboardShell role="admin">
      <div className="page-head">
        <div>
          <div className="eyebrow">MANAJEMEN AKUN</div>
          <h1>Data Pengguna</h1>
          <p>
            Kelola akun, informasi pengguna, dan hak akses SIPERFA-PNL.
          </p>
        </div>
      </div>

      <UserManager
        initialUsers={initialUsers}
        currentAdminId={admin.id}
      />
    </DashboardShell>
  );
}
