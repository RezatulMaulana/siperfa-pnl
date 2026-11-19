
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const response = NextResponse.json(
      {
        success: true,
        message: "Berhasil keluar dari akun.",
      },
      { status: 200 }
    );

    response.cookies.set("siperfa-token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
      expires: new Date(0),
    });

    response.headers.set(
      "Cache-Control",
      "no-store, max-age=0"
    );

    return response;
  } catch (error) {
    console.error("LOGOUT ERROR:", error);

    return NextResponse.json(
      { message: "Gagal memproses logout." },
      { status: 500 }
    );
  }
}
