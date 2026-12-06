import {
  buildComplaintMediaUrl,
  buildDeterministicMigrationPath,
  extractComplaintMediaPathname,
  extractLegacyUploadFileName,
  getReadableComplaintMediaContentType,
  isValidComplaintMediaPath,
  MAX_MIGRATION_TOTAL_BYTES,
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  MediaValidationError,
  validateLegacyMediaBuffer,
  type ComplaintMediaKind,
} from "@/lib/complaint-media";

export type ComplaintMediaMigrationSourceKind =
  | "storage_path"
  | "local_upload"
  | "unknown";

export type ComplaintMediaMigrationOutcome =
  | "migrated"
  | "already_in_supabase"
  | "pending_migration"
  | "skipped"
  | "failed";

export type LegacyMediaCandidateRecord = {
  complaintId: string;
  reporterId: string;
  photoUrl: string | null;
  videoUrl: string | null;
  media: Array<{
    id: string;
    mediaType: "PHOTO" | "VIDEO";
    stage: "BEFORE" | "AFTER";
    bucket: string;
    storagePath: string;
    mimeType: string;
    originalName: string;
    sizeBytes: number;
    checksum: string | null;
    uploadedById: string;
  }>;
};

export type LegacyMediaCandidate = {
  itemKey: string;
  complaintId: string;
  uploadedById: string;
  mediaRecordId: string | null;
  mediaType: "PHOTO" | "VIDEO";
  stage: "BEFORE" | "AFTER";
  sourceUrl: string;
  sourcePathname: string | null;
  sourceKind: ComplaintMediaMigrationSourceKind;
  existingMimeType: string | null;
  existingOriginalName: string | null;
  existingSizeBytes: number | null;
  existingChecksum: string | null;
  syncLegacyPhotoUrl: boolean;
  syncLegacyVideoUrl: boolean;
};

export type MediaMigrationItemResult = {
  itemKey: string;
  complaintId: string;
  mediaType: "PHOTO" | "VIDEO";
  stage: "BEFORE" | "AFTER";
  source: string;
  sourceKind: ComplaintMediaMigrationSourceKind;
  targetPath: string | null;
  outcome: ComplaintMediaMigrationOutcome;
  status: string;
  sizeBytes: number | null;
  checksum: string | null;
  error: string | null;
};

export type MediaMigrationSummary = {
  mode: "audit" | "migrate";
  totalFound: number;
  migrated: number;
  alreadyInSupabase: number;
  failed: number;
  skipped: number;
  stillDependentOnVercelBlob: number;
  photosFound: number;
  photosMigrated: number;
  videosFound: number;
  videosMigrated: number;
  processedInBatch: number;
  nextCursor: string | null;
  hasMore: boolean;
};

export type StorageObjectProbe = {
  exists: boolean;
  size: number | null;
  contentType?: string | null;
};

export type LegacyMediaMigrationDeps = {
  supabaseInfo: (
    path: string,
    kind: ComplaintMediaKind
  ) => Promise<StorageObjectProbe>;
  uploadToSupabase: (
    path: string,
    bytes: Buffer,
    contentType: string
  ) => Promise<unknown>;
  removeFromSupabase: (path: string) => Promise<unknown>;
  verifySupabasePrivateRead: (
    path: string,
    expectedSize: number,
    expectedChecksum: string,
    kind: ComplaintMediaKind
  ) => Promise<{ ok: boolean; reason?: string }>;
  inspectSupabasePrivateObject?: (
    path: string,
    kind: ComplaintMediaKind
  ) => Promise<{
    ok: boolean;
    sizeBytes?: number;
    checksum?: string;
    mimeType?: string;
    reason?: string;
  }>;
  vercelBlobInfo: (
    path: string,
    kind: ComplaintMediaKind
  ) => Promise<StorageObjectProbe | null>;
  downloadVercelBlob: (
    path: string,
    kind: ComplaintMediaKind,
    maxBytes: number
  ) => Promise<{
    bytes: Buffer;
    contentType: string | null;
    checksum: string;
  } | null>;
  syncMigratedMetadata: (input: {
    complaintId: string;
    mediaRecordId: string | null;
    uploadedById: string;
    mediaType: "PHOTO" | "VIDEO";
    stage: "BEFORE" | "AFTER";
    storagePath: string;
    newUrl: string;
    mimeType: string;
    originalName: string;
    sizeBytes: number;
    checksum: string;
    syncLegacyPhotoUrl: boolean;
    syncLegacyVideoUrl: boolean;
  }) => Promise<unknown>;
  logError?: (label: string, error: unknown) => void;
};

function isConflictError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as Record<string, unknown>;
  return (
    record.code === "STORAGE_CONFLICT" ||
    record.name === "StorageConflictError"
  );
}

export function buildLegacyMediaCandidates(
  complaints: LegacyMediaCandidateRecord[],
  mediaTypeFilter: "ALL" | "PHOTO" | "VIDEO" = "ALL"
): LegacyMediaCandidate[] {
  const candidates: LegacyMediaCandidate[] = [];

  for (const complaint of complaints) {
    const legacyPhotoPath = extractComplaintMediaPathname(
      complaint.photoUrl,
      "image"
    );
    const legacyVideoPath = extractComplaintMediaPathname(
      complaint.videoUrl,
      "video"
    );
    let matchedPhotoUrl = false;
    let matchedVideoUrl = false;

    for (const media of complaint.media) {
      const linksLegacyPhoto =
        media.stage === "BEFORE" &&
        media.mediaType === "PHOTO" &&
        legacyPhotoPath === media.storagePath;
      const linksLegacyVideo =
        media.stage === "BEFORE" &&
        media.mediaType === "VIDEO" &&
        legacyVideoPath === media.storagePath;

      if (linksLegacyPhoto) matchedPhotoUrl = true;
      if (linksLegacyVideo) matchedVideoUrl = true;

      if (
        mediaTypeFilter !== "ALL" &&
        media.mediaType !== mediaTypeFilter
      ) {
        continue;
      }

      candidates.push({
        itemKey: `${complaint.complaintId}:${media.mediaType}:${media.stage}:${media.id}`,
        complaintId: complaint.complaintId,
        uploadedById: media.uploadedById,
        mediaRecordId: media.id,
        mediaType: media.mediaType,
        stage: media.stage,
        sourceUrl: buildComplaintMediaUrl(media.storagePath, media.mediaType),
        sourcePathname: media.storagePath,
        sourceKind: "storage_path",
        existingMimeType: media.mimeType,
        existingOriginalName: media.originalName,
        existingSizeBytes: media.sizeBytes,
        existingChecksum: media.checksum,
        syncLegacyPhotoUrl: linksLegacyPhoto,
        syncLegacyVideoUrl: linksLegacyVideo,
      });
    }

    if (
      complaint.photoUrl &&
      !matchedPhotoUrl &&
      (mediaTypeFilter === "ALL" || mediaTypeFilter === "PHOTO")
    ) {
      const localFile = extractLegacyUploadFileName(complaint.photoUrl);
      const sourceKind: ComplaintMediaMigrationSourceKind = legacyPhotoPath
        ? "storage_path"
        : localFile
          ? "local_upload"
          : "unknown";

      candidates.push({
        itemKey: `${complaint.complaintId}:PHOTO:BEFORE:legacy-photo`,
        complaintId: complaint.complaintId,
        uploadedById: complaint.reporterId,
        mediaRecordId: null,
        mediaType: "PHOTO",
        stage: "BEFORE",
        sourceUrl: complaint.photoUrl,
        sourcePathname: legacyPhotoPath,
        sourceKind,
        existingMimeType: null,
        existingOriginalName: localFile ?? "Foto kerusakan awal",
        existingSizeBytes: null,
        existingChecksum: null,
        syncLegacyPhotoUrl: true,
        syncLegacyVideoUrl: false,
      });
    }

    if (
      complaint.videoUrl &&
      !matchedVideoUrl &&
      (mediaTypeFilter === "ALL" || mediaTypeFilter === "VIDEO")
    ) {
      const sourceKind: ComplaintMediaMigrationSourceKind = legacyVideoPath
        ? "storage_path"
        : "unknown";

      candidates.push({
        itemKey: `${complaint.complaintId}:VIDEO:BEFORE:legacy-video`,
        complaintId: complaint.complaintId,
        uploadedById: complaint.reporterId,
        mediaRecordId: null,
        mediaType: "VIDEO",
        stage: "BEFORE",
        sourceUrl: complaint.videoUrl,
        sourcePathname: legacyVideoPath,
        sourceKind,
        existingMimeType: null,
        existingOriginalName: "Video kerusakan awal",
        existingSizeBytes: null,
        existingChecksum: null,
        syncLegacyPhotoUrl: false,
        syncLegacyVideoUrl: true,
      });
    }
  }

  return candidates.sort((a, b) => a.itemKey.localeCompare(b.itemKey));
}

function resolveTargetStoragePath(
  sourcePathname: string,
  kind: ComplaintMediaKind,
  stage: "BEFORE" | "AFTER",
  detectedExtension?: string
): string {
  if (isValidComplaintMediaPath(sourcePathname, kind)) {
    return sourcePathname;
  }

  const fallbackMime = getReadableComplaintMediaContentType(sourcePathname);
  const extFromPath =
    sourcePathname.split(".").pop()?.toLowerCase() ||
    (kind === "video" ? "mp4" : "jpg");
  const extension =
    detectedExtension ||
    (fallbackMime === "image/png"
      ? "png"
      : fallbackMime === "image/webp"
        ? "webp"
        : fallbackMime === "video/quicktime"
          ? "mov"
          : fallbackMime === "video/webm"
            ? "webm"
            : extFromPath === "jpeg"
              ? "jpg"
              : extFromPath);

  return buildDeterministicMigrationPath(sourcePathname, extension, stage);
}

type SingleCandidateOutcome =
  | {
      deferredByBudget: true;
    }
  | {
      deferredByBudget?: false;
      result: MediaMigrationItemResult;
      dependsOnVercelBlob: boolean;
      bytesTransferred: number;
    };

async function processSingleCandidate(
  candidate: LegacyMediaCandidate,
  mode: "audit" | "migrate",
  deps: LegacyMediaMigrationDeps,
  remainingByteBudget: number | null
): Promise<SingleCandidateOutcome> {
  const kind: ComplaintMediaKind =
    candidate.mediaType === "VIDEO" ? "video" : "image";
  const maxFileBytes =
    candidate.mediaType === "VIDEO" ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES;

  if (candidate.sourceKind === "local_upload") {
    return {
      result: {
        itemKey: candidate.itemKey,
        complaintId: candidate.complaintId,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        source: candidate.sourceUrl,
        sourceKind: candidate.sourceKind,
        targetPath: null,
        outcome: "skipped",
        status: "Memerlukan unggah manual file lokal",
        sizeBytes: null,
        checksum: null,
        error:
          "Media masih merujuk ke /uploads/ lokal. Gunakan unggahan manual pada halaman Migrasi Foto.",
      },
      dependsOnVercelBlob: false,
      bytesTransferred: 0,
    };
  }

  if (candidate.sourceKind !== "storage_path" || !candidate.sourcePathname) {
    return {
      result: {
        itemKey: candidate.itemKey,
        complaintId: candidate.complaintId,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        source: candidate.sourceUrl,
        sourceKind: candidate.sourceKind,
        targetPath: null,
        outcome: "skipped",
        status: "URL media tidak valid",
        sizeBytes: null,
        checksum: null,
        error: "Path media tidak valid atau tidak dikenali.",
      },
      dependsOnVercelBlob: false,
      bytesTransferred: 0,
    };
  }

  const sourcePathname = candidate.sourcePathname;
  const targetPath = resolveTargetStoragePath(
    sourcePathname,
    kind,
    candidate.stage
  );

  let sbInfo: StorageObjectProbe;
  try {
    sbInfo = await deps.supabaseInfo(targetPath, kind);
  } catch (error) {
    deps.logError?.("supabaseInfo", error);
    return {
      result: {
        itemKey: candidate.itemKey,
        complaintId: candidate.complaintId,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        source: candidate.sourceUrl,
        sourceKind: candidate.sourceKind,
        targetPath,
        outcome: "failed",
        status: "Gagal memeriksa Supabase Storage",
        sizeBytes: candidate.existingSizeBytes,
        checksum: candidate.existingChecksum,
        error:
          error instanceof Error
            ? error.message
            : "Gagal menghubungi Supabase Storage.",
      },
      dependsOnVercelBlob: true,
      bytesTransferred: 0,
    };
  }

  if (sbInfo.exists) {
    if (
      candidate.existingSizeBytes !== null &&
      sbInfo.size !== null &&
      sbInfo.size !== candidate.existingSizeBytes
    ) {
      return {
        result: {
          itemKey: candidate.itemKey,
          complaintId: candidate.complaintId,
          mediaType: candidate.mediaType,
          stage: candidate.stage,
          source: candidate.sourceUrl,
          sourceKind: candidate.sourceKind,
          targetPath,
          outcome: "failed",
          status: "Ukuran objek Supabase tidak cocok dengan metadata",
          sizeBytes: sbInfo.size,
          checksum: candidate.existingChecksum,
          error: `Ukuran objek (${sbInfo.size} byte) berbeda dari metadata (${candidate.existingSizeBytes} byte).`,
        },
        dependsOnVercelBlob: true,
        bytesTransferred: 0,
      };
    }

    const needsMetadataSync =
      !candidate.mediaRecordId ||
      sourcePathname !== targetPath ||
      !candidate.existingChecksum;

    if (mode === "audit" || !needsMetadataSync) {
      return {
        result: {
          itemKey: candidate.itemKey,
          complaintId: candidate.complaintId,
          mediaType: candidate.mediaType,
          stage: candidate.stage,
          source: candidate.sourceUrl,
          sourceKind: candidate.sourceKind,
          targetPath,
          outcome: "already_in_supabase",
          status: "Sudah tersedia di Supabase",
          sizeBytes: sbInfo.size ?? candidate.existingSizeBytes,
          checksum: candidate.existingChecksum,
          error: null,
        },
        dependsOnVercelBlob: false,
        bytesTransferred: 0,
      };
    }

    // Mode migrate when Supabase already has the object but DB metadata was incomplete:
    // verify size & checksum via private read, then sync DB metadata without re-uploading.
    if (candidate.existingChecksum && candidate.existingSizeBytes !== null) {
      const readCheck = await deps.verifySupabasePrivateRead(
        targetPath,
        candidate.existingSizeBytes,
        candidate.existingChecksum,
        kind
      );
      if (!readCheck.ok) {
        return {
          result: {
            itemKey: candidate.itemKey,
            complaintId: candidate.complaintId,
            mediaType: candidate.mediaType,
            stage: candidate.stage,
            source: candidate.sourceUrl,
            sourceKind: candidate.sourceKind,
            targetPath,
            outcome: "failed",
            status: "Verifikasi pembacaan privat Supabase gagal",
            sizeBytes: sbInfo.size,
            checksum: candidate.existingChecksum,
            error: readCheck.reason ?? "Pembacaan objek Supabase gagal.",
          },
          dependsOnVercelBlob: true,
          bytesTransferred: 0,
        };
      }

      const mimeType =
        candidate.existingMimeType ||
        getReadableComplaintMediaContentType(targetPath) ||
        (kind === "video" ? "video/mp4" : "image/jpeg");

      await deps.syncMigratedMetadata({
        complaintId: candidate.complaintId,
        mediaRecordId: candidate.mediaRecordId,
        uploadedById: candidate.uploadedById,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        storagePath: targetPath,
        newUrl: buildComplaintMediaUrl(targetPath, candidate.mediaType),
        mimeType,
        originalName:
          candidate.existingOriginalName ||
          (kind === "video" ? "Video pengaduan" : "Foto pengaduan"),
        sizeBytes: candidate.existingSizeBytes,
        checksum: candidate.existingChecksum,
        syncLegacyPhotoUrl: candidate.syncLegacyPhotoUrl,
        syncLegacyVideoUrl: candidate.syncLegacyVideoUrl,
      });

      return {
        result: {
          itemKey: candidate.itemKey,
          complaintId: candidate.complaintId,
          mediaType: candidate.mediaType,
          stage: candidate.stage,
          source: candidate.sourceUrl,
          sourceKind: candidate.sourceKind,
          targetPath,
          outcome: "migrated",
          status: "Metadata disinkronkan setelah verifikasi Supabase",
          sizeBytes: candidate.existingSizeBytes,
          checksum: candidate.existingChecksum,
          error: null,
        },
        dependsOnVercelBlob: false,
        bytesTransferred: 0,
      };
    }

    const vbMeta = await deps.vercelBlobInfo(sourcePathname, kind);
    if (vbMeta?.exists) {
      const downloaded = await deps.downloadVercelBlob(
        sourcePathname,
        kind,
        maxFileBytes
      );
      if (!downloaded) {
        return {
          result: {
            itemKey: candidate.itemKey,
            complaintId: candidate.complaintId,
            mediaType: candidate.mediaType,
            stage: candidate.stage,
            source: candidate.sourceUrl,
            sourceKind: candidate.sourceKind,
            targetPath,
            outcome: "failed",
            status: "Gagal mengunduh sumber Vercel Blob untuk verifikasi",
            sizeBytes: sbInfo.size,
            checksum: candidate.existingChecksum,
            error: "Sumber Vercel Blob tidak dapat dibaca saat sinkronisasi metadata.",
          },
          dependsOnVercelBlob: true,
          bytesTransferred: 0,
        };
      }

      const validated = validateLegacyMediaBuffer(
        kind,
        downloaded.bytes,
        downloaded.contentType ?? candidate.existingMimeType,
        sourcePathname
      );
      const readCheck = await deps.verifySupabasePrivateRead(
        targetPath,
        validated.size,
        downloaded.checksum,
        kind
      );
      if (!readCheck.ok) {
        return {
          result: {
            itemKey: candidate.itemKey,
            complaintId: candidate.complaintId,
            mediaType: candidate.mediaType,
            stage: candidate.stage,
            source: candidate.sourceUrl,
            sourceKind: candidate.sourceKind,
            targetPath,
            outcome: "failed",
            status: "Objek tujuan tidak identik dengan sumber Vercel Blob",
            sizeBytes: sbInfo.size,
            checksum: downloaded.checksum,
            error:
              readCheck.reason ??
              "Checksum objek Supabase tidak cocok dengan sumber Vercel Blob.",
          },
          dependsOnVercelBlob: true,
          bytesTransferred: downloaded.bytes.length,
        };
      }

      await deps.syncMigratedMetadata({
        complaintId: candidate.complaintId,
        mediaRecordId: candidate.mediaRecordId,
        uploadedById: candidate.uploadedById,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        storagePath: targetPath,
        newUrl: buildComplaintMediaUrl(targetPath, candidate.mediaType),
        mimeType: validated.mimeType,
        originalName:
          candidate.existingOriginalName ||
          `${candidate.mediaType === "VIDEO" ? "video" : "foto"}.${validated.extension}`,
        sizeBytes: validated.size,
        checksum: downloaded.checksum,
        syncLegacyPhotoUrl: candidate.syncLegacyPhotoUrl,
        syncLegacyVideoUrl: candidate.syncLegacyVideoUrl,
      });

      return {
        result: {
          itemKey: candidate.itemKey,
          complaintId: candidate.complaintId,
          mediaType: candidate.mediaType,
          stage: candidate.stage,
          source: candidate.sourceUrl,
          sourceKind: candidate.sourceKind,
          targetPath,
          outcome: "migrated",
          status: "Metadata disinkronkan setelah verifikasi Supabase",
          sizeBytes: validated.size,
          checksum: downloaded.checksum,
          error: null,
        },
        dependsOnVercelBlob: false,
        bytesTransferred: downloaded.bytes.length,
      };
    }

    let resolvedSize = sbInfo.size ?? candidate.existingSizeBytes ?? 0;
    let resolvedChecksum = candidate.existingChecksum ?? "";
    let resolvedMime =
      candidate.existingMimeType ||
      getReadableComplaintMediaContentType(targetPath) ||
      (kind === "video" ? "video/mp4" : "image/jpeg");

    if (deps.inspectSupabasePrivateObject) {
      const inspected = await deps.inspectSupabasePrivateObject(targetPath, kind);
      if (!inspected.ok) {
        return {
          result: {
            itemKey: candidate.itemKey,
            complaintId: candidate.complaintId,
            mediaType: candidate.mediaType,
            stage: candidate.stage,
            source: candidate.sourceUrl,
            sourceKind: candidate.sourceKind,
            targetPath,
            outcome: "failed",
            status: "Verifikasi pembacaan privat Supabase gagal",
            sizeBytes: sbInfo.size,
            checksum: candidate.existingChecksum,
            error: inspected.reason ?? "Objek di Supabase tidak valid.",
          },
          dependsOnVercelBlob: false,
          bytesTransferred: 0,
        };
      }

      resolvedSize = inspected.sizeBytes ?? resolvedSize;
      resolvedChecksum = inspected.checksum ?? resolvedChecksum;
      resolvedMime = inspected.mimeType ?? resolvedMime;
    }

    await deps.syncMigratedMetadata({
      complaintId: candidate.complaintId,
      mediaRecordId: candidate.mediaRecordId,
      uploadedById: candidate.uploadedById,
      mediaType: candidate.mediaType,
      stage: candidate.stage,
      storagePath: targetPath,
      newUrl: buildComplaintMediaUrl(targetPath, candidate.mediaType),
      mimeType: resolvedMime,
      originalName:
        candidate.existingOriginalName ||
        (kind === "video" ? "Video pengaduan" : "Foto pengaduan"),
      sizeBytes: resolvedSize,
      checksum: resolvedChecksum,
      syncLegacyPhotoUrl: candidate.syncLegacyPhotoUrl,
      syncLegacyVideoUrl: candidate.syncLegacyVideoUrl,
    });

    return {
      result: {
        itemKey: candidate.itemKey,
        complaintId: candidate.complaintId,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        source: candidate.sourceUrl,
        sourceKind: candidate.sourceKind,
        targetPath,
        outcome: "migrated",
        status: "Metadata disinkronkan setelah verifikasi Supabase",
        sizeBytes: resolvedSize,
        checksum: resolvedChecksum || null,
        error: null,
      },
      dependsOnVercelBlob: false,
      bytesTransferred: 0,
    };
  }

  // Not yet in Supabase Storage — probe Vercel Blob.
  const vbInfo = await deps.vercelBlobInfo(sourcePathname, kind);

  if (vbInfo === null) {
    return {
      result: {
        itemKey: candidate.itemKey,
        complaintId: candidate.complaintId,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        source: candidate.sourceUrl,
        sourceKind: candidate.sourceKind,
        targetPath,
        outcome: "failed",
        status: "Gagal memeriksa sumber Vercel Blob",
        sizeBytes: candidate.existingSizeBytes,
        checksum: candidate.existingChecksum,
        error:
          "Vercel Blob tidak dapat diakses (periksa BLOB_READ_WRITE_TOKEN / BLOB_STORE_ID).",
      },
      dependsOnVercelBlob: true,
      bytesTransferred: 0,
    };
  }

  if (!vbInfo.exists) {
    return {
      result: {
        itemKey: candidate.itemKey,
        complaintId: candidate.complaintId,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        source: candidate.sourceUrl,
        sourceKind: candidate.sourceKind,
        targetPath,
        outcome: "failed",
        status: "Objek tidak ditemukan di Supabase maupun Vercel Blob",
        sizeBytes: candidate.existingSizeBytes,
        checksum: candidate.existingChecksum,
        error:
          "Media tidak ditemukan di Supabase Storage maupun Vercel Blob.",
      },
      dependsOnVercelBlob: false,
      bytesTransferred: 0,
    };
  }

  if (vbInfo.size !== null && vbInfo.size > maxFileBytes) {
    return {
      result: {
        itemKey: candidate.itemKey,
        complaintId: candidate.complaintId,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        source: candidate.sourceUrl,
        sourceKind: candidate.sourceKind,
        targetPath,
        outcome: "failed",
        status: "Ukuran media sumber melebihi batas",
        sizeBytes: vbInfo.size,
        checksum: candidate.existingChecksum,
        error:
          kind === "video"
            ? "Ukuran video sumber melebihi batas maksimal 20 MB."
            : "Ukuran foto sumber melebihi batas maksimal 4 MB.",
      },
      dependsOnVercelBlob: true,
      bytesTransferred: 0,
    };
  }

  if (mode === "audit") {
    return {
      result: {
        itemKey: candidate.itemKey,
        complaintId: candidate.complaintId,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        source: candidate.sourceUrl,
        sourceKind: candidate.sourceKind,
        targetPath,
        outcome: "pending_migration",
        status: "Masih berada di Vercel Blob (siap dimigrasikan)",
        sizeBytes: vbInfo.size ?? candidate.existingSizeBytes,
        checksum: candidate.existingChecksum,
        error: null,
      },
      dependsOnVercelBlob: true,
      bytesTransferred: 0,
    };
  }

  if (
    remainingByteBudget !== null &&
    vbInfo.size !== null &&
    vbInfo.size > remainingByteBudget
  ) {
    return { deferredByBudget: true };
  }

  // Migrate from Vercel Blob -> Supabase Storage with full verification.
  let uploadedHere = false;
  let finalTargetPath = targetPath;
  let downloadedBytesLength = 0;

  try {
    const downloaded = await deps.downloadVercelBlob(
      sourcePathname,
      kind,
      maxFileBytes
    );

    if (!downloaded) {
      throw new Error("Gagal mengunduh file sumber dari Vercel Blob.");
    }

    downloadedBytesLength = downloaded.bytes.length;

    const validated = validateLegacyMediaBuffer(
      kind,
      downloaded.bytes,
      downloaded.contentType ?? candidate.existingMimeType,
      sourcePathname
    );

    finalTargetPath = resolveTargetStoragePath(
      sourcePathname,
      kind,
      candidate.stage,
      validated.extension
    );

    try {
      await deps.uploadToSupabase(
        finalTargetPath,
        downloaded.bytes,
        validated.mimeType
      );
      uploadedHere = true;
    } catch (uploadError) {
      if (!isConflictError(uploadError)) {
        throw uploadError;
      }
    }

    const postInfo = await deps.supabaseInfo(finalTargetPath, kind);
    if (
      !postInfo.exists ||
      (postInfo.size !== null && postInfo.size !== validated.size)
    ) {
      throw new Error(
        "Verifikasi keberadaan dan ukuran objek di Supabase gagal."
      );
    }

    const readCheck = await deps.verifySupabasePrivateRead(
      finalTargetPath,
      validated.size,
      downloaded.checksum,
      kind
    );
    if (!readCheck.ok) {
      throw new Error(
        readCheck.reason ||
          "Verifikasi checksum atau pembacaan privat Supabase gagal."
      );
    }

    await deps.syncMigratedMetadata({
      complaintId: candidate.complaintId,
      mediaRecordId: candidate.mediaRecordId,
      uploadedById: candidate.uploadedById,
      mediaType: candidate.mediaType,
      stage: candidate.stage,
      storagePath: finalTargetPath,
      newUrl: buildComplaintMediaUrl(finalTargetPath, candidate.mediaType),
      mimeType: validated.mimeType,
      originalName:
        candidate.existingOriginalName ||
        `${kind === "video" ? "video" : "foto"}.${validated.extension}`,
      sizeBytes: validated.size,
      checksum: downloaded.checksum,
      syncLegacyPhotoUrl: candidate.syncLegacyPhotoUrl,
      syncLegacyVideoUrl: candidate.syncLegacyVideoUrl,
    });

    return {
      result: {
        itemKey: candidate.itemKey,
        complaintId: candidate.complaintId,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        source: candidate.sourceUrl,
        sourceKind: candidate.sourceKind,
        targetPath: finalTargetPath,
        outcome: "migrated",
        status: "Berhasil dimigrasikan ke Supabase",
        sizeBytes: validated.size,
        checksum: downloaded.checksum,
        error: null,
      },
      dependsOnVercelBlob: false,
      bytesTransferred: downloadedBytesLength,
    };
  } catch (error) {
    if (uploadedHere) {
      try {
        await deps.removeFromSupabase(finalTargetPath);
      } catch (cleanupError) {
        deps.logError?.("cleanup", cleanupError);
      }
    }

    const errorMessage =
      error instanceof MediaValidationError || error instanceof Error
        ? error.message
        : "Gagal memigrasikan media ke Supabase Storage.";

    deps.logError?.("migrateMedia", error);

    return {
      result: {
        itemKey: candidate.itemKey,
        complaintId: candidate.complaintId,
        mediaType: candidate.mediaType,
        stage: candidate.stage,
        source: candidate.sourceUrl,
        sourceKind: candidate.sourceKind,
        targetPath: finalTargetPath,
        outcome: "failed",
        status: "Gagal dimigrasikan",
        sizeBytes: vbInfo.size ?? candidate.existingSizeBytes,
        checksum: candidate.existingChecksum,
        error: errorMessage,
      },
      dependsOnVercelBlob: true,
      bytesTransferred: downloadedBytesLength,
    };
  }
}

export async function runLegacyMediaMigrationBatch(
  candidates: LegacyMediaCandidate[],
  options: {
    mode: "audit" | "migrate";
    cursor?: string | null;
    limit?: number;
    maxBatchBytes?: number;
  },
  deps: LegacyMediaMigrationDeps
): Promise<{
  summary: MediaMigrationSummary;
  results: MediaMigrationItemResult[];
}> {
  const limit = Math.max(1, Math.min(100, options.limit ?? 10));
  const maxBatchBytes = options.maxBatchBytes ?? MAX_MIGRATION_TOTAL_BYTES;
  const startIndex = options.cursor
    ? candidates.findIndex((item) => item.itemKey > options.cursor!)
    : 0;

  const eligible =
    startIndex === -1 ? [] : candidates.slice(Math.max(0, startIndex));

  const results: MediaMigrationItemResult[] = [];
  let migrated = 0;
  let alreadyInSupabase = 0;
  let failed = 0;
  let skipped = 0;
  let photosMigrated = 0;
  let videosMigrated = 0;
  let stillDependentInBatch = 0;
  let batchBytes = 0;
  let lastProcessedKey: string | null = null;
  let processedCount = 0;

  for (const candidate of eligible) {
    if (processedCount >= limit) {
      break;
    }

    if (
      options.mode === "migrate" &&
      processedCount > 0 &&
      candidate.sourceKind === "storage_path" &&
      candidate.sourcePathname
    ) {
      const estimatedSize = candidate.existingSizeBytes ?? 0;
      if (estimatedSize > 0 && batchBytes + estimatedSize > maxBatchBytes) {
        break;
      }
    }

    const remainingByteBudget =
      options.mode === "migrate" && processedCount > 0
        ? Math.max(0, maxBatchBytes - batchBytes)
        : null;

    const outcome = await processSingleCandidate(
      candidate,
      options.mode,
      deps,
      remainingByteBudget
    );

    if (outcome.deferredByBudget) {
      break;
    }

    const { result, dependsOnVercelBlob, bytesTransferred } = outcome;

    results.push(result);
    processedCount += 1;
    lastProcessedKey = candidate.itemKey;
    batchBytes += bytesTransferred;

    if (dependsOnVercelBlob) {
      stillDependentInBatch += 1;
    }

    if (result.outcome === "migrated") {
      migrated += 1;
      if (result.mediaType === "PHOTO") photosMigrated += 1;
      else videosMigrated += 1;
    } else if (result.outcome === "already_in_supabase") {
      alreadyInSupabase += 1;
    } else if (result.outcome === "failed") {
      failed += 1;
    } else if (result.outcome === "skipped") {
      skipped += 1;
    }

    if (options.mode === "migrate" && batchBytes >= maxBatchBytes) {
      break;
    }
  }

  const remainingStart = lastProcessedKey
    ? candidates.findIndex((item) => item.itemKey > lastProcessedKey!)
    : startIndex === -1
      ? -1
      : 0;
  const remaining =
    remainingStart === -1 ? [] : candidates.slice(remainingStart);

  // Check remaining candidates accurately via bounded-concurrency Supabase probe
  // so stillDependentOnVercelBlob reflects global readiness across the dataset.
  let remainingDependentOnVercelBlob = 0;
  const probeChunkSize = 8;
  for (let i = 0; i < remaining.length; i += probeChunkSize) {
    const slice = remaining.slice(i, i + probeChunkSize);
    const checks = await Promise.all(
      slice.map(async (item) => {
        if (item.sourceKind !== "storage_path" || !item.sourcePathname) {
          return false;
        }
        const kind: ComplaintMediaKind =
          item.mediaType === "VIDEO" ? "video" : "image";
        const targetPath = resolveTargetStoragePath(
          item.sourcePathname,
          kind,
          item.stage
        );
        try {
          const sbInfo = await deps.supabaseInfo(targetPath, kind);
          return !sbInfo.exists;
        } catch {
          return true;
        }
      })
    );
    remainingDependentOnVercelBlob += checks.filter(Boolean).length;
  }

  const hasMore = remaining.length > 0;
  const photosFound = candidates.filter((c) => c.mediaType === "PHOTO").length;
  const videosFound = candidates.filter((c) => c.mediaType === "VIDEO").length;

  return {
    summary: {
      mode: options.mode,
      totalFound: candidates.length,
      migrated,
      alreadyInSupabase,
      failed,
      skipped,
      stillDependentOnVercelBlob:
        stillDependentInBatch + remainingDependentOnVercelBlob,
      photosFound,
      photosMigrated,
      videosFound,
      videosMigrated,
      processedInBatch: results.length,
      nextCursor: hasMore ? lastProcessedKey : null,
      hasMore,
    },
    results,
  };
}
