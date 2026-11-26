
import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import type { Prisma } from "@prisma/client";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedStatuses = [
  "MENUNGGU",
  "DIPROSES",
  "SELESAI",
  "DITOLAK",
] as const;

const allowedPriorities = [
  "RENDAH",
  "SEDANG",
  "TINGGI",
  "DARURAT",
] as const;

type Status = (typeof allowedStatuses)[number];

type ActivityInput = {
  complaintId: string;
  title: string;
  description: string;
  type: string;
  actorName: string;
  actorRole: string;
};

type UpdateData = {
  status?: Status;
  technicianId?: string | null;
  response?: string | null;
  technicianReport?: string | null;
};

function jsonError(message: string, status: number) {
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

// Mengambil nama pengguna yang sedang login.
async function getActorName(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true },
  });

  return user?.name || "Pengguna";
}

// Notifikasi tidak menggagalkan proses utama.
async function createNotification(
  userId: string,
  complaintId: string,
  title: string,
  message: string,
  type: string
) {
  try {
    await prisma.notification.create({
      data: {
        userId,
        complaintId,
        title,
        message,
        type,
      },
    });
  } catch (error) {
    console.error("GAGAL MEMBUAT NOTIFIKASI:", error);
  }
}

// Menyimpan riwayat aktivitas.
async function createActivity(data: ActivityInput) {
  try {
    await prisma.complaintActivity.create({
      data,
    });
  } catch (error) {
    console.error("GAGAL MENYIMPAN AKTIVITAS:", error);
  }
}

function getStatusLabel(status: string) {
  const labels: Record<string, string> = {
    MENUNGGU: "Menunggu",
    DIPROSES: "Sedang diproses",
    SELESAI: "Selesai",
    DITOLAK: "Ditolak",
  };

  return labels[status] || status;
}

// Memeriksa tanda tangan file, bukan hanya MIME dari browser.
function validateImageSignature(
  bytes: Buffer,
  mimeType: string
): boolean {
  if (mimeType === "image/jpeg") {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes.subarray(0, 8).equals(
        Buffer.from([
          0x89, 0x50, 0x4e, 0x47,
          0x0d, 0x0a, 0x1a, 0x0a,
        ])
      )
    );
  }

  if (mimeType === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP"
    );
  }

  return false;
}

// GET: Mengambil daftar pengaduan sesuai hak akses.
export async function GET() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return jsonError(
        "Silakan login terlebih dahulu.",
        401
      );
    }

    const where: Prisma.ComplaintWhereInput = {};

    if (user.role === "TEKNISI") {
      where.technicianId = user.id;
    } else if (user.role !== "ADMIN") {
      where.reporterId = user.id;
    }

    const data = await prisma.complaint.findMany({
      where,
      include: {
        reporter: {
          select: {
            id: true,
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
        facility: true,
        activities: { orderBy: { createdAt: "asc" } },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("GET PENGADUAN:", error);

    return jsonError(
      "Gagal mengambil data pengaduan.",
      500
    );
  }
}

// POST: Mahasiswa membuat pengaduan.
export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return jsonError(
        "Silakan login terlebih dahulu.",
        401
      );
    }

    if (user.role !== "MAHASISWA") {
      return jsonError(
        "Hanya mahasiswa yang dapat membuat pengaduan.",
        403
      );
    }

    const form = await req.formData();

    const getText = (key: string) => {
      const value = form.get(key);
      return typeof value === "string" ? value.trim() : "";
    };

    const title = getText("title");
    const category = getText("category");
    const description = getText("description");
    const location = getText("location");
    const priority = getText("priority") || "SEDANG";
    const photo = form.get("photo");
    const video = form.get("video");

    if (!title || !category || !description || !location) {
      return jsonError(
        "Semua kolom wajib harus diisi.",
        400
      );
    }

    if (
      title.length > 150 ||
      category.length > 100 ||
      description.length > 5000 ||
      location.length > 200
    ) {
      return jsonError(
        "Batas karakter terlampaui. Judul maksimal 150, kategori 100, deskripsi 5000, dan lokasi 200 karakter.",
        400
      );
    }

    if (
      !allowedPriorities.includes(
        priority as (typeof allowedPriorities)[number]
      )
    ) {
      return jsonError(
        "Prioritas tidak valid.",
        400
      );
    }

    let photoUrl: string | null = null;

    if (photo !== null) {
      if (!(photo instanceof File)) {
        return jsonError(
          "Format data foto tidak valid.",
          400
        );
      }

      if (photo.size > 0) {
        const allowedTypes = [
          "image/jpeg",
          "image/png",
          "image/webp",
        ];

        if (!allowedTypes.includes(photo.type)) {
          return jsonError(
            "Foto harus berformat JPG, PNG, atau WEBP.",
            400
          );
        }

        if (photo.size > 4 * 1024 * 1024) {
          return jsonError(
            "Ukuran foto maksimal 4 MB.",
            400
          );
        }

        const bytes = Buffer.from(
          await photo.arrayBuffer()
        );

        if (!validateImageSignature(bytes, photo.type)) {
          return jsonError(
            "Isi file tidak sesuai dengan format gambar yang dipilih.",
            400
          );
        }

        const extension =
          photo.type === "image/png"
            ? ".png"
            : photo.type === "image/webp"
              ? ".webp"
              : ".jpg";

        const fileName = `${randomUUID()}${extension}`;
        const blob = await put(`pengaduan/${fileName}`, bytes, {
          access: "private",
          contentType: photo.type,
        });
        photoUrl = `/api/pengaduan/foto?pathname=${encodeURIComponent(blob.pathname)}`;
      }
    }

    let videoUrl: string | null = null;

    if (video !== null) {
      if (!(video instanceof File)) {
        return jsonError("Format data video tidak valid.", 400);
      }

      if (video.size > 50 * 1024 * 1024) {
        return jsonError("Ukuran video maksimal 50 MB.", 400);
      }

      if (video.size > 0) {
        if (!["video/mp4", "video/webm", "video/quicktime"].includes(video.type)) {
          return jsonError("Video harus berformat MP4, WEBM, atau MOV.", 400);
        }

        const bytes = Buffer.from(await video.arrayBuffer());
        const extension =
          video.type === "video/webm"
            ? ".webm"
            : video.type === "video/quicktime"
              ? ".mov"
              : ".mp4";

        const fileName = `${randomUUID()}${extension}`;
        const blob = await put(`pengaduan-video/${fileName}`, bytes, {
          access: "private",
          contentType: video.type,
        });

        videoUrl = `/api/pengaduan/video?pathname=${encodeURIComponent(blob.pathname)}`;
      }
    }
    const complaint = await prisma.complaint.create({
      data: {
        title,
        category,
        description,
        location,
        priority,
        photoUrl,
        videoUrl,
        status: "MENUNGGU",
        reporterId: user.id,
      },
    });

    const actorName = await getActorName(user.id);

    await createActivity({
      complaintId: complaint.id,
      title: "Pengaduan dibuat",
      description: `${actorName} mengirim pengaduan "${complaint.title}". Pengaduan menunggu pemeriksaan admin.`,
      type: "CREATED",
      actorName,
      actorRole: user.role,
    });

    await createNotification(
      user.id,
      complaint.id,
      "Pengaduan berhasil dikirim",
      `Pengaduan "${complaint.title}" telah diterima dan sedang menunggu pemeriksaan admin.`,
      "INFO"
    );

    return NextResponse.json(
      {
        message: "Pengaduan berhasil dikirim.",
        data: complaint,
      },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("POST PENGADUAN:", error);

    return jsonError(
      "Gagal menyimpan pengaduan.",
      500
    );
  }
}

// PATCH: Admin dan teknisi memperbarui pengaduan.
export async function PATCH(req: NextRequest) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return jsonError(
        "Silakan login terlebih dahulu.",
        401
      );
    }

    if (!["ADMIN", "TEKNISI"].includes(user.role)) {
      return jsonError(
        "Anda tidak memiliki akses untuk mengubah pengaduan.",
        403
      );
    }

    let body: Record<string, unknown>;

    try {
      const parsed: unknown = await req.json();

      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        return jsonError(
          "Format data pengaduan tidak valid.",
          400
        );
      }

      body = parsed as Record<string, unknown>;
    } catch {
      return jsonError(
        "Format JSON tidak valid.",
        400
      );
    }

    const complaintId =
      typeof body.complaintId === "string"
        ? body.complaintId.trim()
        : "";

    if (!complaintId || complaintId.length > 100) {
      return jsonError(
        "ID pengaduan tidak valid.",
        400
      );
    }

    const existing = await prisma.complaint.findUnique({
      where: {
        id: complaintId,
      },
    });

    if (!existing) {
      return jsonError(
        "Pengaduan tidak ditemukan.",
        404
      );
    }

    const updateData: UpdateData = {};

    if (user.role === "ADMIN") {
      if (body.status !== undefined) {
        if (
          typeof body.status !== "string" ||
          !allowedStatuses.includes(body.status as Status)
        ) {
          return jsonError(
            "Status pengaduan tidak valid.",
            400
          );
        }

        updateData.status = body.status as Status;
      }

      if (body.technicianId !== undefined) {
        if (
          body.technicianId !== null &&
          typeof body.technicianId !== "string"
        ) {
          return jsonError(
            "ID teknisi tidak valid.",
            400
          );
        }

        const technicianId =
          typeof body.technicianId === "string"
            ? body.technicianId.trim()
            : "";

        if (technicianId) {
          if (technicianId.length > 100) {
            return jsonError(
              "ID teknisi tidak valid.",
              400
            );
          }

          const technician = await prisma.user.findUnique({
            where: {
              id: technicianId,
            },
            select: {
              id: true,
              role: true,
            },
          });

          if (
            !technician ||
            technician.role !== "TEKNISI"
          ) {
            return jsonError(
              "Akun teknisi tidak valid.",
              400
            );
          }

          updateData.technicianId = technician.id;
        } else {
          updateData.technicianId = null;
        }
      }

      if (body.response !== undefined) {
        if (
          body.response !== null &&
          typeof body.response !== "string"
        ) {
          return jsonError(
            "Format tanggapan admin tidak valid.",
            400
          );
        }

        const response =
          typeof body.response === "string"
            ? body.response.trim()
            : "";

        if (response.length > 5000) {
          return jsonError(
            "Tanggapan admin maksimal 5000 karakter.",
            400
          );
        }

        updateData.response = response || null;
      }

      if (body.technicianReport !== undefined) {
        return jsonError(
          "Admin tidak dapat mengubah laporan teknisi melalui kolom ini.",
          403
        );
      }
    }

    if (user.role === "TEKNISI") {
      if (existing.technicianId !== user.id) {
        return jsonError(
          "Anda tidak ditugaskan pada pengaduan ini.",
          403
        );
      }

      if (
        body.technicianId !== undefined ||
        body.response !== undefined
      ) {
        return jsonError(
          "Teknisi hanya dapat mengubah progres dan laporan pekerjaan.",
          403
        );
      }

      if (body.status !== undefined) {
        if (
          typeof body.status !== "string" ||
          !["DIPROSES", "SELESAI"].includes(body.status)
        ) {
          return jsonError(
            "Teknisi hanya dapat memilih Diproses atau Selesai.",
            400
          );
        }

        updateData.status = body.status as Status;
      }

      if (body.technicianReport !== undefined) {
        if (typeof body.technicianReport !== "string") {
          return jsonError(
            "Format laporan teknisi tidak valid.",
            400
          );
        }

        const report = body.technicianReport.trim();

        if (!report) {
          return jsonError(
            "Laporan hasil pekerjaan wajib diisi.",
            400
          );
        }

        if (report.length > 5000) {
          return jsonError(
            "Laporan maksimal 5000 karakter.",
            400
          );
        }

        updateData.technicianReport = report;
      }

      if (
        updateData.status === "SELESAI" &&
        !updateData.technicianReport &&
        !existing.technicianReport
      ) {
        return jsonError(
          "Isi laporan hasil pekerjaan sebelum menyelesaikan tugas.",
          400
        );
      }
    }

    if (Object.keys(updateData).length === 0) {
      return jsonError(
        "Tidak ada perubahan data.",
        400
      );
    }

    const complaint = await prisma.complaint.update({
      where: {
        id: complaintId,
      },
      data: updateData,
      include: {
        reporter: {
          select: {
            id: true,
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
        facility: true,
        activities: { orderBy: { createdAt: "asc" } },
      },
    });

    const actorName = await getActorName(user.id);

    // Aktivitas perubahan status.
    if (existing.status !== complaint.status) {
      let activityTitle = "Status pengaduan diperbarui";

      let activityDescription =
        `${actorName} mengubah status pengaduan "${complaint.title}" dari ${getStatusLabel(existing.status)} menjadi ${getStatusLabel(complaint.status)}.`;

      if (
        user.role === "TEKNISI" &&
        complaint.status === "DIPROSES"
      ) {
        activityTitle = "Teknisi memulai perbaikan";

        activityDescription =
          `${actorName} mulai menangani perbaikan pengaduan "${complaint.title}".`;
      }

      if (
        user.role === "TEKNISI" &&
        complaint.status === "SELESAI"
      ) {
        activityTitle = "Perbaikan selesai";

        activityDescription =
          `${actorName} telah menyelesaikan perbaikan pengaduan "${complaint.title}".`;
      }

      await createActivity({
        complaintId: complaint.id,
        title: activityTitle,
        description: activityDescription,
        type: "STATUS",
        actorName,
        actorRole: user.role,
      });

      await createNotification(
        complaint.reporterId,
        complaint.id,
        "Status pengaduan diperbarui",
        `Status pengaduan "${complaint.title}" sekarang: ${getStatusLabel(complaint.status)}.`,
        "STATUS"
      );
    }

    // Aktivitas penugasan teknisi.
    if (existing.technicianId !== complaint.technicianId) {
      const message = complaint.technician
        ? `Teknisi ${complaint.technician.name} telah ditugaskan untuk menangani pengaduan "${complaint.title}".`
        : `Penugasan teknisi untuk pengaduan "${complaint.title}" telah dibatalkan.`;

      await createActivity({
        complaintId: complaint.id,
        title: complaint.technician
          ? "Teknisi ditugaskan"
          : "Penugasan teknisi dibatalkan",
        description: message,
        type: "ASSIGNMENT",
        actorName,
        actorRole: user.role,
      });

      await createNotification(
        complaint.reporterId,
        complaint.id,
        "Informasi penugasan teknisi",
        message,
        "ASSIGNMENT"
      );
    }

    // Aktivitas tanggapan admin.
    if (
      user.role === "ADMIN" &&
      existing.response !== complaint.response
    ) {
      const responseMessage = complaint.response
        ? `Admin memberikan tanggapan untuk "${complaint.title}": ${complaint.response}`
        : `Tanggapan admin untuk "${complaint.title}" telah dihapus.`;

      await createActivity({
        complaintId: complaint.id,
        title: complaint.response
          ? "Admin memberikan tanggapan"
          : "Tanggapan admin dihapus",
        description: responseMessage,
        type: "RESPONSE",
        actorName,
        actorRole: user.role,
      });

      await createNotification(
        complaint.reporterId,
        complaint.id,
        "Tanggapan admin diperbarui",
        responseMessage,
        "RESPONSE"
      );
    }

    // Aktivitas laporan teknisi.
    if (
      existing.technicianReport !== complaint.technicianReport
    ) {
      await createActivity({
        complaintId: complaint.id,
        title: "Laporan pengerjaan diperbarui",
        description:
          `${actorName} memperbarui laporan pengerjaan untuk pengaduan "${complaint.title}".`,
        type: "REPORT",
        actorName,
        actorRole: user.role,
      });

      await createNotification(
        complaint.reporterId,
        complaint.id,
        "Laporan pengerjaan diperbarui",
        `Teknisi memperbarui laporan pengerjaan untuk "${complaint.title}".`,
        "REPORT"
      );
    }

    return NextResponse.json(
      {
        message: "Pengaduan berhasil diperbarui.",
        data: complaint,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("PATCH PENGADUAN:", error);

    return jsonError(
      "Gagal memperbarui pengaduan.",
      500
    );
  }
}




