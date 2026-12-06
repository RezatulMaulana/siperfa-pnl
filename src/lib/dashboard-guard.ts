import "server-only";

import { redirect } from "next/navigation";
import { getSessionUser, type SessionUser } from "@/lib/session";

const ROLE_HOME: Record<SessionUser["role"], string> = {
  ADMIN: "/admin",
  MAHASISWA: "/mahasiswa",
  DOSEN: "/dosen",
  TEKNISI: "/teknisi",
};

export async function requireDashboardRole(
  requiredRole: SessionUser["role"]
) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== requiredRole) {
    redirect(ROLE_HOME[user.role]);
  }

  return user;
}