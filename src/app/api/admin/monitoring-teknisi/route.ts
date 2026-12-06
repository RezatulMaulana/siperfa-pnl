import { NextResponse } from "next/server";
import { getAdminTechnicianMonitoring } from "@/lib/dashboard-queries";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

function errorResponse(message: string, status = 400) {
  return NextResponse.json(
    { message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function GET() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return errorResponse(
        "Sesi login tidak ditemukan. Silakan login kembali.",
        401
      );
    }

    if (user.role !== "ADMIN") {
      return errorResponse(
        "Anda tidak memiliki akses.",
        403
      );
    }

    const data = await getAdminTechnicianMonitoring();

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("MONITORING TEKNISI ERROR:", error);

    return errorResponse(
      "Terjadi kesalahan saat mengambil data monitoring teknisi.",
      500
    );
  }
}
