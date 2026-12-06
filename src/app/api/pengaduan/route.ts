
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildComplaintMediaUrl,
  cleanupComplaintMedia,
  computeMediaChecksum,
  isRequestBodyTooLargeError,
  MAX_COMPLAINT_UPLOAD_BODY_BYTES,
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  MediaValidationError,
  partitionComplaintMedia,
  sanitizeOriginalMediaName,
  uploadComplaintMediaPair,
  validateComplaintMediaExtension,
  validateComplaintMediaFile,
  type ComplaintMediaUploadInput,
  type UploadedComplaintMedia,
} from "@/lib/complaint-media";
import {
  COMPLAINT_MEDIA_BUCKET,
  deleteComplaintMedia,
  uploadComplaintMedia,
} from "@/lib/supabase/storage";
import { getSessionUser } from "@/lib/session";
import {
  buildComplaintListWhere,
  validateComplaintCreateAuthorization,
  validateTechnicianComplaintPatch,
} from "@/lib/technician-policy";
import type { Prisma } from "@prisma/client";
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

class TransactionPolicyError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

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

const complaintInclude = {
  reporter: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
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
  activities: { orderBy: { createdAt: "asc" as const } },
  media: {
    orderBy: { createdAt: "asc" as const },
    include: {
      uploadedBy: {
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
    },
  },
};

function formatComplaintResponse<
  T extends {
    id: string;
    photoUrl: string | null;
    videoUrl: string | null;
    createdAt: Date | string;
    reporter?: { id?: string; name?: string | null; role?: string | null } | null;
    media?: Parameters<typeof partitionComplaintMedia>[0]["media"];
  },
>(complaint: T) {
  const { beforeMedia, afterMedia } = partitionComplaintMedia(complaint);
  return {
    ...complaint,
    beforeMedia,
    afterMedia,
  };
}

// GET: Mengambil daftar pengaduan sesuai hak akses.
export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return jsonError(
        "Silakan login terlebih dahulu.",
        401
      );
    }

    const where: Prisma.ComplaintWhereInput = buildComplaintListWhere(user);

    const rawLimit = req.nextUrl.searchParams.get("limit");
    const rawOffset = req.nextUrl.searchParams.get("offset");
    const parsedLimit = rawLimit ? Number.parseInt(rawLimit, 10) : NaN;
    const parsedOffset = rawOffset ? Number.parseInt(rawOffset, 10) : NaN;

    const take =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 500)
        : undefined;
    const skip =
      Number.isFinite(parsedOffset) && parsedOffset >= 0
        ? parsedOffset
        : undefined;

    const data = await prisma.complaint.findMany({
      where,
      include: complaintInclude,
      orderBy: {
        createdAt: "desc",
      },
      ...(take !== undefined ? { take } : {}),
      ...(skip !== undefined ? { skip } : {}),
    });

    return NextResponse.json(data.map(formatComplaintResponse), {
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

// POST: Mahasiswa atau Dosen membuat pengaduan.
export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return jsonError(
        "Silakan login terlebih dahulu.",
        401
      );
    }

    const preAuth = validateComplaintCreateAuthorization(user);
    if (!preAuth.ok) {
      return jsonError(preAuth.message, preAuth.status);
    }

    const contentLength = req.headers.get("content-length");

    if (contentLength !== null) {
      const length = Number(contentLength);

      if (!Number.isFinite(length) || length < 0) {
        return jsonError("Content-Length tidak valid.", 400);
      }

      // Petunjuk awal saja; batas body platform (mis. Vercel ~4.5 MB)
      // bisa lebih kecil dan perlu jalur direct upload untuk video besar.
      if (length > MAX_COMPLAINT_UPLOAD_BODY_BYTES) {
        return jsonError("Ukuran unggahan melebihi batas.", 413);
      }
    }

    let form: FormData;

    try {
      form = await req.formData();
    } catch (error) {
      if (isRequestBodyTooLargeError(error)) {
        return jsonError("Ukuran unggahan melebihi batas.", 413);
      }

      return jsonError("Format form pengaduan tidak valid.", 400);
    }

    const createAuth = validateComplaintCreateAuthorization(user, {
      reporterId: form.get("reporterId"),
      role: form.get("role"),
    });
    if (!createAuth.ok) {
      return jsonError(createAuth.message, createAuth.status);
    }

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
      return jsonError("Prioritas tidak valid.", 400);
    }

    type StagedMediaMetadata = {
      storagePath: string;
      mediaType: "PHOTO" | "VIDEO";
      mimeType: string;
      originalName: string;
      sizeBytes: number;
      checksum: string;
    };

    let photoUpload: ComplaintMediaUploadInput | null = null;
    let videoUpload: ComplaintMediaUploadInput | null = null;
    let photoMeta: StagedMediaMetadata | null = null;
    let videoMeta: StagedMediaMetadata | null = null;

    if (photo !== null) {
      if (!(photo instanceof File)) {
        return jsonError("Format data foto tidak valid.", 400);
      }

      if (photo.size > 0) {
        if (photo.size > MAX_PHOTO_BYTES) {
          return jsonError(
            "Ukuran foto maksimal 4 MB.",
            413
          );
        }

        const bytes = Buffer.from(await photo.arrayBuffer());

        try {
          validateComplaintMediaExtension("image", photo.name, photo.type);
          const validated = validateComplaintMediaFile(
            "image",
            bytes,
            photo.type
          );

          const storagePath = `pengaduan/${randomUUID()}.${validated.extension}`;
          photoUpload = {
            path: storagePath,
            bytes,
            contentType: validated.mimeType,
          };
          photoMeta = {
            storagePath,
            mediaType: "PHOTO",
            mimeType: validated.mimeType,
            originalName: sanitizeOriginalMediaName(
              photo.name,
              `foto.${validated.extension}`
            ),
            sizeBytes: validated.size,
            checksum: computeMediaChecksum(bytes),
          };
        } catch (error) {
          if (error instanceof MediaValidationError) {
            return jsonError(error.message, error.status);
          }

          throw error;
        }
      }
    }

    if (video !== null) {
      if (!(video instanceof File)) {
        return jsonError("Format data video tidak valid.", 400);
      }

      if (video.size > 0) {
        if (video.size > MAX_VIDEO_BYTES) {
          return jsonError(
            "Ukuran video maksimal 20 MB.",
            413
          );
        }

        const bytes = Buffer.from(await video.arrayBuffer());

        try {
          validateComplaintMediaExtension("video", video.name, video.type);
          const validated = validateComplaintMediaFile(
            "video",
            bytes,
            video.type
          );

          const storagePath = `pengaduan/${randomUUID()}.${validated.extension}`;
          videoUpload = {
            path: storagePath,
            bytes,
            contentType: validated.mimeType,
          };
          videoMeta = {
            storagePath,
            mediaType: "VIDEO",
            mimeType: validated.mimeType,
            originalName: sanitizeOriginalMediaName(
              video.name,
              `video.${validated.extension}`
            ),
            sizeBytes: validated.size,
            checksum: computeMediaChecksum(bytes),
          };
        } catch (error) {
          if (error instanceof MediaValidationError) {
            return jsonError(error.message, error.status);
          }

          throw error;
        }
      }
    }

    let uploaded: UploadedComplaintMedia;

    try {
      uploaded = await uploadComplaintMediaPair(
        photoUpload,
        videoUpload,
        {
          upload: (input) =>
            uploadComplaintMedia(
              input.path,
              input.bytes,
              input.contentType
            ),
          remove: deleteComplaintMedia,
          logCleanupError: () => {
            console.error(
              "CLEANUP MEDIA PENGADUAN: gagal menghapus objek media."
            );
          },
        }
      );
    } catch (error) {
      if (error instanceof MediaValidationError) {
        return jsonError(error.message, error.status);
      }

      console.error(
        "POST PENGADUAN UPLOAD: gagal mengunggah media."
      );

      return jsonError("Gagal mengunggah media.", 500);
    }

    const photoUrl = uploaded.photoPath
      ? buildComplaintMediaUrl(uploaded.photoPath, "PHOTO")
      : null;

    const videoUrl = uploaded.videoPath
      ? buildComplaintMediaUrl(uploaded.videoPath, "VIDEO")
      : null;

    const mediaToCreate = [photoMeta, videoMeta].filter(
      (item): item is StagedMediaMetadata => item !== null
    );

    let complaint: Awaited<
      ReturnType<typeof prisma.complaint.create>
    > | null = null;

    try {
      complaint = await prisma.$transaction(async (tx) => {
        const created = await tx.complaint.create({
          data: {
            title,
            category,
            description,
            location,
            priority,
            photoUrl,
            videoUrl,
            status: "MENUNGGU",
            reporterId: createAuth.reporterId,
          },
        });

        if (mediaToCreate.length > 0) {
          await tx.complaintMedia.createMany({
            data: mediaToCreate.map((item) => ({
              complaintId: created.id,
              uploadedById: createAuth.reporterId,
              bucket: COMPLAINT_MEDIA_BUCKET,
              storagePath: item.storagePath,
              mediaType: item.mediaType,
              stage: "BEFORE",
              mimeType: item.mimeType,
              originalName: item.originalName,
              sizeBytes: item.sizeBytes,
              checksum: item.checksum,
            })),
          });
        }

        return created;
      });
    } catch (error) {
      await cleanupComplaintMedia(
        [uploaded.photoPath, uploaded.videoPath],
        deleteComplaintMedia,
        () => {
          console.error(
            "CLEANUP MEDIA PENGADUAN: gagal menghapus objek media."
          );
        }
      );

      console.error(
        "POST PENGADUAN DB: gagal menyimpan pengaduan."
      );

      return jsonError("Gagal menyimpan pengaduan.", 500);
    }

    if (!complaint) {
      return jsonError("Gagal menyimpan pengaduan.", 500);
    }

    const actorName = user.name || "Pengguna";

    await Promise.all([
      createActivity({
        complaintId: complaint.id,
        title: "Pengaduan dibuat",
        description: `${actorName} mengirim pengaduan "${complaint.title}". Pengaduan menunggu pemeriksaan admin.`,
        type: "CREATED",
        actorName,
        actorRole: createAuth.reporterRole,
      }),
      createNotification(
        createAuth.reporterId,
        complaint.id,
        "Pengaduan berhasil dikirim",
        `Pengaduan "${complaint.title}" telah diterima dan sedang menunggu pemeriksaan admin.`,
        "INFO"
      ),
    ]);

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
      const afterPhotoCount = await prisma.complaintMedia.count({
        where: {
          complaintId,
          stage: "AFTER",
          mediaType: "PHOTO",
        },
      });

      const technicianPatch = validateTechnicianComplaintPatch(
        user,
        {
          ...existing,
          afterPhotoCount,
        },
        body
      );

      if (!technicianPatch.ok) {
        return jsonError(technicianPatch.message, technicianPatch.status);
      }

      if (technicianPatch.data.status !== undefined) {
        updateData.status = technicianPatch.data.status;
      }

      if (technicianPatch.data.technicianReport !== undefined) {
        updateData.technicianReport = technicianPatch.data.technicianReport;
      }
    }

    if (Object.keys(updateData).length === 0) {
      return jsonError(
        "Tidak ada perubahan data.",
        400
      );
    }

    let complaint;

    try {
      complaint = await prisma.$transaction(async (tx) => {
        if (user.role === "TEKNISI") {
          const fresh = await tx.complaint.findUnique({
            where: { id: complaintId },
            select: {
              id: true,
              status: true,
              technicianId: true,
              technicianReport: true,
            },
          });

          const freshAfterPhotoCount = await tx.complaintMedia.count({
            where: {
              complaintId,
              stage: "AFTER",
              mediaType: "PHOTO",
            },
          });

          const recheck = validateTechnicianComplaintPatch(
            user,
            fresh
              ? {
                  ...fresh,
                  afterPhotoCount: freshAfterPhotoCount,
                }
              : null,
            body
          );

          if (!recheck.ok) {
            throw new TransactionPolicyError(recheck.message, recheck.status);
          }
        }

        return tx.complaint.update({
          where: {
            id: complaintId,
          },
          data: updateData,
          include: complaintInclude,
        });
      });
    } catch (txError) {
      if (txError instanceof TransactionPolicyError) {
        return jsonError(txError.message, txError.status);
      }
      throw txError;
    }

    const actorName = user.name || "Pengguna";
    const activitiesToCreate: ActivityInput[] = [];
    const notificationsToCreate: Array<{
      userId: string;
      complaintId: string;
      title: string;
      message: string;
      type: string;
    }> = [];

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

      activitiesToCreate.push({
        complaintId: complaint.id,
        title: activityTitle,
        description: activityDescription,
        type: "STATUS",
        actorName,
        actorRole: user.role,
      });

      notificationsToCreate.push({
        userId: complaint.reporterId,
        complaintId: complaint.id,
        title: "Status pengaduan diperbarui",
        message: `Status pengaduan "${complaint.title}" sekarang: ${getStatusLabel(complaint.status)}.`,
        type: "STATUS",
      });
    }

    // Aktivitas penugasan teknisi.
    if (existing.technicianId !== complaint.technicianId) {
      const message = complaint.technician
        ? `Teknisi ${complaint.technician.name} telah ditugaskan untuk menangani pengaduan "${complaint.title}".`
        : `Penugasan teknisi untuk pengaduan "${complaint.title}" telah dibatalkan.`;

      activitiesToCreate.push({
        complaintId: complaint.id,
        title: complaint.technician
          ? "Teknisi ditugaskan"
          : "Penugasan teknisi dibatalkan",
        description: message,
        type: "ASSIGNMENT",
        actorName,
        actorRole: user.role,
      });

      notificationsToCreate.push({
        userId: complaint.reporterId,
        complaintId: complaint.id,
        title: "Informasi penugasan teknisi",
        message,
        type: "ASSIGNMENT",
      });

      if (complaint.technician) {
        notificationsToCreate.push({
          userId: complaint.technician.id,
          complaintId: complaint.id,
          title: "Penugasan perbaikan baru",
          message: `Anda ditugaskan untuk menangani pengaduan "${complaint.title}" di ${complaint.location}.`,
          type: "ASSIGNMENT",
        });
      }
    }

    // Aktivitas tanggapan admin.
    if (
      user.role === "ADMIN" &&
      existing.response !== complaint.response
    ) {
      const responseMessage = complaint.response
        ? `Admin memberikan tanggapan untuk "${complaint.title}": ${complaint.response}`
        : `Tanggapan admin untuk "${complaint.title}" telah dihapus.`;

      activitiesToCreate.push({
        complaintId: complaint.id,
        title: complaint.response
          ? "Admin memberikan tanggapan"
          : "Tanggapan admin dihapus",
        description: responseMessage,
        type: "RESPONSE",
        actorName,
        actorRole: user.role,
      });

      notificationsToCreate.push({
        userId: complaint.reporterId,
        complaintId: complaint.id,
        title: "Tanggapan admin diperbarui",
        message: responseMessage,
        type: "RESPONSE",
      });
    }

    // Aktivitas laporan teknisi.
    if (
      existing.technicianReport !== complaint.technicianReport
    ) {
      activitiesToCreate.push({
        complaintId: complaint.id,
        title: "Laporan pengerjaan diperbarui",
        description:
          `${actorName} memperbarui laporan pengerjaan untuk pengaduan "${complaint.title}".`,
        type: "REPORT",
        actorName,
        actorRole: user.role,
      });

      notificationsToCreate.push({
        userId: complaint.reporterId,
        complaintId: complaint.id,
        title: "Laporan pengerjaan diperbarui",
        message: `Teknisi memperbarui laporan pengerjaan untuk "${complaint.title}".`,
        type: "REPORT",
      });
    }

    const shouldNotifyAdmins =
      existing.status !== complaint.status &&
      user.role === "TEKNISI" &&
      complaint.status === "SELESAI";

    const [admins] = await Promise.all([
      shouldNotifyAdmins
        ? prisma.user
            .findMany({
              where: { role: "ADMIN" },
              select: { id: true },
            })
            .catch((adminNotifError) => {
              console.error(
                "GAGAL MENGAMBIL ADMIN UNTUK NOTIFIKASI:",
                adminNotifError
              );
              return [] as Array<{ id: string }>;
            })
        : Promise.resolve([] as Array<{ id: string }>),
      activitiesToCreate.length > 0
        ? prisma.complaintActivity
            .createMany({ data: activitiesToCreate })
            .catch((activityError) => {
              console.error("GAGAL MENYIMPAN AKTIVITAS:", activityError);
            })
        : Promise.resolve(),
    ]);

    for (const admin of admins) {
      if (admin.id !== complaint.reporterId) {
        notificationsToCreate.push({
          userId: admin.id,
          complaintId: complaint.id,
          title: "Pekerjaan perbaikan selesai",
          message: `Teknisi ${actorName} telah menyelesaikan perbaikan "${complaint.title}" beserta dokumentasi hasil perbaikan.`,
          type: "STATUS",
        });
      }
    }

    if (notificationsToCreate.length > 0) {
      try {
        await prisma.notification.createMany({
          data: notificationsToCreate,
        });
      } catch (notifError) {
        console.error("GAGAL MEMBUAT NOTIFIKASI:", notifError);
      }
    }

    return NextResponse.json(
      {
        message: "Pengaduan berhasil diperbarui.",
        data: formatComplaintResponse(complaint),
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



