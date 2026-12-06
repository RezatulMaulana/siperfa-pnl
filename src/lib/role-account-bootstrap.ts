export type BootstrapAccountRole = "DOSEN" | "TEKNISI";

export type RoleAccountInput = {
  role: string | undefined;
  name: string | undefined;
  email: string | undefined;
  password: string | undefined;
};

export type ValidatedRoleAccountInput = {
  role: BootstrapAccountRole;
  name: string;
  email: string;
  password: string;
};

export type ExistingPrismaProfile = {
  id: string;
  role: string;
  supabaseAuthId: string | null;
};

export type SupabaseAuthUserSummary = {
  id: string;
  email?: string | null;
};

export type BootstrapDeps = {
  findProfileByEmail: (email: string) => Promise<ExistingPrismaProfile | null>;
  listAuthUsersPage: (params: {
    page: number;
    perPage: number;
  }) => Promise<{
    users: SupabaseAuthUserSummary[];
    nextPage?: number | null;
    errorMessage?: string | null;
  }>;
  createAuthUser: (input: {
    email: string;
    password: string;
    name: string;
  }) => Promise<{ userId: string | null; errorMessage?: string | null }>;
  deleteAuthUser: (userId: string) => Promise<void>;
  createProfile: (input: {
    name: string;
    email: string;
    role: BootstrapAccountRole;
    supabaseAuthId: string;
  }) => Promise<void>;
};

export type BootstrapResult =
  | {
      ok: true;
      status: "created" | "already_exists";
      role: BootstrapAccountRole;
      email: string;
      message: string;
    }
  | {
      ok: false;
      code:
        | "INVALID_INPUT"
        | "PROFILE_CONFLICT"
        | "AUTH_LIST_FAILED"
        | "AUTH_EXISTS_WITHOUT_PROFILE"
        | "AUTH_CREATE_FAILED"
        | "PRISMA_CREATE_FAILED";
      message: string;
    };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Memvalidasi input pembuatan akun bootstrap untuk role DOSEN atau TEKNISI.
 * Tidak mengizinkan role ADMIN atau MAHASISWA dan tidak pernah menyertakan password/secret di pesan.
 */
export function validateRoleAccountInput(
  input: RoleAccountInput
):
  | { ok: true; data: ValidatedRoleAccountInput }
  | { ok: false; message: string } {
  const normalizedRole = input.role?.trim().toUpperCase() ?? "";
  if (normalizedRole !== "DOSEN" && normalizedRole !== "TEKNISI") {
    return {
      ok: false,
      message:
        "INITIAL_ACCOUNT_ROLE wajib bernilai DOSEN atau TEKNISI. Role ADMIN dan MAHASISWA tidak diizinkan melalui script ini.",
    };
  }

  const name = input.name?.trim() ?? "";
  if (!name) {
    return {
      ok: false,
      message: "INITIAL_ACCOUNT_NAME wajib diisi dan tidak boleh kosong.",
    };
  }

  const email = input.email?.trim().toLowerCase() ?? "";
  if (!email || !EMAIL_PATTERN.test(email)) {
    return {
      ok: false,
      message: "INITIAL_ACCOUNT_EMAIL wajib berupa alamat email yang valid.",
    };
  }

  const password = input.password ?? "";
  if (password.length < 8 || password.length > 128) {
    return {
      ok: false,
      message:
        "INITIAL_ACCOUNT_PASSWORD wajib memiliki panjang 8 hingga 128 karakter.",
    };
  }

  return {
    ok: true,
    data: {
      role: normalizedRole,
      name,
      email,
      password,
    },
  };
}

/**
 * Menjalankan pembuatan akun DOSEN/TEKNISI secara aman dengan pemeriksaan duplikasi,
 * pagination listUsers Supabase Auth, dan rollback jika penyimpanan Prisma gagal.
 */
export async function bootstrapRoleAccount(
  rawInput: RoleAccountInput,
  deps: BootstrapDeps
): Promise<BootstrapResult> {
  const validation = validateRoleAccountInput(rawInput);
  if (!validation.ok) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      message: validation.message,
    };
  }

  const { role, name, email, password } = validation.data;

  const existingProfile = await deps.findProfileByEmail(email);
  if (existingProfile) {
    if (
      existingProfile.role === role &&
      Boolean(existingProfile.supabaseAuthId)
    ) {
      return {
        ok: true,
        status: "already_exists",
        role,
        email,
        message: `Akun ${role} dengan email ${email} sudah terdaftar.`,
      };
    }

    return {
      ok: false,
      code: "PROFILE_CONFLICT",
      message:
        "Email sudah dipakai profil lain. Script tidak mengubah role atau menautkan akun secara otomatis.",
    };
  }

  let page = 1;
  const perPage = 1000;

  while (true) {
    const pageResult = await deps.listAuthUsersPage({ page, perPage });

    if (pageResult.errorMessage) {
      return {
        ok: false,
        code: "AUTH_LIST_FAILED",
        message: `Gagal memeriksa pengguna Supabase: ${pageResult.errorMessage}`,
      };
    }

    const users = pageResult.users;
    if (users.some((user) => user.email?.trim().toLowerCase() === email)) {
      return {
        ok: false,
        code: "AUTH_EXISTS_WITHOUT_PROFILE",
        message:
          "Akun Supabase Auth dengan email tersebut sudah ada tanpa profil Prisma. Selesaikan penautan secara manual.",
      };
    }

    if (
      typeof pageResult.nextPage === "number" &&
      pageResult.nextPage > page
    ) {
      page = pageResult.nextPage;
    } else if (users.length >= perPage) {
      page += 1;
    } else {
      break;
    }
  }

  const createdAuth = await deps.createAuthUser({ email, password, name });
  if (createdAuth.errorMessage || !createdAuth.userId) {
    return {
      ok: false,
      code: "AUTH_CREATE_FAILED",
      message: `Gagal membuat akun ${role} di Supabase Auth: ${
        createdAuth.errorMessage ?? "tidak diketahui"
      }`,
    };
  }

  try {
    await deps.createProfile({
      name,
      email,
      role,
      supabaseAuthId: createdAuth.userId,
    });
  } catch (error) {
    try {
      await deps.deleteAuthUser(createdAuth.userId);
    } catch (rollbackError) {
      console.error(
        "Rollback akun Supabase Auth gagal setelah penyimpanan Prisma gagal:",
        rollbackError instanceof Error ? rollbackError.message : "unknown"
      );
    }

    return {
      ok: false,
      code: "PRISMA_CREATE_FAILED",
      message: `Gagal menyimpan profil ${role} ke database: ${
        error instanceof Error ? error.message : "kesalahan tidak diketahui"
      }`,
    };
  }

  return {
    ok: true,
    status: "created",
    role,
    email,
    message: `Akun ${role} (${email}) berhasil dibuat.`,
  };
}
