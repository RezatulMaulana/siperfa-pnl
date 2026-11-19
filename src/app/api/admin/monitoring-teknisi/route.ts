
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("siperfa-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Sesi login tidak ditemukan." },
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
        { message: "Anda tidak memiliki akses." },
        { status: 403 }
      );
    }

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
      technicianName: item.technician?.name ?? "Belum ditugaskan",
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

    return NextResponse.json(
      {
        message:
          "Terjadi kesalahan saat mengambil data monitoring teknisi.",
      },
      { status: 500 }
    );
  }
}
