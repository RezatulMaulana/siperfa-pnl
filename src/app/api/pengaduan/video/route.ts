import { get } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return new NextResponse("Silakan login", { status: 401 });
    }

    const pathname = req.nextUrl.searchParams.get("pathname");

    if (
      !pathname ||
      !pathname.startsWith("pengaduan/") ||
      pathname.includes("..")
    ) {
      return new NextResponse("Video tidak valid", { status: 400 });
    }

    const videoUrl = `/api/pengaduan/video?pathname=${encodeURIComponent(
      pathname
    )}`;

    const complaint = await prisma.complaint.findFirst({
      where: { videoUrl },
      select: {
        reporterId: true,
        technicianId: true,
      },
    });

    if (!complaint) {
      return new NextResponse("Video tidak ditemukan", { status: 404 });
    }

    const allowed =
      user.role === "ADMIN" ||
      user.role === "DOSEN" ||
      (user.role === "MAHASISWA" && complaint.reporterId === user.id) ||
      (user.role === "TEKNISI" && complaint.technicianId === user.id);

    if (!allowed) {
      return new NextResponse("Akses ditolak", { status: 403 });
    }

    const blob = await get(pathname, { access: "private" });

    if (!blob || blob.statusCode !== 200) {
      return new NextResponse("Video tidak ditemukan", { status: 404 });
    }

    return new NextResponse(blob.stream, {
      headers: {
        "Content-Type": blob.blob.contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-cache",
        ETag: blob.blob.etag,
      },
    });
  } catch (error) {
    console.error("BACA VIDEO PENGADUAN:", error);

    return new NextResponse("Gagal membaca video", { status: 500 });
  }
}
