import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  cleanupComplaintMedia,
  computeMediaChecksum,
  isRequestBodyTooLargeError,
  MAX_AFTER_DOCUMENTATION_BODY_BYTES,
  MAX_AFTER_PHOTOS,
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  MediaValidationError,
  partitionComplaintMedia,
  sanitizeOriginalMediaName,
  validateComplaintMediaExtension,
  validateComplaintMediaFile,
} from "@/lib/complaint-media";
import {
  COMPLAINT_MEDIA_BUCKET,
  deleteComplaintMedia,
  uploadComplaintMedia,
} from "@/lib/supabase/storage";
import { getSessionUser } from "@/lib/session";
import {
  validateTechnicianDocumentationDelete,
  validateTechnicianDocumentationUpload,
} from "@/lib/technician-policy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CAPTION_LENGTH = 500;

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

type PreparedUpload = {
  storagePath: string;
  bytes: Buffer;
  mediaType: "PHOTO" | "VIDEO";
  mimeType: string;
  originalName: string;
  sizeBytes: number;
  checksum: string;
};

async function fetchSerializedAfterMedia(complaintId: string) {
  const afterRecords = await prisma.complaintMedia.findMany({
    where: { complaintId, stage: "AFTER" },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      mediaType: true,
      stage: true,
      storagePath: true,
      mimeType: true,
      originalName: true,
      sizeBytes: true,
      caption: true,
      createdAt: true,
      uploadedById: true,
      uploadedBy: {
        select: { id: true, name: true, role: true },
      },
    },
  });

  return partitionComplaintMedia({
    id: complaintId,
    photoUrl: null,
    videoUrl: null,
    createdAt: new Date(0),
    media: afterRecords,
  }).afterMedia;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return jsonError("Silakan login terlebih dahulu.", 401);
    }

    const { id } = await context.params;
    const complaintId = typeof id === "string" ? id.trim() : "";

    if (!complaintId || complaintId.length > 100) {
      return jsonError("ID pengaduan tidak valid.", 400);
    }

    const existingComplaint = await prisma.complaint.findUnique({
      where: { id: complaintId },
      select: {
        id: true,
        title: true,
        status: true,
        technicianId: true,
      },
    });

    const preCheck = validateTechnicianDocumentationUpload(
      user,
      existingComplaint
    );
    if (!preCheck.ok) {
      return jsonError(preCheck.message, preCheck.status);
    }

    const contentLength = req.headers.get("content-length");
    if (contentLength !== null) {
      const length = Number(contentLength);
      if (!Number.isFinite(length) || length < 0) {
        return jsonError("Content-Length tidak valid.", 400);
      }
      if (length > MAX_AFTER_DOCUMENTATION_BODY_BYTES) {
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
      return jsonError("Format form dokumentasi tidak valid.", 400);
    }

    const formCheck = validateTechnicianDocumentationUpload(
      user,
      existingComplaint,
      {
        stage: form.get("stage"),
        uploadedById: form.get("uploadedById"),
        technicianId: form.get("technicianId"),
      }
    );
    if (!formCheck.ok) {
      return jsonError(formCheck.message, formCheck.status);
    }

    const rawCaption = form.get("caption");
    if (rawCaption !== null && typeof rawCaption !== "string") {
      return jsonError("Format keterangan perbaikan tidak valid.", 400);
    }
    const caption =
      typeof rawCaption === "string" ? rawCaption.trim() || null : null;

    if (caption && caption.length > MAX_CAPTION_LENGTH) {
      return jsonError(
        `Keterangan hasil perbaikan maksimal ${MAX_CAPTION_LENGTH} karakter.`,
        400
      );
    }

    const rawPhotoEntries = [
      ...form.getAll("photos"),
      ...form.getAll("photo"),
    ];
    const photoFiles: File[] = [];
    for (const entry of rawPhotoEntries) {
      if (!(entry instanceof File)) {
        return jsonError("Format data foto tidak valid.", 400);
      }
      if (entry.size > 0) {
        photoFiles.push(entry);
      }
    }

    if (photoFiles.length > MAX_AFTER_PHOTOS) {
      return jsonError(
        `Maksimal ${MAX_AFTER_PHOTOS} foto dapat diunggah sekaligus.`,
        413
      );
    }

    const rawVideo = form.get("video");
    let videoFile: File | null = null;
    if (rawVideo !== null) {
      if (!(rawVideo instanceof File)) {
        return jsonError("Format data video tidak valid.", 400);
      }
      if (rawVideo.size > 0) {
        videoFile = rawVideo;
      }
    }

    if (photoFiles.length === 0 && !videoFile) {
      return jsonError(
        "Pilih minimal satu foto atau video dokumentasi setelah perbaikan.",
        400
      );
    }

    const prepared: PreparedUpload[] = [];
    const seenChecksums = new Set<string>();

    for (const photo of photoFiles) {
      if (photo.size > MAX_PHOTO_BYTES) {
        return jsonError("Ukuran foto maksimal 4 MB.", 413);
      }

      const bytes = Buffer.from(await photo.arrayBuffer());

      try {
        validateComplaintMediaExtension("image", photo.name, photo.type);
        const validated = validateComplaintMediaFile(
          "image",
          bytes,
          photo.type
        );
        const checksum = computeMediaChecksum(bytes);

        if (seenChecksums.has(checksum)) {
          continue;
        }
        seenChecksums.add(checksum);

        prepared.push({
          storagePath: `pengaduan/after/${randomUUID()}.${validated.extension}`,
          bytes,
          mediaType: "PHOTO",
          mimeType: validated.mimeType,
          originalName: sanitizeOriginalMediaName(
            photo.name,
            `foto-perbaikan.${validated.extension}`
          ),
          sizeBytes: validated.size,
          checksum,
        });
      } catch (error) {
        if (error instanceof MediaValidationError) {
          return jsonError(error.message, error.status);
        }
        throw error;
      }
    }

    if (videoFile) {
      if (videoFile.size > MAX_VIDEO_BYTES) {
        return jsonError("Ukuran video maksimal 20 MB.", 413);
      }

      const bytes = Buffer.from(await videoFile.arrayBuffer());

      try {
        validateComplaintMediaExtension("video", videoFile.name, videoFile.type);
        const validated = validateComplaintMediaFile(
          "video",
          bytes,
          videoFile.type
        );
        const checksum = computeMediaChecksum(bytes);

        if (!seenChecksums.has(checksum)) {
          seenChecksums.add(checksum);
          prepared.push({
            storagePath: `pengaduan/after/${randomUUID()}.${validated.extension}`,
            bytes,
            mediaType: "VIDEO",
            mimeType: validated.mimeType,
            originalName: sanitizeOriginalMediaName(
              videoFile.name,
              `video-perbaikan.${validated.extension}`
            ),
            sizeBytes: validated.size,
            checksum,
          });
        }
      } catch (error) {
        if (error instanceof MediaValidationError) {
          return jsonError(error.message, error.status);
        }
        throw error;
      }
    }

    const existingAfterRecords = await prisma.complaintMedia.findMany({
      where: {
        complaintId,
        stage: "AFTER",
      },
      select: {
        checksum: true,
      },
    });

    const existingChecksums = new Set(
      existingAfterRecords
        .map((item) => item.checksum)
        .filter((value): value is string => Boolean(value))
    );

    const newUploads = prepared.filter(
      (item) => !existingChecksums.has(item.checksum)
    );

    if (newUploads.length === 0) {
      const afterMedia = await fetchSerializedAfterMedia(complaintId);
      return NextResponse.json(
        {
          message: "Dokumentasi sudah tersimpan sebelumnya.",
          deduplicated: true,
          data: afterMedia,
        },
        {
          status: 200,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const uploadResults = await Promise.allSettled(
      newUploads.map(async (item) => {
        await uploadComplaintMedia(item.storagePath, item.bytes, item.mimeType);
        return item.storagePath;
      })
    );

    const uploadedPaths: string[] = [];
    let firstUploadError: unknown = null;

    for (const result of uploadResults) {
      if (result.status === "fulfilled") {
        uploadedPaths.push(result.value);
      } else if (firstUploadError === null) {
        firstUploadError = result.reason;
      }
    }

    if (firstUploadError !== null) {
      await cleanupComplaintMedia(
        uploadedPaths,
        deleteComplaintMedia,
        () => {
          console.error(
            "CLEANUP DOKUMENTASI TEKNISI: gagal menghapus objek media."
          );
        }
      );

      if (firstUploadError instanceof TransactionPolicyError) {
        return jsonError(firstUploadError.message, firstUploadError.status);
      }

      if (firstUploadError instanceof MediaValidationError) {
        return jsonError(firstUploadError.message, firstUploadError.status);
      }

      console.error("UPLOAD DOKUMENTASI TEKNISI:", firstUploadError);
      return jsonError("Gagal mengunggah dokumentasi ke penyimpanan.", 500);
    }

    let createdCount = 0;

    try {
      createdCount = await prisma.$transaction(async (tx) => {
        const freshComplaint = await tx.complaint.findUnique({
          where: { id: complaintId },
          select: {
            id: true,
            title: true,
            status: true,
            technicianId: true,
          },
        });

        const txAuth = validateTechnicianDocumentationUpload(
          user,
          freshComplaint
        );
        if (!txAuth.ok) {
          throw new TransactionPolicyError(txAuth.message, txAuth.status);
        }

        const freshChecksums = new Set(
          (
            await tx.complaintMedia.findMany({
              where: { complaintId, stage: "AFTER" },
              select: { checksum: true },
            })
          )
            .map((item) => item.checksum)
            .filter((value): value is string => Boolean(value))
        );

        const toInsert = newUploads.filter(
          (item) => !freshChecksums.has(item.checksum)
        );

        if (toInsert.length === 0) {
          return 0;
        }

        await tx.complaintMedia.createMany({
          data: toInsert.map((item) => ({
            complaintId,
            uploadedById: user.id,
            bucket: COMPLAINT_MEDIA_BUCKET,
            storagePath: item.storagePath,
            mediaType: item.mediaType,
            stage: "AFTER",
            mimeType: item.mimeType,
            originalName: item.originalName,
            sizeBytes: item.sizeBytes,
            caption,
            checksum: item.checksum,
          })),
        });

        return toInsert.length;
      });
    } catch (error) {
      await cleanupComplaintMedia(
        uploadedPaths,
        deleteComplaintMedia,
        () => {
          console.error(
            "CLEANUP DOKUMENTASI TEKNISI DB: gagal menghapus objek media."
          );
        }
      );

      if (error instanceof TransactionPolicyError) {
        return jsonError(error.message, error.status);
      }

      if (error instanceof MediaValidationError) {
        return jsonError(error.message, error.status);
      }

      console.error("SIMPAN DOKUMENTASI TEKNISI DB:", error);
      return jsonError("Gagal menyimpan dokumentasi ke database.", 500);
    }

    if (createdCount === 0) {
      await cleanupComplaintMedia(
        uploadedPaths,
        deleteComplaintMedia,
        () => {
          console.error(
            "CLEANUP DOKUMENTASI DUPLIKAT: gagal menghapus objek media."
          );
        }
      );

      const afterMedia = await fetchSerializedAfterMedia(complaintId);
      return NextResponse.json(
        {
          message: "Dokumentasi sudah tersimpan sebelumnya.",
          deduplicated: true,
          data: afterMedia,
        },
        {
          status: 200,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const uploadedPhotosCount = newUploads.filter(
      (item) => item.mediaType === "PHOTO"
    ).length;
    const uploadedVideoCount = newUploads.filter(
      (item) => item.mediaType === "VIDEO"
    ).length;
    const summaryParts = [
      uploadedPhotosCount > 0 ? `${uploadedPhotosCount} foto` : null,
      uploadedVideoCount > 0 ? `${uploadedVideoCount} video` : null,
    ].filter(Boolean);

    const [, afterMedia] = await Promise.all([
      prisma.complaintActivity
        .create({
          data: {
            complaintId,
            title: "Dokumentasi setelah perbaikan diunggah",
            description: `${user.name} mengunggah dokumentasi setelah perbaikan (${summaryParts.join(" dan ")}) untuk "${existingComplaint!.title}".`,
            type: "DOCUMENTATION",
            actorName: user.name,
            actorRole: user.role,
          },
        })
        .catch((activityError) => {
          console.error(
            "GAGAL MENYIMPAN AKTIVITAS DOKUMENTASI:",
            activityError
          );
        }),
      fetchSerializedAfterMedia(complaintId),
    ]);

    return NextResponse.json(
      {
        message: "Dokumentasi setelah perbaikan berhasil disimpan.",
        deduplicated: false,
        data: afterMedia,
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("POST DOKUMENTASI TEKNISI:", error);
    return jsonError("Gagal mengunggah dokumentasi perbaikan.", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return jsonError("Silakan login terlebih dahulu.", 401);
    }

    const { id } = await context.params;
    const complaintId = typeof id === "string" ? id.trim() : "";
    const mediaId = req.nextUrl.searchParams.get("mediaId")?.trim() ?? "";

    if (!complaintId || complaintId.length > 100 || !mediaId || mediaId.length > 100) {
      return jsonError("Parameter pengaduan atau media tidak valid.", 400);
    }

    const deleted = await prisma.$transaction(async (tx) => {
      const [complaint, media] = await Promise.all([
        tx.complaint.findUnique({
          where: { id: complaintId },
          select: {
            id: true,
            status: true,
            technicianId: true,
            photoUrl: true,
            videoUrl: true,
          },
        }),
        tx.complaintMedia.findUnique({
          where: { id: mediaId },
          select: {
            id: true,
            complaintId: true,
            stage: true,
            uploadedById: true,
            storagePath: true,
            mediaType: true,
          },
        }),
      ]);

      const authCheck = validateTechnicianDocumentationDelete(
        user,
        complaint,
        media
      );
      if (!authCheck.ok) {
        throw new TransactionPolicyError(authCheck.message, authCheck.status);
      }

      await tx.complaintMedia.delete({
        where: { id: media!.id },
      });

      const [otherReferences, complaintUrlMatch] = await Promise.all([
        tx.complaintMedia.count({
          where: { storagePath: media!.storagePath },
        }),
        tx.complaint.count({
          where: {
            OR: [
              {
                photoUrl: `/api/pengaduan/foto?pathname=${encodeURIComponent(
                  media!.storagePath
                )}`,
              },
              {
                videoUrl: `/api/pengaduan/video?pathname=${encodeURIComponent(
                  media!.storagePath
                )}`,
              },
            ],
          },
        }),
      ]);

      return {
        storagePath: media!.storagePath,
        safeToDeleteStorageObject:
          otherReferences === 0 && complaintUrlMatch === 0,
      };
    });

    if (deleted.safeToDeleteStorageObject) {
      try {
        await deleteComplaintMedia(deleted.storagePath);
      } catch (storageError) {
        console.error(
          "HAPUS OBJEK DOKUMENTASI SUPABASE:",
          storageError
        );
      }
    }

    const afterMedia = await fetchSerializedAfterMedia(complaintId);

    return NextResponse.json(
      {
        message: "Dokumentasi setelah perbaikan dihapus.",
        data: afterMedia,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    if (error instanceof TransactionPolicyError) {
      return jsonError(error.message, error.status);
    }
    console.error("DELETE DOKUMENTASI TEKNISI:", error);
    return jsonError("Gagal menghapus dokumentasi perbaikan.", 500);
  }
}
