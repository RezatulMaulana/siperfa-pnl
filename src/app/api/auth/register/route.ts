import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function response(message: string, status: number) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return response("Data pendaftaran tidak valid.", 400);
    }

    const data = body as Record<string, unknown>;
    const name = typeof data.name === "string" ? data.name.trim() : "";
    const email = typeof data.email === "string"
      ? data.email.trim().toLowerCase()
      : "";
    const password = typeof data.password === "string" ? data.password : "";

    if (!name || !email || !password) {
      return response("Nama, email, dan password wajib diisi.", 400);
    }

    if (name.length > 100 || email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return response("Nama atau email tidak valid.", 400);
    }

    if (password.length < 8 || password.length > 128) {
      return response("Password harus terdiri dari 8 sampai 128 karakter.", 400);
    }

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return response("Email sudah terdaftar.", 409);
    }

    const supabase = await createClient();
    const { data: authData, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${request.nextUrl.origin}/auth/callback`,
        data: { name },
      },
    });

    if (error || !authData.user) {
      console.error("SUPABASE SIGNUP ERROR:", error?.message);
      return response("Pendaftaran gagal. Periksa email atau coba kembali.", 400);
    }

    if (!authData.user.identities?.length) {
      return response("Email sudah terdaftar.", 409);
    }

    try {
      await prisma.user.create({
        data: {
          name,
          email,
          password: null,
          supabaseAuthId: authData.user.id,
          role: Role.MAHASISWA,
        },
      });
    } catch (dbError) {
      try {
        const admin = createAdminClient();
        await admin.auth.admin.deleteUser(authData.user.id);
      } catch (cleanupError) {
        console.error("SIGNUP CLEANUP ERROR:", cleanupError);
      }

      throw dbError;
    }

    return NextResponse.json(
      {
        success: true,
        message: "Pendaftaran berhasil. Periksa email untuk verifikasi akun.",
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("REGISTER ERROR:", error);
    return response("Terjadi kesalahan saat pendaftaran.", 500);
  }
}