import assert from "node:assert/strict";

import {
  buildComplaintMediaUrl,
  canAccessComplaintMedia,
  cleanupComplaintMedia,
  computeMediaChecksum,
  detectComplaintMediaMime,
  getComplaintMediaContentType,
  isRequestBodyTooLargeError,
  isValidComplaintMediaPath,
  isValidLegacyUploadFileName,
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  MediaValidationError,
  partitionComplaintMedia,
  uploadComplaintMediaPair,
  validateComplaintMediaExtension,
  validateComplaintMediaFile,
} from "../src/lib/complaint-media";
import { migrateLegacyPhoto } from "../src/lib/complaint-photo-migration";

const UUID = "123e4567-e89b-12d3-a456-426614174000";

function makeJpeg() {
  return Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46,
    0x49, 0x46, 0x00, 0x01,
  ]);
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
    Buffer.alloc(8),
  ]);
}

function makeWebp() {
  const payload = Buffer.alloc(8);
  const header = Buffer.alloc(8);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(4 + 4 + payload.length, 4);
  return Buffer.concat([
    header,
    Buffer.from("WEBP", "ascii"),
    Buffer.from("VP8 ", "ascii"),
    payload,
  ]);
}

function makeIsoBmff(major: string, compat: string[]) {
  const brands = Buffer.concat([
    Buffer.from(major, "ascii"),
    Buffer.alloc(4),
    ...compat.map((brand) =>
      Buffer.from(brand.padEnd(4, " ").slice(0, 4), "ascii")
    ),
  ]);
  const header = Buffer.alloc(8);
  header.writeUInt32BE(8 + brands.length, 0);
  header.write("ftyp", 4, "ascii");
  return Buffer.concat([header, brands]);
}

function makeMp4() {
  return makeIsoBmff("isom", ["isom", "mp41"]);
}

function makeMov() {
  return makeIsoBmff("qt  ", ["qt  "]);
}

function makeWebm() {
  return Buffer.concat([
    Buffer.from([0x1a, 0x45, 0xdf, 0xa3]),
    Buffer.alloc(4),
    Buffer.from("webm", "latin1"),
  ]);
}

function expectMediaError(
  fn: () => unknown,
  status: 400 | 413
) {
  assert.throws(fn, (error: unknown) => {
    assert.ok(error instanceof MediaValidationError);
    assert.equal(error.status, status);
    return true;
  });
}

const tests: Array<[string, () => void | Promise<void>]> = [];

function test(name: string, fn: () => void | Promise<void>) {
  tests.push([name, fn]);
}

test("detects each supported signature", () => {
  assert.equal(detectComplaintMediaMime(makeJpeg()), "image/jpeg");
  assert.equal(detectComplaintMediaMime(makePng()), "image/png");
  assert.equal(detectComplaintMediaMime(makeWebp()), "image/webp");
  assert.equal(detectComplaintMediaMime(makeMp4()), "video/mp4");
  assert.equal(detectComplaintMediaMime(makeMov()), "video/quicktime");
  assert.equal(detectComplaintMediaMime(makeWebm()), "video/webm");
});

test("rejects truncated and malformed files", () => {
  assert.equal(detectComplaintMediaMime(Buffer.from([0xff, 0xd8])), null);
  assert.equal(
    detectComplaintMediaMime(Buffer.from("RIFFxxxxWEBPxxxx")),
    null
  );
  assert.equal(
    detectComplaintMediaMime(Buffer.from("not a media file")),
    null
  );
});

test("requires declared MIME and content to match", () => {
  const validated = validateComplaintMediaFile(
    "image",
    makeJpeg(),
    "image/jpeg"
  );
  assert.equal(validated.mimeType, "image/jpeg");
  assert.equal(validated.extension, "jpg");

  expectMediaError(
    () =>
      validateComplaintMediaFile(
        "image",
        makePng(),
        "image/jpeg"
      ),
    400
  );

  expectMediaError(
    () =>
      validateComplaintMediaFile(
        "video",
        makeMp4(),
        "video/quicktime"
      ),
    400
  );

  expectMediaError(
    () => validateComplaintMediaFile("image", makeJpeg(), "image/gif"),
    400
  );
});

test("enforces photo and video size limits", () => {
  const bigPhoto = Buffer.concat([
    makeJpeg(),
    Buffer.alloc(MAX_PHOTO_BYTES),
  ]);
  expectMediaError(
    () =>
      validateComplaintMediaFile(
        "image",
        bigPhoto,
        "image/jpeg"
      ),
    413
  );

  const bigVideo = Buffer.concat([
    makeMp4(),
    Buffer.alloc(MAX_VIDEO_BYTES),
  ]);
  expectMediaError(
    () =>
      validateComplaintMediaFile(
        "video",
        bigVideo,
        "video/mp4"
      ),
    413
  );

  expectMediaError(
    () => validateComplaintMediaFile("image", Buffer.alloc(0), "image/png"),
    400
  );
});

test("validates media paths strictly", () => {
  for (const extension of ["jpg", "jpeg", "png", "webp"]) {
    assert.equal(
      isValidComplaintMediaPath(
        `pengaduan/${UUID}.${extension}`,
        "image"
      ),
      true
    );
  }

  for (const extension of ["mp4", "mov", "webm"]) {
    assert.equal(
      isValidComplaintMediaPath(
        `pengaduan/${UUID}.${extension}`,
        "video"
      ),
      true
    );
  }

  assert.equal(
    isValidComplaintMediaPath(`pengaduan/after/${UUID}.jpg`, "image"),
    true
  );
  assert.equal(
    isValidComplaintMediaPath(`pengaduan/before/${UUID}.mp4`, "video"),
    true
  );

  const invalidPaths = [
    `pengaduan/${UUID}.gif`,
    `pengaduan/${UUID}.jpg.exe`,
    `uploads/${UUID}.jpg`,
    `pengaduan/../${UUID}.jpg`,
    `pengaduan/%2e%2e/${UUID}.jpg`,
    `pengaduan/${UUID}%2Ejpg`,
    `pengaduan\\${UUID}.jpg`,
    `pengaduan/${UUID}.jpg\0`,
    `pengaduan/${UUID}.jpg?x=1`,
    `pengaduan/not-a-uuid.jpg`,
    `pengaduan/${UUID}.jpg/extra`,
    `/${UUID}.jpg`,
    "",
  ];

  for (const path of invalidPaths) {
    assert.equal(isValidComplaintMediaPath(path), false, path);
  }

  assert.equal(
    isValidComplaintMediaPath(`pengaduan/${UUID}.jpg`, "video"),
    false
  );
  assert.equal(
    isValidComplaintMediaPath(`pengaduan/${UUID}.mp4`, "image"),
    false
  );
});

test("returns canonical content types from paths", () => {
  assert.equal(
    getComplaintMediaContentType(`pengaduan/${UUID}.jpeg`),
    "image/jpeg"
  );
  assert.equal(
    getComplaintMediaContentType(`pengaduan/${UUID}.mov`),
    "video/quicktime"
  );
  assert.equal(getComplaintMediaContentType("uploads/x.jpg"), null);
});

test("validates legacy upload filenames", () => {
  assert.equal(isValidLegacyUploadFileName(`${UUID}.jpg`), true);
  assert.equal(isValidLegacyUploadFileName(`${UUID}.webp`), true);
  assert.equal(isValidLegacyUploadFileName("123.jpg"), false);
  assert.equal(isValidLegacyUploadFileName(`../${UUID}.jpg`), false);
  assert.equal(isValidLegacyUploadFileName(`${UUID}.gif`), false);
});

test("applies the existing access policy", () => {
  const complaint = {
    reporterId: "student-1",
    technicianId: "tech-1",
  };

  for (const role of ["ADMIN", "DOSEN"] as const) {
    assert.equal(
      canAccessComplaintMedia({ id: "other", role }, complaint),
      true
    );
  }

  assert.equal(
    canAccessComplaintMedia(
      { id: "student-1", role: "MAHASISWA" },
      complaint
    ),
    true
  );
  assert.equal(
    canAccessComplaintMedia(
      { id: "student-2", role: "MAHASISWA" },
      complaint
    ),
    false
  );
  assert.equal(
    canAccessComplaintMedia(
      { id: "tech-1", role: "TEKNISI" },
      complaint
    ),
    true
  );
  assert.equal(
    canAccessComplaintMedia(
      { id: "tech-2", role: "TEKNISI" },
      complaint
    ),
    false
  );
});

test("detects body-too-large errors", () => {
  assert.equal(
    isRequestBodyTooLargeError(new Error("Request body exceeded")),
    true
  );
  assert.equal(
    isRequestBodyTooLargeError(
      new TypeError("failed", {
        cause: { code: "LIMIT_FILE_SIZE" },
      })
    ),
    true
  );
  assert.equal(
    isRequestBodyTooLargeError(new Error("invalid multipart")),
    false
  );
});

test("removes the uploaded photo when video upload fails", async () => {
  const removed: string[] = [];
  let uploads = 0;

  await assert.rejects(
    uploadComplaintMediaPair(
      {
        path: `pengaduan/${UUID}.jpg`,
        bytes: makeJpeg(),
        contentType: "image/jpeg",
      },
      {
        path: `pengaduan/${UUID}.mp4`,
        bytes: makeMp4(),
        contentType: "video/mp4",
      },
      {
        upload: async () => {
          uploads += 1;
          if (uploads === 2) throw new Error("video failed");
        },
        remove: async (path) => {
          removed.push(path);
        },
      }
    ),
    /video failed/
  );

  assert.deepEqual(removed, [`pengaduan/${UUID}.jpg`]);
});

test("cleanup is deduplicated and survives removal errors", async () => {
  const removed: string[] = [];
  const logged: unknown[] = [];

  await cleanupComplaintMedia(
    [
      `pengaduan/${UUID}.jpg`,
      `pengaduan/${UUID}.mp4`,
      null,
      `pengaduan/${UUID}.jpg`,
    ],
    async (path) => {
      if (path.endsWith(".mp4")) throw new Error("remove failed");
      removed.push(path);
    },
    (error) => {
      logged.push(error);
    }
  );

  assert.deepEqual(removed, [`pengaduan/${UUID}.jpg`]);
  assert.equal(logged.length, 1);
});

test("migrates a legacy photo successfully without deleting the old file", async () => {
  const uploaded: string[] = [];
  const updates: Array<{ id: string; url: string }> = [];
  let removed = 0;

  const result = await migrateLegacyPhoto(
    { name: `${UUID}.jpg`, type: "image/jpeg", bytes: makeJpeg() },
    {
      findComplaintIdByPhotoUrl: async (url) => {
        assert.equal(url, `/uploads/${UUID}.jpg`);
        return "complaint-1";
      },
      upload: async (path, bytes, contentType) => {
        uploaded.push(path);
        assert.ok(bytes.length > 0);
        assert.equal(contentType, "image/jpeg");
      },
      remove: async () => {
        removed += 1;
      },
      updatePhotoUrl: async (id, url) => {
        updates.push({ id, url });
      },
    }
  );

  assert.equal(result.status, "Berhasil dipindahkan");
  assert.equal(uploaded.length, 1);
  assert.match(
    uploaded[0],
    /^pengaduan\/[0-9a-f-]{36}\.jpg$/
  );
  assert.equal(updates.length, 1);
  assert.equal(updates[0].id, "complaint-1");
  assert.ok(
    updates[0].url.startsWith(
      "/api/pengaduan/foto?pathname=pengaduan%2F"
    )
  );
  assert.equal(removed, 0);
});

test("skips a photo that no longer exists (rerun)", async () => {
  let uploads = 0;

  const result = await migrateLegacyPhoto(
    { name: `${UUID}.jpg`, type: "image/jpeg", bytes: makeJpeg() },
    {
      findComplaintIdByPhotoUrl: async () => null,
      upload: async () => {
        uploads += 1;
      },
      remove: async () => {},
      updatePhotoUrl: async () => {},
    }
  );

  assert.equal(result.status, "Tidak ditemukan di database");
  assert.equal(uploads, 0);
});

test("cleans up the new object when the DB update fails", async () => {
  const removed: string[] = [];
  let uploadedPath = "";

  const result = await migrateLegacyPhoto(
    { name: `${UUID}.png`, type: "image/png", bytes: makePng() },
    {
      findComplaintIdByPhotoUrl: async () => "complaint-1",
      upload: async (path) => {
        uploadedPath = path;
      },
      remove: async (path) => {
        removed.push(path);
      },
      updatePhotoUrl: async () => {
        throw new Error("db update failed");
      },
    }
  );

  assert.equal(result.status, "Gagal dipindahkan");
  assert.deepEqual(removed, [uploadedPath]);
});

test("rejects invalid legacy filenames and MIME mismatches", async () => {
  const invalidName = await migrateLegacyPhoto(
    { name: "../evil.jpg", type: "image/jpeg", bytes: makeJpeg() },
    {
      findComplaintIdByPhotoUrl: async () => "complaint-1",
      upload: async () => {},
      remove: async () => {},
      updatePhotoUrl: async () => {},
    }
  );
  assert.equal(invalidName.status, "Nama file tidak valid");

  const mismatch = await migrateLegacyPhoto(
    { name: `${UUID}.jpg`, type: "image/jpeg", bytes: makePng() },
    {
      findComplaintIdByPhotoUrl: async () => "complaint-1",
      upload: async () => {},
      remove: async () => {},
      updatePhotoUrl: async () => {},
    }
  );
  assert.equal(
    mismatch.status,
    "Isi file tidak sesuai dengan tipe gambar yang dipilih."
  );
});

test("validates file extensions against declared MIME and kind", () => {
  validateComplaintMediaExtension("image", "foto.jpg", "image/jpeg");
  validateComplaintMediaExtension("image", "foto.jpeg", "image/jpeg");
  validateComplaintMediaExtension("video", "video.mov", "video/quicktime");

  expectMediaError(
    () => validateComplaintMediaExtension("image", "malware.exe", "image/jpeg"),
    400
  );
  expectMediaError(
    () => validateComplaintMediaExtension("image", "foto.png", "image/jpeg"),
    400
  );
  expectMediaError(
    () => validateComplaintMediaExtension("video", "clip.mp4", "video/webm"),
    400
  );
});

test("computes deterministic checksums and partitions BEFORE/AFTER media safely", () => {
  const bytesA = makeJpeg();
  const bytesB = makePng();
  assert.equal(computeMediaChecksum(bytesA), computeMediaChecksum(bytesA));
  assert.notEqual(computeMediaChecksum(bytesA), computeMediaChecksum(bytesB));

  const beforePath = `pengaduan/${UUID}.jpg`;
  const afterPath = `pengaduan/after/${UUID}.png`;
  const createdAt = new Date("2026-12-01T10:00:00Z");
  const afterAt = new Date("2026-12-02T14:00:00Z");

  const partitioned = partitionComplaintMedia({
    id: "cmp-1",
    photoUrl: buildComplaintMediaUrl(beforePath, "PHOTO"),
    videoUrl: null,
    createdAt,
    reporter: { id: "dsn-1", name: "Dosen Pengadu", role: "DOSEN" },
    media: [
      {
        id: "m-before",
        mediaType: "PHOTO",
        stage: "BEFORE",
        storagePath: beforePath,
        mimeType: "image/jpeg",
        originalName: "rusak.jpg",
        sizeBytes: bytesA.length,
        caption: null,
        createdAt,
        uploadedBy: { id: "dsn-1", name: "Dosen Pengadu", role: "DOSEN" },
      },
      {
        id: "m-after",
        mediaType: "PHOTO",
        stage: "AFTER",
        storagePath: afterPath,
        mimeType: "image/png",
        originalName: "selesai.png",
        sizeBytes: bytesB.length,
        caption: "Proyektor sudah menyala normal",
        createdAt: afterAt,
        uploadedBy: { id: "tech-1", name: "Teknisi Andi", role: "TEKNISI" },
      },
    ],
  });

  assert.equal(partitioned.beforeMedia.length, 1);
  assert.equal(partitioned.afterMedia.length, 1);
  assert.equal(partitioned.beforeMedia[0].stage, "BEFORE");
  assert.equal(partitioned.afterMedia[0].stage, "AFTER");
  assert.equal(partitioned.afterMedia[0].caption, "Proyektor sudah menyala normal");

  const legacyOnly = partitionComplaintMedia({
    id: "cmp-legacy",
    photoUrl: buildComplaintMediaUrl(beforePath, "PHOTO"),
    videoUrl: null,
    createdAt,
    reporter: { id: "mhs-1", name: "Mahasiswa Lama", role: "MAHASISWA" },
    media: [],
  });
  assert.equal(legacyOnly.beforeMedia.length, 1);
  assert.equal(legacyOnly.beforeMedia[0].id, "legacy-photo-cmp-legacy");
  assert.equal(legacyOnly.afterMedia.length, 0);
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
