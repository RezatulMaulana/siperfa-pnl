
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const CATEGORIES = [
  "ELEKTRONIK",
  "PERABOT",
  "INSTALASI_LISTRIK",
  "INFRASTRUKTUR",
  "SANITASI",
  "PENDINGIN_RUANGAN",
  "LAINNYA",
] as const;

const CONDITIONS = [
  "BAIK",
  "RUSAK_RINGAN",
  "RUSAK_BERAT",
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

function readString(
  value: unknown,
  fieldName: string,
  required = false
): string {
  if (value === undefined || value === null) {
    if (required) {
      throw new Error(`${fieldName} wajib diisi.`);
    }

    return "";
  }

  if (typeof value !== "string") {
    throw new Error(`${fieldName} harus berupa teks.`);
  }

  const result = value.trim();

  if (required && !result) {
    throw new Error(`${fieldName} wajib diisi.`);
  }

  return result;
}

function normalizeInput(body: Record<string, unknown>) {
  const name = readString(
    body.name,
    "Nama fasilitas",
    true
  );

  const location = readString(
    body.location,
    "Lokasi",
    true
  );

  const category = (
    body.category === undefined
      ? "LAINNYA"
      : readString(body.category, "Kategori")
  ).toUpperCase();

  const condition = (
    body.condition === undefined
      ? "BAIK"
      : readString(body.condition, "Kondisi")
  ).toUpperCase();

  const description = readString(
    body.description,
    "Deskripsi"
  );

  if (name.length > 150) {
    throw new Error(
      "Nama fasilitas maksimal 150 karakter."
    );
  }

  if (location.length > 200) {
    throw new Error("Lokasi maksimal 200 karakter.");
  }

  if (description.length > 2000) {
    throw new Error(
      "Deskripsi maksimal 2000 karakter."
    );
  }

  if (
    !CATEGORIES.includes(
      category as (typeof CATEGORIES)[number]
    )
  ) {
    throw new Error("Kategori fasilitas tidak valid.");
  }

  if (
    !CONDITIONS.includes(
      condition as (typeof CONDITIONS)[number]
    )
  ) {
    throw new Error("Kondisi fasilitas tidak valid.");
  }

  return {
    name,
    category,
    location,
    condition,
    description: description || null,
  };
}

async function readBody(
  req: NextRequest
): Promise<Record<string, unknown>> {
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    throw new Error("Format JSON tidak valid.");
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    throw new Error("Format data tidak valid.");
  }

  return body as Record<string, unknown>;
}

function validationError(error: unknown) {
  return errorResponse(
    error instanceof Error
      ? error.message
      : "Data yang dikirim tidak valid.",
    400
  );
}

// GET: mengambil seluruh fasilitas khusus Admin.
export async function GET() {
  try {
    const auth = await requireAdmin();

    if (auth.response) {
      return auth.response;
    }

    const facilities = await prisma.facility.findMany({
      include: {
        _count: {
          select: {
            complaints: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(
      { facilities },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("GET FASILITAS:", error);

    return errorResponse(
      "Gagal mengambil data fasilitas.",
      500
    );
  }
}

// POST: menambahkan fasilitas.
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdmin();

    if (auth.response) {
      return auth.response;
    }

    let data;

    try {
      const body = await readBody(req);
      data = normalizeInput(body);
    } catch (error) {
      return validationError(error);
    }

    const facility = await prisma.facility.create({
      data,
      include: {
        _count: {
          select: {
            complaints: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Fasilitas berhasil ditambahkan.",
        facility,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("POST FASILITAS:", error);

    return errorResponse(
      "Gagal menambahkan fasilitas.",
      500
    );
  }
}

// PATCH: memperbarui fasilitas.
export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAdmin();

    if (auth.response) {
      return auth.response;
    }

    let id: string;
    let data;

    try {
      const body = await readBody(req);

      id = readString(
        body.id,
        "ID fasilitas",
        true
      );

      if (id.length > 100) {
        throw new Error("ID fasilitas tidak valid.");
      }

      data = normalizeInput(body);
    } catch (error) {
      return validationError(error);
    }

    const existing = await prisma.facility.findUnique({
      where: { id },
    });

    if (!existing) {
      return errorResponse(
        "Fasilitas tidak ditemukan.",
        404
      );
    }

    const facility = await prisma.facility.update({
      where: { id },
      data,
      include: {
        _count: {
          select: {
            complaints: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Fasilitas berhasil diperbarui.",
        facility,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("PATCH FASILITAS:", error);

    return errorResponse(
      "Gagal memperbarui fasilitas.",
      500
    );
  }
}

// DELETE: menghapus fasilitas.
export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAdmin();

    if (auth.response) {
      return auth.response;
    }

    let id: string;

    try {
      const body = await readBody(req);

      id = readString(
        body.id,
        "ID fasilitas",
        true
      );

      if (id.length > 100) {
        throw new Error("ID fasilitas tidak valid.");
      }
    } catch (error) {
      return validationError(error);
    }

    const facility = await prisma.facility.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            complaints: true,
          },
        },
      },
    });

    if (!facility) {
      return errorResponse(
        "Fasilitas tidak ditemukan.",
        404
      );
    }

    if (facility._count.complaints > 0) {
      return errorResponse(
        "Fasilitas tidak dapat dihapus karena masih memiliki riwayat pengaduan.",
        400
      );
    }

    await prisma.facility.delete({
      where: { id },
    });

    return NextResponse.json(
      {
        message: "Fasilitas berhasil dihapus.",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("DELETE FASILITAS:", error);

    return errorResponse(
      "Gagal menghapus fasilitas.",
      500
    );
  }
}
