import type { Prisma } from "@prisma/client";
import type { SessionUser } from "@/lib/session";

export type TechnicianPatchStatus = "DIPROSES" | "SELESAI";

export type TechnicianComplaintTarget = {
  id: string;
  status: string;
  technicianId: string | null;
  technicianReport: string | null;
  afterPhotoCount?: number;
};

export type ComplaintCreateAuthResult =
  | { ok: true; reporterId: string; reporterRole: "MAHASISWA" | "DOSEN" }
  | { ok: false; status: number; message: string };

export type DocumentationPolicyResult =
  | { ok: true }
  | { ok: false; status: number; message: string };

export type DocumentationMediaTarget = {
  id: string;
  complaintId: string;
  stage: "BEFORE" | "AFTER";
  uploadedById: string;
};

export type TechnicianPatchUpdate = {
  status?: TechnicianPatchStatus;
  technicianReport?: string;
};

export type TechnicianPatchValidationResult =
  | { ok: true; data: TechnicianPatchUpdate }
  | { ok: false; status: number; message: string };

const LOCKED_TASK_STATUSES = new Set(["SELESAI", "DITOLAK"]);
const ALLOWED_TECHNICIAN_STATUSES = new Set<TechnicianPatchStatus>([
  "DIPROSES",
  "SELESAI",
]);

/**
 * Membangun filter daftar pengaduan berdasarkan role pengguna yang sedang login.
 */
export function buildComplaintListWhere(
  user: Pick<SessionUser, "id" | "role">
): Prisma.ComplaintWhereInput {
  if (user.role === "TEKNISI") {
    return { technicianId: user.id };
  }

  if (user.role !== "ADMIN") {
    return { reporterId: user.id };
  }

  return {};
}

/**
 * Memvalidasi kepemilikan tugas, transisi status, dan laporan pengerjaan Teknisi.
 */
export function validateTechnicianComplaintPatch(
  user: Pick<SessionUser, "id" | "role"> | null,
  existing: TechnicianComplaintTarget | null,
  body: Record<string, unknown>
): TechnicianPatchValidationResult {
  if (!user) {
    return { ok: false, status: 401, message: "Silakan login terlebih dahulu." };
  }

  if (user.role !== "TEKNISI") {
    return {
      ok: false,
      status: 403,
      message: "Anda tidak memiliki akses untuk mengubah pengaduan.",
    };
  }

  if (!existing) {
    return { ok: false, status: 404, message: "Pengaduan tidak ditemukan." };
  }

  if (existing.technicianId !== user.id) {
    return {
      ok: false,
      status: 403,
      message: "Anda tidak ditugaskan pada pengaduan ini.",
    };
  }

  if (body.technicianId !== undefined || body.response !== undefined) {
    return {
      ok: false,
      status: 403,
      message: "Teknisi hanya dapat mengubah progres dan laporan pekerjaan.",
    };
  }

  if (LOCKED_TASK_STATUSES.has(existing.status)) {
    return {
      ok: false,
      status: 409,
      message: "Tugas yang sudah selesai atau ditolak tidak dapat diubah oleh teknisi.",
    };
  }

  const updateData: TechnicianPatchUpdate = {};

  if (body.status !== undefined) {
    if (
      typeof body.status !== "string" ||
      !ALLOWED_TECHNICIAN_STATUSES.has(body.status as TechnicianPatchStatus)
    ) {
      return {
        ok: false,
        status: 400,
        message: "Teknisi hanya dapat memilih Diproses atau Selesai.",
      };
    }

    if (body.status !== existing.status) {
      updateData.status = body.status as TechnicianPatchStatus;
    }
  }

  if (body.technicianReport !== undefined) {
    if (typeof body.technicianReport !== "string") {
      return {
        ok: false,
        status: 400,
        message: "Format laporan teknisi tidak valid.",
      };
    }

    const report = body.technicianReport.trim();

    if (!report) {
      return {
        ok: false,
        status: 400,
        message: "Laporan hasil pekerjaan wajib diisi.",
      };
    }

    if (report.length > 5000) {
      return {
        ok: false,
        status: 400,
        message: "Laporan maksimal 5000 karakter.",
      };
    }

    if (report !== (existing.technicianReport ?? "").trim()) {
      updateData.technicianReport = report;
    }
  }

  const nextStatus = updateData.status ?? existing.status;
  const nextReport = updateData.technicianReport ?? existing.technicianReport;

  if (nextStatus === "SELESAI") {
    if ((existing.afterPhotoCount ?? 0) < 1) {
      return {
        ok: false,
        status: 400,
        message:
          "Unggah minimal satu foto dokumentasi setelah perbaikan sebelum menyelesaikan tugas.",
      };
    }

    if (!nextReport || !nextReport.trim()) {
      return {
        ok: false,
        status: 400,
        message: "Isi laporan hasil pekerjaan sebelum menyelesaikan tugas.",
      };
    }
  }

  if (Object.keys(updateData).length === 0) {
    return {
      ok: false,
      status: 400,
      message: "Tidak ada perubahan data.",
    };
  }

  return { ok: true, data: updateData };
}

/**
 * Memvalidasi otorisasi pembuatan pengaduan oleh Mahasiswa atau Dosen.
 */
export function validateComplaintCreateAuthorization(
  user: Pick<SessionUser, "id" | "role"> | null,
  input?: { reporterId?: unknown; role?: unknown }
): ComplaintCreateAuthResult {
  if (!user) {
    return { ok: false, status: 401, message: "Silakan login terlebih dahulu." };
  }

  if (user.role !== "MAHASISWA" && user.role !== "DOSEN") {
    return {
      ok: false,
      status: 403,
      message: "Hanya mahasiswa dan dosen yang dapat membuat pengaduan.",
    };
  }

  if (input?.reporterId !== undefined && input.reporterId !== null) {
    const requestedReporterId =
      typeof input.reporterId === "string" ? input.reporterId.trim() : "";

    if (requestedReporterId && requestedReporterId !== user.id) {
      return {
        ok: false,
        status: 403,
        message: "Pengaduan tidak dapat dibuat atas nama pengguna lain.",
      };
    }
  }

  if (input?.role !== undefined && input.role !== null) {
    const requestedRole =
      typeof input.role === "string" ? input.role.trim().toUpperCase() : "";

    if (requestedRole && requestedRole !== user.role) {
      return {
        ok: false,
        status: 403,
        message: "Role pelapor tidak dapat diubah.",
      };
    }
  }

  return {
    ok: true,
    reporterId: user.id,
    reporterRole: user.role,
  };
}

/**
 * Memvalidasi otorisasi Teknisi saat mengunggah dokumentasi setelah perbaikan.
 */
export function validateTechnicianDocumentationUpload(
  user: Pick<SessionUser, "id" | "role"> | null,
  complaint: {
    id: string;
    status: string;
    technicianId: string | null;
  } | null,
  input?: {
    stage?: unknown;
    uploadedById?: unknown;
    technicianId?: unknown;
  }
): DocumentationPolicyResult {
  if (!user) {
    return { ok: false, status: 401, message: "Silakan login terlebih dahulu." };
  }

  if (user.role !== "TEKNISI") {
    return {
      ok: false,
      status: 403,
      message: "Hanya teknisi yang dapat mengunggah dokumentasi perbaikan.",
    };
  }

  if (!complaint) {
    return { ok: false, status: 404, message: "Pengaduan tidak ditemukan." };
  }

  if (complaint.technicianId !== user.id) {
    return {
      ok: false,
      status: 403,
      message: "Anda tidak ditugaskan pada pengaduan ini.",
    };
  }

  if (input?.stage !== undefined && input.stage !== null) {
    const requestedStage =
      typeof input.stage === "string" ? input.stage.trim().toUpperCase() : "";

    if (requestedStage && requestedStage !== "AFTER") {
      return {
        ok: false,
        status: 403,
        message: "Bukti kerusakan awal tidak dapat diubah atau diganti.",
      };
    }
  }

  if (input?.uploadedById !== undefined && input.uploadedById !== null) {
    const requestedUploader =
      typeof input.uploadedById === "string" ? input.uploadedById.trim() : "";

    if (requestedUploader && requestedUploader !== user.id) {
      return {
        ok: false,
        status: 403,
        message: "Identitas pengunggah tidak sesuai dengan sesi Anda.",
      };
    }
  }

  if (input?.technicianId !== undefined && input.technicianId !== null) {
    const requestedTech =
      typeof input.technicianId === "string" ? input.technicianId.trim() : "";

    if (requestedTech && requestedTech !== user.id) {
      return {
        ok: false,
        status: 403,
        message: "Teknisi tidak dapat mengubah penugasan tugas.",
      };
    }
  }

  if (LOCKED_TASK_STATUSES.has(complaint.status)) {
    return {
      ok: false,
      status: 409,
      message:
        "Tugas yang sudah selesai atau ditolak tidak dapat diubah dokumentasinya.",
    };
  }

  return { ok: true };
}

/**
 * Memvalidasi otorisasi Teknisi saat menghapus dokumentasi setelah perbaikan miliknya.
 */
export function validateTechnicianDocumentationDelete(
  user: Pick<SessionUser, "id" | "role"> | null,
  complaint: {
    id: string;
    status: string;
    technicianId: string | null;
  } | null,
  media: DocumentationMediaTarget | null
): DocumentationPolicyResult {
  if (!user) {
    return { ok: false, status: 401, message: "Silakan login terlebih dahulu." };
  }

  if (user.role !== "TEKNISI") {
    return {
      ok: false,
      status: 403,
      message: "Hanya teknisi yang dapat menghapus dokumentasi perbaikan.",
    };
  }

  if (!complaint || !media || media.complaintId !== complaint.id) {
    return { ok: false, status: 404, message: "Dokumentasi tidak ditemukan." };
  }

  if (complaint.technicianId !== user.id) {
    return {
      ok: false,
      status: 403,
      message: "Anda tidak ditugaskan pada pengaduan ini.",
    };
  }

  if (media.stage !== "AFTER") {
    return {
      ok: false,
      status: 403,
      message: "Bukti kerusakan awal tidak dapat diubah atau dihapus.",
    };
  }

  if (media.uploadedById !== user.id) {
    return {
      ok: false,
      status: 403,
      message: "Dokumentasi tidak boleh diubah oleh teknisi lain.",
    };
  }

  if (LOCKED_TASK_STATUSES.has(complaint.status)) {
    return {
      ok: false,
      status: 409,
      message:
        "Tugas yang sudah selesai atau ditolak tidak dapat diubah dokumentasinya.",
    };
  }

  return { ok: true };
}

/**
 * Memastikan notifikasi hanya dapat diakses oleh pemiliknya.
 */
export function canAccessUserNotification(
  user: Pick<SessionUser, "id"> | null,
  notification: { userId: string } | null
): boolean {
  return Boolean(user && notification && notification.userId === user.id);
}
