
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { prisma, connectPrismaWithRetry } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) {
    return NextResponse.json(
      { ok: false, message: "Belum login" },
      { status: 401 }
    );
  }

  const user = await verifyToken(token);

  if (!user || user.role !== "ADMIN") {
    return NextResponse.json(
      { ok: false, message: "Akses hanya untuk Admin" },
      { status: 403 }
    );
  }

  try {
    console.log("[ADMIN API TEST] Starting");

    await connectPrismaWithRetry();

    const totalPengaduan = await prisma.complaint.count();
    const menunggu = await prisma.complaint.count({
      where: { status: "MENUNGGU" },
    });
    const diproses = await prisma.complaint.count({
      where: { status: "DIPROSES" },
    });
    const selesai = await prisma.complaint.count({
      where: { status: "SELESAI" },
    });
    const ditolak = await prisma.complaint.count({
      where: { status: "DITOLAK" },
    });

    const fasilitas = await prisma.facility.count();
    const totalPengguna = await prisma.user.count();

    const pengaduanTerbaru = await prisma.complaint.findMany({
      include: {
        reporter: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    const seluruhPengaduan = await prisma.complaint.findMany({
      select: {
        category: true,
        createdAt: true,
      },
    });

    const aktivitasTerbaru =
      await prisma.complaintActivity.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
      });

    console.log("[ADMIN API TEST] All queries successful");

    return NextResponse.json({
      ok: true,
      message: "Semua query dashboard berhasil",
      statistics: {
        totalPengaduan,
        menunggu,
        diproses,
        selesai,
        ditolak,
        fasilitas,
        totalPengguna,
      },
      pengaduanTerbaru,
      seluruhPengaduan,
      aktivitasTerbaru,
    });
  } catch (error) {
    console.error("[ADMIN API TEST] Failed:", error);

    const err = error as {
      code?: string;
      message?: string;
    };

    return NextResponse.json(
      {
        ok: false,
        code: err.code ?? null,
        message: err.message ?? "Database error",
      },
      { status: 500 }
    );
  }
}
