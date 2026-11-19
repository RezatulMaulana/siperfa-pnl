
import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";

const roleRoutes: Record<string, string> = {
  ADMIN: "/admin",
  MAHASISWA: "/mahasiswa",
  DOSEN: "/dosen",
  TEKNISI: "/teknisi",
};

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;

  const requiredRole = Object.keys(roleRoutes).find((role) =>
    pathname.startsWith(roleRoutes[role])
  );

  // Halaman di luar area dashboard tidak diperiksa middleware ini.
  if (!requiredRole) {
    return NextResponse.next();
  }

  const token = req.cookies.get("siperfa-token")?.value;

  // Pengguna belum login.
  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Verifikasi keaslian dan masa berlaku token.
  const payload = await verifyToken(token);

  if (!payload || typeof payload.role !== "string" || !payload.id) {
    const response = NextResponse.redirect(new URL("/login", req.url));
    response.cookies.delete("siperfa-token");
    return response;
  }

  // Role pengguna tidak sesuai dengan halaman yang diakses.
  const destination = roleRoutes[payload.role];

  if (!destination) {
    const response = NextResponse.redirect(new URL("/login", req.url));
    response.cookies.delete("siperfa-token");
    return response;
  }

  if (payload.role !== requiredRole) {
    return NextResponse.redirect(new URL(destination, req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/mahasiswa/:path*",
    "/dosen/:path*",
    "/teknisi/:path*",
  ],
};
