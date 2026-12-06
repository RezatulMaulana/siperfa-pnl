import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024;
export const MAX_AFTER_PHOTOS = 5;
export const MAX_COMPLAINT_UPLOAD_BODY_BYTES =
  MAX_PHOTO_BYTES + MAX_VIDEO_BYTES + 1024 * 1024;
export const MAX_AFTER_DOCUMENTATION_BODY_BYTES =
  MAX_AFTER_PHOTOS * MAX_PHOTO_BYTES + MAX_VIDEO_BYTES + 1024 * 1024;

export const MAX_MIGRATION_FILES = 20;
export const MAX_MIGRATION_TOTAL_BYTES = 40 * 1024 * 1024;
export const MAX_MIGRATION_BODY_BYTES =
  MAX_MIGRATION_TOTAL_BYTES + 1024 * 1024;

export const COMPLAINT_MEDIA_DIRECTORY = "pengaduan";

export const PHOTO_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
] as const;

export type PhotoMimeType = (typeof PHOTO_MIME_TYPES)[number];
export type VideoMimeType = (typeof VIDEO_MIME_TYPES)[number];
export type ComplaintMediaMimeType = PhotoMimeType | VideoMimeType;
export type ComplaintMediaKind = "image" | "video";

export type ValidatedComplaintMedia = {
  mimeType: ComplaintMediaMimeType;
  kind: ComplaintMediaKind;
  extension: string;
  size: number;
};

export type ComplaintMediaUploadInput = {
  path: string;
  bytes: Buffer;
  contentType: string;
};

export type UploadedComplaintMedia = {
  photoPath: string | null;
  videoPath: string | null;
};

export class MediaValidationError extends Error {
  readonly status: 400 | 413;

  constructor(message: string, status: 400 | 413 = 400) {
    super(message);
    this.name = "MediaValidationError";
    this.status = status;
  }
}

const EXTENSION_BY_MIME: Record<ComplaintMediaMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
};

const MIME_BY_EXTENSION: Record<string, ComplaintMediaMimeType> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
};

const UUID_SOURCE =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

const MEDIA_PATH_PATTERN = new RegExp(
  `^${COMPLAINT_MEDIA_DIRECTORY}/(?:(?:before|after)/)?${UUID_SOURCE}\\.(jpg|jpeg|png|webp|mp4|mov|webm)$`,
  "i"
);

const LEGACY_BLOB_PHOTO_PATH_PATTERN = new RegExp(
  `^${COMPLAINT_MEDIA_DIRECTORY}/${UUID_SOURCE}-${UUID_SOURCE}\\.(jpg|jpeg|png|webp)$`,
  "i"
);

const LEGACY_BLOB_VIDEO_PATH_PATTERN = new RegExp(
  `^pengaduan-video/${UUID_SOURCE}\\.(mp4|mov|webm)$`,
  "i"
);

const LEGACY_UPLOAD_NAME_PATTERN = new RegExp(
  `^${UUID_SOURCE}\\.(jpg|jpeg|png|webp)$`,
  "i"
);

const STORAGE_BUCKET_PATTERN = /^[a-z0-9][a-z0-9._-]{1,61}[a-z0-9]$/i;

const MP4_BRANDS = new Set([
  "isom",
  "iso2",
  "iso3",
  "iso4",
  "iso5",
  "iso6",
  "iso8",
  "iso9",
  "mp41",
  "mp42",
  "avc1",
  "dash",
  "M4V ",
  "M4VH",
  "M4VP",
  "f4v ",
  "F4V ",
  "mmp4",
  "MSNV",
  "NDAS",
  "NDSC",
  "isml",
]);

const QUICKTIME_BRANDS = new Set(["qt  "]);

export function isRequestBodyTooLargeError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;

  const cause = (error as { cause?: unknown }).cause;
  const code =
    cause && typeof cause === "object" && "code" in cause
      ? String((cause as { code?: unknown }).code ?? "")
      : "";

  return /too large|body exceeded|payload too large|limit.*exceed|exceeded.*limit|max.*size|exceeds|request entity too large|LIMIT_FILE_SIZE/i.test(
    `${error.message} ${code}`
  );
}

export function complaintMediaKindForMime(
  mimeType: string
): ComplaintMediaKind | null {
  const normalized = mimeType.trim().toLowerCase();

  if ((PHOTO_MIME_TYPES as readonly string[]).includes(normalized)) {
    return "image";
  }

  if ((VIDEO_MIME_TYPES as readonly string[]).includes(normalized)) {
    return "video";
  }

  return null;
}

function hasSafePathCharacters(path: string): boolean {
  if (typeof path !== "string") return false;
  if (!path || path.length > 200) return false;
  if (path.includes("\0") || path.includes("\\")) return false;
  if (path.includes("..") || path.includes("%")) return false;
  return true;
}

function resolvePathMime(
  path: string,
  pattern: RegExp
): ComplaintMediaMimeType | null {
  if (!hasSafePathCharacters(path)) return null;
  const match = pattern.exec(path);
  if (!match) return null;
  return MIME_BY_EXTENSION[match[1].toLowerCase()] ?? null;
}

export function isValidComplaintMediaPath(
  path: string,
  kind?: ComplaintMediaKind
): boolean {
  const mimeType = resolvePathMime(path, MEDIA_PATH_PATTERN);
  if (!mimeType) return false;
  return kind ? complaintMediaKindForMime(mimeType) === kind : true;
}

export function isValidLegacyBlobMediaPath(
  path: string,
  kind?: ComplaintMediaKind
): boolean {
  const mimeType =
    resolvePathMime(path, LEGACY_BLOB_PHOTO_PATH_PATTERN) ??
    resolvePathMime(path, LEGACY_BLOB_VIDEO_PATH_PATTERN);
  if (!mimeType) return false;
  return kind ? complaintMediaKindForMime(mimeType) === kind : true;
}

export function isValidReadableComplaintMediaPath(
  path: string,
  kind?: ComplaintMediaKind
): boolean {
  return (
    isValidComplaintMediaPath(path, kind) ||
    isValidLegacyBlobMediaPath(path, kind)
  );
}

export function assertComplaintMediaPath(
  path: string,
  kind?: ComplaintMediaKind
): string {
  if (!isValidComplaintMediaPath(path, kind)) {
    throw new MediaValidationError("Path media tidak valid.");
  }

  return path;
}

export function assertReadableComplaintMediaPath(
  path: string,
  kind?: ComplaintMediaKind
): string {
  if (!isValidReadableComplaintMediaPath(path, kind)) {
    throw new MediaValidationError("Path media tidak valid.");
  }

  return path;
}

export function getComplaintMediaContentType(
  path: string
): ComplaintMediaMimeType | null {
  return resolvePathMime(path, MEDIA_PATH_PATTERN);
}

export function getReadableComplaintMediaContentType(
  path: string
): ComplaintMediaMimeType | null {
  return (
    resolvePathMime(path, MEDIA_PATH_PATTERN) ??
    resolvePathMime(path, LEGACY_BLOB_PHOTO_PATH_PATTERN) ??
    resolvePathMime(path, LEGACY_BLOB_VIDEO_PATH_PATTERN)
  );
}

export function validateStorageBucketName(bucket: string): string {
  const trimmed = bucket.trim();
  if (
    !trimmed ||
    trimmed.includes("..") ||
    trimmed.includes("/") ||
    trimmed.includes("\\") ||
    !STORAGE_BUCKET_PATTERN.test(trimmed)
  ) {
    throw new Error("Nama bucket Supabase Storage tidak valid.");
  }
  return trimmed;
}

export function isValidLegacyUploadFileName(name: string): boolean {
  if (typeof name !== "string") return false;
  if (!name || name.length > 100) return false;
  if (name.includes("/") || name.includes("\\") || name.includes("\0")) {
    return false;
  }

  return LEGACY_UPLOAD_NAME_PATTERN.test(name);
}

function isJpeg(bytes: Buffer): boolean {
  if (bytes.length < 4) return false;
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    return false;
  }

  const marker = bytes[3];
  return marker >= 0xc0 && marker <= 0xfe && marker !== 0xff;
}

function isPng(bytes: Buffer): boolean {
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);

  if (bytes.length < 16) return false;
  if (!bytes.subarray(0, 8).equals(signature)) return false;

  return bytes.toString("ascii", 12, 16) === "IHDR";
}

function isWebp(bytes: Buffer): boolean {
  if (bytes.length < 16) return false;
  if (bytes.toString("ascii", 0, 4) !== "RIFF") return false;
  if (bytes.toString("ascii", 8, 12) !== "WEBP") return false;

  const riffSize = bytes.readUInt32LE(4);
  if (riffSize < 12 || riffSize + 8 > bytes.length) return false;

  const chunk = bytes.toString("ascii", 12, 16);
  return chunk === "VP8 " || chunk === "VP8L" || chunk === "VP8X";
}

function isWebm(bytes: Buffer): boolean {
  if (bytes.length < 4) return false;

  const ebml =
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3;

  if (!ebml) return false;

  const header = bytes
    .subarray(0, Math.min(bytes.length, 256))
    .toString("latin1")
    .toLowerCase();

  if (header.includes("matroska") && !header.includes("webm")) {
    return false;
  }

  return true;
}

function detectIsoBmff(
  bytes: Buffer
): VideoMimeType | null {
  if (bytes.length < 16) return null;
  if (bytes.toString("ascii", 4, 8) !== "ftyp") return null;

  const boxSize = bytes.readUInt32BE(0);

  if (boxSize < 16 || boxSize > bytes.length) return null;
  if ((boxSize - 16) % 4 !== 0) return null;

  const majorBrand = bytes.toString("ascii", 8, 12);
  const brands = new Set<string>([majorBrand]);

  for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
    brands.add(bytes.toString("ascii", offset, offset + 4));
  }

  for (const brand of brands) {
    if (QUICKTIME_BRANDS.has(brand)) return "video/quicktime";
  }

  for (const brand of brands) {
    if (MP4_BRANDS.has(brand)) return "video/mp4";
  }

  return null;
}

export function detectComplaintMediaMime(
  bytes: Buffer
): ComplaintMediaMimeType | null {
  if (isJpeg(bytes)) return "image/jpeg";
  if (isPng(bytes)) return "image/png";
  if (isWebp(bytes)) return "image/webp";
  if (isWebm(bytes)) return "video/webm";

  return detectIsoBmff(bytes);
}

function assertMediaSize(
  bytes: Buffer,
  kind: ComplaintMediaKind
): void {
  if (bytes.length === 0) {
    throw new MediaValidationError("File media kosong.");
  }

  if (kind === "image" && bytes.length > MAX_PHOTO_BYTES) {
    throw new MediaValidationError(
      "Ukuran foto maksimal 4 MB.",
      413
    );
  }

  if (kind === "video" && bytes.length > MAX_VIDEO_BYTES) {
    throw new MediaValidationError(
      "Ukuran video maksimal 20 MB.",
      413
    );
  }
}

function buildValidatedMedia(
  mimeType: ComplaintMediaMimeType,
  bytes: Buffer
): ValidatedComplaintMedia {
  return {
    mimeType,
    kind: complaintMediaKindForMime(mimeType) as ComplaintMediaKind,
    extension: EXTENSION_BY_MIME[mimeType],
    size: bytes.length,
  };
}

export function validateComplaintMediaFile(
  kind: ComplaintMediaKind,
  bytes: Buffer,
  declaredMimeType: string
): ValidatedComplaintMedia {
  const normalized = declaredMimeType.trim().toLowerCase();
  const allowed =
    kind === "image"
      ? (PHOTO_MIME_TYPES as readonly string[])
      : (VIDEO_MIME_TYPES as readonly string[]);

  if (!allowed.includes(normalized)) {
    throw new MediaValidationError(
      kind === "image"
        ? "Foto harus berformat JPG, PNG, atau WEBP."
        : "Video harus berformat MP4, MOV, atau WEBM."
    );
  }

  assertMediaSize(bytes, kind);

  const detected = detectComplaintMediaMime(bytes);

  if (!detected) {
    throw new MediaValidationError(
      "Isi file tidak sesuai dengan format media yang didukung."
    );
  }

  if (detected !== normalized) {
    throw new MediaValidationError(
      "Isi file tidak sesuai dengan tipe media yang dipilih."
    );
  }

  return buildValidatedMedia(detected, bytes);
}

export function validateComplaintImageFile(
  bytes: Buffer,
  declaredMimeType: string
): ValidatedComplaintMedia {
  const normalized = declaredMimeType.trim().toLowerCase();
  const declared =
    normalized === "image/jpg" ? "image/jpeg" : normalized;

  assertMediaSize(bytes, "image");

  const detected = detectComplaintMediaMime(bytes);

  if (!detected || complaintMediaKindForMime(detected) !== "image") {
    throw new MediaValidationError(
      "Isi file bukan gambar JPG, PNG, atau WEBP yang valid."
    );
  }

  if (declared && declared !== detected) {
    throw new MediaValidationError(
      "Isi file tidak sesuai dengan tipe gambar yang dipilih."
    );
  }

  return buildValidatedMedia(detected, bytes);
}

export type ComplaintMediaUser = {
  id: string;
  role: "ADMIN" | "MAHASISWA" | "DOSEN" | "TEKNISI";
};

export type ComplaintMediaOwner = {
  reporterId: string;
  technicianId: string | null;
};

// Kebijakan DOSEN saat ini: boleh mengakses semua media pengaduan.
export function canAccessComplaintMedia(
  user: ComplaintMediaUser,
  complaint: ComplaintMediaOwner
): boolean {
  if (user.role === "ADMIN" || user.role === "DOSEN") {
    return true;
  }

  if (user.role === "MAHASISWA") {
    return complaint.reporterId === user.id;
  }

  if (user.role === "TEKNISI") {
    return complaint.technicianId === user.id;
  }

  return false;
}

type CleanupLogger = (error: unknown) => void;

export async function cleanupComplaintMedia(
  paths: ReadonlyArray<string | null | undefined>,
  remove: (path: string) => Promise<unknown>,
  logCleanupError?: CleanupLogger
): Promise<void> {
  const uniquePaths = Array.from(
    new Set(paths.filter((path): path is string => Boolean(path)))
  );

  for (const path of uniquePaths) {
    try {
      await remove(path);
    } catch (error) {
      logCleanupError?.(error);
    }
  }
}

export function validateComplaintMediaExtension(
  kind: ComplaintMediaKind,
  fileName: string | undefined | null,
  declaredMimeType: string
): void {
  if (!fileName || !fileName.trim()) {
    return;
  }

  const trimmed = fileName.trim();
  const match = /\.([a-z0-9]+)$/i.exec(trimmed);
  if (!match) {
    return;
  }

  const ext = match[1].toLowerCase();
  const expectedMime = MIME_BY_EXTENSION[ext];
  const normalizedDeclared = declaredMimeType.trim().toLowerCase();

  if (!expectedMime || complaintMediaKindForMime(expectedMime) !== kind) {
    throw new MediaValidationError(
      kind === "image"
        ? "Ekstensi foto harus .jpg, .jpeg, .png, atau .webp."
        : "Ekstensi video harus .mp4, .mov, atau .webm."
    );
  }

  if (normalizedDeclared && expectedMime !== normalizedDeclared) {
    throw new MediaValidationError(
      "Ekstensi file tidak sesuai dengan tipe media yang dipilih."
    );
  }
}

export function computeMediaChecksum(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function extractComplaintMediaPathname(
  url: string | null | undefined,
  kind?: ComplaintMediaKind
): string | null {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed, "http://localhost");
    const isPhotoRoute = parsed.pathname === "/api/pengaduan/foto";
    const isVideoRoute = parsed.pathname === "/api/pengaduan/video";

    if (!isPhotoRoute && !isVideoRoute) return null;
    if (kind === "image" && !isPhotoRoute) return null;
    if (kind === "video" && !isVideoRoute) return null;

    const rawPathname = parsed.searchParams.get("pathname");
    if (!rawPathname) return null;

    const expectedKind: ComplaintMediaKind = isVideoRoute ? "video" : "image";
    if (!isValidReadableComplaintMediaPath(rawPathname, expectedKind)) {
      return null;
    }

    return rawPathname;
  } catch {
    return null;
  }
}

export function extractLegacyUploadFileName(
  url: string | null | undefined
): string | null {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith("/uploads/")) return null;
  const fileName = trimmed.slice("/uploads/".length);
  return isValidLegacyUploadFileName(fileName) ? fileName : null;
}

export function buildDeterministicMigrationPath(
  sourceKey: string,
  extension: string,
  stage: "BEFORE" | "AFTER" = "BEFORE"
): string {
  const hash = createHash("sha256")
    .update(`siperfa-migration:${stage}:${sourceKey}`)
    .digest();
  // Set RFC 4122 version 4 and variant bits for deterministic canonical UUID.
  hash[6] = (hash[6] & 0x0f) | 0x40;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
  const prefix =
    stage === "AFTER"
      ? `${COMPLAINT_MEDIA_DIRECTORY}/after`
      : COMPLAINT_MEDIA_DIRECTORY;
  return `${prefix}/${uuid}.${extension.toLowerCase()}`;
}

export function validateLegacyMediaBuffer(
  kind: ComplaintMediaKind,
  bytes: Buffer,
  declaredMimeType?: string | null,
  fileName?: string | null
): ValidatedComplaintMedia {
  assertMediaSize(bytes, kind);

  const detected = detectComplaintMediaMime(bytes);
  if (!detected || complaintMediaKindForMime(detected) !== kind) {
    throw new MediaValidationError(
      kind === "image"
        ? "Isi file bukan gambar JPG, PNG, atau WEBP yang valid."
        : "Isi file bukan video MP4, MOV, atau WEBM yang valid."
    );
  }

  const rawDeclared = (declaredMimeType ?? "").trim().toLowerCase();
  const normalizedDeclared =
    rawDeclared === "image/jpg" ? "image/jpeg" : rawDeclared;
  const effectiveDeclared =
    normalizedDeclared && normalizedDeclared !== "application/octet-stream"
      ? normalizedDeclared
      : "";

  if (effectiveDeclared && effectiveDeclared !== detected) {
    throw new MediaValidationError(
      "Isi file tidak sesuai dengan tipe media yang diharapkan."
    );
  }

  if (fileName && fileName.trim()) {
    validateComplaintMediaExtension(kind, fileName, detected);
  }

  return buildValidatedMedia(detected, bytes);
}

export type ParsedHttpRangeSyntax =
  | { valid: true; start: number | null; end: number | null }
  | { valid: false };

export type ParsedHttpRange =
  | {
      ok: true;
      start: number;
      end: number;
      length: number;
      contentRange: string;
    }
  | {
      ok: false;
      status: 416;
      contentRange: string;
    };

export function parseHttpRangeSyntax(
  rangeHeader: string
): ParsedHttpRangeSyntax {
  const trimmed = rangeHeader.trim();
  if (!/^bytes=/i.test(trimmed)) {
    return { valid: false };
  }

  const spec = trimmed.slice(6).trim();
  if (!spec || spec.includes(",")) {
    return { valid: false };
  }

  const match = /^(\d*)-(\d*)$/.exec(spec);
  if (!match) {
    return { valid: false };
  }

  const rawStart = match[1];
  const rawEnd = match[2];

  if (!rawStart && !rawEnd) {
    return { valid: false };
  }

  if (!rawStart && rawEnd) {
    const suffixLength = Number.parseInt(rawEnd, 10);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
      return { valid: false };
    }
    return { valid: true, start: null, end: suffixLength };
  }

  const start = Number.parseInt(rawStart, 10);
  if (!Number.isSafeInteger(start) || start < 0) {
    return { valid: false };
  }

  if (!rawEnd) {
    return { valid: true, start, end: null };
  }

  const end = Number.parseInt(rawEnd, 10);
  if (!Number.isSafeInteger(end) || end < start) {
    return { valid: false };
  }

  return { valid: true, start, end };
}

export function parseHttpRangeHeader(
  rangeHeader: string,
  totalSize: number
): ParsedHttpRange {
  const safeTotal = Number.isFinite(totalSize) && totalSize > 0 ? Math.floor(totalSize) : 0;
  if (safeTotal <= 0) {
    return {
      ok: false,
      status: 416,
      contentRange: `bytes */${safeTotal}`,
    };
  }

  const syntax = parseHttpRangeSyntax(rangeHeader);
  if (!syntax.valid) {
    return {
      ok: false,
      status: 416,
      contentRange: `bytes */${safeTotal}`,
    };
  }

  let start: number;
  let end: number;

  if (syntax.start === null) {
    const suffixLength = syntax.end as number;
    start = Math.max(0, safeTotal - suffixLength);
    end = safeTotal - 1;
  } else {
    start = syntax.start;
    end = syntax.end === null ? safeTotal - 1 : Math.min(syntax.end, safeTotal - 1);
  }

  if (start < 0 || start >= safeTotal || end < start) {
    return {
      ok: false,
      status: 416,
      contentRange: `bytes */${safeTotal}`,
    };
  }

  return {
    ok: true,
    start,
    end,
    length: end - start + 1,
    contentRange: `bytes ${start}-${end}/${safeTotal}`,
  };
}

export function sanitizeOriginalMediaName(
  rawName: string | undefined | null,
  fallbackName: string
): string {
  if (typeof rawName !== "string") return fallbackName;
  const normalized = rawName.replace(/[\0\r\n]/g, "").trim();
  if (!normalized) return fallbackName;
  const segments = normalized.split(/[/\\]/);
  const baseName = segments[segments.length - 1]?.trim() || "";
  if (!baseName || baseName === "." || baseName === "..") {
    return fallbackName;
  }
  return baseName.slice(0, 180);
}

export function buildComplaintMediaUrl(
  storagePath: string,
  mediaType: "PHOTO" | "VIDEO" | ComplaintMediaKind
): string {
  const endpoint =
    mediaType === "VIDEO" || mediaType === "video"
      ? "/api/pengaduan/video"
      : "/api/pengaduan/foto";
  return `${endpoint}?pathname=${encodeURIComponent(storagePath)}`;
}

export type SerializedComplaintMedia = {
  id: string;
  mediaType: "PHOTO" | "VIDEO";
  stage: "BEFORE" | "AFTER";
  url: string;
  mimeType: string | null;
  originalName: string;
  sizeBytes: number | null;
  caption: string | null;
  createdAt: string;
  uploadedById: string | null;
  uploadedByName: string | null;
  uploadedByRole: string | null;
};

type RawComplaintMediaInput = {
  id: string;
  mediaType: "PHOTO" | "VIDEO";
  stage: "BEFORE" | "AFTER";
  storagePath: string;
  mimeType: string;
  originalName: string;
  sizeBytes: number;
  caption: string | null;
  createdAt: Date | string;
  uploadedById?: string;
  uploadedBy?: {
    id?: string;
    name: string;
    role?: string;
  } | null;
};

export function partitionComplaintMedia(complaint: {
  id: string;
  photoUrl: string | null;
  videoUrl: string | null;
  createdAt: Date | string;
  reporter?: { id?: string; name?: string | null; role?: string | null } | null;
  media?: RawComplaintMediaInput[] | null;
}): {
  beforeMedia: SerializedComplaintMedia[];
  afterMedia: SerializedComplaintMedia[];
} {
  const toIso = (val: Date | string) =>
    val instanceof Date ? val.toISOString() : new Date(val).toISOString();

  const items: SerializedComplaintMedia[] = (complaint.media ?? []).map((m) => ({
    id: m.id,
    mediaType: m.mediaType,
    stage: m.stage,
    url: buildComplaintMediaUrl(m.storagePath, m.mediaType),
    mimeType: m.mimeType,
    originalName: m.originalName,
    sizeBytes: m.sizeBytes,
    caption: m.caption ?? null,
    createdAt: toIso(m.createdAt),
    uploadedById: m.uploadedBy?.id ?? m.uploadedById ?? null,
    uploadedByName: m.uploadedBy?.name ?? null,
    uploadedByRole: m.uploadedBy?.role ?? null,
  }));

  const beforeMedia = items.filter((item) => item.stage === "BEFORE");
  const afterMedia = items.filter((item) => item.stage === "AFTER");

  const createdAtIso = toIso(complaint.createdAt);

  if (
    complaint.photoUrl &&
    !beforeMedia.some(
      (item) => item.mediaType === "PHOTO" && item.url === complaint.photoUrl
    )
  ) {
    beforeMedia.unshift({
      id: `legacy-photo-${complaint.id}`,
      mediaType: "PHOTO",
      stage: "BEFORE",
      url: complaint.photoUrl,
      mimeType: null,
      originalName: "Foto kerusakan awal",
      sizeBytes: null,
      caption: null,
      createdAt: createdAtIso,
      uploadedById: complaint.reporter?.id ?? null,
      uploadedByName: complaint.reporter?.name ?? null,
      uploadedByRole: complaint.reporter?.role ?? null,
    });
  }

  if (
    complaint.videoUrl &&
    !beforeMedia.some(
      (item) => item.mediaType === "VIDEO" && item.url === complaint.videoUrl
    )
  ) {
    beforeMedia.push({
      id: `legacy-video-${complaint.id}`,
      mediaType: "VIDEO",
      stage: "BEFORE",
      url: complaint.videoUrl,
      mimeType: null,
      originalName: "Video kerusakan awal",
      sizeBytes: null,
      caption: null,
      createdAt: createdAtIso,
      uploadedById: complaint.reporter?.id ?? null,
      uploadedByName: complaint.reporter?.name ?? null,
      uploadedByRole: complaint.reporter?.role ?? null,
    });
  }

  return { beforeMedia, afterMedia };
}

export async function uploadComplaintMediaPair(
  photo: ComplaintMediaUploadInput | null,
  video: ComplaintMediaUploadInput | null,
  deps: {
    upload: (input: ComplaintMediaUploadInput) => Promise<unknown>;
    remove: (path: string) => Promise<unknown>;
    logCleanupError?: CleanupLogger;
  }
): Promise<UploadedComplaintMedia> {
  let photoPath: string | null = null;
  let videoPath: string | null = null;

  try {
    if (photo) {
      await deps.upload(photo);
      photoPath = photo.path;
    }

    if (video) {
      await deps.upload(video);
      videoPath = video.path;
    }

    return { photoPath, videoPath };
  } catch (error) {
    await cleanupComplaintMedia(
      [photoPath, videoPath],
      deps.remove,
      deps.logCleanupError
    );

    throw error;
  }
}
