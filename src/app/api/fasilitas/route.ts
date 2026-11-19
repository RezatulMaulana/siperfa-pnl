
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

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

async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) return false;

  const payload = await verifyToken(token);

  return (
    !!payload &&
    typeof payload.id === "string" &&
    typeof payload.role === "string" &&
    payload.role === "ADMIN"
  );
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
  const name = readString(body.name, "Nama fasilitas", true);
  const location = readString(body.location, "Lokasi", true);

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
    throw new Error("Nama fasilitas maksimal 150 karakter.");
  }

  if (location.length > 200) {
    throw new Error("Lokasi maksimal 200 karakter.");
  }

  if (description.length > 2000) {
    throw new Error("Deskripsi maksimal 2000 karakter.");
  }

  if (!CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
    throw new Error("Kategori fasilitas tidak valid.");
  }

  if (!CONDITIONS.includes(condition as (typeof CONDITIONS)[number])) {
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

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Format data tidak valid.");
  }

  return body as Record<string, unknown>;
}

function validationError(error: unknown) {
  return NextResponse.json(
    {
      message:
        error instanceof Error
          ? error.message
          : "Data yang dikirim tidak valid.",
    },
    { status: 400 }
  );
}

// GET: mengambil seluruh fasilitas khusus Admin.
export async function GET() {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { message: "Akses ditolak." },
        { status: 403 }
      );
    }

    const facilities = await prisma.facility.findMany({
      include: {
        _count: {
          select: { complaints: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ facilities });
  } catch (error) {
    console.error("GET FASILITAS:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data fasilitas." },
      { status: 500 }
    );
  }
}

// POST: menambahkan fasilitas.
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { message: "Akses ditolak." },
      { status: 403 }
    );
  }

  let data;

  try {
    const body = await readBody(req);
    data = normalizeInput(body);
  } catch (error) {
    return validationError(error);
  }

  try {
    const facility = await prisma.facility.create({
      data,
      include: {
        _count: {
          select: { complaints: true },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Fasilitas berhasil ditambahkan.",
        facility,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST FASILITAS:", error);

    return NextResponse.json(
      { message: "Gagal menambahkan fasilitas." },
      { status: 500 }
    );
  }
}

// PATCH: memperbarui fasilitas.
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { message: "Akses ditolak." },
      { status: 403 }
    );
  }

  let id: string;
  let data;

  try {
    const body = await readBody(req);
    id = readString(body.id, "ID fasilitas", true);
    data = normalizeInput(body);
  } catch (error) {
    return validationError(error);
  }

  try {
    const existing = await prisma.facility.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { message: "Fasilitas tidak ditemukan." },
        { status: 404 }
      );
    }

    const facility = await prisma.facility.update({
      where: { id },
      data,
      include: {
        _count: {
          select: { complaints: true },
        },
      },
    });

    return NextResponse.json({
      message: "Fasilitas berhasil diperbarui.",
      facility,
    });
  } catch (error) {
    console.error("PATCH FASILITAS:", error);

    return NextResponse.json(
      { message: "Gagal memperbarui fasilitas." },
      { status: 500 }
    );
  }
}

// DELETE: menghapus fasilitas.
export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { message: "Akses ditolak." },
      { status: 403 }
    );
  }

  let id: string;

  try {
    const body = await readBody(req);
    id = readString(body.id, "ID fasilitas", true);
  } catch (error) {
    return validationError(error);
  }

  try {
    const facility = await prisma.facility.findUnique({
      where: { id },
      include: {
        _count: {
          select: { complaints: true },
        },
      },
    });

    if (!facility) {
      return NextResponse.json(
        { message: "Fasilitas tidak ditemukan." },
        { status: 404 }
      );
    }

    if (facility._count.complaints > 0) {
      return NextResponse.json(
        {
          message:
            "Fasilitas tidak dapat dihapus karena masih memiliki riwayat pengaduan.",
        },
        { status: 400 }
      );
    }

    await prisma.facility.delete({
      where: { id },
    });

    return NextResponse.json({
      message: "Fasilitas berhasil dihapus.",
    });
  } catch (error) {
    console.error("DELETE FASILITAS:", error);

    return NextResponse.json(
      { message: "Gagal menghapus fasilitas." },
      { status: 500 }
    );
  }
}
