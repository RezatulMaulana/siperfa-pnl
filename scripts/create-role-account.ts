import { createClient } from "@supabase/supabase-js";
import { PrismaClient, Role } from "@prisma/client";
import {
  bootstrapRoleAccount,
  type BootstrapAccountRole,
} from "../src/lib/role-account-bootstrap";

const prisma = new PrismaClient();

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function toPrismaRole(role: BootstrapAccountRole): Role {
  return role === "DOSEN" ? Role.DOSEN : Role.TEKNISI;
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!url || !secret) {
    fail("NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY wajib diisi.");
  }

  const admin = createClient(url, secret, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  const result = await bootstrapRoleAccount(
    {
      role: process.env.INITIAL_ACCOUNT_ROLE,
      name: process.env.INITIAL_ACCOUNT_NAME,
      email: process.env.INITIAL_ACCOUNT_EMAIL,
      password: process.env.INITIAL_ACCOUNT_PASSWORD,
    },
    {
      findProfileByEmail: (email) =>
        prisma.user.findUnique({
          where: { email },
          select: { id: true, role: true, supabaseAuthId: true },
        }),
      listAuthUsersPage: async ({ page, perPage }) => {
        const { data, error } = await admin.auth.admin.listUsers({
          page,
          perPage,
        });

        if (error) {
          return { users: [], errorMessage: error.message };
        }

        const nextPage =
          data && "nextPage" in data && typeof data.nextPage === "number"
            ? data.nextPage
            : null;

        return {
          users: (data?.users ?? []).map((user) => ({
            id: user.id,
            email: user.email,
          })),
          nextPage,
        };
      },
      createAuthUser: async ({ email, password, name }) => {
        const { data, error } = await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { name },
        });

        if (error || !data.user) {
          return {
            userId: null,
            errorMessage: error?.message ?? "tidak diketahui",
          };
        }

        return { userId: data.user.id };
      },
      deleteAuthUser: async (userId) => {
        const { error } = await admin.auth.admin.deleteUser(userId);
        if (error) {
          throw new Error(error.message);
        }
      },
      createProfile: async ({ name, email, role, supabaseAuthId }) => {
        await prisma.user.create({
          data: {
            name,
            email,
            password: null,
            role: toPrismaRole(role),
            supabaseAuthId,
          },
        });
      },
    }
  );

  if (!result.ok) {
    console.error(result.message);
    process.exitCode = 1;
    return;
  }

  console.log(result.message);
}

main()
  .catch((error) => {
    console.error(
      "Gagal membuat akun role:",
      error instanceof Error ? error.message : "kesalahan tidak diketahui"
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
