export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024;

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

export type ClientMediaKind = "image" | "video";

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
};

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

function readAscii(bytes: Uint8Array, start: number, end: number): string {
  let out = "";
  for (let i = start; i < end && i < bytes.length; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function readUInt32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) >>> 0) |
    (bytes[offset + 1] << 16) |
    (bytes[offset + 2] << 8) |
    bytes[offset + 3]
  );
}

function readUInt32LE(bytes: Uint8Array, offset: number): number {
  return (
    bytes[offset] |
    (bytes[offset + 1] << 8) |
    (bytes[offset + 2] << 16) |
    ((bytes[offset + 3] << 24) >>> 0)
  );
}

function detectClientMediaMime(
  bytes: Uint8Array,
  totalSize: number
): string | null {
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    const marker = bytes[3];
    if (marker >= 0xc0 && marker <= 0xfe && marker !== 0xff) {
      return "image/jpeg";
    }
  }

  if (
    bytes.length >= 16 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a &&
    readAscii(bytes, 12, 16) === "IHDR"
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 16 &&
    readAscii(bytes, 0, 4) === "RIFF" &&
    readAscii(bytes, 8, 12) === "WEBP"
  ) {
    const riffSize = readUInt32LE(bytes, 4);
    const chunk = readAscii(bytes, 12, 16);
    if (
      riffSize >= 12 &&
      riffSize + 8 <= totalSize &&
      (chunk === "VP8 " || chunk === "VP8L" || chunk === "VP8X")
    ) {
      return "image/webp";
    }
  }

  if (
    bytes.length >= 4 &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    let header = "";
    for (let i = 0; i < Math.min(bytes.length, 256); i += 1) {
      header += String.fromCharCode(bytes[i]);
    }
    const lower = header.toLowerCase();
    if (!(lower.includes("matroska") && !lower.includes("webm"))) {
      return "video/webm";
    }
  }

  if (bytes.length >= 16 && readAscii(bytes, 4, 8) === "ftyp") {
    const boxSize = readUInt32BE(bytes, 0);
    if (
      boxSize >= 16 &&
      boxSize <= bytes.length &&
      (boxSize - 16) % 4 === 0
    ) {
      const brands = new Set<string>([readAscii(bytes, 8, 12)]);
      for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
        brands.add(readAscii(bytes, offset, offset + 4));
      }
      for (const brand of brands) {
        if (QUICKTIME_BRANDS.has(brand)) return "video/quicktime";
      }
      for (const brand of brands) {
        if (MP4_BRANDS.has(brand)) return "video/mp4";
      }
    }
  }

  return null;
}

export async function validateClientMediaFile(
  kind: ClientMediaKind,
  file: File
): Promise<{ ok: true } | { ok: false; message: string }> {
  const allowedMimes =
    kind === "image"
      ? (PHOTO_MIME_TYPES as readonly string[])
      : (VIDEO_MIME_TYPES as readonly string[]);

  const normalizedType = file.type.trim().toLowerCase();

  if (!allowedMimes.includes(normalizedType)) {
    return {
      ok: false,
      message:
        kind === "image"
          ? "Pilih foto berformat JPG, PNG, atau WEBP."
          : "Pilih video berformat MP4, MOV, atau WEBM.",
    };
  }

  const extensionMatch = /\.([a-z0-9]+)$/i.exec(file.name.trim());
  const ext = extensionMatch ? extensionMatch[1].toLowerCase() : "";
  const expectedMimeForExt = ext ? MIME_BY_EXTENSION[ext] : undefined;

  if (!expectedMimeForExt || expectedMimeForExt !== normalizedType) {
    return {
      ok: false,
      message:
        kind === "image"
          ? "Ekstensi file foto harus .jpg, .jpeg, .png, atau .webp sesuai formatnya."
          : "Ekstensi file video harus .mp4, .mov, atau .webm sesuai formatnya.",
    };
  }

  if (file.size === 0) {
    return { ok: false, message: "File media tidak boleh kosong." };
  }

  const limit = kind === "image" ? MAX_PHOTO_BYTES : MAX_VIDEO_BYTES;
  if (file.size > limit) {
    return {
      ok: false,
      message:
        kind === "image"
          ? "Ukuran foto maksimal 4 MB."
          : "Ukuran video maksimal 20 MB.",
    };
  }

  try {
    const headerBuffer = await file.slice(0, 256).arrayBuffer();
    const headerBytes = new Uint8Array(headerBuffer);
    const detected = detectClientMediaMime(headerBytes, file.size);

    if (!detected || detected !== normalizedType) {
      return {
        ok: false,
        message: "Isi file tidak sesuai dengan format media yang dipilih.",
      };
    }
  } catch {
    return {
      ok: false,
      message: "File media gagal dibaca. Silakan pilih ulang file.",
    };
  }

  return { ok: true };
}
