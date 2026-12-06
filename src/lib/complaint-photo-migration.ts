import { randomUUID } from "node:crypto";

import {
  buildDeterministicMigrationPath,
  COMPLAINT_MEDIA_DIRECTORY,
  computeMediaChecksum,
  isValidLegacyUploadFileName,
  MediaValidationError,
  validateComplaintImageFile,
} from "@/lib/complaint-media";

export type LegacyPhotoMigrationOutcome =
  | "migrated"
  | "already_in_supabase"
  | "skipped"
  | "failed";

export type LegacyPhotoMigrationResult = {
  file: string;
  status: string;
  outcome: LegacyPhotoMigrationOutcome;
  targetPath: string | null;
  sizeBytes: number | null;
  checksum: string | null;
  error: string | null;
};

export type LegacyPhotoMigrationDeps = {
  findComplaintIdByPhotoUrl: (url: string) => Promise<string | null>;
  upload: (
    path: string,
    bytes: Buffer,
    contentType: string
  ) => Promise<unknown>;
  remove: (path: string) => Promise<unknown>;
  updatePhotoUrl: (complaintId: string, url: string) => Promise<unknown>;
  verifyObject?: (
    path: string,
    expectedSize: number,
    expectedChecksum: string
  ) => Promise<{ ok: boolean; exists: boolean; reason?: string }>;
  verifyPrivateRead?: (
    path: string,
    expectedSize: number,
    expectedChecksum: string
  ) => Promise<{ ok: boolean; reason?: string }>;
  checkAlreadyMigrated?: (input: {
    oldUrl: string;
    targetPath: string;
    checksum: string;
  }) => Promise<boolean>;
  updatePhotoMetadata?: (input: {
    complaintId: string;
    oldUrl: string;
    newUrl: string;
    storagePath: string;
    mimeType: string;
    originalName: string;
    sizeBytes: number;
    checksum: string;
  }) => Promise<unknown>;
  useRandomPath?: boolean;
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

export async function migrateLegacyPhoto(
  input: { name: string; type: string; bytes: Buffer },
  deps: LegacyPhotoMigrationDeps
): Promise<LegacyPhotoMigrationResult> {
  const file = input.name;

  if (!isValidLegacyUploadFileName(file)) {
    return {
      file,
      status: "Nama file tidak valid",
      outcome: "skipped",
      targetPath: null,
      sizeBytes: null,
      checksum: null,
      error: "Nama file lama harus berbentuk <uuid>.(jpg|jpeg|png|webp).",
    };
  }

  let validated;

  try {
    validated = validateComplaintImageFile(input.bytes, input.type);
  } catch (error) {
    const message =
      error instanceof MediaValidationError ? error.message : "File tidak valid";
    return {
      file,
      status: message,
      outcome: "failed",
      targetPath: null,
      sizeBytes: input.bytes.length,
      checksum: null,
      error: message,
    };
  }

  const checksum = computeMediaChecksum(input.bytes);
  const oldUrl = `/uploads/${file}`;
  const storagePath = deps.useRandomPath
    ? `${COMPLAINT_MEDIA_DIRECTORY}/${randomUUID()}.${validated.extension}`
    : buildDeterministicMigrationPath(oldUrl, validated.extension, "BEFORE");

  let complaintId: string | null;

  try {
    complaintId = await deps.findComplaintIdByPhotoUrl(oldUrl);
  } catch (error) {
    deps.logError?.("find", error);
    return {
      file,
      status: "Gagal dipindahkan",
      outcome: "failed",
      targetPath: null,
      sizeBytes: validated.size,
      checksum,
      error: "Gagal mencari referensi pengaduan di database.",
    };
  }

  if (!complaintId) {
    if (deps.checkAlreadyMigrated) {
      try {
        const alreadyMigrated = await deps.checkAlreadyMigrated({
          oldUrl,
          targetPath: storagePath,
          checksum,
        });
        if (alreadyMigrated) {
          return {
            file,
            status: "Sudah tersedia di Supabase",
            outcome: "already_in_supabase",
            targetPath: storagePath,
            sizeBytes: validated.size,
            checksum,
            error: null,
          };
        }
      } catch (error) {
        deps.logError?.("checkAlreadyMigrated", error);
      }
    }

    return {
      file,
      status: "Tidak ditemukan di database",
      outcome: "skipped",
      targetPath: null,
      sizeBytes: validated.size,
      checksum,
      error: "Tidak ada pengaduan yang merujuk ke path /uploads/ tersebut.",
    };
  }

  let uploadedHere = false;

  try {
    let alreadyVerifiedInStorage = false;

    if (deps.verifyObject) {
      const existingCheck = await deps.verifyObject(
        storagePath,
        validated.size,
        checksum
      );
      if (existingCheck.exists) {
        if (!existingCheck.ok) {
          return {
            file,
            status: "Gagal dipindahkan",
            outcome: "failed",
            targetPath: storagePath,
            sizeBytes: validated.size,
            checksum,
            error:
              existingCheck.reason ||
              "Objek tujuan di Supabase tidak cocok dengan file sumber.",
          };
        }
        alreadyVerifiedInStorage = true;
      }
    }

    if (!alreadyVerifiedInStorage) {
      try {
        await deps.upload(storagePath, input.bytes, validated.mimeType);
        uploadedHere = true;
      } catch (uploadError) {
        if (isConflictError(uploadError) && deps.verifyObject) {
          const existingCheck = await deps.verifyObject(
            storagePath,
            validated.size,
            checksum
          );
          if (!existingCheck.exists || !existingCheck.ok) {
            throw new Error(
              existingCheck.reason ||
                "Konflik objek tujuan dengan isi yang tidak cocok."
            );
          }
        } else {
          throw uploadError;
        }
      }

      if (deps.verifyObject) {
        const objectCheck = await deps.verifyObject(
          storagePath,
          validated.size,
          checksum
        );
        if (!objectCheck.exists || !objectCheck.ok) {
          throw new Error(
            objectCheck.reason ||
              "Verifikasi ketersediaan objek di Supabase gagal."
          );
        }
      }
    }

    if (deps.verifyPrivateRead) {
      const readCheck = await deps.verifyPrivateRead(
        storagePath,
        validated.size,
        checksum
      );
      if (!readCheck.ok) {
        throw new Error(
          readCheck.reason ||
            "Verifikasi pembacaan melalui akses privat gagal."
        );
      }
    }

    const newUrl = `/api/pengaduan/foto?pathname=${encodeURIComponent(
      storagePath
    )}`;

    if (deps.updatePhotoMetadata) {
      await deps.updatePhotoMetadata({
        complaintId,
        oldUrl,
        newUrl,
        storagePath,
        mimeType: validated.mimeType,
        originalName: file,
        sizeBytes: validated.size,
        checksum,
      });
    } else {
      await deps.updatePhotoUrl(complaintId, newUrl);
    }

    return {
      file,
      status: "Berhasil dipindahkan",
      outcome: "migrated",
      targetPath: storagePath,
      sizeBytes: validated.size,
      checksum,
      error: null,
    };
  } catch (error) {
    if (uploadedHere) {
      try {
        await deps.remove(storagePath);
      } catch (cleanupError) {
        deps.logError?.("cleanup", cleanupError);
      }
    }

    deps.logError?.("migrate", error);

    return {
      file,
      status: "Gagal dipindahkan",
      outcome: "failed",
      targetPath: storagePath,
      sizeBytes: validated.size,
      checksum,
      error:
        error instanceof Error
          ? error.message
          : "Gagal memindahkan foto ke Supabase Storage.",
    };
  }
}
