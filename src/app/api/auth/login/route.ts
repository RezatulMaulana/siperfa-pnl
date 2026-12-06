
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function response(message: string, status: number) {
  return NextResponse.json(
    { message },
    {
      status,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return response("Format permintaan tidak valid.", 400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return response("Data login tidak valid.", 400);
    }

    const data = body as Record<string, unknown>;

    const email =
      typeof data.email === "string"
        ? data.email.trim().toLowerCase()
        : "";

    const password =
      typeof data.password === "string"
        ? data.password
        : "";

    if (!email || !password) {
      return response("Email dan password wajib diisi.", 400);
    }

    if (
      email.length > 254 ||
      password.length > 128 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return response("Email atau password tidak valid.", 400);
    }

    const supabase = await createClient();

    const { data: authData, error } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (error || !authData.user) {
      if (error?.code === "email_not_confirmed") {
        return response(
          "Verifikasi email terlebih dahulu sebelum masuk.",
          403
        );
      }

      return response("Email atau password salah.", 401);
    }

    if (!authData.user.email_confirmed_at) {
      await supabase.auth.signOut();
      return response(
        "Verifikasi email terlebih dahulu sebelum masuk.",
        403
      );
    }

    const user = await prisma.user.findUnique({
      where: {
        supabaseAuthId: authData.user.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    if (!user) {
      await supabase.auth.signOut();
      return response(
        "Profil akun tidak ditemukan. Hubungi administrator.",
        403
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Login berhasil.",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("LOGIN ERROR:", error);

    return response(
      "Terjadi kesalahan saat memproses login.",
      500
    );
  }
}
