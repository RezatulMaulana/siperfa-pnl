
import DashboardShell from "@/components/dashboard-shell";
import UserManager from "./user-manager";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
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

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: {
        select: {
          complaints: true,
          assignments: true,
          notifications: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const initialUsers = users.map((user) => ({
    ...user,
    createdAt: user.createdAt.toISOString(),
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
