import { NextResponse } from "next/server";
import { getAdminDashboardOverview } from "@/lib/dashboard-queries";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json(
      { ok: false, message: "Belum login" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { ok: false, message: "Akses hanya untuk Admin" },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const [overview, seluruhPengaduan] = await Promise.all([
      getAdminDashboardOverview(),
      prisma.complaint.findMany({
        select: {
          category: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json(
      {
        ok: true,
        message: "Semua query dashboard berhasil",
        statistics: overview.statistics,
        pengaduanTerbaru: overview.pengaduanTerbaru,
        seluruhPengaduan,
        aktivitasTerbaru: overview.aktivitasTerbaru,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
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
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
