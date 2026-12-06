export type ComplaintMediaItem = {
  id: string;
  mediaType: "PHOTO" | "VIDEO";
  stage: "BEFORE" | "AFTER";
  url: string;
  mimeType: string | null;
  originalName: string;
  sizeBytes: number | null;
  caption: string | null;
  createdAt: string;
  uploadedById?: string | null;
  uploadedByName: string | null;
  uploadedByRole: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isNullableNumber(value: unknown): value is number | null {
  return (
    value === null || (typeof value === "number" && Number.isFinite(value))
  );
}

export function isComplaintMediaItem(
  value: unknown
): value is ComplaintMediaItem {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (value.mediaType === "PHOTO" || value.mediaType === "VIDEO") &&
    (value.stage === "BEFORE" || value.stage === "AFTER") &&
    typeof value.url === "string" &&
    isNullableString(value.mimeType) &&
    typeof value.originalName === "string" &&
    isNullableNumber(value.sizeBytes) &&
    isNullableString(value.caption) &&
    typeof value.createdAt === "string" &&
    !Number.isNaN(new Date(value.createdAt).getTime()) &&
    (value.uploadedById === undefined || isNullableString(value.uploadedById)) &&
    isNullableString(value.uploadedByName) &&
    isNullableString(value.uploadedByRole)
  );
}

export function isComplaintMediaArray(
  value: unknown
): value is ComplaintMediaItem[] {
  return Array.isArray(value) && value.every(isComplaintMediaItem);
}

export function resolveBeforeMediaFallback(item: {
  id: string;
  photoUrl: string | null;
  videoUrl: string | null;
  createdAt: string;
  reporter?: { name?: string | null; role?: string | null } | null;
  beforeMedia?: ComplaintMediaItem[];
}): ComplaintMediaItem[] {
  if (item.beforeMedia) {
    return item.beforeMedia;
  }

  const fallback: ComplaintMediaItem[] = [];
  if (item.photoUrl) {
    fallback.push({
      id: `legacy-photo-${item.id}`,
      mediaType: "PHOTO",
      stage: "BEFORE",
      url: item.photoUrl,
      mimeType: null,
      originalName: "Foto kerusakan awal",
      sizeBytes: null,
      caption: null,
      createdAt: item.createdAt,
      uploadedByName: item.reporter?.name ?? null,
      uploadedByRole: item.reporter?.role ?? null,
    });
  }
  if (item.videoUrl) {
    fallback.push({
      id: `legacy-video-${item.id}`,
      mediaType: "VIDEO",
      stage: "BEFORE",
      url: item.videoUrl,
      mimeType: null,
      originalName: "Video kerusakan awal",
      sizeBytes: null,
      caption: null,
      createdAt: item.createdAt,
      uploadedByName: item.reporter?.name ?? null,
      uploadedByRole: item.reporter?.role ?? null,
    });
  }
  return fallback;
}
