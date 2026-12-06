import assert from "node:assert/strict";
import { canAccessComplaintMedia } from "../src/lib/complaint-media";
import {
  buildComplaintListWhere,
  canAccessUserNotification,
  validateComplaintCreateAuthorization,
  validateTechnicianComplaintPatch,
  validateTechnicianDocumentationDelete,
  validateTechnicianDocumentationUpload,
} from "../src/lib/technician-policy";

type TestCase = {
  name: string;
  run: () => void;
};

const admin = { id: "adm-1", role: "ADMIN" as const };
const mahasiswaA = { id: "mhs-a", role: "MAHASISWA" as const };
const mahasiswaB = { id: "mhs-b", role: "MAHASISWA" as const };
const dosen = { id: "dsn-1", role: "DOSEN" as const };
const teknisiA = { id: "tech-a", role: "TEKNISI" as const };
const teknisiB = { id: "tech-b", role: "TEKNISI" as const };

const complaintOwnedByA = {
  id: "cmp-1",
  status: "MENUNGGU",
  reporterId: "mhs-a",
  technicianId: "tech-a",
  technicianReport: null,
};

const tests: TestCase[] = [
  {
    name: "Filter daftar pengaduan memisahkan data sesuai role",
    run: () => {
      assert.deepEqual(buildComplaintListWhere(admin), {});
      assert.deepEqual(buildComplaintListWhere(mahasiswaA), {
        reporterId: "mhs-a",
      });
      assert.deepEqual(buildComplaintListWhere(teknisiA), {
        technicianId: "tech-a",
      });
      // Dosen memantau melalui /api/dosen/monitoring (read-only),
      // sedangkan /api/pengaduan membatasi reporterId untuk non-ADMIN/non-TEKNISI.
      assert.deepEqual(buildComplaintListWhere(dosen), {
        reporterId: "dsn-1",
      });
    },
  },
  {
    name: "Kebijakan akses media privat konsisten untuk keempat role",
    run: () => {
      assert.equal(canAccessComplaintMedia(admin, complaintOwnedByA), true);
      assert.equal(canAccessComplaintMedia(dosen, complaintOwnedByA), true);
      assert.equal(
        canAccessComplaintMedia(mahasiswaA, complaintOwnedByA),
        true
      );
      assert.equal(
        canAccessComplaintMedia(mahasiswaB, complaintOwnedByA),
        false
      );
      assert.equal(canAccessComplaintMedia(teknisiA, complaintOwnedByA), true);
      assert.equal(
        canAccessComplaintMedia(teknisiB, complaintOwnedByA),
        false
      );
    },
  },
  {
    name: "Role selain TEKNISI tidak dapat memanggil mutasi khusus TEKNISI",
    run: () => {
      for (const nonTech of [admin, mahasiswaA, dosen]) {
        const res = validateTechnicianComplaintPatch(
          nonTech,
          complaintOwnedByA,
          { status: "DIPROSES" }
        );
        assert.equal(res.ok, false);
        if (!res.ok) assert.equal(res.status, 403);
      }
    },
  },
  {
    name: "Notifikasi terisolasi per pemilik akun pada semua role",
    run: () => {
      assert.equal(
        canAccessUserNotification(mahasiswaA, { userId: "mhs-a" }),
        true
      );
      assert.equal(
        canAccessUserNotification(mahasiswaB, { userId: "mhs-a" }),
        false
      );
      assert.equal(
        canAccessUserNotification(teknisiA, { userId: "tech-a" }),
        true
      );
      assert.equal(
        canAccessUserNotification(dosen, { userId: "tech-a" }),
        false
      );
      assert.equal(
        canAccessUserNotification(admin, { userId: "mhs-a" }),
        false
      );
    },
  },
  {
    name: "Dosen dan Mahasiswa dapat membuat pengaduan dengan kepemilikan akun sendiri dan tidak dapat memalsukan pelapor atau mengubah dokumentasi perbaikan",
    run: () => {
      const dosenOk = validateComplaintCreateAuthorization(dosen);
      assert.equal(dosenOk.ok, true);
      if (dosenOk.ok) {
        assert.equal(dosenOk.reporterId, "dsn-1");
        assert.equal(dosenOk.reporterRole, "DOSEN");
      }

      const mahasiswaOk = validateComplaintCreateAuthorization(mahasiswaA);
      assert.equal(mahasiswaOk.ok, true);
      if (mahasiswaOk.ok) {
        assert.equal(mahasiswaOk.reporterId, "mhs-a");
        assert.equal(mahasiswaOk.reporterRole, "MAHASISWA");
      }

      const dosenSpoofReporter = validateComplaintCreateAuthorization(dosen, {
        reporterId: "mhs-a",
      });
      assert.equal(dosenSpoofReporter.ok, false);
      if (!dosenSpoofReporter.ok) assert.equal(dosenSpoofReporter.status, 403);

      const dosenSpoofRole = validateComplaintCreateAuthorization(dosen, {
        role: "MAHASISWA",
      });
      assert.equal(dosenSpoofRole.ok, false);
      if (!dosenSpoofRole.ok) assert.equal(dosenSpoofRole.status, 403);

      const teknisiCreate = validateComplaintCreateAuthorization(teknisiA);
      assert.equal(teknisiCreate.ok, false);
      if (!teknisiCreate.ok) assert.equal(teknisiCreate.status, 403);

      const unauthCreate = validateComplaintCreateAuthorization(null);
      assert.equal(unauthCreate.ok, false);
      if (!unauthCreate.ok) assert.equal(unauthCreate.status, 401);

      for (const nonTech of [admin, mahasiswaA, dosen]) {
        const docUpload = validateTechnicianDocumentationUpload(
          nonTech,
          complaintOwnedByA
        );
        assert.equal(docUpload.ok, false);
        if (!docUpload.ok) assert.equal(docUpload.status, 403);

        const docDelete = validateTechnicianDocumentationDelete(
          nonTech,
          complaintOwnedByA,
          {
            id: "media-1",
            complaintId: complaintOwnedByA.id,
            stage: "AFTER",
            uploadedById: "tech-a",
          }
        );
        assert.equal(docDelete.ok, false);
        if (!docDelete.ok) assert.equal(docDelete.status, 403);
      }
    },
  },
];

let passed = 0;

for (const testCase of tests) {
  testCase.run();
  passed += 1;
  console.log(`ok - ${testCase.name}`);
}

console.log(`\n${passed}/${tests.length} tests passed`);
