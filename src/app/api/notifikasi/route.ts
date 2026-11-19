
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

async function getUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) return null;

  const payload = await verifyToken(token);

  if (
    !payload ||
    typeof payload.id !== "string" ||
    typeof payload.role !== "string"
  ) {
    return null;
  }

  return {
    id: payload.id,
    role: payload.role,
  };
}

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ message }, { status });
}

async function readBody(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new Error("Format JSON tidak valid.");
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Data permintaan tidak valid.");
  }

  return body as Record<string, unknown>;
}

// GET: mengambil notifikasi milik pengguna yang login.
export async function GET() {
  try {
    const user = await getUser();

    if (!user) {
      return errorResponse("Silakan login terlebih dahulu.", 401);
    }

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: {
          userId: user.id,
        },
        include: {
          complaint: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),

      prisma.notification.count({
        where: {
          userId: user.id,
          isRead: false,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error("GET NOTIFIKASI ERROR:", error);

    return errorResponse("Gagal mengambil data notifikasi.", 500);
  }
}

// PATCH: menandai notifikasi sudah dibaca.
export async function PATCH(request: NextRequest) {
  const user = await getUser();

  if (!user) {
    return errorResponse("Silakan login terlebih dahulu.", 401);
  }

  let body: Record<string, unknown>;

  try {
    body = await readBody(request);
  } catch (error) {
    return errorResponse(
      error instanceof Error
        ? error.message
        : "Data permintaan tidak valid.",
      400
    );
  }

  try {
    // Tandai seluruh notifikasi milik akun sendiri.
    if (body.markAll === true) {
      const result = await prisma.notification.updateMany({
        where: {
          userId: user.id,
          isRead: false,
        },
        data: {
          isRead: true,
        },
      });

      return NextResponse.json({
        success: true,
        message: "Semua notifikasi berhasil ditandai sudah dibaca.",
        updatedCount: result.count,
      });
    }

    // Tandai satu notifikasi milik akun sendiri.
    if (
      typeof body.notificationId !== "string" ||
      !body.notificationId.trim() ||
      body.notificationId.length > 100
    ) {
      return errorResponse("ID notifikasi tidak valid.", 400);
    }

    const result = await prisma.notification.updateMany({
      where: {
        id: body.notificationId.trim(),
        userId: user.id,
      },
      data: {
        isRead: true,
      },
    });

    if (result.count === 0) {
      return errorResponse("Notifikasi tidak ditemukan.", 404);
    }

    return NextResponse.json({
      success: true,
      message: "Notifikasi berhasil ditandai sudah dibaca.",
    });
  } catch (error) {
    console.error("PATCH NOTIFIKASI ERROR:", error);

    return errorResponse("Gagal memperbarui notifikasi.", 500);
  }
}
