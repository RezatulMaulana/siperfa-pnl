
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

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

const getCachedSessionUser = cache(
  async (): Promise<SessionUser | null> => {
    try {
      const supabase = await createClient();

      const {
        data: { user: authUser },
        error,
      } = await supabase.auth.getUser();

      if (error || !authUser || !authUser.email_confirmed_at) {
        return null;
      }

      const user = await prisma.user.findUnique({
        where: {
          supabaseAuthId: authUser.id,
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

      let email = user.email;
      const confirmedEmail = authUser.email
        ?.trim()
        .toLowerCase();

      // Sinkronkan email Prisma setelah perubahan email Supabase
      // dikonfirmasi oleh pemilik akun.
      if (
        confirmedEmail &&
        confirmedEmail !== user.email.toLowerCase()
      ) {
        try {
          await prisma.user.update({
            where: {
              id: user.id,
              supabaseAuthId: authUser.id,
            },
            data: {
              email: confirmedEmail,
            },
          });

          email = confirmedEmail;
        } catch {
          console.error(
            "SESSION EMAIL SYNC: gagal menyinkronkan email profil."
          );
        }
      }

      return {
        id: user.id,
        name: user.name,
        email,
        role: user.role as SessionUser["role"],
      };
    } catch (error) {
      console.error("SESSION ERROR:", error);
      return null;
    }
  }
);

export async function getSessionUser(): Promise<SessionUser | null> {
  return getCachedSessionUser();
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
