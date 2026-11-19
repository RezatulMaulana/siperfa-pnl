
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    // Memeriksa sesi login dan role terbaru dari database.
    const user = await getSessionUser();

    if (!user) {
      return errorResponse(
        "Silakan login terlebih dahulu.",
        401
      );
    }

    // Detail fasilitas hanya dapat diakses Admin.
    if (user.role !== "ADMIN") {
      return errorResponse("Akses ditolak.", 403);
    }

    // Mengambil ID fasilitas dari parameter URL.
    const params = await context.params;

    const id =
      typeof params.id === "string"
        ? params.id.trim()
        : "";

    if (!id || id.length > 100) {
      return errorResponse(
        "ID fasilitas tidak valid.",
        400
      );
    }

    // Mengambil detail fasilitas beserta riwayat pengaduan.
    const facility = await prisma.facility.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            complaints: true,
          },
        },
        complaints: {
          orderBy: {
            createdAt: "desc",
          },
          include: {
            reporter: {
              select: {
                name: true,
                email: true,
              },
            },
            technician: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!facility) {
      return errorResponse(
        "Fasilitas tidak ditemukan.",
        404
      );
    }

    return NextResponse.json(
      { facility },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("GET DETAIL FASILITAS:", error);

    return errorResponse(
      "Gagal mengambil detail fasilitas.",
      500
    );
  }
}
