import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    if (user.role !== "DOSEN") {
      return NextResponse.json(
        { message: "Akses ditolak." },
        { status: 403 }
      );
    }

    const [
      total,
      menunggu,
      diproses,
      selesai,
      ditolak,
      recentComplaints,
    ] = await Promise.all([
      prisma.complaint.count(),
      prisma.complaint.count({ where: { status: "MENUNGGU" } }),
      prisma.complaint.count({ where: { status: "DIPROSES" } }),
      prisma.complaint.count({ where: { status: "SELESAI" } }),
      prisma.complaint.count({ where: { status: "DITOLAK" } }),
      prisma.complaint.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          reporter: {
            select: { name: true },
          },
          facility: {
            select: { name: true },
          },
        },
      }),
    ]);

    return NextResponse.json(
      {
        total,
        menunggu,
        diproses,
        selesai,
        ditolak,
        recentComplaints,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("DOSEN DASHBOARD ERROR:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data Dashboard Dosen." },
      { status: 500 }
    );
  }
}
