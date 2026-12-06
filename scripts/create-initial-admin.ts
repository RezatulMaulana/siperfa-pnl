import { createClient } from "@supabase/supabase-js";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.INITIAL_ADMIN_NAME?.trim();
  const password = process.env.INITIAL_ADMIN_PASSWORD;

  if (!url || !secret) {
    fail(
      "NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SECRET_KEY wajib diisi."
    );
  }

  if (
    !email ||
    !name ||
    !password ||
    password.length < 8 ||
    password.length > 128 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    fail(
      "INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_NAME, dan INITIAL_ADMIN_PASSWORD (8-128 karakter) wajib valid."
    );
  }

  const existingProfile = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true, supabaseAuthId: true },
  });

  if (existingProfile) {
    if (
      existingProfile.role === Role.ADMIN &&
      existingProfile.supabaseAuthId
    ) {
      console.log("Admin dengan email tersebut sudah terdaftar.");
      return;
    }

    fail(
      "Email sudah dipakai profil lain. Script tidak mengubah role atau menautkan akun secara otomatis."
    );
  }

  const admin = createClient(url, secret, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  const {
    data: { users },
    error: listError,
  } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });

  if (listError) {
    fail(`Gagal memeriksa pengguna Supabase: ${listError.message}`);
  }

  if (users.some((user) => user.email?.toLowerCase() === email)) {
    fail(
      "Akun Supabase Auth dengan email tersebut sudah ada tanpa profil admin. Selesaikan penautan secara manual."
    );
  }

  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    });

  if (createError || !created.user) {
    fail(
      `Gagal membuat akun admin Supabase: ${
        createError?.message ?? "tidak diketahui"
      }`
    );
  }

  try {
    await prisma.user.create({
      data: {
        name,
        email,
        password: null,
        role: Role.ADMIN,
        supabaseAuthId: created.user.id,
      },
    });
  } catch (error) {
    await admin.auth.admin.deleteUser(created.user.id);
    console.error("Gagal menyimpan profil admin:", error);
    process.exit(1);
  }

  console.log("Admin awal berhasil dibuat.");
}

main()
  .catch((error) => {
    console.error("Gagal membuat admin awal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
