"use client";

import Link from "next/link";
import { ArrowRight, Eye, RotateCcw, Search, X } from "lucide-react";
import BeforeAfterComparison from "@/components/before-after-comparison";
import PaginationControls from "@/components/pagination-controls";
import {
  resolveBeforeMediaFallback,
  type ComplaintMediaItem,
} from "@/lib/complaint-media-types";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

export type DosenActivity = {
  id: string;
  type: string;
  title: string;
  description: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
};

export type DosenComplaint = {
  id: string;
  title: string;
  category: string | null;
  description: string;
  location: string;
  priority: string;
  status: string;
  response: string | null;
  technicianReport: string | null;
  photoUrl: string | null;
  videoUrl: string | null;
  createdAt: string;
  updatedAt: string;
  reporter: { name: string; email: string; role?: string } | null;
  technician: { id: string; name: string; email: string } | null;
  facility: {
    id: string;
    name: string;
    category: string;
    location: string;
  } | null;
  activities: DosenActivity[];
  beforeMedia?: ComplaintMediaItem[];
  afterMedia?: ComplaintMediaItem[];
};

type Props = {
  complaints: DosenComplaint[];
};

const statusLabels: Record<string, string> = {
  MENUNGGU: "Menunggu",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

const priorityLabels: Record<string, string> = {
  RENDAH: "Rendah",
  SEDANG: "Sedang",
  TINGGI: "Tinggi",
  DARURAT: "Darurat",
};

const statusFilters = [
  { value: "SEMUA", label: "Semua" },
  { value: "MENUNGGU", label: "Menunggu" },
  { value: "DIPROSES", label: "Diproses" },
  { value: "SELESAI", label: "Selesai" },
  { value: "DITOLAK", label: "Ditolak" },
];

const priorityFilters = [
  { value: "SEMUA", label: "Semua prioritas" },
  { value: "RENDAH", label: "Rendah" },
  { value: "SEDANG", label: "Sedang" },
  { value: "TINGGI", label: "Tinggi" },
  { value: "DARURAT", label: "Darurat" },
];

function formatDate(value: string) {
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

function statusLabel(status: string) {
  return statusLabels[status] ?? status;
}

function priorityLabel(priority: string) {
  return priorityLabels[priority] ?? priority;
}

function DosenStatus({ status }: { status: string }) {
  return (
    <span className={`dosen-badge dosen-badge--${status.toLowerCase()}`}>
      {statusLabel(status)}
    </span>
  );
}

function DosenPriority({ priority }: { priority: string }) {
  const value = priority.toUpperCase();
  let mod = "sedang";
  if (value === "DARURAT" || value === "TINGGI" || value === "HIGH") {
    mod = "tinggi";
  } else if (value === "RENDAH" || value === "LOW") {
    mod = "rendah";
  }
  return (
    <span className={`dosen-badge dosen-badge--${mod}`}>
      {priorityLabel(priority)}
    </span>
  );
}

export default function MonitoringManager({ complaints }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const handledNotificationRef = useRef<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [priorityFilter, setPriorityFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [selected, setSelected] = useState<DosenComplaint | null>(null);
  const [missingComplaint, setMissingComplaint] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  const complaintId = searchParams.get("pengaduan");
  const notificationId = searchParams.get("notifikasi");

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      SEMUA: complaints.length,
      MENUNGGU: 0,
      DIPROSES: 0,
      SELESAI: 0,
      DITOLAK: 0,
    };

    for (const item of complaints) {
      if (item.status in counts) {
        counts[item.status] += 1;
      }
    }

    return counts;
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("id-ID");

    return complaints.filter((item) => {
      const matchesStatus =
        statusFilter === "SEMUA" || item.status === statusFilter;
      const matchesPriority =
        priorityFilter === "SEMUA" || item.priority === priorityFilter;
      const matchesSearch =
        !keyword ||
        [
          item.id,
          item.title,
          item.category ?? "",
          item.location,
          item.facility?.name ?? "",
          item.reporter?.name ?? "",
        ]
          .join(" ")
          .toLocaleLowerCase("id-ID")
          .includes(keyword);

      return matchesStatus && matchesPriority && matchesSearch;
    });
  }, [complaints, priorityFilter, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredComplaints.length / pageSize)
  );
  const currentPage = Math.min(page, totalPages);
  const paginatedComplaints = useMemo(
    () =>
      filteredComplaints.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
      ),
    [filteredComplaints, currentPage, pageSize]
  );

  useEffect(() => {
    if (!complaintId) {
      setSelected(null);
      setMissingComplaint(false);
      return;
    }

    const complaint = complaints.find((item) => item.id === complaintId);
    setSelected(complaint ?? null);
    setMissingComplaint(!complaint);
  }, [complaintId, complaints]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (selected && !dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    } else if (!selected && dialog.open) {
      dialog.close();
    }
  }, [selected]);

  useEffect(() => {
    if (
      !selected ||
      !notificationId ||
      handledNotificationRef.current === notificationId
    ) {
      return;
    }

    const selectedComplaint = selected;
    handledNotificationRef.current = notificationId;
    let active = true;

    async function markNotificationRead() {
      try {
        const response = await fetch("/api/notifikasi", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notificationId }),
        });

        if (!response.ok) {
          throw new Error("Notifikasi belum dapat ditandai sudah dibaca.");
        }

        if (active) {
          const params = new URLSearchParams({
            pengaduan: selectedComplaint.id,
          });
          router.replace(`${pathname}?${params.toString()}`, {
            scroll: false,
          });
        }
      } catch (error) {
        console.error("Gagal menandai notifikasi dosen:", error);
        if (active) {
          setNotificationError(
            "Detail terbuka, tetapi notifikasi belum dapat ditandai sudah dibaca."
          );
        }
      }
    }

    void markNotificationRead();

    return () => {
      active = false;
    };
  }, [notificationId, pathname, router, selected]);

  function openComplaint(item: DosenComplaint) {
    const params = new URLSearchParams({ pengaduan: item.id });
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function closeDetail() {
    setSelected(null);
    setNotificationError("");
    router.replace(pathname, { scroll: false });
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("SEMUA");
    setPriorityFilter("SEMUA");
    setPage(1);
  }

  const hasActiveFilter =
    Boolean(search.trim()) ||
    statusFilter !== "SEMUA" ||
    priorityFilter !== "SEMUA";

  return (
    <div className="dosen-overview">
      <header className="dosen-page-heading">
        <div className="dosen-page-heading__copy">
          <nav className="dosen-breadcrumb" aria-label="Breadcrumb">
            <ol>
              <li>
                <Link href="/dosen">Ringkasan</Link>
              </li>
              <li aria-current="page">Monitoring pengaduan</li>
            </ol>
          </nav>
          <p className="dosen-eyebrow">Daftar yang dapat dipantau</p>
          <h1>Monitoring pengaduan</h1>
          <p className="dosen-page-heading__desc">
            Cari laporan dan buka detail perkembangan yang tercatat. Halaman ini
            bersifat pemantauan dan tidak mengubah status maupun tanggapan.
          </p>
        </div>
      </header>

      <section
        className="dosen-panel"
        aria-labelledby="dosen-monitoring-list-title"
      >
        <div className="dosen-panel__head">
          <div>
            <h2 id="dosen-monitoring-list-title">Daftar pengaduan</h2>
            <p className="dosen-panel__sub">
              Informasi mengikuti data yang dikembalikan endpoint monitoring
              untuk role DOSEN.
            </p>
          </div>
          <span className="dosen-badge dosen-badge--info">
            {complaints.length} laporan
          </span>
        </div>

        <div className="dosen-toolbar">
          <div className="dosen-search-box">
            <Search size={16} aria-hidden="true" />
            <label htmlFor="dosen-complaint-search" className="dosen-visually-hidden">
              Cari pengaduan berdasarkan judul, kategori, lokasi, atau pelapor
            </label>
            <input
              id="dosen-complaint-search"
              type="search"
              className="dosen-input"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Cari judul, kategori, lokasi, pelapor..."
              autoComplete="off"
            />
          </div>

          <label htmlFor="dosen-priority-filter" className="dosen-visually-hidden">
            Filter berdasarkan prioritas
          </label>
          <select
            id="dosen-priority-filter"
            className="dosen-select dosen-select--auto"
            value={priorityFilter}
            onChange={(event) => {
              setPriorityFilter(event.target.value);
              setPage(1);
            }}
          >
            {priorityFilters.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          {hasActiveFilter ? (
            <button
              type="button"
              className="dosen-action dosen-action--secondary"
              onClick={clearFilters}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset
            </button>
          ) : null}
        </div>

        <div
          className="dosen-filter-pills"
          role="group"
          aria-label="Filter status"
        >
          {statusFilters.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              className="dosen-filter-pill"
              aria-pressed={statusFilter === value}
              onClick={() => {
                setStatusFilter(value);
                setPage(1);
              }}
            >
              {label}
              <span>{statusCounts[value] ?? 0}</span>
            </button>
          ))}
        </div>

        {missingComplaint ? (
          <p className="dosen-alert dosen-alert--error mb-4" role="alert">
            Detail pengaduan tidak ditemukan pada data yang tersedia untuk akun
            DOSEN.
          </p>
        ) : null}
        {notificationError ? (
          <p className="dosen-alert dosen-alert--error mb-4" role="alert">
            {notificationError}
          </p>
        ) : null}

        {complaints.length === 0 ? (
          <p className="dosen-empty">
            Belum ada pengaduan yang tersedia untuk dipantau.
          </p>
        ) : filteredComplaints.length === 0 ? (
          <div className="dosen-empty">
            <p className="m-0">
              Tidak ada pengaduan yang cocok dengan pencarian dan filter ini.
            </p>
            <button
              type="button"
              className="dosen-action dosen-action--secondary dosen-action--sm mt-3"
              onClick={clearFilters}
            >
              Hapus pencarian dan filter
            </button>
          </div>
        ) : (
          <div
            className="dosen-table-scroll"
            role="region"
            aria-label="Daftar pengaduan, geser ke samping untuk melihat seluruh kolom"
            tabIndex={0}
          >
            <table className="dosen-table">
              <caption className="dosen-visually-hidden">
                Daftar pengaduan yang sesuai dengan pencarian dan filter.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Tanggal</th>
                  <th scope="col">Pengaduan</th>
                  <th scope="col">Pelapor</th>
                  <th scope="col">Lokasi</th>
                  <th scope="col">Status</th>
                  <th scope="col">Prioritas</th>
                  <th scope="col">Detail</th>
                </tr>
              </thead>
              <tbody>
                {paginatedComplaints.map((item) => (
                  <tr key={item.id}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <time dateTime={item.createdAt}>
                        {formatDate(item.createdAt)}
                      </time>
                    </td>
                    <td>
                      <div className="dosen-table__title">{item.title}</div>
                      <div className="dosen-table__sub">
                        {item.category || "Kategori tidak dicantumkan"}
                      </div>
                    </td>
                    <td>{item.reporter?.name || "Informasi tidak tersedia"}</td>
                    <td>{item.facility?.location || item.location || "-"}</td>
                    <td>
                      <DosenStatus status={item.status} />
                    </td>
                    <td>
                      <DosenPriority priority={item.priority} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="dosen-action dosen-action--navy dosen-action--sm"
                        onClick={() => openComplaint(item)}
                        aria-label={`Lihat detail pengaduan: ${item.title}`}
                      >
                        <Eye size={14} aria-hidden="true" />
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="dosen-result-count" role="status" aria-live="polite">
          Menampilkan {filteredComplaints.length} dari {complaints.length}{" "}
          pengaduan.
        </p>

        <div className="dosen-pagination">
          <PaginationControls
            currentPage={currentPage}
            totalItems={filteredComplaints.length}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="pengaduan"
          />
        </div>
      </section>

      <dialog
        className="dosen-detail-dialog"
        ref={dialogRef}
        aria-labelledby="dosen-detail-title"
        onCancel={(event) => {
          event.preventDefault();
          closeDetail();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDetail();
        }}
      >
        {selected ? (
          <div className="dosen-detail-dialog__content">
            <header className="dosen-detail-dialog__header">
              <div>
                <p className="dosen-eyebrow">
                  Detail pengaduan · #{selected.id.slice(0, 8).toUpperCase()}
                </p>
                <h2 id="dosen-detail-title">{selected.title}</h2>
              </div>
              <button
                ref={closeButtonRef}
                className="dosen-icon-button"
                type="button"
                aria-label="Tutup detail pengaduan"
                onClick={closeDetail}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </header>

            <div className="dosen-detail-dialog__status">
              <DosenStatus status={selected.status} />
              <DosenPriority priority={selected.priority} />
            </div>

            <dl className="dosen-detail-facts">
              <div>
                <dt>Pelapor</dt>
                <dd>{selected.reporter?.name || "Informasi tidak tersedia"}</dd>
              </div>
              <div>
                <dt>Lokasi</dt>
                <dd>{selected.facility?.location || selected.location || "-"}</dd>
              </div>
              <div>
                <dt>Kategori</dt>
                <dd>
                  {selected.facility?.category ||
                    selected.category ||
                    "Tidak dicantumkan"}
                </dd>
              </div>
              <div>
                <dt>Fasilitas</dt>
                <dd>{selected.facility?.name || "Tidak terhubung ke fasilitas"}</dd>
              </div>
              <div>
                <dt>Dibuat</dt>
                <dd>
                  <time dateTime={selected.createdAt}>
                    {formatDate(selected.createdAt)}
                  </time>
                </dd>
              </div>
              <div>
                <dt>Diperbarui</dt>
                <dd>
                  <time dateTime={selected.updatedAt}>
                    {formatDate(selected.updatedAt)}
                  </time>
                </dd>
              </div>
            </dl>

            <section className="dosen-detail-section">
              <h3>Deskripsi pengaduan</h3>
              <p>{selected.description}</p>
            </section>

            <section className="dosen-detail-section">
              <h3>Dokumentasi sebelum dan sesudah perbaikan</h3>
              <BeforeAfterComparison
                complaintTitle={selected.title}
                beforeMedia={resolveBeforeMediaFallback(selected)}
                afterMedia={selected.afterMedia ?? []}
                complaintCreatedAt={selected.createdAt}
                reporterName={selected.reporter?.name}
                reporterRole={selected.reporter?.role ?? null}
                technicianName={selected.technician?.name}
              />
            </section>

            <section className="dosen-detail-section">
              <h3>Tanggapan admin</h3>
              <p>
                {selected.response || "Belum ada tanggapan yang tercatat."}
              </p>
            </section>

            <section className="dosen-detail-section">
              <h3>Laporan pengerjaan teknisi</h3>
              <p>
                {selected.technicianReport ||
                  "Belum ada laporan pengerjaan yang tercatat."}
              </p>
            </section>

            <section className="dosen-detail-section">
              <h3>Riwayat aktivitas</h3>
              {selected.activities.length > 0 ? (
                <ol className="dosen-timeline">
                  {selected.activities.map((activity) => (
                    <li key={activity.id}>
                      <div className="dosen-timeline__main">
                        <div className="dosen-timeline__heading">
                          <strong>{activity.title}</strong>
                          <time dateTime={activity.createdAt}>
                            {formatDate(activity.createdAt)}
                          </time>
                        </div>
                        <p>{activity.description}</p>
                        <span>
                          {activity.actorName} · {activity.actorRole}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p>Belum ada riwayat aktivitas yang tercatat.</p>
              )}
            </section>

            <aside className="dosen-readonly-note">
              Halaman ini hanya untuk pemantauan. API tidak mengizinkan role
              DOSEN memperbarui status atau tanggapan pengaduan.
            </aside>

            <footer className="dosen-detail-dialog__footer">
              <button
                className="dosen-action dosen-action--secondary"
                type="button"
                onClick={closeDetail}
              >
                Tutup detail
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </footer>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
