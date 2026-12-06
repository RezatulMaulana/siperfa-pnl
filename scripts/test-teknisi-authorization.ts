import assert from "node:assert/strict";
import { canAccessComplaintMedia } from "../src/lib/complaint-media";
import {
  buildComplaintListWhere,
  canAccessUserNotification,
  validateTechnicianComplaintPatch,
  validateTechnicianDocumentationDelete,
  validateTechnicianDocumentationUpload,
} from "../src/lib/technician-policy";

type TestCase = {
  name: string;
  run: () => void;
};

const teknisiA = { id: "tech-a", role: "TEKNISI" as const };
const teknisiB = { id: "tech-b", role: "TEKNISI" as const };
const mahasiswa = { id: "mhs-1", role: "MAHASISWA" as const };
const dosen = { id: "dsn-1", role: "DOSEN" as const };

const taskAssignedToA = {
  id: "cmp-1",
  status: "MENUNGGU",
  technicianId: "tech-a",
  reporterId: "mhs-1",
  technicianReport: null,
  afterPhotoCount: 0,
};

const taskAssignedToB = {
  id: "cmp-2",
  status: "DIPROSES",
  technicianId: "tech-b",
  reporterId: "mhs-1",
  technicianReport: null,
  afterPhotoCount: 1,
};

const taskUnassigned = {
  id: "cmp-3",
  status: "MENUNGGU",
  technicianId: null,
  reporterId: "mhs-1",
  technicianReport: null,
  afterPhotoCount: 0,
};

const beforeMediaItem = {
  id: "media-before-1",
  complaintId: "cmp-1",
  stage: "BEFORE" as const,
  uploadedById: "mhs-1",
};

const afterMediaByA = {
  id: "media-after-1",
  complaintId: "cmp-1",
  stage: "AFTER" as const,
  uploadedById: "tech-a",
};

const afterMediaByB = {
  id: "media-after-2",
  complaintId: "cmp-1",
  stage: "AFTER" as const,
  uploadedById: "tech-b",
};

const tests: TestCase[] = [
  {
    name: "Teknisi hanya menerima filter query untuk tugas miliknya",
    run: () => {
      assert.deepEqual(buildComplaintListWhere(teknisiA), {
        technicianId: "tech-a",
      });
      assert.notDeepEqual(buildComplaintListWhere(teknisiA), {
        technicianId: "tech-b",
      });
    },
  },
  {
    name: "Teknisi dapat mengakses media tugas miliknya dan ditolak untuk tugas Teknisi lain",
    run: () => {
      assert.equal(canAccessComplaintMedia(teknisiA, taskAssignedToA), true);
      assert.equal(canAccessComplaintMedia(teknisiA, taskAssignedToB), false);
      assert.equal(canAccessComplaintMedia(teknisiA, taskUnassigned), false);
    },
  },
  {
    name: "Teknisi tidak dapat mengubah status atau mengirim laporan untuk tugas milik Teknisi lain",
    run: () => {
      const statusAttempt = validateTechnicianComplaintPatch(
        teknisiA,
        taskAssignedToB,
        { status: "DIPROSES" }
      );
      assert.equal(statusAttempt.ok, false);
      if (!statusAttempt.ok) assert.equal(statusAttempt.status, 403);

      const reportAttempt = validateTechnicianComplaintPatch(
        teknisiA,
        taskAssignedToB,
        { technicianReport: "Laporan tidak sah" }
      );
      assert.equal(reportAttempt.ok, false);
      if (!reportAttempt.ok) assert.equal(reportAttempt.status, 403);

      const unassignedAttempt = validateTechnicianComplaintPatch(
        teknisiA,
        taskUnassigned,
        { status: "DIPROSES" }
      );
      assert.equal(unassignedAttempt.ok, false);
      if (!unassignedAttempt.ok) assert.equal(unassignedAttempt.status, 403);
    },
  },
  {
    name: "Teknisi tidak dapat menyelesaikan tugas tanpa foto sesudah perbaikan atau tanpa laporan",
    run: () => {
      const startWork = validateTechnicianComplaintPatch(
        teknisiA,
        taskAssignedToA,
        { status: "DIPROSES" }
      );
      assert.equal(startWork.ok, true);

      const finishWithoutPhoto = validateTechnicianComplaintPatch(
        teknisiA,
        { ...taskAssignedToA, afterPhotoCount: 0 },
        { status: "SELESAI", technicianReport: "Kabel proyektor sudah diganti." }
      );
      assert.equal(finishWithoutPhoto.ok, false);
      if (!finishWithoutPhoto.ok) assert.equal(finishWithoutPhoto.status, 400);

      const finishWithoutReport = validateTechnicianComplaintPatch(
        teknisiA,
        { ...taskAssignedToA, afterPhotoCount: 1 },
        { status: "SELESAI" }
      );
      assert.equal(finishWithoutReport.ok, false);
      if (!finishWithoutReport.ok) assert.equal(finishWithoutReport.status, 400);

      const finishWithAllRequirements = validateTechnicianComplaintPatch(
        teknisiA,
        { ...taskAssignedToA, afterPhotoCount: 1 },
        { status: "SELESAI", technicianReport: "Kabel proyektor sudah diganti." }
      );
      assert.equal(finishWithAllRequirements.ok, true);
      if (finishWithAllRequirements.ok) {
        assert.equal(finishWithAllRequirements.data.status, "SELESAI");
        assert.equal(
          finishWithAllRequirements.data.technicianReport,
          "Kabel proyektor sudah diganti."
        );
      }
    },
  },
  {
    name: "Teknisi dapat mengunggah dokumentasi setelah perbaikan hanya untuk tugasnya dan tidak dapat mengubah bukti awal",
    run: () => {
      const validUpload = validateTechnicianDocumentationUpload(
        teknisiA,
        taskAssignedToA
      );
      assert.equal(validUpload.ok, true);

      const otherTechUpload = validateTechnicianDocumentationUpload(
        teknisiA,
        taskAssignedToB
      );
      assert.equal(otherTechUpload.ok, false);
      if (!otherTechUpload.ok) assert.equal(otherTechUpload.status, 403);

      const beforeOverwriteAttempt = validateTechnicianDocumentationUpload(
        teknisiA,
        taskAssignedToA,
        { stage: "BEFORE" }
      );
      assert.equal(beforeOverwriteAttempt.ok, false);
      if (!beforeOverwriteAttempt.ok) assert.equal(beforeOverwriteAttempt.status, 403);

      const spoofUploaderAttempt = validateTechnicianDocumentationUpload(
        teknisiA,
        taskAssignedToA,
        { uploadedById: "tech-b" }
      );
      assert.equal(spoofUploaderAttempt.ok, false);
      if (!spoofUploaderAttempt.ok) assert.equal(spoofUploaderAttempt.status, 403);

      const deleteBeforeAttempt = validateTechnicianDocumentationDelete(
        teknisiA,
        taskAssignedToA,
        beforeMediaItem
      );
      assert.equal(deleteBeforeAttempt.ok, false);
      if (!deleteBeforeAttempt.ok) assert.equal(deleteBeforeAttempt.status, 403);

      const deleteOtherTechAfterAttempt = validateTechnicianDocumentationDelete(
        teknisiA,
        taskAssignedToA,
        afterMediaByB
      );
      assert.equal(deleteOtherTechAfterAttempt.ok, false);
      if (!deleteOtherTechAfterAttempt.ok) {
        assert.equal(deleteOtherTechAfterAttempt.status, 403);
      }

      const deleteOwnAfter = validateTechnicianDocumentationDelete(
        teknisiA,
        taskAssignedToA,
        afterMediaByA
      );
      assert.equal(deleteOwnAfter.ok, true);
    },
  },
  {
    name: "Tugas yang sudah SELESAI atau DITOLAK terkunci dan tidak menerima mutasi atau upload duplikat",
    run: () => {
      const lockedFinished = validateTechnicianComplaintPatch(
        teknisiA,
        {
          ...taskAssignedToA,
          status: "SELESAI",
          technicianReport: "Selesai",
          afterPhotoCount: 1,
        },
        { status: "DIPROSES" }
      );
      assert.equal(lockedFinished.ok, false);
      if (!lockedFinished.ok) assert.equal(lockedFinished.status, 409);

      const lockedUpload = validateTechnicianDocumentationUpload(teknisiA, {
        ...taskAssignedToA,
        status: "SELESAI",
      });
      assert.equal(lockedUpload.ok, false);
      if (!lockedUpload.ok) assert.equal(lockedUpload.status, 409);

      const duplicateNoOp = validateTechnicianComplaintPatch(
        teknisiB,
        taskAssignedToB,
        { status: "DIPROSES" }
      );
      assert.equal(duplicateNoOp.ok, false);
      if (!duplicateNoOp.ok) assert.equal(duplicateNoOp.status, 400);
    },
  },
  {
    name: "Teknisi tidak dapat mengakses notifikasi milik pengguna lain",
    run: () => {
      assert.equal(
        canAccessUserNotification(teknisiA, { userId: "tech-a" }),
        true
      );
      assert.equal(
        canAccessUserNotification(teknisiA, { userId: "tech-b" }),
        false
      );
      assert.equal(canAccessUserNotification(null, { userId: "tech-a" }), false);
    },
  },
  {
    name: "Pengguna tanpa session dan role lain ditolak oleh policy mutasi dan dokumentasi Teknisi",
    run: () => {
      const unauth = validateTechnicianComplaintPatch(null, taskAssignedToA, {
        status: "DIPROSES",
      });
      assert.equal(unauth.ok, false);
      if (!unauth.ok) assert.equal(unauth.status, 401);

      const unauthUpload = validateTechnicianDocumentationUpload(
        null,
        taskAssignedToA
      );
      assert.equal(unauthUpload.ok, false);
      if (!unauthUpload.ok) assert.equal(unauthUpload.status, 401);

      for (const otherRole of [mahasiswa, dosen]) {
        const forbidden = validateTechnicianComplaintPatch(
          otherRole,
          taskAssignedToA,
          { status: "DIPROSES" }
        );
        assert.equal(forbidden.ok, false);
        if (!forbidden.ok) assert.equal(forbidden.status, 403);

        const forbiddenDoc = validateTechnicianDocumentationUpload(
          otherRole,
          taskAssignedToA
        );
        assert.equal(forbiddenDoc.ok, false);
        if (!forbiddenDoc.ok) assert.equal(forbiddenDoc.status, 403);
      }

      const forbiddenAdminField = validateTechnicianComplaintPatch(
        teknisiA,
        taskAssignedToA,
        { technicianId: "tech-b" }
      );
      assert.equal(forbiddenAdminField.ok, false);
      if (!forbiddenAdminField.ok) assert.equal(forbiddenAdminField.status, 403);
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
