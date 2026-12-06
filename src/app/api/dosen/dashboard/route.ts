import { NextResponse } from "next/server";
import { getDosenDashboardOverview } from "@/lib/dashboard-queries";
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

    const overview = await getDosenDashboardOverview();

    return NextResponse.json(overview, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("DOSEN DASHBOARD ERROR:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data Dashboard Dosen." },
      { status: 500 }
    );
  }
}
