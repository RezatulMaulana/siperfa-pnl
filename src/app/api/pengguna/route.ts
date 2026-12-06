import { NextRequest, NextResponse } from "next/server";
import { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const validRoles = [
  "ADMIN",
  "MAHASISWA",
  "DOSEN",
  "TEKNISI",
] as const;

const userSelect = {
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
} as const;

// Kunci serialisasi untuk semua mutasi role/penghapusan akun ADMIN.
const ADMIN_MUTATION_LOCK = BigInt(731245789);

class AdminProtectionError extends Error {}
class RelationBlockError extends Error {}
class UserNotFoundError extends Error {}
class AuthDeleteError extends Error {}

function errorResponse(message: string, status = 400) {
  return NextResponse.json(
    { message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

function successResponse(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

async function requireAdmin() {
  const user = await getSessionUser();

  if (!user) {
    return {
      user: null,
      response: errorResponse(
        "Silakan login terlebih dahulu.",
        401
      ),
    };
  }

  if (user.role !== "ADMIN") {
    return {
      user: null,
      response: errorResponse("Akses ditolak.", 403),
    };
  }

  return {
    user,
    response: null,
  };
}

async function readBody(
  request: NextRequest
): Promise<Record<string, unknown>> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new Error("Format JSON tidak valid.");
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Format data tidak valid.");
  }

  return body as Record<string, unknown>;
}

function readString(
  value: unknown,
  field: string,
  required = false
): string {
  if (value === undefined || value === null) {
    if (required) {
      throw new Error(`${field} wajib diisi.`);
    }

    return "";
  }

  if (typeof value !== "string") {
    throw new Error(`${field} harus berupa teks.`);
  }

  const result = value.trim();

  if (required && !result) {
    throw new Error(`${field} wajib diisi.`);
  }

  return result;
}

function validateId(id: string) {
  if (id.length < 10 || id.length > 100 || /[\s/\\]/.test(id)) {
    throw new Error("ID pengguna tidak valid.");
  }
}

function validateEmail(email: string) {
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Format email tidak valid.");
  }
}

function validatePassword(password: string) {
  if (password.length < 8 || password.length > 128) {
    throw new Error(
      "Password harus terdiri dari 8 sampai 128 karakter."
    );
  }
}

function validateRole(
  role: string
): role is (typeof validRoles)[number] {
  return validRoles.includes(
    role as (typeof validRoles)[number]
  );
}

function validationResponse(error: unknown) {
  return errorResponse(
    error instanceof Error
      ? error.message
      : "Data tidak valid.",
    400
  );
}

function isDuplicateEmailError(error: unknown) {
  return (
    error !== null &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

function isSerializationFailure(error: unknown) {
  return (
    error !== null &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code?: string }).code === "P2034"
  );
}

function isForeignKeyError(error: unknown) {
  return (
    error !== null &&
    typeof error === "object" &&
    "code" in error &&
    (error as { code?: string }).code === "P2003"
  );
}

function supabaseErrorMessage(error: unknown) {
  if (
    error !== null &&
    typeof error === "object" &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }

  return "Layanan autentikasi tidak tersedia.";
}

function isAuthUserNotFound(error: unknown) {
  if (error === null || typeof error !== "object") {
    return false;
  }

  const status = (error as { status?: unknown }).status;
  const code = (error as { code?: unknown }).code;
  const message = supabaseErrorMessage(error).toLowerCase();

  return (
    status === 404 ||
    code === "user_not_found" ||
    message.includes("user not found")
  );
}

async function withSerializableTransaction<T>(
  run: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      return await prisma.$transaction(run, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 15000,
        maxWait: 5000,
      });
    } catch (error) {
      if (attempt < 2 && isSerializationFailure(error)) {
        continue;
      }

      throw error;
    }
  }

  throw new Error("Transaksi gagal.");
}

async function createAuthUser(input: {
  email: string;
  password: string;
  name: string;
}) {
  const admin = createAdminClient();

  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { name: input.name },
  });

  if (error || !data.user) {
    throw error ?? new Error("Akun autentikasi gagal dibuat.");
  }

  return data.user;
}

async function updateAuthUser(
  supabaseAuthId: string,
  attributes: {
    password?: string;
    name: string;
  }
) {
  const admin = createAdminClient();

  const { error } = await admin.auth.admin.updateUserById(
    supabaseAuthId,
    {
      user_metadata: { name: attributes.name },
      ...(attributes.password
        ? { password: attributes.password }
        : {}),
    }
  );

  if (error) {
    throw error;
  }
}

async function deleteAuthUser(supabaseAuthId: string) {
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(supabaseAuthId);

  if (error && !isAuthUserNotFound(error)) {
    throw error;
  }
}

async function restoreProfile(
  id: string,
  previous: { name: string; email: string; role: Role }
) {
  try {
    await prisma.user.update({
      where: { id },
      data: {
        name: previous.name,
        email: previous.email,
        role: previous.role,
      },
    });
  } catch (error) {
    console.error("PATCH PENGGUNA DB ROLLBACK GAGAL:", error);
  }
}

// GET: mengambil seluruh pengguna khusus Admin.
export async function GET() {
  try {
    const auth = await requireAdmin();

    if (auth.response) {
      return auth.response;
    }

    const users = await prisma.user.findMany({
      select: userSelect,
      orderBy: {
        createdAt: "desc",
      },
    });

    return successResponse({ users });
  } catch (error) {
    console.error("GET PENGGUNA:", error);

    return errorResponse(
      "Gagal mengambil data pengguna.",
      500
    );
  }
}

// POST: menambahkan pengguna melalui Supabase Auth.
export async function POST(request: NextRequest) {
  const auth = await requireAdmin();

  if (auth.response) {
    return auth.response;
  }

  let name: string;
  let email: string;
  let password: string;
  let role: string;

  try {
    const body = await readBody(request);

    name = readString(body.name, "Nama", true);
    email = readString(
      body.email,
      "Email",
      true
    ).toLowerCase();

    password = readString(
      body.password,
      "Password",
      true
    );

    role =
      body.role === undefined
        ? "MAHASISWA"
        : readString(body.role, "Role", true);

    if (name.length > 100) {
      throw new Error(
        "Nama maksimal 100 karakter."
      );
    }

    validateEmail(email);
    validatePassword(password);

    if (!validateRole(role)) {
      throw new Error("Role pengguna tidak valid.");
    }
  } catch (error) {
    return validationResponse(error);
  }

  const duplicate = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (duplicate) {
    return errorResponse("Email sudah digunakan.", 409);
  }

  let supabaseAuthId: string;

  try {
    const authUser = await createAuthUser({
      email,
      password,
      name,
    });

    supabaseAuthId = authUser.id;
  } catch (error) {
    console.error("POST PENGGUNA AUTH:", supabaseErrorMessage(error));

    return errorResponse(
      "Gagal membuat akun autentikasi pengguna.",
      500
    );
  }

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: null,
        supabaseAuthId,
        role: role as Role,
      },
      select: userSelect,
    });

    return successResponse(
      {
        message: "Pengguna berhasil ditambahkan.",
        user,
      },
      201
    );
  } catch (error) {
    console.error("POST PENGGUNA DB:", error);

    try {
      await deleteAuthUser(supabaseAuthId);
    } catch (cleanupError) {
      console.error(
        "POST PENGGUNA CLEANUP:",
        supabaseErrorMessage(cleanupError)
      );
    }

    if (isDuplicateEmailError(error)) {
      return errorResponse(
        "Email sudah digunakan.",
        409
      );
    }

    return errorResponse(
      "Gagal menambahkan pengguna.",
      500
    );
  }
}

// PATCH: mengubah profil, role, dan kredensial Supabase Auth.
export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();

  if (auth.response) {
    return auth.response;
  }

  const admin = auth.user;

  let id: string;
  let name: string;
  let email: string;
  let role: string;
  let password: string;

  try {
    const body = await readBody(request);

    id = readString(
      body.id,
      "ID pengguna",
      true
    );

    name = readString(
      body.name,
      "Nama",
      true
    );

    email = readString(
      body.email,
      "Email",
      true
    ).toLowerCase();

    role = readString(
      body.role,
      "Role",
      true
    );

    password = readString(
      body.password,
      "Password"
    );

    validateId(id);

    if (name.length > 100) {
      throw new Error(
        "Nama maksimal 100 karakter."
      );
    }

    validateEmail(email);

    if (!validateRole(role)) {
      throw new Error("Role pengguna tidak valid.");
    }

    if (password) {
      validatePassword(password);
    }
  } catch (error) {
    return validationResponse(error);
  }

  const existing = await prisma.user.findUnique({
    where: { id },
  });

  if (!existing) {
    return errorResponse(
      "Pengguna tidak ditemukan.",
      404
    );
  }

  if (id === admin.id && role !== "ADMIN") {
    return errorResponse(
      "Anda tidak dapat mengubah role akun sendiri.",
      403
    );
  }

  const emailChanged =
    email !== existing.email.toLowerCase();

  // Admin API Supabase tidak menyediakan perubahan email "tertunda":
  // email langsung diganti tanpa mengosongkan email_confirmed_at dan
  // tanpa mengirim tautan verifikasi. Menulis email baru ke Prisma saat
  // ini akan membuat kedua sistem tidak sinkron atau menganggap email
  // baru sudah terverifikasi. Perubahan email akun Auth karenanya harus
  // melewati alur verifikasi Supabase terlebih dahulu.
  if (emailChanged && existing.supabaseAuthId) {
    return errorResponse(
      "Perubahan email harus melalui alur verifikasi oleh pemilik akun, bukan diubah langsung dari panel admin. Email tidak diubah.",
      409
    );
  }

  if (!existing.supabaseAuthId && password) {
    return errorResponse(
      "Akun ini belum tertaut ke Supabase Auth. Password tidak dapat diubah.",
      409
    );
  }

  if (emailChanged) {
    const emailOwner = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (emailOwner && emailOwner.id !== id) {
      return errorResponse(
        "Email sudah digunakan pengguna lain.",
        409
      );
    }
  }

  let updated;

  try {
    updated = await withSerializableTransaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(${ADMIN_MUTATION_LOCK})`;

      const current = await tx.user.findUnique({
        where: { id },
        select: { role: true },
      });

      if (!current) {
        throw new UserNotFoundError();
      }

      if (
        current.role === "ADMIN" &&
        role !== "ADMIN"
      ) {
        const adminCount = await tx.user.count({
          where: {
            role: "ADMIN",
          },
        });

        if (adminCount <= 1) {
          throw new AdminProtectionError();
        }
      }

      return tx.user.update({
        where: { id },
        data: {
          name,
          role: role as Role,
          ...(emailChanged ? { email } : {}),
        },
        select: userSelect,
      });
    });
  } catch (error) {
    if (error instanceof AdminProtectionError) {
      return errorResponse(
        "Admin terakhir tidak dapat diturunkan role-nya.",
        409
      );
    }

    if (error instanceof UserNotFoundError) {
      return errorResponse(
        "Pengguna tidak ditemukan.",
        404
      );
    }

    if (isDuplicateEmailError(error)) {
      return errorResponse(
        "Email sudah digunakan pengguna lain.",
        409
      );
    }

    console.error("PATCH PENGGUNA DB:", error);

    return errorResponse(
      "Gagal memperbarui profil pengguna.",
      500
    );
  }

  if (existing.supabaseAuthId) {
    try {
      await updateAuthUser(existing.supabaseAuthId, {
        name,
        password,
      });
    } catch (error) {
      console.error(
        "PATCH PENGGUNA AUTH:",
        supabaseErrorMessage(error)
      );

      await restoreProfile(id, {
        name: existing.name,
        email: existing.email,
        role: existing.role,
      });

      return errorResponse(
        "Gagal memperbarui akun autentikasi pengguna. Perubahan profil dibatalkan.",
        500
      );
    }
  }

  const message = password
    ? "Data dan password pengguna berhasil diperbarui."
    : "Data pengguna berhasil diperbarui.";

  return successResponse({
    message,
    user: updated,
  });
}

// DELETE: menghapus pengguna tanpa relasi data.
export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin();

  if (auth.response) {
    return auth.response;
  }

  const admin = auth.user;

  let id: string;

  try {
    const body = await readBody(request);

    id = readString(
      body.id,
      "ID pengguna",
      true
    );

    validateId(id);
  } catch (error) {
    return validationResponse(error);
  }

  if (id === admin.id) {
    return errorResponse(
      "Anda tidak dapat menghapus akun sendiri.",
      403
    );
  }

  try {
    await withSerializableTransaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(${ADMIN_MUTATION_LOCK})`;

      const user = await tx.user.findUnique({
        where: { id },
        select: {
          id: true,
          role: true,
          supabaseAuthId: true,
          _count: {
            select: {
              complaints: true,
              assignments: true,
              notifications: true,
              mediaUploads: true,
            },
          },
        },
      });

      if (!user) {
        throw new UserNotFoundError();
      }

      const totalRelations =
        user._count.complaints +
        user._count.assignments +
        user._count.notifications +
        user._count.mediaUploads;

      if (totalRelations > 0) {
        throw new RelationBlockError();
      }

      if (user.role === "ADMIN") {
        const adminCount = await tx.user.count({
          where: {
            role: "ADMIN",
          },
        });

        if (adminCount <= 1) {
          throw new AdminProtectionError();
        }
      }

      // Hapus profil lebih dahulu di dalam transaksi. Jika relasi
      // ternyata muncul, kegagalan FK terjadi sebelum Auth disentuh.
      // Bila penghapusan Auth gagal, pelemparan error membatalkan
      // transaksi sehingga profil tetap utuh.
      await tx.user.delete({
        where: { id },
      });

      if (user.supabaseAuthId) {
        try {
          await deleteAuthUser(user.supabaseAuthId);
        } catch (error) {
          console.error(
            "DELETE PENGGUNA AUTH:",
            supabaseErrorMessage(error)
          );
          throw new AuthDeleteError();
        }
      }
    });

    return successResponse({
      message: "Pengguna berhasil dihapus.",
    });
  } catch (error) {
    if (error instanceof AdminProtectionError) {
      return errorResponse(
        "Admin terakhir tidak dapat dihapus.",
        409
      );
    }

    if (error instanceof RelationBlockError) {
      return errorResponse(
        "Pengguna tidak dapat dihapus karena masih memiliki riwayat pengaduan, tugas, notifikasi, atau media.",
        409
      );
    }

    if (error instanceof UserNotFoundError) {
      return errorResponse(
        "Pengguna tidak ditemukan.",
        404
      );
    }

    if (error instanceof AuthDeleteError) {
      return errorResponse(
        "Gagal menghapus akun autentikasi. Profil pengguna tidak dihapus.",
        500
      );
    }

    if (isForeignKeyError(error)) {
      return errorResponse(
        "Pengguna tidak dapat dihapus karena masih memiliki riwayat pengaduan, tugas, notifikasi, atau media.",
        409
      );
    }

    console.error("DELETE PENGGUNA DB:", error);

    return errorResponse(
      "Gagal menyelesaikan penghapusan pengguna. Silakan ulangi prosesnya.",
      500
    );
  }
}
