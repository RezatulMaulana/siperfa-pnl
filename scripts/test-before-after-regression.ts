import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  isComplaintMediaArray,
  resolveBeforeMediaFallback,
} from "../src/lib/complaint-media-types";
import {
  isComplaintHistoryApiItem,
  toComplaintHistoryItem,
} from "../src/lib/complaint-history-mapper";
import { canAccessComplaintMedia } from "../src/lib/complaint-media";

const root = process.cwd();

const tests: Array<[string, () => void]> = [
  [
    "Dosen pages, Teknisi documentation route, and shared UI components exist",
    () => {
      const requiredPaths = [
        "src/app/(dashboard)/dosen/buat-pengaduan/page.tsx",
        "src/app/(dashboard)/dosen/pengaduan-saya/page.tsx",
        "src/app/api/pengaduan/[id]/dokumentasi/route.ts",
        "src/components/complaint-create-form.tsx",
        "src/components/complaint-history-view.tsx",
        "src/components/before-after-comparison.tsx",
      ];

      for (const rel of requiredPaths) {
        assert.equal(
          existsSync(path.join(root, rel)),
          true,
          `Missing expected file: ${rel}`
        );
      }
    },
  ],
  [
    "Legacy media fallback preserves initial photoUrl and videoUrl without overwriting",
    () => {
      const createdAt = "2026-12-01T08:00:00.000Z";
      const fallback = resolveBeforeMediaFallback({
        id: "cmp-legacy-1",
        photoUrl: "/api/pengaduan/foto?pathname=pengaduan%2F123e4567-e89b-12d3-a456-426614174000.jpg",
        videoUrl: "/api/pengaduan/video?pathname=pengaduan%2F123e4567-e89b-12d3-a456-426614174000.mp4",
        createdAt,
        reporter: { name: "Dosen Uji", role: "DOSEN" },
      });

      assert.equal(fallback.length, 2);
      assert.equal(fallback[0].stage, "BEFORE");
      assert.equal(fallback[0].mediaType, "PHOTO");
      assert.equal(fallback[1].stage, "BEFORE");
      assert.equal(fallback[1].mediaType, "VIDEO");
    },
  ],
  [
    "Complaint history mapper validates and transforms Dosen complaint payload with before/after media",
    () => {
      const payload = {
        id: "cmp_dosen_01",
        title: "AC Ruang Dosen Bocor",
        category: "Pendingin ruangan",
        description: "Air menetes dari unit indoor AC di ruang dosen lantai 2.",
        photoUrl: "/api/pengaduan/foto?pathname=pengaduan%2F123e4567-e89b-12d3-a456-426614174000.jpg",
        videoUrl: null,
        location: "Gedung Utama Lantai 2",
        priority: "TINGGI",
        status: "SELESAI",
        response: "Teknisi sudah ditugaskan",
        technicianReport: "Saluran pembuangan AC sudah dibersihkan.",
        createdAt: "2026-12-02T09:00:00.000Z",
        updatedAt: "2026-12-03T11:30:00.000Z",
        reporter: { name: "Dr. Budi", role: "DOSEN" },
        technician: { name: "Teknisi Andi" },
        activities: [
          {
            id: "act-1",
            title: "Pengaduan dibuat",
            description: "Dr. Budi mengirim pengaduan.",
            type: "CREATED",
            actorName: "Dr. Budi",
            actorRole: "DOSEN",
            createdAt: "2026-12-02T09:00:00.000Z",
          },
        ],
        beforeMedia: [
          {
            id: "med-b1",
            mediaType: "PHOTO",
            stage: "BEFORE",
            url: "/api/pengaduan/foto?pathname=pengaduan%2F123e4567-e89b-12d3-a456-426614174000.jpg",
            mimeType: "image/jpeg",
            originalName: "ac-bocor.jpg",
            sizeBytes: 12345,
            caption: null,
            createdAt: "2026-12-02T09:00:00.000Z",
            uploadedByName: "Dr. Budi",
            uploadedByRole: "DOSEN",
          },
        ],
        afterMedia: [
          {
            id: "med-a1",
            mediaType: "PHOTO",
            stage: "AFTER",
            url: "/api/pengaduan/foto?pathname=pengaduan%2Fafter%2F123e4567-e89b-12d3-a456-426614174001.jpg",
            mimeType: "image/jpeg",
            originalName: "ac-normal.jpg",
            sizeBytes: 23456,
            caption: "Saluran drainase sudah lancar",
            createdAt: "2026-12-03T11:25:00.000Z",
            uploadedByName: "Teknisi Andi",
            uploadedByRole: "TEKNISI",
          },
        ],
      };

      assert.equal(isComplaintHistoryApiItem(payload), true);
      if (isComplaintHistoryApiItem(payload)) {
        const mapped = toComplaintHistoryItem(payload);
        assert.equal(mapped.beforeMedia.length, 1);
        assert.equal(mapped.afterMedia.length, 1);
        assert.equal(mapped.reporterRole, "DOSEN");
        assert.equal(mapped.technicianName, "Teknisi Andi");
      }
    },
  ],
  [
    "Media runtime validator rejects invalid media items and enforces role access",
    () => {
      assert.equal(isComplaintMediaArray([{ invalid: true }]), false);

      const dosenComplaint = {
        reporterId: "dsn-1",
        technicianId: "tech-1",
      };

      assert.equal(
        canAccessComplaintMedia({ id: "mhs-other", role: "MAHASISWA" }, dosenComplaint),
        false
      );
      assert.equal(
        canAccessComplaintMedia({ id: "tech-other", role: "TEKNISI" }, dosenComplaint),
        false
      );
      assert.equal(
        canAccessComplaintMedia({ id: "tech-1", role: "TEKNISI" }, dosenComplaint),
        true
      );
      assert.equal(
        canAccessComplaintMedia({ id: "adm-1", role: "ADMIN" }, dosenComplaint),
        true
      );
    },
  ],
];

let passed = 0;
for (const [name, run] of tests) {
  run();
  passed += 1;
  console.log(`ok - ${name}`);
}
console.log(`\n${passed}/${tests.length} tests passed`);
