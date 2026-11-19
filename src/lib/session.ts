
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "MAHASISWA" | "DOSEN" | "TEKNISI";
};

const VALID_ROLES = [
  "ADMIN",
  "MAHASISWA",
  "DOSEN",
  "TEKNISI",
] as const;

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("siperfa-token")?.value;

    if (!token) return null;

    const payload = await verifyToken(token);

    if (!payload || typeof payload.id !== "string") {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: {
        id: payload.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    if (!user) return null;

    if (
      !VALID_ROLES.includes(
        user.role as (typeof VALID_ROLES)[number]
      )
    ) {
      return null;
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as SessionUser["role"],
    };
  } catch (error) {
    console.error("SESSION ERROR:", error);
    return null;
  }
}

export async function requireRole(
  allowedRoles: SessionUser["role"][]
): Promise<SessionUser | null> {
  const user = await getSessionUser();

  if (!user || !allowedRoles.includes(user.role)) {
    return null;
  }

  return user;
}
