"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import BeforeAfterComparison from "@/components/before-after-comparison";
import PaginationControls from "@/components/pagination-controls";
import { validateClientMediaFile } from "@/lib/complaint-media-client";
import {
  type ComplaintMediaItem,
  isComplaintMediaArray,
  resolveBeforeMediaFallback,
} from "@/lib/complaint-media-types";
import type { TechnicianTask } from "../technician-data";

const PAGE_SIZE = 15;

const STATUS_LABELS: Record<string, string> = {
  MENUNGGU: "Menunggu",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

const STATUS_BADGE_CLASSES: Record<string, string> = {
  MENUNGGU: "teknisi-badge teknisi-badge--menunggu",
  DIPROSES: "teknisi-badge teknisi-badge--diproses",
  SELESAI: "teknisi-badge teknisi-badge--selesai",
  DITOLAK: "teknisi-badge teknisi-badge--ditolak",
};

const PRIORITY_LABELS: Record<string, string> = {
  DARURAT: "Darurat",
  TINGGI: "Tinggi",
  SEDANG: "Sedang",
  RENDAH: "Rendah",
};

const PRIORITY_BADGE_CLASSES: Record<string, string> = {
  DARURAT: "teknisi-badge teknisi-badge--darurat",
  TINGGI: "teknisi-badge teknisi-badge--tinggi",
  SEDANG: "teknisi-badge teknisi-badge--sedang",
  RENDAH: "teknisi-badge teknisi-badge--rendah",
};

const PRIORITY_ORDER: Record<string, number> = {
  DARURAT: 0,
  TINGGI: 1,
  SEDANG: 2,
  RENDAH: 3,
};

type TaskDraft = {
  status: string;
  report: string;
  pendingPhotos: File[];
  pendingVideo: File | null;
  mediaCaption: string;
};

type FeedbackState = {
  type: "success" | "error";
  message: string;
} | null;

function shortTaskCode(id: string) {
  return `#${id.slice(-6).toUpperCase()}`;
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function createInitialDraft(task: TechnicianTask): TaskDraft {
  return {
    status: task.status === "MENUNGGU" ? "DIPROSES" : task.status,
    report: task.technicianReport ?? "",
    pendingPhotos: [],
    pendingVideo: null,
    mediaCaption: "",
  };
}

export default function TechnicianTaskManager({
  tasks: initialTasks,
  initialFilters,
  deepLinkTaskId,
  notificationId,
}: {
  tasks: TechnicianTask[];
  initialFilters: {
    query: string;
    status: string;
    priority: string;
  };
  deepLinkTaskId: string | null;
  notificationId: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [tasks, setTasks] = useState<TechnicianTask[]>(initialTasks);
  const [searchQuery, setSearchQuery] = useState(initialFilters.query);
  const [statusFilter, setStatusFilter] = useState(initialFilters.status || "SEMUA");
  const [priorityFilter, setPriorityFilter] = useState(initialFilters.priority || "SEMUA");
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(() => {
    if (!deepLinkTaskId) return null;
    return initialTasks.some((t) => t.id === deepLinkTaskId) ? deepLinkTaskId : null;
  });
  const [confirmTargetTaskId, setConfirmTargetTaskId] = useState<string | null>(null);

  const [drafts, setDrafts] = useState<Record<string, TaskDraft>>(() => {
    const initial: Record<string, TaskDraft> = {};
    for (const task of initialTasks) {
      initial[task.id] = createInitialDraft(task);
    }
    return initial;
  });

  const [submittingTaskId, setSubmittingTaskId] = useState<string | null>(null);
  const [uploadingTaskId, setUploadingTaskId] = useState<string | null>(null);
  const [deletingMediaId, setDeletingMediaId] = useState<string | null>(null);
  const [mediaValidationError, setMediaValidationError] = useState<string | null>(null);
  const [formValidationError, setFormValidationError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [deepLinkNotice, setDeepLinkNotice] = useState<string | null>(() => {
    if (deepLinkTaskId && !initialTasks.some((t) => t.id === deepLinkTaskId)) {
      return "Tugas dari tautan notifikasi tidak ditemukan atau bukan penugasan aktif untuk akun Anda.";
    }
    return null;
  });

  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const confirmDialogRef = useRef<HTMLDialogElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const markedNotificationRef = useRef<string | null>(null);

  useEffect(() => {
    setTasks(initialTasks);
    setDrafts((prev) => {
      const next: Record<string, TaskDraft> = {};
      for (const task of initialTasks) {
        next[task.id] = prev[task.id] ?? createInitialDraft(task);
      }
      return next;
    });
  }, [initialTasks]);

  useEffect(() => {
    if (!notificationId || markedNotificationRef.current === notificationId) {
      return;
    }

    markedNotificationRef.current = notificationId;
    const controller = new AbortController();

    fetch("/api/notifikasi", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationId }),
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) return;
        const params = new URLSearchParams(searchParams.toString());
        if (params.has("notifikasi")) {
          params.delete("notifikasi");
          const query = params.toString();
          router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
        }
      })
      .catch(() => {
        // Silent fallback: notification read state sync should not block task handling
      });

    return () => controller.abort();
  }, [notificationId, pathname, router, searchParams]);

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  const confirmTargetTask = useMemo(
    () => tasks.find((task) => task.id === confirmTargetTaskId) ?? null,
    [tasks, confirmTargetTaskId]
  );

  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (!dialog) return;

    if (selectedTask) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [selectedTask]);

  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;

    if (confirmTargetTask) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [confirmTargetTask]);

  const statusCounts = useMemo(() => {
    const counts = {
      SEMUA: tasks.length,
      MENUNGGU: 0,
      DIPROSES: 0,
      SELESAI: 0,
      DITOLAK: 0,
    };

    for (const task of tasks) {
      if (task.status in counts) {
        counts[task.status as keyof typeof counts] += 1;
      }
    }

    return counts;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();

    return [...tasks]
      .filter((task) => {
        if (statusFilter !== "SEMUA" && task.status !== statusFilter) {
          return false;
        }
        if (priorityFilter !== "SEMUA" && task.priority !== priorityFilter) {
          return false;
        }
        if (!needle) {
          return true;
        }

        const haystack = [
          task.id,
          shortTaskCode(task.id),
          task.title,
          task.category ?? "",
          task.location,
          task.facility?.name ?? "",
          task.facility?.location ?? "",
          task.reporter.name,
        ]
          .join(" ")
          .toLowerCase();

        return haystack.includes(needle);
      })
      .sort((a, b) => {
        const aClosed = a.status === "SELESAI" || a.status === "DITOLAK" ? 1 : 0;
        const bClosed = b.status === "SELESAI" || b.status === "DITOLAK" ? 1 : 0;
        if (aClosed !== bClosed) return aClosed - bClosed;

        const aPrio = PRIORITY_ORDER[a.priority] ?? 9;
        const bPrio = PRIORITY_ORDER[b.priority] ?? 9;
        if (aPrio !== bPrio) return aPrio - bPrio;

        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [tasks, searchQuery, statusFilter, priorityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedTasks = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredTasks.slice(start, start + PAGE_SIZE);
  }, [filteredTasks, safePage]);

  function syncFilterUrl(nextQ: string, nextStatus: string, nextPriority: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextQ.trim()) params.set("q", nextQ.trim());
    else params.delete("q");

    if (nextStatus && nextStatus !== "SEMUA") params.set("status", nextStatus);
    else params.delete("status");

    if (nextPriority && nextPriority !== "SEMUA") params.set("priority", nextPriority);
    else params.delete("priority");

    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function handleSearchChange(value: string) {
    setSearchQuery(value);
    setCurrentPage(1);
    syncFilterUrl(value, statusFilter, priorityFilter);
  }

  function handleStatusFilterChange(nextStatus: string) {
    setStatusFilter(nextStatus);
    setCurrentPage(1);
    syncFilterUrl(searchQuery, nextStatus, priorityFilter);
  }

  function handlePriorityFilterChange(nextPriority: string) {
    setPriorityFilter(nextPriority);
    setCurrentPage(1);
    syncFilterUrl(searchQuery, statusFilter, nextPriority);
  }

  function handleResetFilters() {
    setSearchQuery("");
    setStatusFilter("SEMUA");
    setPriorityFilter("SEMUA");
    setCurrentPage(1);
    syncFilterUrl("", "SEMUA", "SEMUA");
  }

  function openTaskDetail(taskId: string) {
    setSelectedTaskId(taskId);
    setFeedback(null);
    setMediaValidationError(null);
    setFormValidationError(null);
  }

  function closeTaskDetail() {
    setSelectedTaskId(null);
    setConfirmTargetTaskId(null);
    setMediaValidationError(null);
    setFormValidationError(null);

    if (searchParams.has("pengaduan")) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("pengaduan");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }
  }

  function updateDraft(taskId: string, updater: (prev: TaskDraft) => TaskDraft) {
    setDrafts((prev) => {
      const targetTask = tasks.find((t) => t.id === taskId);
      const current =
        prev[taskId] ??
        (targetTask
          ? createInitialDraft(targetTask)
          : {
              status: "DIPROSES",
              report: "",
              pendingPhotos: [],
              pendingVideo: null,
              mediaCaption: "",
            });
      return {
        ...prev,
        [taskId]: updater(current),
      };
    });
  }

  async function handlePhotoFilesSelected(taskId: string, files: FileList | null) {
    setMediaValidationError(null);
    if (!files || files.length === 0) return;

    const validFiles: File[] = [];
    for (const file of Array.from(files)) {
      const result = await validateClientMediaFile("image", file);
      if (!result.ok) {
        setMediaValidationError(result.message);
        if (photoInputRef.current) photoInputRef.current.value = "";
        return;
      }
      validFiles.push(file);
    }

    updateDraft(taskId, (draft) => ({
      ...draft,
      pendingPhotos: [...draft.pendingPhotos, ...validFiles].slice(0, 5),
    }));

    if (photoInputRef.current) photoInputRef.current.value = "";
  }

  async function handleVideoFileSelected(taskId: string, files: FileList | null) {
    setMediaValidationError(null);
    const file = files?.[0] ?? null;
    if (!file) return;

    const result = await validateClientMediaFile("video", file);
    if (!result.ok) {
      setMediaValidationError(result.message);
      if (videoInputRef.current) videoInputRef.current.value = "";
      return;
    }

    updateDraft(taskId, (draft) => ({
      ...draft,
      pendingVideo: file,
    }));

    if (videoInputRef.current) videoInputRef.current.value = "";
  }

  function removePendingPhoto(taskId: string, index: number) {
    updateDraft(taskId, (draft) => ({
      ...draft,
      pendingPhotos: draft.pendingPhotos.filter((_, idx) => idx !== index),
    }));
  }

  function clearPendingVideo(taskId: string) {
    updateDraft(taskId, (draft) => ({
      ...draft,
      pendingVideo: null,
    }));
  }

  async function uploadDocumentationForTask(task: TechnicianTask, draft: TaskDraft) {
    const formData = new FormData();
    for (const photo of draft.pendingPhotos) {
      formData.append("photos", photo);
    }
    if (draft.pendingVideo) {
      formData.append("video", draft.pendingVideo);
    }
    if (draft.mediaCaption.trim()) {
      formData.append("caption", draft.mediaCaption.trim());
    }

    const res = await fetch(
      `/api/pengaduan/${encodeURIComponent(task.id)}/dokumentasi`,
      {
        method: "POST",
        body: formData,
      }
    );

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        typeof payload?.message === "string"
          ? payload.message
          : typeof payload?.error === "string"
            ? payload.error
            : "Gagal mengunggah dokumentasi penanganan."
      );
    }

    const rawAfterMedia = payload?.data ?? payload?.afterMedia;
    const updatedAfterMedia: ComplaintMediaItem[] = isComplaintMediaArray(
      rawAfterMedia
    )
      ? rawAfterMedia
      : task.afterMedia;

    setTasks((prev) =>
      prev.map((item) =>
        item.id === task.id
          ? {
              ...item,
              afterMedia: updatedAfterMedia,
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );

    updateDraft(task.id, (current) => ({
      ...current,
      pendingPhotos: [],
      pendingVideo: null,
      mediaCaption: "",
    }));

    return updatedAfterMedia;
  }

  async function handleUploadDocumentation(task: TechnicianTask) {
    const draft = drafts[task.id] ?? createInitialDraft(task);
    if (draft.pendingPhotos.length === 0 && !draft.pendingVideo) {
      setMediaValidationError("Pilih minimal 1 foto atau video sesudah penanganan terlebih dahulu.");
      return;
    }

    setMediaValidationError(null);
    setFeedback(null);
    setUploadingTaskId(task.id);

    try {
      await uploadDocumentationForTask(task, draft);
      setFeedback({
        type: "success",
        message: "Dokumentasi sesudah penanganan berhasil diunggah.",
      });
      router.refresh();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat mengunggah dokumentasi.",
      });
    } finally {
      setUploadingTaskId(null);
    }
  }

  async function handleDeleteAfterMedia(taskId: string, mediaId: string) {
    setFeedback(null);
    setDeletingMediaId(mediaId);

    try {
      const res = await fetch(
        `/api/pengaduan/${encodeURIComponent(taskId)}/dokumentasi?mediaId=${encodeURIComponent(mediaId)}`,
        {
          method: "DELETE",
        }
      );

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof payload?.message === "string"
            ? payload.message
            : typeof payload?.error === "string"
              ? payload.error
              : "Gagal menghapus dokumentasi media."
        );
      }

      const rawAfterMedia = payload?.data ?? payload?.afterMedia;
      const updatedAfterMedia: ComplaintMediaItem[] = isComplaintMediaArray(
        rawAfterMedia
      )
        ? rawAfterMedia
        : [];

      setTasks((prev) =>
        prev.map((item) =>
          item.id === taskId
            ? {
                ...item,
                afterMedia: updatedAfterMedia,
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );

      setFeedback({
        type: "success",
        message: "Media dokumentasi berhasil dihapus.",
      });
      router.refresh();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Gagal menghapus dokumentasi.",
      });
    } finally {
      setDeletingMediaId(null);
    }
  }

  async function submitTaskPatch(task: TechnicianTask, draft: TaskDraft) {
    setFormValidationError(null);
    setMediaValidationError(null);
    setFeedback(null);
    setSubmittingTaskId(task.id);

    try {
      const hasPendingMedia =
        draft.pendingPhotos.length > 0 || draft.pendingVideo !== null;

      if (hasPendingMedia) {
        await uploadDocumentationForTask(task, draft);
      }

      const res = await fetch("/api/pengaduan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          complaintId: task.id,
          status: draft.status,
          technicianReport: draft.report.trim(),
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof payload?.message === "string"
            ? payload.message
            : typeof payload?.error === "string"
              ? payload.error
              : "Gagal memperbarui status tugas."
        );
      }

      const updatedComplaint = payload?.data ?? payload?.complaint;
      const nowIso = new Date().toISOString();

      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id
            ? {
                ...item,
                status:
                  typeof updatedComplaint?.status === "string"
                    ? updatedComplaint.status
                    : draft.status,
                technicianReport:
                  typeof updatedComplaint?.technicianReport === "string"
                    ? updatedComplaint.technicianReport
                    : draft.report.trim(),
                updatedAt:
                  typeof updatedComplaint?.updatedAt === "string"
                    ? updatedComplaint.updatedAt
                    : nowIso,
                afterMedia: isComplaintMediaArray(updatedComplaint?.afterMedia)
                  ? updatedComplaint.afterMedia
                  : item.afterMedia,
              }
            : item
        )
      );

      setConfirmTargetTaskId(null);
      setFeedback({
        type: "success",
        message:
          draft.status === "SELESAI"
            ? "Tugas berhasil ditandai selesai dan dokumentasi telah tersimpan."
            : "Progres penanganan dan catatan teknisi berhasil disimpan.",
      });
      router.refresh();
    } catch (error) {
      setConfirmTargetTaskId(null);
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat menyimpan perubahan tugas.",
      });
    } finally {
      setSubmittingTaskId(null);
    }
  }

  function handleSaveTaskClick(task: TechnicianTask) {
    const draft = drafts[task.id] ?? createInitialDraft(task);
    const trimmedReport = draft.report.trim();
    const savedAfterPhotoCount = task.afterMedia.filter(
      (item) => item.mediaType === "PHOTO"
    ).length;
    const totalAvailableAfterPhotos =
      savedAfterPhotoCount + draft.pendingPhotos.length;

    setFormValidationError(null);
    setFeedback(null);

    if (!trimmedReport) {
      setFormValidationError(
        "Catatan laporan teknisi wajib diisi sebelum menyimpan perubahan."
      );
      return;
    }

    if (draft.status === "SELESAI") {
      if (totalAvailableAfterPhotos < 1) {
        setFormValidationError(
          "Untuk menandai tugas selesai, minimal 1 foto sesudah penanganan wajib tersimpan atau dipilih."
        );
        return;
      }

      setConfirmTargetTaskId(task.id);
      return;
    }

    void submitTaskPatch(task, draft);
  }

  const selectedDraft = selectedTask
    ? drafts[selectedTask.id] ?? createInitialDraft(selectedTask)
    : null;
  const selectedIsLocked =
    selectedTask?.status === "SELESAI" || selectedTask?.status === "DITOLAK";
  const selectedBeforeMedia = selectedTask
    ? resolveBeforeMediaFallback(selectedTask)
    : [];
  const selectedSavedAfterPhotos = selectedTask
    ? selectedTask.afterMedia.filter((m) => m.mediaType === "PHOTO").length
    : 0;

  return (
    <div className="teknisi-overview">
      <nav aria-label="Breadcrumb" className="teknisi-breadcrumb">
        <ol>
          <li>
            <Link href="/teknisi">Ringkasan</Link>
          </li>
          <li aria-current="page">Tugas saya</li>
        </ol>
      </nav>

      <header className="teknisi-page-heading">
        <div className="teknisi-page-heading__copy">
          <p className="teknisi-eyebrow">Pelaksanaan &amp; dokumentasi</p>
          <h1>Tugas saya</h1>
          <p className="teknisi-page-heading__desc">
            Daftar seluruh pengaduan fasilitas yang ditugaskan kepada Anda. Buka detail tugas untuk mengunggah foto sesudah penanganan dan memperbarui progres lapangan.
          </p>
        </div>
        <div className="teknisi-page-heading__actions">
          <Link
            className="teknisi-button teknisi-button--secondary"
            href="/teknisi/notifikasi"
          >
            Notifikasi tugas
          </Link>
        </div>
      </header>

      {deepLinkNotice ? (
        <div className="teknisi-alert teknisi-alert--warning" role="status">
          <span>{deepLinkNotice}</span>
          <button
            type="button"
            className="teknisi-text-button"
            onClick={() => setDeepLinkNotice(null)}
          >
            Tutup
          </button>
        </div>
      ) : null}

      {feedback && !selectedTask ? (
        <div
          className={`teknisi-alert ${
            feedback.type === "success"
              ? "teknisi-alert--success"
              : "teknisi-alert--error"
          }`}
          role="status"
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            className="teknisi-text-button"
            onClick={() => setFeedback(null)}
          >
            Tutup
          </button>
        </div>
      ) : null}

      <section className="teknisi-kpi-grid" aria-label="Statistik status tugas">
        <article className="teknisi-kpi-card">
          <div className="teknisi-kpi-card__top">
            <span className="teknisi-kpi-card__label">Total tugas</span>
            <span className="teknisi-kpi-card__dot" aria-hidden="true" />
          </div>
          <p className="teknisi-kpi-card__value">{statusCounts.SEMUA}</p>
          <p className="teknisi-kpi-card__meta">Seluruh penugasan aktif &amp; riwayat</p>
        </article>

        <article className="teknisi-kpi-card">
          <div className="teknisi-kpi-card__top">
            <span className="teknisi-kpi-card__label">Menunggu</span>
            <span
              className="teknisi-kpi-card__dot teknisi-kpi-card__dot--amber"
              aria-hidden="true"
            />
          </div>
          <p className="teknisi-kpi-card__value">{statusCounts.MENUNGGU}</p>
          <p className="teknisi-kpi-card__meta">Perlu pemeriksaan awal</p>
        </article>

        <article className="teknisi-kpi-card">
          <div className="teknisi-kpi-card__top">
            <span className="teknisi-kpi-card__label">Dalam proses</span>
            <span
              className="teknisi-kpi-card__dot teknisi-kpi-card__dot--blue"
              aria-hidden="true"
            />
          </div>
          <p className="teknisi-kpi-card__value">{statusCounts.DIPROSES}</p>
          <p className="teknisi-kpi-card__meta">Sedang dikerjakan teknisi</p>
        </article>

        <article className="teknisi-kpi-card">
          <div className="teknisi-kpi-card__top">
            <span className="teknisi-kpi-card__label">Selesai</span>
            <span
              className="teknisi-kpi-card__dot teknisi-kpi-card__dot--teal"
              aria-hidden="true"
            />
          </div>
          <p className="teknisi-kpi-card__value">{statusCounts.SELESAI}</p>
          <p className="teknisi-kpi-card__meta">Tuntas dengan bukti foto</p>
        </article>
      </section>

      <section className="teknisi-panel teknisi-panel--flush" aria-labelledby="teknisi-tasks-heading">
        <div className="teknisi-panel__head">
          <div>
            <h2 id="teknisi-tasks-heading">Daftar tugas pemeliharaan</h2>
            <p className="teknisi-panel__sub">
              Menampilkan {filteredTasks.length} dari {tasks.length} tugas yang ditugaskan kepada akun Anda.
            </p>
          </div>
          <div className="teknisi-filter-pills" role="group" aria-label="Filter cepat status">
            {(["SEMUA", "MENUNGGU", "DIPROSES", "SELESAI", "DITOLAK"] as const).map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  className="teknisi-filter-pill"
                  aria-pressed={statusFilter === key}
                  onClick={() => handleStatusFilterChange(key)}
                >
                  {key === "SEMUA" ? "Semua" : STATUS_LABELS[key]}{" "}
                  <span>{statusCounts[key]}</span>
                </button>
              )
            )}
          </div>
        </div>

        <div style={{ padding: "16px 20px" }}>
          <div className="teknisi-toolbar">
            <div className="teknisi-search-box">
              <Search size={15} aria-hidden="true" />
              <label htmlFor="teknisi-task-search" className="teknisi-visually-hidden">
                Cari tugas berdasarkan judul, lokasi, atau kode pengaduan
              </label>
              <input
                id="teknisi-task-search"
                type="search"
                className="teknisi-input"
                placeholder="Cari judul pengaduan, lokasi, pelapor, atau #kode..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="teknisi-priority-filter" className="teknisi-visually-hidden">
                Filter prioritas
              </label>
              <select
                id="teknisi-priority-filter"
                className="teknisi-select teknisi-select--auto"
                value={priorityFilter}
                onChange={(e) => handlePriorityFilterChange(e.target.value)}
              >
                <option value="SEMUA">Semua prioritas</option>
                <option value="DARURAT">Darurat</option>
                <option value="TINGGI">Tinggi</option>
                <option value="SEDANG">Sedang</option>
                <option value="RENDAH">Rendah</option>
              </select>
            </div>

            {searchQuery || statusFilter !== "SEMUA" || priorityFilter !== "SEMUA" ? (
              <button
                type="button"
                className="teknisi-button teknisi-button--secondary teknisi-button--sm"
                onClick={handleResetFilters}
              >
                Atur ulang filter
              </button>
            ) : null}
          </div>
        </div>

        {paginatedTasks.length === 0 ? (
          <div style={{ padding: "0 20px 20px" }}>
            <div className="teknisi-empty">
              Tidak ada tugas yang cocok dengan filter pencarian saat ini.
            </div>
          </div>
        ) : (
          <>
            <div className="teknisi-table-scroll">
              <table className="teknisi-table">
                <thead>
                  <tr>
                    <th scope="col">Kode</th>
                    <th scope="col">Pengaduan &amp; pelapor</th>
                    <th scope="col">Lokasi</th>
                    <th scope="col">Prioritas</th>
                    <th scope="col">Status</th>
                    <th scope="col">Diperbarui</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTasks.map((task) => {
                    const locationLabel = task.facility?.location ?? task.location;
                    const afterCount = task.afterMedia.length;
                    const isClosed =
                      task.status === "SELESAI" || task.status === "DITOLAK";

                    return (
                      <tr key={task.id}>
                        <td>
                          <span className="teknisi-code">{shortTaskCode(task.id)}</span>
                        </td>
                        <td>
                          <div className="teknisi-table__title">{task.title}</div>
                          <div className="teknisi-table__sub">
                            {task.category ?? "Umum"} · Pelapor: {task.reporter.name}
                          </div>
                        </td>
                        <td>
                          <div>{locationLabel}</div>
                          {task.facility?.name ? (
                            <div className="teknisi-table__sub">{task.facility.name}</div>
                          ) : null}
                        </td>
                        <td>
                          <span
                            className={
                              PRIORITY_BADGE_CLASSES[task.priority] ?? "teknisi-badge"
                            }
                          >
                            {PRIORITY_LABELS[task.priority] ?? task.priority}
                          </span>
                        </td>
                        <td>
                          <span
                            className={
                              STATUS_BADGE_CLASSES[task.status] ?? "teknisi-badge"
                            }
                          >
                            {STATUS_LABELS[task.status] ?? task.status}
                          </span>
                          <div className="teknisi-table__sub">
                            {afterCount > 0
                              ? `${afterCount} dok. sesudah`
                              : "Belum ada dok. hasil"}
                          </div>
                        </td>
                        <td>{formatDateTime(task.updatedAt)}</td>
                        <td>
                          <button
                            type="button"
                            className={`teknisi-button teknisi-button--sm ${
                              isClosed
                                ? "teknisi-button--secondary"
                                : "teknisi-button--navy"
                            }`}
                            onClick={() => openTaskDetail(task.id)}
                          >
                            {isClosed ? "Lihat detail" : "Detail & tangani"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="teknisi-pagination" style={{ padding: "0 20px 18px" }}>
              <PaginationControls
                currentPage={safePage}
                totalItems={filteredTasks.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
                itemLabel="tugas"
                variant="admin"
              />
            </div>
          </>
        )}
      </section>

      {selectedTask && selectedDraft ? (
        <dialog
          ref={detailDialogRef}
          className="teknisi-detail-dialog"
          aria-labelledby="teknisi-detail-title"
          onCancel={(event) => {
            event.preventDefault();
            closeTaskDetail();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeTaskDetail();
            }
          }}
        >
          <div className="teknisi-detail-dialog__content">
            <header className="teknisi-detail-dialog__header">
              <div>
                <p className="teknisi-eyebrow" style={{ marginBottom: "4px" }}>
                  {shortTaskCode(selectedTask.id)} · Detail &amp; penanganan tugas
                </p>
                <h2 id="teknisi-detail-title">{selectedTask.title}</h2>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginTop: "10px",
                  }}
                >
                  <span
                    className={
                      PRIORITY_BADGE_CLASSES[selectedTask.priority] ?? "teknisi-badge"
                    }
                  >
                    Prioritas {PRIORITY_LABELS[selectedTask.priority] ?? selectedTask.priority}
                  </span>
                  <span
                    className={
                      STATUS_BADGE_CLASSES[selectedTask.status] ?? "teknisi-badge"
                    }
                  >
                    {STATUS_LABELS[selectedTask.status] ?? selectedTask.status}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="teknisi-icon-button"
                onClick={closeTaskDetail}
                aria-label="Tutup dialog detail tugas"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>

            {feedback ? (
              <div
                className={`teknisi-alert ${
                  feedback.type === "success"
                    ? "teknisi-alert--success"
                    : "teknisi-alert--error"
                }`}
                role="status"
              >
                <span>{feedback.message}</span>
                <button
                  type="button"
                  className="teknisi-text-button"
                  onClick={() => setFeedback(null)}
                >
                  Tutup
                </button>
              </div>
            ) : null}

            <dl className="teknisi-detail-facts">
              <div>
                <dt>Pelapor</dt>
                <dd>
                  {selectedTask.reporter.name}
                  {selectedTask.reporter.role ? ` (${selectedTask.reporter.role})` : ""}
                </dd>
              </div>
              <div>
                <dt>Lokasi &amp; fasilitas</dt>
                <dd>
                  {selectedTask.facility?.location ?? selectedTask.location}
                  {selectedTask.facility?.name ? ` · ${selectedTask.facility.name}` : ""}
                </dd>
              </div>
              <div>
                <dt>Kategori laporan</dt>
                <dd>{selectedTask.category ?? selectedTask.facility?.category ?? "Umum"}</dd>
              </div>
              <div>
                <dt>Pembaruan terakhir</dt>
                <dd>{formatDateTime(selectedTask.updatedAt)}</dd>
              </div>
            </dl>

            <section className="teknisi-detail-section">
              <h3>Deskripsi kerusakan</h3>
              <p className="teknisi-detail-note">{selectedTask.description}</p>
            </section>

            {selectedTask.response ? (
              <section className="teknisi-detail-section">
                <h3>Instruksi / tanggapan admin</h3>
                <p className="teknisi-detail-note">{selectedTask.response}</p>
              </section>
            ) : null}

            <section className="teknisi-detail-section">
              <h3>Perbandingan dokumentasi sebelum &amp; sesudah</h3>
              <BeforeAfterComparison
                complaintTitle={selectedTask.title}
                beforeMedia={selectedBeforeMedia}
                afterMedia={selectedTask.afterMedia}
                complaintCreatedAt={selectedTask.createdAt}
                reporterName={selectedTask.reporter.name}
                reporterRole={selectedTask.reporter.role ?? null}
                technicianName={selectedTask.afterMedia[0]?.uploadedByName ?? null}
              />

              {selectedTask.afterMedia.length > 0 && !selectedIsLocked ? (
                <div style={{ marginTop: "12px" }}>
                  <p className="teknisi-field__hint" style={{ marginBottom: "8px" }}>
                    Kelola media hasil penanganan yang sudah tersimpan:
                  </p>
                  <div className="teknisi-media">
                    {selectedTask.afterMedia.map((media) => (
                      <div
                        key={media.id}
                        style={{
                          border: "1px solid var(--teknisi-border)",
                          borderRadius: "6px",
                          padding: "8px",
                          display: "grid",
                          gap: "8px",
                          background: "var(--teknisi-surface-subtle)",
                        }}
                      >
                        <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--teknisi-navy)" }}>
                          {media.originalName}
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                          <a
                            href={media.url}
                            target="_blank"
                            rel="noreferrer"
                            className="teknisi-text-link"
                          >
                            Buka berkas
                          </a>
                          <button
                            type="button"
                            className="teknisi-button teknisi-button--secondary teknisi-button--sm"
                            disabled={deletingMediaId === media.id || submittingTaskId === selectedTask.id}
                            onClick={() => handleDeleteAfterMedia(selectedTask.id, media.id)}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                            {deletingMediaId === media.id ? "Menghapus..." : "Hapus"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>

            <section className="teknisi-detail-section">
              <h3>Penanganan &amp; laporan teknisi</h3>

              {selectedIsLocked ? (
                <div className="teknisi-alert teknisi-alert--info" style={{ marginBottom: "12px" }}>
                  <span>
                    Tugas ini sudah berstatus{" "}
                    <strong>{STATUS_LABELS[selectedTask.status] ?? selectedTask.status}</strong>{" "}
                    sehingga formulir perubahan dikunci.
                  </span>
                </div>
              ) : null}

              {selectedIsLocked ? (
                <p className="teknisi-detail-note">
                  {selectedTask.technicianReport || "Belum ada catatan laporan teknisi."}
                </p>
              ) : (
                <div style={{ display: "grid", gap: "14px" }}>
                  <div className="teknisi-alert teknisi-alert--info">
                    <div style={{ display: "grid", gap: "4px" }}>
                      <strong>Syarat menandai tugas selesai:</strong>
                      <span style={{ fontSize: "12.5px" }}>
                        1. Catatan laporan penanganan terisi (
                        {selectedDraft.report.trim() ? "Terpenuhi" : "Belum diisi"}).{" "}
                        2. Minimal 1 foto sesudah penanganan (
                        {selectedSavedAfterPhotos + selectedDraft.pendingPhotos.length > 0
                          ? `${selectedSavedAfterPhotos} tersimpan, ${selectedDraft.pendingPhotos.length} siap diunggah`
                          : "Belum ada foto"}
                        ).
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      border: "1px solid var(--teknisi-border)",
                      borderRadius: "8px",
                      padding: "14px",
                      background: "var(--teknisi-surface-subtle)",
                      display: "grid",
                      gap: "12px",
                    }}
                  >
                    <div className="teknisi-field">
                      <label htmlFor="teknisi-after-photos">
                        Foto sesudah penanganan (JPG, PNG, WEBP · maks. 4 MB/foto, maks. 5 foto)
                      </label>
                      <input
                        ref={photoInputRef}
                        id="teknisi-after-photos"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="teknisi-input"
                        disabled={uploadingTaskId === selectedTask.id || submittingTaskId === selectedTask.id}
                        onChange={(e) =>
                          void handlePhotoFilesSelected(selectedTask.id, e.target.files)
                        }
                      />
                      {selectedDraft.pendingPhotos.length > 0 ? (
                        <ul
                          style={{
                            margin: "6px 0 0",
                            padding: 0,
                            listStyle: "none",
                            display: "grid",
                            gap: "6px",
                          }}
                        >
                          {selectedDraft.pendingPhotos.map((file, index) => (
                            <li
                              key={`${file.name}-${index}`}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: "8px",
                                fontSize: "12px",
                              }}
                            >
                              <span>{file.name}</span>
                              <button
                                type="button"
                                className="teknisi-text-button"
                                onClick={() => removePendingPhoto(selectedTask.id, index)}
                              >
                                Hapus pilihan
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>

                    <div className="teknisi-field">
                      <label htmlFor="teknisi-after-video">
                        Video hasil penanganan opsional (MP4, MOV, WEBM · maks. 20 MB)
                      </label>
                      <input
                        ref={videoInputRef}
                        id="teknisi-after-video"
                        type="file"
                        accept="video/mp4,video/quicktime,video/webm"
                        className="teknisi-input"
                        disabled={uploadingTaskId === selectedTask.id || submittingTaskId === selectedTask.id}
                        onChange={(e) =>
                          void handleVideoFileSelected(selectedTask.id, e.target.files)
                        }
                      />
                      {selectedDraft.pendingVideo ? (
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            fontSize: "12px",
                          }}
                        >
                          <span>{selectedDraft.pendingVideo.name}</span>
                          <button
                            type="button"
                            className="teknisi-text-button"
                            onClick={() => clearPendingVideo(selectedTask.id)}
                          >
                            Batalkan video
                          </button>
                        </div>
                      ) : null}
                    </div>

                    <div className="teknisi-field">
                      <label htmlFor="teknisi-media-caption">
                        Keterangan dokumentasi (opsional)
                      </label>
                      <input
                        id="teknisi-media-caption"
                        type="text"
                        className="teknisi-input"
                        placeholder="Contoh: Penggantian MCB panel lantai 2 selesai diuji."
                        value={selectedDraft.mediaCaption}
                        onChange={(e) =>
                          updateDraft(selectedTask.id, (prev) => ({
                            ...prev,
                            mediaCaption: e.target.value,
                          }))
                        }
                      />
                    </div>

                    {mediaValidationError ? (
                      <p className="teknisi-field__error" role="alert">
                        {mediaValidationError}
                      </p>
                    ) : null}

                    <div>
                      <button
                        type="button"
                        className="teknisi-button teknisi-button--secondary teknisi-button--sm"
                        disabled={
                          uploadingTaskId === selectedTask.id ||
                          submittingTaskId === selectedTask.id ||
                          (selectedDraft.pendingPhotos.length === 0 &&
                            selectedDraft.pendingVideo === null)
                        }
                        onClick={() => void handleUploadDocumentation(selectedTask)}
                      >
                        <Upload size={14} aria-hidden="true" />
                        {uploadingTaskId === selectedTask.id
                          ? "Mengunggah dokumentasi..."
                          : "Unggah dokumentasi"}
                      </button>
                    </div>
                  </div>

                  <div className="teknisi-field">
                    <label htmlFor="teknisi-task-status">Status penanganan</label>
                    <select
                      id="teknisi-task-status"
                      className="teknisi-select"
                      value={selectedDraft.status}
                      disabled={submittingTaskId === selectedTask.id}
                      onChange={(e) =>
                        updateDraft(selectedTask.id, (prev) => ({
                          ...prev,
                          status: e.target.value,
                        }))
                      }
                    >
                      {selectedTask.status === "MENUNGGU" ? (
                        <option value="MENUNGGU">Menunggu</option>
                      ) : null}
                      <option value="DIPROSES">Diproses</option>
                      <option value="SELESAI">Selesai</option>
                    </select>
                  </div>

                  <div className="teknisi-field">
                    <div className="teknisi-field__label-row">
                      <label htmlFor="teknisi-task-report">
                        Catatan laporan teknisi
                      </label>
                      <span>{selectedDraft.report.length} karakter</span>
                    </div>
                    <textarea
                      id="teknisi-task-report"
                      className="teknisi-textarea"
                      rows={4}
                      placeholder="Tuliskan tindakan perbaikan yang dilakukan, komponen yang diganti, atau hasil pengujian..."
                      value={selectedDraft.report}
                      disabled={submittingTaskId === selectedTask.id}
                      onChange={(e) =>
                        updateDraft(selectedTask.id, (prev) => ({
                          ...prev,
                          report: e.target.value,
                        }))
                      }
                    />
                  </div>

                  {formValidationError ? (
                    <p className="teknisi-field__error" role="alert">
                      <AlertCircle
                        size={14}
                        style={{ display: "inline", verticalAlign: "text-bottom", marginRight: "5px" }}
                        aria-hidden="true"
                      />
                      {formValidationError}
                    </p>
                  ) : null}

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="teknisi-button teknisi-button--secondary"
                      onClick={closeTaskDetail}
                    >
                      Tutup
                    </button>
                    <button
                      type="button"
                      className="teknisi-button teknisi-button--primary"
                      disabled={
                        submittingTaskId === selectedTask.id ||
                        uploadingTaskId === selectedTask.id
                      }
                      onClick={() => handleSaveTaskClick(selectedTask)}
                    >
                      <ClipboardCheck size={15} aria-hidden="true" />
                      {submittingTaskId === selectedTask.id
                        ? "Menyimpan..."
                        : selectedDraft.status === "SELESAI"
                        ? "Tandai selesai & simpan"
                        : "Simpan perubahan"}
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section className="teknisi-detail-section">
              <h3>Riwayat aktivitas</h3>
              {selectedTask.activities.length === 0 ? (
                <div className="teknisi-empty">Belum ada catatan aktivitas untuk tugas ini.</div>
              ) : (
                <ol className="teknisi-timeline">
                  {selectedTask.activities.map((activity) => (
                    <li key={activity.id}>
                      <div className="teknisi-timeline__heading">
                        <strong>{activity.title}</strong>
                        <time>{formatDateTime(activity.createdAt)}</time>
                      </div>
                      <p>{activity.description}</p>
                      <span>
                        {activity.actorName} ({activity.actorRole})
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </dialog>
      ) : null}

      {confirmTargetTask ? (
        <dialog
          ref={confirmDialogRef}
          className="teknisi-confirm-dialog"
          aria-labelledby="teknisi-confirm-title"
          onCancel={(event) => {
            event.preventDefault();
            setConfirmTargetTaskId(null);
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setConfirmTargetTaskId(null);
            }
          }}
        >
          <div className="teknisi-confirm-dialog__content">
            <h3 id="teknisi-confirm-title">Konfirmasi penyelesaian tugas</h3>
            <p>
              Apakah Anda yakin ingin menandai tugas{" "}
              <strong>{confirmTargetTask.title}</strong> sebagai <strong>Selesai</strong>?
              Setelah disimpan, status tugas menjadi terkunci dan tidak dapat diubah kembali oleh teknisi.
            </p>
            <div className="teknisi-confirm-dialog__actions">
              <button
                type="button"
                className="teknisi-button teknisi-button--secondary"
                disabled={submittingTaskId === confirmTargetTask.id}
                onClick={() => setConfirmTargetTaskId(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className="teknisi-button teknisi-button--primary"
                disabled={submittingTaskId === confirmTargetTask.id}
                onClick={() =>
                  void submitTaskPatch(
                    confirmTargetTask,
                    drafts[confirmTargetTask.id] ?? createInitialDraft(confirmTargetTask)
                  )
                }
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                {submittingTaskId === confirmTargetTask.id
                  ? "Menyimpan..."
                  : "Ya, tandai selesai"}
              </button>
            </div>
          </div>
        </dialog>
      ) : null}
    </div>
  );
}
