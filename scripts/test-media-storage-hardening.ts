import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import {
  buildComplaintMediaUrl,
  buildDeterministicMigrationPath,
  computeMediaChecksum,
  extractComplaintMediaPathname,
  extractLegacyUploadFileName,
  isValidComplaintMediaPath,
  isValidReadableComplaintMediaPath,
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  MediaValidationError,
  parseHttpRangeHeader,
  parseHttpRangeSyntax,
  partitionComplaintMedia,
  sanitizeOriginalMediaName,
  uploadComplaintMediaPair,
  validateComplaintMediaExtension,
  validateComplaintMediaFile,
  validateLegacyMediaBuffer,
  validateStorageBucketName,
} from "../src/lib/complaint-media";
import {
  handleComplaintPhotoGet,
  handleComplaintVideoGet,
  type MediaRouteHandlerDeps,
} from "../src/lib/complaint-media-handler";
import {
  buildLegacyMediaCandidates,
  runLegacyMediaMigrationBatch,
  type LegacyMediaCandidateRecord,
  type LegacyMediaMigrationDeps,
} from "../src/lib/complaint-media-migration";
import { migrateLegacyPhoto } from "../src/lib/complaint-photo-migration";
import {
  fetchVercelBlobPhotoStream,
  fetchVercelBlobVideoStream,
  type VercelBlobAdapter,
} from "../src/lib/vercel-blob-media";

const UUID_1 = "123e4567-e89b-12d3-a456-426614174000";
const UUID_2 = "223e4567-e89b-12d3-a456-426614174111";

function makeJpeg(extraSize = 0) {
  const base = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46,
    0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
  ]);
  return extraSize > 0 ? Buffer.concat([base, Buffer.alloc(extraSize)]) : base;
}

function makePng() {
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  const length = Buffer.from([0x00, 0x00, 0x00, 0x0d]);
  return Buffer.concat([
    signature,
    length,
    Buffer.from("IHDR", "ascii"),
    Buffer.alloc(12),
  ]);
}

function makeMp4(extraPayload?: Buffer) {
  const brands = Buffer.concat([
    Buffer.from("isom", "ascii"),
    Buffer.alloc(4),
    Buffer.from("isom", "ascii"),
    Buffer.from("mp41", "ascii"),
  ]);
  const header = Buffer.alloc(8);
  header.writeUInt32BE(8 + brands.length, 0);
  header.write("ftyp", 4, "ascii");
  return extraPayload
    ? Buffer.concat([header, brands, extraPayload])
    : Buffer.concat([header, brands, Buffer.from("mdat-sample-video-payload")]);
}

function bufferToStream(bytes: Buffer): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array(bytes));
      controller.close();
    },
  });
}

type StoredObj = { bytes: Buffer; contentType: string };

type MockComplaintMediaRow = {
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
};

type MockComplaintRow = {
  id: string;
  title: string;
  status: string;
  reporterId: string;
  photoUrl: string | null;
  videoUrl: string | null;
  media: MockComplaintMediaRow[];
};

function createMockStores() {
  const supabase = new Map<string, StoredObj>();
  const vercelBlob = new Map<string, StoredObj>();
  const uploadCalls: string[] = [];
  const removeCalls: string[] = [];

  const migrationDeps = (
    complaintsDb: Map<string, MockComplaintRow>,
    options: {
      forceVerifyFailFor?: Set<string>;
      forceDbFailFor?: Set<string>;
      forceConflictFor?: Set<string>;
    } = {}
  ): LegacyMediaMigrationDeps => ({
    supabaseInfo: async (path) => {
      const obj = supabase.get(path);
      return obj
        ? { exists: true, size: obj.bytes.length, contentType: obj.contentType }
        : { exists: false, size: null };
    },
    uploadToSupabase: async (path, bytes, contentType) => {
      uploadCalls.push(path);
      if (options.forceConflictFor?.has(path)) {
        const err = new Error("Resource already exists") as Error & {
          code?: string;
        };
        err.code = "STORAGE_CONFLICT";
        throw err;
      }
      supabase.set(path, { bytes: Buffer.from(bytes), contentType });
    },
    removeFromSupabase: async (path) => {
      removeCalls.push(path);
      supabase.delete(path);
    },
    verifySupabasePrivateRead: async (path, expectedSize, expectedChecksum) => {
      if (options.forceVerifyFailFor?.has(path)) {
        return { ok: false, reason: "Simulasi verifikasi read privat gagal." };
      }
      const obj = supabase.get(path);
      if (!obj) return { ok: false, reason: "Objek tidak ditemukan di Supabase." };
      if (obj.bytes.length !== expectedSize) {
        return { ok: false, reason: "Ukuran tidak cocok." };
      }
      const actualChecksum = computeMediaChecksum(obj.bytes);
      if (actualChecksum !== expectedChecksum) {
        return { ok: false, reason: "Checksum tidak cocok." };
      }
      return { ok: true };
    },
    inspectSupabasePrivateObject: async (path, kind) => {
      const obj = supabase.get(path);
      if (!obj) return { ok: false, reason: "Objek hilang." };
      const validated = validateLegacyMediaBuffer(kind, obj.bytes, null, path);
      return {
        ok: true,
        sizeBytes: validated.size,
        checksum: computeMediaChecksum(obj.bytes),
        mimeType: validated.mimeType,
      };
    },
    vercelBlobInfo: async (path) => {
      const obj = vercelBlob.get(path);
      return obj
        ? { exists: true, size: obj.bytes.length, contentType: obj.contentType }
        : { exists: false, size: null };
    },
    downloadVercelBlob: async (path, _kind, maxBytes) => {
      const obj = vercelBlob.get(path);
      if (!obj) return null;
      if (obj.bytes.length > maxBytes) {
        throw new Error(`Melebihi batas ${maxBytes}`);
      }
      return {
        bytes: Buffer.from(obj.bytes),
        contentType: obj.contentType,
        checksum: computeMediaChecksum(obj.bytes),
      };
    },
    syncMigratedMetadata: async (input) => {
      if (options.forceDbFailFor?.has(input.complaintId)) {
        throw new Error("Simulasi DB transaction gagal.");
      }
      const row = complaintsDb.get(input.complaintId);
      assert.ok(row);

      if (input.mediaRecordId) {
        const existing = row.media.find((m) => m.id === input.mediaRecordId);
        assert.ok(existing);
        existing.bucket = "pengaduan-media";
        existing.storagePath = input.storagePath;
        existing.mimeType = input.mimeType;
        existing.originalName = input.originalName;
        existing.sizeBytes = input.sizeBytes;
        existing.checksum = input.checksum;
      } else if (!row.media.some((m) => m.storagePath === input.storagePath)) {
        row.media.push({
          id: `media-${row.media.length + 1}`,
          mediaType: input.mediaType,
          stage: input.stage,
          bucket: "pengaduan-media",
          storagePath: input.storagePath,
          mimeType: input.mimeType,
          originalName: input.originalName,
          sizeBytes: input.sizeBytes,
          checksum: input.checksum,
          uploadedById: input.uploadedById,
        });
      }

      if (input.syncLegacyPhotoUrl) {
        row.photoUrl = input.newUrl;
      }
      if (input.syncLegacyVideoUrl) {
        row.videoUrl = input.newUrl;
      }
    },
  });

  return {
    supabase,
    vercelBlob,
    uploadCalls,
    removeCalls,
    migrationDeps,
  };
}

const tests: Array<[string, () => void | Promise<void>]> = [];
function test(name: string, fn: () => void | Promise<void>) {
  tests.push([name, fn]);
}

test("validates bucket names, sanitized original names, and canonical vs legacy readable paths", () => {
  assert.equal(validateStorageBucketName("pengaduan-media"), "pengaduan-media");
  assert.throws(() => validateStorageBucketName("bad/bucket"));
  assert.throws(() => validateStorageBucketName("../secret"));

  assert.equal(
    sanitizeOriginalMediaName("../../etc/foto rusak.jpg", "fallback.jpg"),
    "foto rusak.jpg"
  );
  assert.equal(
    sanitizeOriginalMediaName("C:\\fakepath\\video.mp4\0", "fallback.mp4"),
    "video.mp4"
  );
  assert.equal(sanitizeOriginalMediaName("..", "fallback.jpg"), "fallback.jpg");

  const canonical = `pengaduan/${UUID_1}.jpg`;
  const legacyMigratedPhoto = `pengaduan/${UUID_1}-${UUID_2}.jpg`;
  const legacyVideo = `pengaduan-video/${UUID_1}.mp4`;

  assert.equal(isValidComplaintMediaPath(canonical, "image"), true);
  assert.equal(isValidComplaintMediaPath(legacyMigratedPhoto, "image"), false);
  assert.equal(isValidComplaintMediaPath(legacyVideo, "video"), false);

  assert.equal(isValidReadableComplaintMediaPath(canonical, "image"), true);
  assert.equal(
    isValidReadableComplaintMediaPath(legacyMigratedPhoto, "image"),
    true
  );
  assert.equal(isValidReadableComplaintMediaPath(legacyVideo, "video"), true);
  assert.equal(
    isValidReadableComplaintMediaPath(`pengaduan/../${UUID_1}.jpg`, "image"),
    false
  );
  assert.equal(
    extractComplaintMediaPathname(
      `/api/pengaduan/foto?pathname=${encodeURIComponent(legacyMigratedPhoto)}`,
      "image"
    ),
    legacyMigratedPhoto
  );
  assert.equal(extractLegacyUploadFileName(`/uploads/${UUID_1}.png`), `${UUID_1}.png`);
  assert.equal(extractLegacyUploadFileName("/uploads/../evil.png"), null);
});

test("uploads photo and video pair to Supabase and enforces validation & rollback", async () => {
  const uploaded: string[] = [];
  const removed: string[] = [];

  const photoBytes = makeJpeg(1024);
  const videoBytes = makeMp4();

  const photoValidated = validateComplaintMediaFile("image", photoBytes, "image/jpeg");
  const videoValidated = validateComplaintMediaFile("video", videoBytes, "video/mp4");
  validateComplaintMediaExtension("image", "rusak.jpg", "image/jpeg");
  validateComplaintMediaExtension("video", "bukti.mp4", "video/mp4");

  const res = await uploadComplaintMediaPair(
    {
      path: `pengaduan/${UUID_1}.${photoValidated.extension}`,
      bytes: photoBytes,
      contentType: photoValidated.mimeType,
    },
    {
      path: `pengaduan/${UUID_1}.${videoValidated.extension}`,
      bytes: videoBytes,
      contentType: videoValidated.mimeType,
    },
    {
      upload: async (item) => {
        uploaded.push(item.path);
      },
      remove: async (path) => {
        removed.push(path);
      },
    }
  );

  assert.equal(res.photoPath, `pengaduan/${UUID_1}.jpg`);
  assert.equal(res.videoPath, `pengaduan/${UUID_1}.mp4`);
  assert.equal(uploaded.length, 2);
  assert.equal(removed.length, 0);

  // Oversized limits (4 MB photo, 20 MB video)
  assert.throws(
    () => validateComplaintMediaFile("image", makeJpeg(MAX_PHOTO_BYTES), "image/jpeg"),
    (err: unknown) => err instanceof MediaValidationError && err.status === 413
  );
  assert.throws(
    () =>
      validateComplaintMediaFile(
        "video",
        makeMp4(Buffer.alloc(MAX_VIDEO_BYTES)),
        "video/mp4"
      ),
    (err: unknown) => err instanceof MediaValidationError && err.status === 413
  );
});

test("parses HTTP Range headers strictly and rejects malformed or out-of-bounds ranges with 416", () => {
  assert.deepEqual(parseHttpRangeSyntax("bytes=0-9"), {
    valid: true,
    start: 0,
    end: 9,
  });
  assert.deepEqual(parseHttpRangeSyntax("bytes=10-"), {
    valid: true,
    start: 10,
    end: null,
  });
  assert.deepEqual(parseHttpRangeSyntax("bytes=-5"), {
    valid: true,
    start: null,
    end: 5,
  });

  for (const bad of [
    "bytes=-",
    "bytes=-0",
    "bytes=abc-def",
    "items=0-5",
    "bytes=0-1,2-3",
    "bytes=50-10",
  ]) {
    assert.equal(parseHttpRangeSyntax(bad).valid, false, bad);
    const parsed = parseHttpRangeHeader(bad, 100);
    assert.equal(parsed.ok, false);
    if (!parsed.ok) {
      assert.equal(parsed.status, 416);
      assert.equal(parsed.contentRange, "bytes */100");
    }
  }

  const valid = parseHttpRangeHeader("bytes=10-999", 50);
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.start, 10);
    assert.equal(valid.end, 49);
    assert.equal(valid.length, 40);
    assert.equal(valid.contentRange, "bytes 10-49/50");
  }

  const oob = parseHttpRangeHeader("bytes=50-60", 50);
  assert.equal(oob.ok, false);
  if (!oob.ok) {
    assert.equal(oob.status, 416);
    assert.equal(oob.contentRange, "bytes */50");
  }
});

test("enforces auth, role policy, ownership, technician assignment, private cache headers, and storage error handling on photo/video routes", async () => {
  const photoPath = `pengaduan/${UUID_1}.jpg`;
  const videoPath = `pengaduan/${UUID_1}.mp4`;
  const photoBytes = makeJpeg();
  const videoBytes = makeMp4();

  let currentUser: {
    id: string;
    role: "ADMIN" | "DOSEN" | "MAHASISWA" | "TEKNISI";
  } | null = null;
  let storageReads = 0;

  const baseDeps: MediaRouteHandlerDeps = {
    getSessionUser: async () => currentUser,
    findMediaByStoragePath: async (p) => {
      if (p === photoPath) {
        return {
          bucket: "pengaduan-media",
          mediaType: "PHOTO",
          complaint: { reporterId: "mhs-owner", technicianId: "tech-assigned" },
        };
      }
      if (p === videoPath) {
        return {
          bucket: "pengaduan-media",
          mediaType: "VIDEO",
          complaint: { reporterId: "mhs-owner", technicianId: "tech-assigned" },
        };
      }
      return null;
    },
    findComplaintsByLegacyUrl: async () => [],
    validateBucket: (bucket) => {
      assert.equal(bucket, "pengaduan-media");
    },
    downloadSupabasePhoto: async (p) => {
      storageReads += 1;
      return p === photoPath
        ? { size: photoBytes.length, stream: () => bufferToStream(photoBytes) }
        : null;
    },
    streamSupabaseVideo: async (p, rangeHeader) => {
      storageReads += 1;
      if (p !== videoPath) return null;
      if (rangeHeader) {
        const parsed = parseHttpRangeHeader(rangeHeader, videoBytes.length);
        if (!parsed.ok) {
          return {
            status: 416,
            body: null,
            contentLength: null,
            contentRange: parsed.contentRange,
            acceptRanges: "bytes",
          };
        }
        const slice = videoBytes.subarray(parsed.start, parsed.end + 1);
        return {
          status: 206,
          body: bufferToStream(slice),
          contentLength: String(parsed.length),
          contentRange: parsed.contentRange,
          acceptRanges: "bytes",
        };
      }
      return {
        status: 200,
        body: bufferToStream(videoBytes),
        contentLength: String(videoBytes.length),
        contentRange: null,
        acceptRanges: "bytes",
      };
    },
  };

  // 401 unauthenticated
  const unauthPhoto = await handleComplaintPhotoGet(photoPath, baseDeps);
  assert.equal(unauthPhoto.status, 401);
  assert.equal(storageReads, 0);

  // 403 for non-owner MAHASISWA and unassigned TEKNISI BEFORE touching storage
  currentUser = { id: "mhs-other", role: "MAHASISWA" };
  const otherStudentRes = await handleComplaintPhotoGet(photoPath, baseDeps);
  assert.equal(otherStudentRes.status, 403);
  assert.equal(storageReads, 0);

  currentUser = { id: "tech-other", role: "TEKNISI" };
  const otherTechRes = await handleComplaintVideoGet(videoPath, null, baseDeps);
  assert.equal(otherTechRes.status, 403);
  assert.equal(storageReads, 0);

  // 400 path traversal / wrong mediaType
  currentUser = { id: "adm-1", role: "ADMIN" };
  const traversalRes = await handleComplaintPhotoGet(
    `pengaduan/../${UUID_1}.jpg`,
    baseDeps
  );
  assert.equal(traversalRes.status, 400);
  const wrongTypeRes = await handleComplaintPhotoGet(videoPath, baseDeps);
  assert.equal(wrongTypeRes.status, 400);

  // 404 missing
  const notFoundRes = await handleComplaintPhotoGet(
    `pengaduan/${UUID_2}.jpg`,
    baseDeps
  );
  assert.equal(notFoundRes.status, 404);

  // 200 authorized roles (MAHASISWA owner, TEKNISI assigned, DOSEN, ADMIN)
  for (const allowedUser of [
    { id: "mhs-owner", role: "MAHASISWA" as const },
    { id: "tech-assigned", role: "TEKNISI" as const },
    { id: "dsn-1", role: "DOSEN" as const },
    { id: "adm-1", role: "ADMIN" as const },
  ]) {
    currentUser = allowedUser;
    const okPhoto = await handleComplaintPhotoGet(photoPath, baseDeps);
    assert.equal(okPhoto.status, 200);
    assert.equal(okPhoto.headers.get("Cache-Control"), "private, no-store");
    assert.equal(okPhoto.headers.get("X-Content-Type-Options"), "nosniff");
    assert.equal(okPhoto.headers.get("Content-Type"), "image/jpeg");
    const received = Buffer.from(await okPhoto.arrayBuffer());
    assert.deepEqual(received, photoBytes);
  }

  // Video 206 partial content & 416 invalid range
  const partialVideo = await handleComplaintVideoGet(
    videoPath,
    "bytes=0-7",
    baseDeps
  );
  assert.equal(partialVideo.status, 206);
  assert.equal(partialVideo.headers.get("Accept-Ranges"), "bytes");
  assert.equal(
    partialVideo.headers.get("Content-Range"),
    `bytes 0-7/${videoBytes.length}`
  );
  assert.equal(partialVideo.headers.get("Content-Length"), "8");
  assert.equal(partialVideo.headers.get("Cache-Control"), "private, no-store");
  assert.deepEqual(
    Buffer.from(await partialVideo.arrayBuffer()),
    videoBytes.subarray(0, 8)
  );

  const invalidRangeVideo = await handleComplaintVideoGet(
    videoPath,
    "bytes=999999-",
    baseDeps
  );
  assert.equal(invalidRangeVideo.status, 416);
  assert.equal(
    invalidRangeVideo.headers.get("Content-Range"),
    `bytes */${videoBytes.length}`
  );
  assert.equal((await invalidRangeVideo.text()).length, 0);

  // 500 on storage failure
  const errorRes = await handleComplaintPhotoGet(photoPath, {
    ...baseDeps,
    downloadSupabasePhoto: async () => {
      throw new Error("Supabase unavailable");
    },
  });
  assert.equal(errorRes.status, 500);
});

test("falls back to Vercel Blob for legacy photo & video with full HTTP Range support", async () => {
  const legacyPhotoPath = `pengaduan/${UUID_1}-${UUID_2}.jpg`;
  const legacyVideoPath = `pengaduan-video/${UUID_1}.mp4`;
  const photoBytes = makeJpeg(16);
  const videoBytes = makeMp4(Buffer.from("0123456789abcdef"));

  const blobAdapter: VercelBlobAdapter = {
    head: async (pathname) => {
      if (pathname === legacyVideoPath) {
        return {
          size: videoBytes.length,
          uploadedAt: new Date(),
          pathname,
          contentType: "video/mp4",
          contentDisposition: "inline",
          cacheControl: "no-store",
          url: `https://blob.example/${pathname}`,
          downloadUrl: `https://blob.example/${pathname}?download=1`,
          etag: '"etag-video"',
        };
      }
      throw Object.assign(new Error("Blob not found"), {
        name: "BlobNotFoundError",
      });
    },
    get: async (pathname, options) => {
      if (pathname === legacyPhotoPath) {
        return {
          statusCode: 200,
          stream: bufferToStream(photoBytes),
          headers: new Headers({
            "content-length": String(photoBytes.length),
            "content-type": "image/jpeg",
          }),
          blob: {
            url: `https://blob.example/${pathname}`,
            downloadUrl: `https://blob.example/${pathname}?download=1`,
            pathname,
            contentType: "image/jpeg",
            contentDisposition: "inline",
            cacheControl: "no-store",
            size: photoBytes.length,
            uploadedAt: new Date(),
            etag: '"etag-photo"',
          },
        };
      }
      if (pathname === legacyVideoPath) {
        const range = new Headers(options.headers).get("Range");
        if (range) {
          const parsed = parseHttpRangeHeader(range, videoBytes.length);
          if (!parsed.ok) {
            throw new Error("Failed to fetch blob: 416 Range Not Satisfiable");
          }
          const slice = videoBytes.subarray(parsed.start, parsed.end + 1);
          return {
            statusCode: 200, // Mimics @vercel/blob SDK behavior
            stream: bufferToStream(slice),
            headers: new Headers({
              "content-length": String(parsed.length),
              "content-range": parsed.contentRange,
              "accept-ranges": "bytes",
            }),
            blob: {
              url: `https://blob.example/${pathname}`,
              downloadUrl: `https://blob.example/${pathname}?download=1`,
              pathname,
              contentType: "video/mp4",
              contentDisposition: "inline",
              cacheControl: "no-store",
              size: slice.length,
              uploadedAt: new Date(),
              etag: '"etag-video"',
            },
          };
        }
        return {
          statusCode: 200,
          stream: bufferToStream(videoBytes),
          headers: new Headers({
            "content-length": String(videoBytes.length),
            "accept-ranges": "bytes",
          }),
          blob: {
            url: `https://blob.example/${pathname}`,
            downloadUrl: `https://blob.example/${pathname}?download=1`,
            pathname,
            contentType: "video/mp4",
            contentDisposition: "inline",
            cacheControl: "no-store",
            size: videoBytes.length,
            uploadedAt: new Date(),
            etag: '"etag-video"',
          },
        };
      }
      return null;
    },
  };

  const deps: MediaRouteHandlerDeps = {
    getSessionUser: async () => ({ id: "adm-1", role: "ADMIN" }),
    findMediaByStoragePath: async () => null,
    findComplaintsByLegacyUrl: async (kind, urls) => {
      if (
        kind === "image" &&
        urls.some((u) => u.includes(encodeURIComponent(legacyPhotoPath)))
      ) {
        return [{ reporterId: "mhs-1", technicianId: null }];
      }
      if (
        kind === "video" &&
        urls.some((u) => u.includes(encodeURIComponent(legacyVideoPath)))
      ) {
        return [{ reporterId: "mhs-1", technicianId: null }];
      }
      return [];
    },
    validateBucket: () => {},
    downloadSupabasePhoto: async () => null,
    fetchVercelBlobPhoto: (p) => fetchVercelBlobPhotoStream(p, blobAdapter),
    streamSupabaseVideo: async () => null,
    fetchVercelBlobVideo: (p, range) =>
      fetchVercelBlobVideoStream(p, range, blobAdapter),
  };

  const photoRes = await handleComplaintPhotoGet(legacyPhotoPath, deps);
  assert.equal(photoRes.status, 200);
  assert.deepEqual(Buffer.from(await photoRes.arrayBuffer()), photoBytes);

  const videoPartial = await handleComplaintVideoGet(
    legacyVideoPath,
    "bytes=0-11",
    deps
  );
  assert.equal(videoPartial.status, 206);
  assert.equal(
    videoPartial.headers.get("Content-Range"),
    `bytes 0-11/${videoBytes.length}`
  );
  assert.deepEqual(
    Buffer.from(await videoPartial.arrayBuffer()),
    videoBytes.subarray(0, 12)
  );

  const video416 = await handleComplaintVideoGet(
    legacyVideoPath,
    "bytes=999999-",
    deps
  );
  assert.equal(video416.status, 416);
  assert.equal(
    video416.headers.get("Content-Range"),
    `bytes */${videoBytes.length}`
  );
});

test("migrates legacy /uploads/ photo with verification, prevents duplication, and cleans up on verification failure", async () => {
  const bytes = makePng();
  const checksum = computeMediaChecksum(bytes);
  const oldUrl = `/uploads/${UUID_1}.png`;
  const expectedTarget = buildDeterministicMigrationPath(oldUrl, "png", "BEFORE");

  const stored = new Map<string, Buffer>();
  let dbUrl = oldUrl;

  const failVerify = await migrateLegacyPhoto(
    { name: `${UUID_1}.png`, type: "image/png", bytes },
    {
      findComplaintIdByPhotoUrl: async (url) => (url === dbUrl ? "cmp-1" : null),
      upload: async (path, b) => {
        stored.set(path, b);
      },
      remove: async (path) => {
        stored.delete(path);
      },
      verifyObject: async (path) => ({
        ok: stored.has(path),
        exists: stored.has(path),
      }),
      verifyPrivateRead: async () => ({
        ok: false,
        reason: "Checksum mismatch simulation",
      }),
      updatePhotoUrl: async (_id, url) => {
        dbUrl = url;
      },
    }
  );

  assert.equal(failVerify.outcome, "failed");
  assert.equal(stored.size, 0); // cleaned up failed target object
  assert.equal(dbUrl, oldUrl); // DB NOT updated

  // Retry succeeds
  const okRun = await migrateLegacyPhoto(
    { name: `${UUID_1}.png`, type: "image/png", bytes },
    {
      findComplaintIdByPhotoUrl: async (url) => (url === dbUrl ? "cmp-1" : null),
      upload: async (path, b) => {
        stored.set(path, b);
      },
      remove: async (path) => {
        stored.delete(path);
      },
      verifyObject: async (path, size) => ({
        ok: stored.get(path)?.length === size,
        exists: stored.has(path),
      }),
      verifyPrivateRead: async (path, size, expectedSum) => {
        const b = stored.get(path);
        return b && b.length === size && computeMediaChecksum(b) === expectedSum
          ? { ok: true }
          : { ok: false };
      },
      updatePhotoUrl: async (_id, url) => {
        dbUrl = url;
      },
    }
  );

  assert.equal(okRun.outcome, "migrated");
  assert.equal(okRun.targetPath, expectedTarget);
  assert.equal(okRun.checksum, checksum);
  assert.equal(stored.size, 1);

  // Idempotent rerun reports already_in_supabase without re-uploading
  let reuploadCount = 0;
  const rerun = await migrateLegacyPhoto(
    { name: `${UUID_1}.png`, type: "image/png", bytes },
    {
      findComplaintIdByPhotoUrl: async (url) => (url === dbUrl ? "cmp-1" : null),
      checkAlreadyMigrated: async ({ targetPath }) => stored.has(targetPath),
      upload: async () => {
        reuploadCount += 1;
      },
      remove: async () => {},
      updatePhotoUrl: async () => {},
    }
  );

  assert.equal(rerun.outcome, "already_in_supabase");
  assert.equal(reuploadCount, 0);
});

test("migrates legacy Vercel Blob photos and videos idempotently with resumable batches, failure recovery, and DB consistency", async () => {
  const { supabase, vercelBlob, uploadCalls, removeCalls, migrationDeps } =
    createMockStores();

  const photoCanonical = `pengaduan/${UUID_1}.jpg`;
  const photoNonCanonical = `pengaduan/${UUID_1}-${UUID_2}.png`;
  const videoLegacyPath = `pengaduan-video/${UUID_1}.mp4`;
  const videoAfterPath = `pengaduan/after/${UUID_2}.mp4`;

  const photo1Bytes = makeJpeg(128);
  const photo2Bytes = makePng();
  const video1Bytes = makeMp4(Buffer.alloc(1024, 0xaa));
  const video2Bytes = makeMp4(Buffer.alloc(512, 0xbb));

  vercelBlob.set(photoCanonical, { bytes: photo1Bytes, contentType: "image/jpeg" });
  vercelBlob.set(photoNonCanonical, { bytes: photo2Bytes, contentType: "image/png" });
  vercelBlob.set(videoLegacyPath, { bytes: video1Bytes, contentType: "video/mp4" });
  // videoAfterPath is ALREADY in Supabase (simulating previously uploaded media)
  supabase.set(videoAfterPath, { bytes: video2Bytes, contentType: "video/mp4" });

  const complaintsDb = new Map<string, MockComplaintRow>([
    [
      "cmp-1",
      {
        id: "cmp-1",
        title: "Lampu Kelas Mati",
        status: "DIPROSES",
        reporterId: "mhs-1",
        photoUrl: buildComplaintMediaUrl(photoCanonical, "PHOTO"),
        videoUrl: buildComplaintMediaUrl(videoLegacyPath, "VIDEO"),
        media: [],
      },
    ],
    [
      "cmp-2",
      {
        id: "cmp-2",
        title: "AC Bocor",
        status: "SELESAI",
        reporterId: "dsn-1",
        photoUrl: `/api/pengaduan/foto?pathname=${encodeURIComponent(photoNonCanonical)}`,
        videoUrl: null,
        media: [
          {
            id: "med-after-1",
            mediaType: "VIDEO" as const,
            stage: "AFTER" as const,
            bucket: "pengaduan-media",
            storagePath: videoAfterPath,
            mimeType: "video/mp4",
            originalName: "hasil.mp4",
            sizeBytes: video2Bytes.length,
            checksum: computeMediaChecksum(video2Bytes),
            uploadedById: "tech-1",
          },
        ],
      },
    ],
    [
      "cmp-3",
      {
        id: "cmp-3",
        title: "Kursi Rusak",
        status: "MENUNGGU",
        reporterId: "mhs-2",
        photoUrl: `/uploads/${UUID_2}.jpg`,
        videoUrl: null,
        media: [],
      },
    ],
  ]);

  const snapshotCandidates = () =>
    buildLegacyMediaCandidates(
      Array.from(complaintsDb.values()).map((c) => ({
        complaintId: c.id,
        reporterId: c.reporterId,
        photoUrl: c.photoUrl,
        videoUrl: c.videoUrl,
        media: c.media,
      })) as LegacyMediaCandidateRecord[],
      "ALL"
    );

  // 1. Audit mode is read-only and accurately identifies dependencies
  const auditReport = await runLegacyMediaMigrationBatch(
    snapshotCandidates(),
    { mode: "audit", limit: 20 },
    migrationDeps(complaintsDb)
  );
  assert.equal(auditReport.summary.totalFound, 5);
  assert.equal(auditReport.summary.alreadyInSupabase, 1);
  assert.equal(auditReport.summary.stillDependentOnVercelBlob, 3);
  assert.equal(auditReport.summary.skipped, 1); // local /uploads/
  assert.equal(uploadCalls.length, 0);

  // 2. Simulate partial failure on cmp-1 video verification while cmp-1 photo succeeds
  const failedTargetVideo = buildDeterministicMigrationPath(
    videoLegacyPath,
    "mp4",
    "BEFORE"
  );
  const batch1 = await runLegacyMediaMigrationBatch(
    snapshotCandidates(),
    { mode: "migrate", limit: 2 },
    migrationDeps(complaintsDb, {
      forceVerifyFailFor: new Set([failedTargetVideo]),
    })
  );

  assert.equal(batch1.summary.migrated, 1);
  assert.equal(batch1.summary.failed, 1);
  assert.equal(batch1.summary.hasMore, true);
  assert.ok(batch1.summary.nextCursor);
  // Failed video upload was cleaned up in Supabase, Vercel Blob sources remain intact!
  assert.equal(removeCalls.includes(failedTargetVideo), true);
  assert.equal(supabase.has(failedTargetVideo), false);
  assert.equal(vercelBlob.has(photoCanonical), true);
  assert.equal(vercelBlob.has(videoLegacyPath), true);

  // 3. Resume remaining items from nextCursor (cmp-2 photo, cmp-2 video, cmp-3 local)
  const batch2 = await runLegacyMediaMigrationBatch(
    snapshotCandidates(),
    { mode: "migrate", cursor: batch1.summary.nextCursor, limit: 10 },
    migrationDeps(complaintsDb)
  );
  assert.equal(batch2.summary.migrated, 1); // photoNonCanonical -> canonical
  assert.equal(batch2.summary.alreadyInSupabase, 1); // videoAfterPath
  assert.equal(batch2.summary.skipped, 1); // local /uploads/
  assert.equal(batch2.summary.hasMore, false);

  // 4. Retry full migration without failure injection to finish cmp-1 failed video
  const retryRun = await runLegacyMediaMigrationBatch(
    snapshotCandidates(),
    { mode: "migrate", limit: 20 },
    migrationDeps(complaintsDb)
  );
  assert.equal(retryRun.summary.migrated, 1); // cmp-1 video now migrated!
  assert.equal(retryRun.summary.alreadyInSupabase, 3); // photoCanonical, photoNonCanonical, videoAfterPath
  assert.equal(retryRun.summary.skipped, 1); // local /uploads/
  assert.equal(retryRun.summary.failed, 0);
  assert.equal(retryRun.summary.stillDependentOnVercelBlob, 0);

  // 5. Re-run migration completely idempotently — zero new uploads!
  const uploadsBeforeIdempotentRerun = uploadCalls.length;
  const idempotentRun = await runLegacyMediaMigrationBatch(
    snapshotCandidates(),
    { mode: "migrate", limit: 20 },
    migrationDeps(complaintsDb)
  );
  assert.equal(uploadCalls.length, uploadsBeforeIdempotentRerun);
  assert.equal(idempotentRun.summary.migrated, 0);
  assert.equal(idempotentRun.summary.alreadyInSupabase, 4);
  assert.equal(idempotentRun.summary.stillDependentOnVercelBlob, 0);

  // 6. Verify DB metadata consistency & non-destructive preservation of unrelated fields
  const cmp1 = complaintsDb.get("cmp-1")!;
  const cmp2 = complaintsDb.get("cmp-2")!;
  assert.equal(cmp1.title, "Lampu Kelas Mati");
  assert.equal(cmp1.status, "DIPROSES");
  assert.equal(cmp1.media.length, 2);
  assert.equal(
    cmp1.videoUrl,
    buildComplaintMediaUrl(failedTargetVideo, "VIDEO")
  );
  assert.equal(
    cmp2.photoUrl,
    buildComplaintMediaUrl(
      buildDeterministicMigrationPath(photoNonCanonical, "png", "BEFORE"),
      "PHOTO"
    )
  );
  assert.equal(cmp2.title, "AC Bocor");

  const partitioned = partitionComplaintMedia({
    id: cmp1.id,
    photoUrl: cmp1.photoUrl,
    videoUrl: cmp1.videoUrl,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    media: cmp1.media.map((m) => ({
      ...m,
      caption: null,
      createdAt: new Date("2026-12-01T00:00:00Z"),
      uploadedBy: { id: "mhs-1", name: "Mahasiswa", role: "MAHASISWA" },
    })),
  });
  assert.equal(partitioned.beforeMedia.length, 2);
  assert.equal(partitioned.afterMedia.length, 0);

  // Verify SHA-256 checksum matches original bytes
  const migratedVideoChecksum = cmp1.media.find(
    (m) => m.mediaType === "VIDEO"
  )?.checksum;
  assert.equal(
    migratedVideoChecksum,
    createHash("sha256").update(video1Bytes).digest("hex")
  );
});

test("enforces maxBatchBytes for large video batches, cleans up on DB rollback, and handles StorageConflictError safely", async () => {
  const { supabase, vercelBlob, removeCalls, migrationDeps } = createMockStores();

  const videoPath1 = `pengaduan/${UUID_1}.mp4`;
  const videoPath2 = `pengaduan/${UUID_2}.mp4`;
  const v1 = makeMp4(Buffer.alloc(2048, 0x01));
  const v2 = makeMp4(Buffer.alloc(2048, 0x02));
  vercelBlob.set(videoPath1, { bytes: v1, contentType: "video/mp4" });
  vercelBlob.set(videoPath2, { bytes: v2, contentType: "video/mp4" });

  const complaintsDb = new Map<string, MockComplaintRow>([
    [
      "cmp-b1",
      {
        id: "cmp-b1",
        title: "Video 1",
        status: "MENUNGGU",
        reporterId: "mhs-1",
        photoUrl: null,
        videoUrl: buildComplaintMediaUrl(videoPath1, "VIDEO"),
        media: [],
      },
    ],
    [
      "cmp-b2",
      {
        id: "cmp-b2",
        title: "Video 2",
        status: "MENUNGGU",
        reporterId: "mhs-1",
        photoUrl: null,
        videoUrl: buildComplaintMediaUrl(videoPath2, "VIDEO"),
        media: [],
      },
    ],
  ]);

  const candidates = buildLegacyMediaCandidates(
    Array.from(complaintsDb.values()).map((c) => ({
      complaintId: c.id,
      reporterId: c.reporterId,
      photoUrl: c.photoUrl,
      videoUrl: c.videoUrl,
      media: c.media,
    })) as LegacyMediaCandidateRecord[],
    "VIDEO"
  );

  // Batch budget smaller than v1 + v2 stops after first video and sets hasMore: true
  const budgetBatch = await runLegacyMediaMigrationBatch(
    candidates,
    { mode: "migrate", limit: 10, maxBatchBytes: v1.length + 100 },
    migrationDeps(complaintsDb)
  );
  assert.equal(budgetBatch.summary.migrated, 1);
  assert.equal(budgetBatch.summary.hasMore, true);
  assert.equal(budgetBatch.summary.stillDependentOnVercelBlob, 1);
  assert.ok(budgetBatch.summary.nextCursor);

  // DB failure on cmp-b2 cleans up Supabase object without touching Vercel Blob
  const dbFailBatch = await runLegacyMediaMigrationBatch(
    candidates,
    { mode: "migrate", cursor: budgetBatch.summary.nextCursor, limit: 10 },
    migrationDeps(complaintsDb, { forceDbFailFor: new Set(["cmp-b2"]) })
  );
  assert.equal(dbFailBatch.summary.failed, 1);
  assert.equal(removeCalls.includes(videoPath2), true);
  assert.equal(supabase.has(videoPath2), false);
  assert.equal(vercelBlob.has(videoPath2), true);

  // Simulate pre-existing identical object in Supabase when StorageConflictError triggers
  supabase.set(videoPath2, { bytes: v2, contentType: "video/mp4" });
  const conflictRecovered = await runLegacyMediaMigrationBatch(
    candidates,
    { mode: "migrate", cursor: budgetBatch.summary.nextCursor, limit: 10 },
    migrationDeps(complaintsDb, { forceConflictFor: new Set([videoPath2]) })
  );
  assert.equal(conflictRecovered.summary.migrated, 1);
  assert.equal(conflictRecovered.summary.stillDependentOnVercelBlob, 0);
  assert.equal(complaintsDb.get("cmp-b2")?.media.length, 1);
});

async function main() {
  let passed = 0;
  for (const [name, fn] of tests) {
    try {
      await fn();
      passed += 1;
      console.log(`ok - ${name}`);
    } catch (error) {
      console.error(`not ok - ${name}`);
      throw error;
    }
  }
  console.log(`\n${passed}/${tests.length} tests passed`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
