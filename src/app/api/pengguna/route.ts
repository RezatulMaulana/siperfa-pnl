
import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const validRoles = [
  "ADMIN",
  "MAHASISWA",
  "DOSEN",
  "TEKNISI",
] as const;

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

function validateEmail(email: string) {
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Format email tidak valid.");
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

// GET: mengambil seluruh pengguna khusus Admin.
export async function GET() {
  try {
    const auth = await requireAdmin();

    if (auth.response) {
      return auth.response;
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

    return successResponse({ users });
  } catch (error) {
    console.error("GET PENGGUNA:", error);

    return errorResponse(
      "Gagal mengambil data pengguna.",
      500
    );
  }
}

// POST: menambahkan pengguna.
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

    if (
      password.length < 8 ||
      password.length > 128
    ) {
      throw new Error(
        "Password harus terdiri dari 8 sampai 128 karakter."
      );
    }

    if (!validateRole(role)) {
      throw new Error("Role pengguna tidak valid.");
    }
  } catch (error) {
    return validationResponse(error);
  }

  try {
    const hashedPassword = await hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role as Role,
      },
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
    });

    return successResponse(
      {
        message: "Pengguna berhasil ditambahkan.",
        user,
      },
      201
    );
  } catch (error) {
    console.error("POST PENGGUNA:", error);

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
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

// PATCH: mengubah data atau password pengguna.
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

    if (id.length > 100) {
      throw new Error("ID pengguna tidak valid.");
    }

    if (name.length > 100) {
      throw new Error(
        "Nama maksimal 100 karakter."
      );
    }

    validateEmail(email);

    if (!validateRole(role)) {
      throw new Error("Role pengguna tidak valid.");
    }

    if (
      password &&
      (password.length < 8 || password.length > 128)
    ) {
      throw new Error(
        "Password harus terdiri dari 8 sampai 128 karakter."
      );
    }
  } catch (error) {
    return validationResponse(error);
  }

  try {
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

    const emailOwner = await prisma.user.findUnique({
      where: { email },
    });

    if (emailOwner && emailOwner.id !== id) {
      return errorResponse(
        "Email sudah digunakan pengguna lain.",
        409
      );
    }

    // Lindungi Admin terakhir agar sistem tidak kehilangan
    // seluruh akun yang memiliki hak akses Admin.
    if (
      existing.role === "ADMIN" &&
      role !== "ADMIN"
    ) {
      const adminCount = await prisma.user.count({
        where: {
          role: "ADMIN",
        },
      });

      if (adminCount <= 1) {
        return errorResponse(
          "Admin terakhir tidak dapat diturunkan role-nya.",
          409
        );
      }
    }

    const data: {
      name: string;
      email: string;
      role: Role;
      password?: string;
    } = {
      name,
      email,
      role: role as Role,
    };

    if (password) {
      data.password = await hash(password, 12);
    }

    const user = await prisma.user.update({
      where: { id },
      data,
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
    });

    return successResponse({
      message: password
        ? "Data dan password pengguna berhasil diperbarui."
        : "Data pengguna berhasil diperbarui.",
      user,
    });
  } catch (error) {
    console.error("PATCH PENGGUNA:", error);

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return errorResponse(
        "Email sudah digunakan pengguna lain.",
        409
      );
    }

    return errorResponse(
      "Gagal memperbarui pengguna.",
      500
    );
  }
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

    if (id.length > 100) {
      throw new Error("ID pengguna tidak valid.");
    }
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
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            complaints: true,
            assignments: true,
            notifications: true,
          },
        },
      },
    });

    if (!user) {
      return errorResponse(
        "Pengguna tidak ditemukan.",
        404
      );
    }

    // Jangan izinkan penghapusan Admin terakhir.
    if (user.role === "ADMIN") {
      const adminCount = await prisma.user.count({
        where: {
          role: "ADMIN",
        },
      });

      if (adminCount <= 1) {
        return errorResponse(
          "Admin terakhir tidak dapat dihapus.",
          409
        );
      }
    }

    const totalRelations =
      user._count.complaints +
      user._count.assignments +
      user._count.notifications;

    if (totalRelations > 0) {
      return errorResponse(
        "Pengguna tidak dapat dihapus karena masih memiliki riwayat pengaduan, tugas, atau notifikasi.",
        409
      );
    }

    await prisma.user.delete({
      where: { id },
    });

    return successResponse({
      message: "Pengguna berhasil dihapus.",
    });
  } catch (error) {
    console.error("DELETE PENGGUNA:", error);

    return errorResponse(
      "Gagal menghapus pengguna.",
      500
    );
  }
}
