import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function response(message: string, status: number) {
  return NextResponse.json(
    { message },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return response("Format permintaan tidak valid.", 400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return response("Data pendaftaran tidak valid.", 400);
    }

    const data = body as Record<string, unknown>;

    const name =
      typeof data.name === "string" ? data.name.trim() : "";
    const email =
      typeof data.email === "string"
        ? data.email.trim().toLowerCase()
        : "";
    const password =
      typeof data.password === "string" ? data.password : "";

    if (!name || !email || !password) {
      return response("Nama, email, dan password wajib diisi.", 400);
    }

    if (name.length > 100) {
      return response("Nama maksimal 100 karakter.", 400);
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return response("Format email tidak valid.", 400);
    }

    if (password.length < 8 || password.length > 128) {
      return response(
        "Password harus terdiri dari 8 sampai 128 karakter.",
        400
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return response("Email sudah terdaftar. Gunakan email lain.", 409);
    }

    const hashedPassword = await hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: Role.MAHASISWA,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Pendaftaran berhasil. Silakan login.",
        user,
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return response("Email sudah terdaftar.", 409);
    }

    console.error("REGISTER ERROR:", error);
    return response("Terjadi kesalahan saat pendaftaran.", 500);
  }
}
