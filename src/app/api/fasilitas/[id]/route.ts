
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("siperfa-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const user = await verifyToken(token);

    if (
      !user ||
      user.role !== "ADMIN" ||
      typeof user.id !== "string"
    ) {
      return NextResponse.json(
        { message: "Akses ditolak." },
        { status: 403 }
      );
    }

    const params = await context.params;
    const id =
      typeof params.id === "string" ? params.id.trim() : "";

    if (!id || id.length > 100) {
      return NextResponse.json(
        { message: "ID fasilitas tidak valid." },
        { status: 400 }
      );
    }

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
      return NextResponse.json(
        { message: "Fasilitas tidak ditemukan." },
        { status: 404 }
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
    console.error("GET detail fasilitas:", error);

    return NextResponse.json(
      { message: "Gagal mengambil detail fasilitas." },
      { status: 500 }
    );
  }
}
