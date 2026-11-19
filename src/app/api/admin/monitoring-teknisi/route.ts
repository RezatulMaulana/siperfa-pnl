
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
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
    // Memeriksa sesi dan role pengguna dari database.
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

    // Mengambil data teknisi dan tugas secara bersamaan.
    const [technicians, complaints] = await Promise.all([
      prisma.user.findMany({
        where: {
          role: "TEKNISI",
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
        orderBy: {
          name: "asc",
        },
      }),

      prisma.complaint.findMany({
        where: {
          technicianId: {
            not: null,
          },
        },
        select: {
          id: true,
          title: true,
          category: true,
          description: true,
          location: true,
          priority: true,
          status: true,
          technicianReport: true,
          response: true,
          createdAt: true,
          updatedAt: true,
          technicianId: true,
          reporter: {
            select: {
              name: true,
              email: true,
            },
          },
          technician: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          facility: {
            select: {
              name: true,
              location: true,
            },
          },
        },
        orderBy: {
          updatedAt: "desc",
        },
      }),
    ]);

    // Mengelompokkan tugas berdasarkan teknisi.
    const technicianData = technicians.map((technician) => {
      const assignedTasks = complaints.filter(
        (item) => item.technicianId === technician.id
      );

      return {
        id: technician.id,
        name: technician.name,
        email: technician.email,
        createdAt: technician.createdAt.toISOString(),

        total: assignedTasks.length,

        menunggu: assignedTasks.filter(
          (item) => item.status === "MENUNGGU"
        ).length,

        diproses: assignedTasks.filter(
          (item) => item.status === "DIPROSES"
        ).length,

        selesai: assignedTasks.filter(
          (item) => item.status === "SELESAI"
        ).length,

        ditolak: assignedTasks.filter(
          (item) => item.status === "DITOLAK"
        ).length,
      };
    });

    // Menyiapkan detail tugas untuk halaman monitoring Admin.
    const taskData = complaints.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      description: item.description,
      location: item.location,
      priority: item.priority,
      status: item.status,
      technicianReport: item.technicianReport,
      response: item.response,

      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),

      reporterName: item.reporter.name,
      reporterEmail: item.reporter.email,

      technicianId: item.technician?.id ?? "",
      technicianName:
        item.technician?.name ?? "Belum ditugaskan",
      technicianEmail: item.technician?.email ?? "",

      facilityName: item.facility?.name ?? "",
      facilityLocation: item.facility?.location ?? "",
    }));

    return NextResponse.json(
      {
        technicians: technicianData,
        tasks: taskData,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("MONITORING TEKNISI ERROR:", error);

    return errorResponse(
      "Terjadi kesalahan saat mengambil data monitoring teknisi.",
      500
    );
  }
}
