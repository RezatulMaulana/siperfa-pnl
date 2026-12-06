import "server-only";

import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  assertComplaintMediaPath,
  assertReadableComplaintMediaPath,
  complaintMediaKindForMime,
  getComplaintMediaContentType,
  MediaValidationError,
  parseHttpRangeHeader,
  parseHttpRangeSyntax,
  validateComplaintMediaFile,
  validateStorageBucketName,
  type ComplaintMediaKind,
} from "@/lib/complaint-media";

export const COMPLAINT_MEDIA_BUCKET = validateStorageBucketName(
  process.env.SUPABASE_STORAGE_BUCKET?.trim() || "pengaduan-media"
);

export class StorageServiceError extends Error {
  readonly code: string;

  constructor(message: string, code = "STORAGE_ERROR") {
    super(message);
    this.name = "StorageServiceError";
    this.code = code;
  }
}

export class StorageConflictError extends StorageServiceError {
  constructor(message = "Objek media sudah ada di penyimpanan.") {
    super(message, "STORAGE_CONFLICT");
    this.name = "StorageConflictError";
  }
}

function getErrorFields(error: unknown): {
  status?: number;
  statusCode?: string;
  code?: string;
  message: string;
} {
  if (!error || typeof error !== "object") {
    return { message: String(error ?? "") };
  }

  const record = error as Record<string, unknown>;
  return {
    status: typeof record.status === "number" ? record.status : undefined,
    statusCode:
      typeof record.statusCode === "string" ? record.statusCode : undefined,
    code: typeof record.code === "string" ? record.code : undefined,
    message: typeof record.message === "string" ? record.message : "",
  };
}

export function isSupabaseObjectNotFoundError(error: unknown): boolean {
  const { status, statusCode, code, message } = getErrorFields(error);
  if (
    status === 404 ||
    statusCode === "404" ||
    code === "NoSuchKey" ||
    code === "NotFound"
  ) {
    return true;
  }

  return /object not found|the resource was not found|not found|no such key/i.test(
    message
  );
}

export function isSupabaseAlreadyExistsError(error: unknown): boolean {
  const { status, statusCode, code, message } = getErrorFields(error);
  if (
    status === 409 ||
    statusCode === "409" ||
    code === "ResourceAlreadyExists"
  ) {
    return true;
  }

  return /already exists|duplicate/i.test(message);
}

export function resolveComplaintMediaBucket(bucket?: string | null): string {
  if (!bucket) {
    return COMPLAINT_MEDIA_BUCKET;
  }

  const validated = validateStorageBucketName(bucket);
  if (validated !== COMPLAINT_MEDIA_BUCKET) {
    throw new StorageServiceError(
      "Bucket penyimpanan media tidak sesuai dengan konfigurasi aktif.",
      "BUCKET_MISMATCH"
    );
  }

  return validated;
}

export type ComplaintMediaObjectInfo =
  | {
      exists: true;
      size: number | null;
      contentType: string | null;
      etag: string | null;
    }
  | {
      exists: false;
      size: null;
      contentType: null;
      etag: null;
    };

export async function getComplaintMediaInfo(
  path: string,
  options?: {
    kind?: ComplaintMediaKind;
    allowLegacyPath?: boolean;
    bucket?: string | null;
  }
): Promise<ComplaintMediaObjectInfo> {
  if (options?.allowLegacyPath) {
    assertReadableComplaintMediaPath(path, options?.kind);
  } else {
    assertComplaintMediaPath(path, options?.kind);
  }

  const bucket = resolveComplaintMediaBucket(options?.bucket);
  const supabase = createAdminClient();

  const { data, error } = await supabase.storage.from(bucket).info(path);

  if (error) {
    if (isSupabaseObjectNotFoundError(error)) {
      return {
        exists: false,
        size: null,
        contentType: null,
        etag: null,
      };
    }

    console.error("INFO MEDIA SUPABASE: gagal memeriksa metadata objek.");
    throw new StorageServiceError("Gagal memeriksa objek media di Supabase.");
  }

  if (!data) {
    return {
      exists: false,
      size: null,
      contentType: null,
      etag: null,
    };
  }

  return {
    exists: true,
    size: typeof data.size === "number" ? data.size : null,
    contentType: typeof data.contentType === "string" ? data.contentType : null,
    etag: typeof data.etag === "string" ? data.etag : null,
  };
}

export async function uploadComplaintMedia(
  path: string,
  bytes: Buffer,
  contentType: string
) {
  const kind = complaintMediaKindForMime(contentType);

  if (!kind) {
    throw new MediaValidationError("Tipe media tidak didukung.");
  }

  assertComplaintMediaPath(path, kind);

  const validated = validateComplaintMediaFile(kind, bytes, contentType);

  if (getComplaintMediaContentType(path) !== validated.mimeType) {
    throw new MediaValidationError(
      "Ekstensi path tidak sesuai dengan isi media."
    );
  }

  const supabase = createAdminClient();

  const { error } = await supabase.storage
    .from(COMPLAINT_MEDIA_BUCKET)
    .upload(path, bytes, {
      contentType: validated.mimeType,
      cacheControl: "0",
      upsert: false,
    });

  if (error) {
    if (isSupabaseAlreadyExistsError(error)) {
      throw new StorageConflictError();
    }

    console.error("UPLOAD MEDIA SUPABASE: gagal mengunggah objek.");
    throw new StorageServiceError("Upload media gagal.");
  }

  const info = await getComplaintMediaInfo(path, { kind });
  if (!info.exists || (info.size !== null && info.size !== bytes.length)) {
    try {
      await supabase.storage.from(COMPLAINT_MEDIA_BUCKET).remove([path]);
    } catch {
      console.error("UPLOAD MEDIA SUPABASE: gagal cleanup pasca verifikasi.");
    }

    throw new StorageServiceError(
      "Verifikasi objek hasil upload media gagal."
    );
  }

  return path;
}

export async function downloadComplaintMedia(
  path: string,
  kind?: ComplaintMediaKind,
  options?: { allowLegacyPath?: boolean; bucket?: string | null }
) {
  if (options?.allowLegacyPath) {
    assertReadableComplaintMediaPath(path, kind);
  } else {
    assertComplaintMediaPath(path, kind);
  }

  const bucket = resolveComplaintMediaBucket(options?.bucket);
  const supabase = createAdminClient();

  const { data, error } = await supabase.storage
    .from(bucket)
    .download(path, undefined, { cache: "no-store" });

  if (error) {
    if (isSupabaseObjectNotFoundError(error)) {
      return null;
    }

    console.error("UNDUH MEDIA SUPABASE: gagal mengunduh objek.");
    throw new StorageServiceError("Gagal membaca media dari Supabase Storage.");
  }

  return data ?? null;
}

export type StreamedComplaintMedia = {
  status: number;
  body: ReadableStream<Uint8Array> | null;
  contentLength: string | null;
  contentRange: string | null;
  acceptRanges: string;
};

export async function streamComplaintMedia(
  path: string,
  kind?: ComplaintMediaKind,
  rangeHeader?: string | null,
  options?: { allowLegacyPath?: boolean; bucket?: string | null }
): Promise<StreamedComplaintMedia | null> {
  if (options?.allowLegacyPath) {
    assertReadableComplaintMediaPath(path, kind);
  } else {
    assertComplaintMediaPath(path, kind);
  }

  const bucket = resolveComplaintMediaBucket(options?.bucket);
  const supabase = createAdminClient();

  if (rangeHeader && !parseHttpRangeSyntax(rangeHeader).valid) {
    const info = await getComplaintMediaInfo(path, {
      kind,
      allowLegacyPath: options?.allowLegacyPath,
      bucket,
    });

    if (!info.exists) {
      return null;
    }

    return {
      status: 416,
      body: null,
      contentLength: null,
      contentRange: `bytes */${info.size ?? "*"}`,
      acceptRanges: "bytes",
    };
  }

  const { data: signedData, error: signedError } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 60);

  if (!signedError && signedData?.signedUrl) {
    try {
      const fetchHeaders: Record<string, string> = {};
      if (rangeHeader) {
        fetchHeaders.Range = rangeHeader;
      }

      const upstream = await fetch(signedData.signedUrl, {
        headers: fetchHeaders,
        cache: "no-store",
      });

      if (upstream.status === 200 || upstream.status === 206) {
        return {
          status: upstream.status,
          body: upstream.body,
          contentLength: upstream.headers.get("content-length"),
          contentRange: upstream.headers.get("content-range"),
          acceptRanges: upstream.headers.get("accept-ranges") || "bytes",
        };
      }

      if (upstream.status === 416) {
        await upstream.body?.cancel().catch(() => {});
        return {
          status: 416,
          body: null,
          contentLength: null,
          contentRange: upstream.headers.get("content-range") || "bytes */*",
          acceptRanges: "bytes",
        };
      }

      await upstream.body?.cancel().catch(() => {});

      if (upstream.status === 404) {
        return null;
      }

      if (upstream.status === 400) {
        const info = await getComplaintMediaInfo(path, {
          kind,
          allowLegacyPath: options?.allowLegacyPath,
          bucket,
        });
        if (!info.exists) {
          return null;
        }
      }
    } catch {
      // Lanjutkan ke fallback download jika fetch signed URL gagal sementara.
    }
  } else if (signedError && isSupabaseObjectNotFoundError(signedError)) {
    return null;
  }

  const blob = await downloadComplaintMedia(path, kind, options);
  if (!blob) {
    return null;
  }

  const totalSize = blob.size;

  if (rangeHeader) {
    const parsedRange = parseHttpRangeHeader(rangeHeader, totalSize);
    if (!parsedRange.ok) {
      return {
        status: 416,
        body: null,
        contentLength: null,
        contentRange: parsedRange.contentRange,
        acceptRanges: "bytes",
      };
    }

    const slice = blob.slice(parsedRange.start, parsedRange.end + 1);
    return {
      status: 206,
      body: slice.stream(),
      contentLength: String(parsedRange.length),
      contentRange: parsedRange.contentRange,
      acceptRanges: "bytes",
    };
  }

  return {
    status: 200,
    body: blob.stream(),
    contentLength: String(totalSize),
    contentRange: null,
    acceptRanges: "bytes",
  };
}

export async function verifyComplaintMediaRead(
  path: string,
  expectedSize: number,
  expectedChecksum: string,
  kind?: ComplaintMediaKind
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const streamed = await streamComplaintMedia(path, kind, null, {
    allowLegacyPath: true,
  });

  if (!streamed || streamed.status !== 200 || !streamed.body) {
    return {
      ok: false,
      reason: "Objek tujuan tidak dapat dibaca melalui akses privat Supabase.",
    };
  }

  const reader = streamed.body.getReader();
  const hash = createHash("sha256");
  let actualSize = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.byteLength > 0) {
        actualSize += value.byteLength;
        hash.update(value);
      }
    }
  } catch {
    return {
      ok: false,
      reason: "Pembacaan stream verifikasi dari Supabase terputus.",
    };
  }

  if (actualSize !== expectedSize) {
    return {
      ok: false,
      reason: `Ukuran objek Supabase (${actualSize} byte) tidak cocok dengan sumber (${expectedSize} byte).`,
    };
  }

  const actualChecksum = hash.digest("hex");
  if (actualChecksum !== expectedChecksum) {
    return {
      ok: false,
      reason: "Checksum SHA-256 objek Supabase tidak cocok dengan sumber.",
    };
  }

  return { ok: true };
}

export async function deleteComplaintMedia(path: string) {
  assertComplaintMediaPath(path);

  const supabase = createAdminClient();

  const { error } = await supabase.storage
    .from(COMPLAINT_MEDIA_BUCKET)
    .remove([path]);

  if (error) {
    console.error("HAPUS MEDIA SUPABASE: gagal menghapus objek.");
    throw new StorageServiceError("Hapus media gagal.");
  }
}
