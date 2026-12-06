import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import {
  computeMediaChecksum,
  isRequestBodyTooLargeError,
  MAX_MIGRATION_BODY_BYTES,
  MAX_MIGRATION_FILES,
  MAX_MIGRATION_TOTAL_BYTES,
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  validateLegacyMediaBuffer,
} from "@/lib/complaint-media";
import {
  buildLegacyMediaCandidates,
  runLegacyMediaMigrationBatch,
  type LegacyMediaMigrationDeps,
} from "@/lib/complaint-media-migration";
import {
  migrateLegacyPhoto,
  type LegacyPhotoMigrationResult,
} from "@/lib/complaint-photo-migration";
import {
  COMPLAINT_MEDIA_BUCKET,
  deleteComplaintMedia,
  downloadComplaintMedia,
  getComplaintMediaInfo,
  uploadComplaintMedia,
  verifyComplaintMediaRead,
} from "@/lib/supabase/storage";
import {
  downloadVercelBlobBounded,
  getVercelBlobInfo,
} from "@/lib/vercel-blob-media";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonNoStore(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      response: jsonNoStore({ message: "Login diperlukan" }, 401),
    };
  }

  if (user.role !== "ADMIN") {
    return {
      user: null,
      response: jsonNoStore({ message: "Akses ditolak" }, 403),
    };
  }

  return { user, response: null };
}

function parseMediaTypeFilter(
  value: unknown
): "ALL" | "PHOTO" | "VIDEO" | null {
  if (value === undefined || value === null || value === "") return "ALL";
  if (typeof value !== "string") return null;
  const upper = value.trim().toUpperCase();
  if (upper === "ALL" || upper === "PHOTO" || upper === "VIDEO") {
    return upper;
  }
  return null;
}

function buildMigrationDeps(): LegacyMediaMigrationDeps {
  return {
    supabaseInfo: (path, kind) =>
      getComplaintMediaInfo(path, { kind, allowLegacyPath: true }),
    uploadToSupabase: uploadComplaintMedia,
    removeFromSupabase: deleteComplaintMedia,
    verifySupabasePrivateRead: verifyComplaintMediaRead,
    inspectSupabasePrivateObject: async (path, kind) => {
      const blob = await downloadComplaintMedia(path, kind, {
        allowLegacyPath: true,
      });
      if (!blob) {
        return {
          ok: false,
          reason: "Objek tidak ditemukan di Supabase Storage.",
        };
      }
      const maxBytes = kind === "video" ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES;
      if (blob.size > maxBytes) {
        return {
          ok: false,
          reason: "Ukuran objek di Supabase melebihi batas yang diizinkan.",
        };
      }
      const bytes = Buffer.from(await blob.arrayBuffer());
      const validated = validateLegacyMediaBuffer(kind, bytes, null, path);
      return {
        ok: true,
        sizeBytes: validated.size,
        checksum: computeMediaChecksum(bytes),
        mimeType: validated.mimeType,
      };
    },
    vercelBlobInfo: getVercelBlobInfo,
    downloadVercelBlob: downloadVercelBlobBounded,
    syncMigratedMetadata: async (input) => {
      await prisma.$transaction(async (tx) => {
        if (input.mediaRecordId) {
          await tx.complaintMedia.update({
            where: { id: input.mediaRecordId },
            data: {
              bucket: COMPLAINT_MEDIA_BUCKET,
              storagePath: input.storagePath,
              mimeType: input.mimeType,
              originalName: input.originalName,
              sizeBytes: input.sizeBytes,
              checksum: input.checksum || null,
            },
          });
        } else {
          const existingMedia = await tx.complaintMedia.findUnique({
            where: { storagePath: input.storagePath },
            select: { id: true },
          });

          if (existingMedia) {
            await tx.complaintMedia.update({
              where: { id: existingMedia.id },
              data: {
                bucket: COMPLAINT_MEDIA_BUCKET,
                mimeType: input.mimeType,
                originalName: input.originalName,
                sizeBytes: input.sizeBytes,
                checksum: input.checksum || null,
              },
            });
          } else {
            await tx.complaintMedia.create({
              data: {
                complaintId: input.complaintId,
                uploadedById: input.uploadedById,
                bucket: COMPLAINT_MEDIA_BUCKET,
                storagePath: input.storagePath,
                mediaType: input.mediaType,
                stage: input.stage,
                mimeType: input.mimeType,
                originalName: input.originalName,
                sizeBytes: input.sizeBytes,
                checksum: input.checksum || null,
              },
            });
          }
        }

        if (input.syncLegacyPhotoUrl) {
          await tx.complaint.update({
            where: { id: input.complaintId },
            data: { photoUrl: input.newUrl },
          });
        }

        if (input.syncLegacyVideoUrl) {
          await tx.complaint.update({
            where: { id: input.complaintId },
            data: { videoUrl: input.newUrl },
          });
        }
      });
    },
    logError: (label) => {
      console.error(`MIGRASI MEDIA [${label}]: gagal memproses objek.`);
    },
  };
}

async function loadMediaCandidateRecords() {
  const complaints = await prisma.complaint.findMany({
    where: {
      OR: [
        { photoUrl: { not: null } },
        { videoUrl: { not: null } },
        { media: { some: {} } },
      ],
    },
    orderBy: { id: "asc" },
    select: {
      id: true,
      reporterId: true,
      photoUrl: true,
      videoUrl: true,
      media: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          mediaType: true,
          stage: true,
          bucket: true,
          storagePath: true,
          mimeType: true,
          originalName: true,
          sizeBytes: true,
          checksum: true,
          uploadedById: true,
        },
      },
    },
  });

  return complaints.map((item) => ({
    complaintId: item.id,
    reporterId: item.reporterId,
    photoUrl: item.photoUrl,
    videoUrl: item.videoUrl,
    media: item.media,
  }));
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const mediaType = parseMediaTypeFilter(
    req.nextUrl.searchParams.get("mediaType")
  );
  if (!mediaType) {
    return jsonNoStore({ message: "Filter mediaType tidak valid." }, 400);
  }

  const rawLimit = req.nextUrl.searchParams.get("limit");
  const parsedLimit = rawLimit ? Number.parseInt(rawLimit, 10) : 50;
  const limit = Number.isFinite(parsedLimit)
    ? Math.max(1, Math.min(100, parsedLimit))
    : 50;
  const cursor = req.nextUrl.searchParams.get("cursor")?.trim() || null;

  try {
    const records = await loadMediaCandidateRecords();
    const candidates = buildLegacyMediaCandidates(records, mediaType);
    const report = await runLegacyMediaMigrationBatch(
      candidates,
      { mode: "audit", cursor, limit },
      buildMigrationDeps()
    );

    return jsonNoStore(report, 200);
  } catch {
    console.error("AUDIT MIGRASI MEDIA: gagal memeriksa status media.");
    return jsonNoStore({ message: "Gagal mengaudit status media." }, 500);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const requestContentType = req.headers.get("content-type")?.toLowerCase() ?? "";

  if (requestContentType.includes("application/json")) {
    let payload: Record<string, unknown>;
    try {
      const parsed: unknown = await req.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return jsonNoStore({ message: "Format permintaan migrasi tidak valid." }, 400);
      }
      payload = parsed as Record<string, unknown>;
    } catch {
      return jsonNoStore({ message: "Format JSON tidak valid." }, 400);
    }

    const mode = payload.mode === undefined ? "migrate" : payload.mode;
    if (mode !== "audit" && mode !== "migrate") {
      return jsonNoStore({ message: "Mode migrasi tidak valid." }, 400);
    }

    const mediaType = parseMediaTypeFilter(payload.mediaType);
    if (!mediaType) {
      return jsonNoStore({ message: "Filter mediaType tidak valid." }, 400);
    }

    const limit =
      typeof payload.limit === "number" && Number.isFinite(payload.limit)
        ? Math.max(1, Math.min(50, Math.floor(payload.limit)))
        : 10;

    const maxBatchBytes =
      typeof payload.maxBatchBytes === "number" &&
      Number.isFinite(payload.maxBatchBytes)
        ? Math.max(
            MAX_PHOTO_BYTES,
            Math.min(MAX_MIGRATION_TOTAL_BYTES, Math.floor(payload.maxBatchBytes))
          )
        : MAX_MIGRATION_TOTAL_BYTES;

    const cursor =
      typeof payload.cursor === "string" ? payload.cursor.trim() || null : null;

    try {
      const records = await loadMediaCandidateRecords();
      const candidates = buildLegacyMediaCandidates(records, mediaType);
      const report = await runLegacyMediaMigrationBatch(
        candidates,
        { mode, cursor, limit, maxBatchBytes },
        buildMigrationDeps()
      );

      return jsonNoStore(report, 200);
    } catch {
      console.error("MIGRASI MEDIA BATCH: gagal memproses batch.");
      return jsonNoStore(
        { message: "Gagal memproses migrasi media lama." },
        500
      );
    }
  }

  const contentLength = req.headers.get("content-length");

  if (contentLength !== null) {
    const length = Number(contentLength);

    if (!Number.isFinite(length) || length < 0) {
      return jsonNoStore({ message: "Content-Length tidak valid" }, 400);
    }

    if (length > MAX_MIGRATION_BODY_BYTES) {
      return jsonNoStore({ message: "Ukuran unggahan melebihi batas" }, 413);
    }
  }

  let form: FormData;

  try {
    form = await req.formData();
  } catch (error) {
    if (isRequestBodyTooLargeError(error)) {
      return jsonNoStore({ message: "Ukuran unggahan melebihi batas" }, 413);
    }

    return jsonNoStore({ message: "Format form tidak valid" }, 400);
  }

  const files = form
    .getAll("photos")
    .filter((x): x is File => x instanceof File && x.size > 0);

  if (!files.length) {
    return jsonNoStore({ message: "Pilih foto dahulu" }, 400);
  }

  if (files.length > MAX_MIGRATION_FILES) {
    return jsonNoStore(
      { message: `Maksimal ${MAX_MIGRATION_FILES} foto per proses` },
      413
    );
  }

  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);

  if (totalBytes > MAX_MIGRATION_TOTAL_BYTES) {
    return jsonNoStore(
      { message: "Total ukuran foto melebihi batas" },
      413
    );
  }

  const results: LegacyPhotoMigrationResult[] = [];

  for (const file of files) {
    if (file.size > MAX_PHOTO_BYTES) {
      results.push({
        file: file.name,
        status: "Ukuran foto maksimal 4 MB.",
        outcome: "failed",
        targetPath: null,
        sizeBytes: file.size,
        checksum: null,
        error: "Ukuran foto melebihi batas 4 MB.",
      });
      continue;
    }

    try {
      const bytes = Buffer.from(await file.arrayBuffer());

      results.push(
        await migrateLegacyPhoto(
          { name: file.name, type: file.type, bytes },
          {
            findComplaintIdByPhotoUrl: async (url) => {
              const complaint = await prisma.complaint.findFirst({
                where: { photoUrl: url },
                select: { id: true },
              });

              return complaint?.id ?? null;
            },
            checkAlreadyMigrated: async ({ targetPath, checksum }) => {
              const existingMedia = await prisma.complaintMedia.findFirst({
                where: {
                  OR: [{ storagePath: targetPath }, { checksum }],
                  mediaType: "PHOTO",
                },
                select: { storagePath: true },
              });
              if (!existingMedia) return false;
              const info = await getComplaintMediaInfo(
                existingMedia.storagePath,
                { kind: "image", allowLegacyPath: true }
              );
              return info.exists;
            },
            verifyObject: async (path, expectedSize) => {
              const info = await getComplaintMediaInfo(path, { kind: "image" });
              if (!info.exists) {
                return { ok: false, exists: false };
              }
              if (info.size !== null && info.size !== expectedSize) {
                return {
                  ok: false,
                  exists: true,
                  reason: `Ukuran objek (${info.size}) tidak sama dengan sumber (${expectedSize}).`,
                };
              }
              return { ok: true, exists: true };
            },
            verifyPrivateRead: (path, expectedSize, expectedChecksum) =>
              verifyComplaintMediaRead(
                path,
                expectedSize,
                expectedChecksum,
                "image"
              ),
            upload: uploadComplaintMedia,
            remove: deleteComplaintMedia,
            updatePhotoUrl: async (complaintId, url) => {
              await prisma.complaint.update({
                where: { id: complaintId },
                data: { photoUrl: url },
              });
            },
            updatePhotoMetadata: async ({
              complaintId,
              oldUrl,
              newUrl,
              storagePath,
              mimeType,
              originalName,
              sizeBytes,
              checksum,
            }) => {
              await prisma.$transaction(async (tx) => {
                const targetComplaint = await tx.complaint.findUnique({
                  where: { id: complaintId },
                  select: { id: true, reporterId: true, photoUrl: true },
                });

                if (!targetComplaint) {
                  throw new Error("Pengaduan target tidak ditemukan.");
                }

                await tx.complaint.updateMany({
                  where: { id: complaintId, photoUrl: oldUrl },
                  data: { photoUrl: newUrl },
                });

                const existingMedia = await tx.complaintMedia.findUnique({
                  where: { storagePath },
                  select: { id: true },
                });

                if (!existingMedia) {
                  await tx.complaintMedia.create({
                    data: {
                      complaintId,
                      uploadedById: targetComplaint.reporterId,
                      bucket: COMPLAINT_MEDIA_BUCKET,
                      storagePath,
                      mediaType: "PHOTO",
                      stage: "BEFORE",
                      mimeType,
                      originalName,
                      sizeBytes,
                      checksum,
                    },
                  });
                }
              });
            },
            logError: (label) => {
              console.error(`MIGRASI FOTO [${label}]: gagal memproses satu file.`);
            },
          }
        )
      );
    } catch {
      console.error("MIGRASI FOTO: gagal membaca satu file.");
      results.push({
        file: file.name,
        status: "Gagal dipindahkan",
        outcome: "failed",
        targetPath: null,
        sizeBytes: file.size,
        checksum: null,
        error: "Gagal membaca atau memproses isi file.",
      });
    }
  }

  const summary = {
    totalFound: results.length,
    migrated: results.filter((item) => item.outcome === "migrated").length,
    alreadyInSupabase: results.filter(
      (item) => item.outcome === "already_in_supabase"
    ).length,
    failed: results.filter((item) => item.outcome === "failed").length,
    skipped: results.filter((item) => item.outcome === "skipped").length,
    stillDependentOnVercelBlob: 0,
  };

  return jsonNoStore({ results, summary }, 200);
}
