"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PaginationControls from "@/components/pagination-controls";
import {
  ClipboardList,
  Clock,
  Eye,
  FileText,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Wrench,
  X,
} from "lucide-react";
import BeforeAfterComparison from "@/components/before-after-comparison";
import {
  resolveBeforeMediaFallback,
  type ComplaintMediaItem,
} from "@/lib/complaint-media-types";

type Complaint = {
  id: string;
  title: string;
  category: string | null;
  description: string;
  location: string;
  priority: string;
  photoUrl: string | null;
  videoUrl: string | null;
  status: string;
  response: string | null;
  technicianReport: string | null;
  createdAt: string;
  updatedAt: string;
  reporter: {
    name: string;
    email: string;
    role?: string;
  };
  technician: {
    id: string;
    name: string;
  } | null;
  beforeMedia?: ComplaintMediaItem[];
  afterMedia?: ComplaintMediaItem[];
};

type Technician = {
  id: string;
  name: string;
  email: string;
};

const statusOptions = [
  { value: "MENUNGGU", label: "Menunggu" },
  { value: "DIPROSES", label: "Diproses" },
  { value: "SELESAI", label: "Selesai" },
  { value: "DITOLAK", label: "Ditolak" },
];

const priorityOptions = [
  { value: "TINGGI", label: "Tinggi" },
  { value: "SEDANG", label: "Sedang" },
  { value: "RENDAH", label: "Rendah" },
];

function statusLabel(status: string) {
  return (
    statusOptions.find((item) => item.value === status)?.label || status
  );
}

function statusBadgeClass(status: string) {
  return `admin-badge admin-badge--${status.toLowerCase()}`;
}

function priorityBadgeClass(priority: string) {
  const value = priority.toUpperCase();
  if (value === "TINGGI" || value === "HIGH") {
    return "admin-badge admin-badge--tinggi";
  }
  if (value === "RENDAH" || value === "LOW") {
    return "admin-badge admin-badge--rendah";
  }
  return "admin-badge admin-badge--sedang";
}

function normalizePriorityKey(priority: string) {
  const value = priority.toUpperCase();
  if (value === "HIGH") return "TINGGI";
  if (value === "MEDIUM") return "SEDANG";
  if (value === "LOW") return "RENDAH";
  return value;
}

export default function ComplaintManager({
  complaints,
  technicians,
  initialSelectedId = null,
}: {
  complaints: Complaint[];
  technicians: Technician[];
  initialSelectedId?: string | null;
}) {
  const router = useRouter();

  const [items, setItems] = useState<Complaint[]>(complaints);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [priorityFilter, setPriorityFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [selected, setSelected] = useState<Complaint | null>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const closeDetailRef = useRef<HTMLButtonElement>(null);
  const appliedInitialRef = useRef(false);
  const [status, setStatus] = useState("MENUNGGU");
  const [technicianId, setTechnicianId] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setItems(complaints);
  }, [complaints]);

  function openDetail(item: Complaint) {
    setSelected(item);
    setStatus(item.status);
    setTechnicianId(item.technician?.id || "");
    setResponse(item.response || "");
    setMessage("");
    setError("");
  }

  useEffect(() => {
    if (appliedInitialRef.current || !initialSelectedId) return;
    appliedInitialRef.current = true;
    const match = complaints.find((item) => item.id === initialSelectedId);
    if (match) {
      openDetail(match);
    }
  }, [initialSelectedId, complaints]);

  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (!dialog) return;

    if (selected && !dialog.open) {
      dialog.showModal();
      closeDetailRef.current?.focus();
    } else if (!selected && dialog.open) {
      dialog.close();
    }
  }, [selected]);

  const filteredItems = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchSearch =
        !keyword ||
        item.id.toLowerCase().includes(keyword) ||
        item.title.toLowerCase().includes(keyword) ||
        (item.category || "").toLowerCase().includes(keyword) ||
        item.location.toLowerCase().includes(keyword) ||
        item.reporter.name.toLowerCase().includes(keyword) ||
        (item.technician?.name || "").toLowerCase().includes(keyword);

      const matchStatus =
        statusFilter === "SEMUA" || item.status === statusFilter;

      const matchPriority =
        priorityFilter === "SEMUA" ||
        normalizePriorityKey(item.priority) === priorityFilter;

      return matchSearch && matchStatus && matchPriority;
    });
  }, [items, search, statusFilter, priorityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedItems = useMemo(
    () =>
      filteredItems.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
      ),
    [filteredItems, currentPage, pageSize]
  );

  const hasActiveFilter =
    Boolean(search.trim()) ||
    statusFilter !== "SEMUA" ||
    priorityFilter !== "SEMUA";

  function resetFilters() {
    setSearch("");
    setStatusFilter("SEMUA");
    setPriorityFilter("SEMUA");
    setPage(1);
  }

  async function refreshComplaints() {
    if (refreshing) return;

    setRefreshing(true);
    setListError("");

    try {
      const res = await fetch("/api/pengaduan", {
        method: "GET",
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Gagal memperbarui data pengaduan.");
      }

      if (!Array.isArray(data)) {
        throw new Error("Format data pengaduan tidak valid.");
      }

      const normalized: Complaint[] = data.map((item: Complaint) => ({
        ...item,
        createdAt: new Date(item.createdAt).toISOString(),
        updatedAt: new Date(item.updatedAt).toISOString(),
      }));

      setItems(normalized);
      router.refresh();
    } catch (err) {
      setListError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memperbarui data."
      );
    } finally {
      setRefreshing(false);
    }
  }

  async function saveChanges() {
    if (!selected) return;

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const result = await fetch("/api/pengaduan", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          complaintId: selected.id,
          status,
          technicianId,
          response,
        }),
      });

      const data = await result.json();

      if (!result.ok) {
        throw new Error(data.message || "Gagal menyimpan perubahan.");
      }

      if (data.data) {
        const updated: Complaint = {
          ...data.data,
          createdAt: new Date(data.data.createdAt).toISOString(),
          updatedAt: new Date(data.data.updatedAt).toISOString(),
        };

        setItems((current) =>
          current.map((item) => (item.id === updated.id ? updated : item))
        );
        setSelected(updated);
      }

      setMessage("Perubahan pengaduan berhasil disimpan.");

      router.refresh();

      setTimeout(() => {
        setSelected(null);
      }, 800);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Daftar Pengaduan Masuk</h2>
            <p className="admin-panel__sub">
              Menampilkan {filteredItems.length} dari {items.length} pengaduan
              tercatat di database.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refreshComplaints()}
            disabled={refreshing}
            aria-busy={refreshing}
            className="admin-btn admin-btn--secondary"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
              aria-hidden="true"
            />
            {refreshing ? "Memperbarui..." : "Perbarui"}
          </button>
        </div>

        <div className="admin-toolbar">
          <div className="admin-search-box">
            <Search size={16} aria-hidden="true" />
            <label htmlFor="admin-complaint-search" className="admin-visually-hidden">
              Cari pengaduan berdasarkan kode, judul, lokasi, pelapor, atau teknisi
            </label>
            <input
              id="admin-complaint-search"
              type="search"
              className="admin-input"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Cari kode, judul, kategori, lokasi, pelapor..."
            />
          </div>

          <label htmlFor="admin-complaint-status-filter" className="admin-visually-hidden">
            Filter berdasarkan status
          </label>
          <select
            id="admin-complaint-status-filter"
            className="admin-select admin-select--auto"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="SEMUA">Semua Status</option>
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <label htmlFor="admin-complaint-priority-filter" className="admin-visually-hidden">
            Filter berdasarkan prioritas
          </label>
          <select
            id="admin-complaint-priority-filter"
            className="admin-select admin-select--auto"
            value={priorityFilter}
            onChange={(event) => {
              setPriorityFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="SEMUA">Semua Prioritas</option>
            {priorityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {hasActiveFilter ? (
            <button
              type="button"
              onClick={resetFilters}
              className="admin-btn admin-btn--secondary"
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset
            </button>
          ) : null}
        </div>

        {listError ? (
          <p className="admin-alert admin-alert--error mb-4" role="alert">
            {listError}
          </p>
        ) : null}

        <div
          className="admin-table-scroll"
          role="region"
          aria-label="Tabel daftar pengaduan masuk"
          tabIndex={0}
        >
          <table className="admin-data-table" style={{ minWidth: "900px" }}>
            <thead>
              <tr>
                <th scope="col">Kode</th>
                <th scope="col">Pengaduan</th>
                <th scope="col">Lokasi</th>
                <th scope="col">Prioritas</th>
                <th scope="col">Pelapor</th>
                <th scope="col">Teknisi</th>
                <th scope="col">Tanggal</th>
                <th scope="col">Status</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {paginatedItems.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="admin-code">
                      {item.id.slice(-8).toUpperCase()}
                    </span>
                  </td>

                  <td>
                    <div className="admin-table-title">{item.title}</div>
                    <div className="admin-table-sub">
                      {item.category || "Tanpa kategori"}
                    </div>
                  </td>

                  <td>{item.location}</td>

                  <td>
                    <span className={priorityBadgeClass(item.priority)}>
                      {item.priority}
                    </span>
                  </td>

                  <td>
                    <div>{item.reporter.name}</div>
                    <div className="admin-table-sub">{item.reporter.email}</div>
                  </td>

                  <td>
                    {item.technician?.name || (
                      <span style={{ color: "var(--admin-muted)" }}>
                        Belum ditugaskan
                      </span>
                    )}
                  </td>

                  <td style={{ whiteSpace: "nowrap" }}>
                    {new Intl.DateTimeFormat("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    }).format(new Date(item.createdAt))}
                  </td>

                  <td>
                    <span className={statusBadgeClass(item.status)}>
                      {statusLabel(item.status)}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      onClick={() => openDetail(item)}
                      className="admin-btn admin-btn--navy admin-btn--sm"
                    >
                      <Eye size={14} aria-hidden="true" />
                      Detail
                    </button>
                  </td>
                </tr>
              ))}

              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <div className="admin-empty-state">
                      <ClipboardList
                        size={28}
                        style={{ margin: "0 auto", color: "var(--admin-muted)" }}
                        aria-hidden="true"
                      />
                      <strong>
                        {items.length === 0
                          ? "Belum ada pengaduan masuk"
                          : "Tidak ada pengaduan yang sesuai filter"}
                      </strong>
                      <p>
                        {items.length === 0
                          ? "Pengaduan yang dikirim oleh pengguna akan ditampilkan di sini."
                          : "Ubah kata kunci pencarian atau reset filter untuk melihat pengaduan lainnya."}
                      </p>
                      {hasActiveFilter ? (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="admin-btn admin-btn--secondary admin-btn--sm mt-3"
                        >
                          Hapus pencarian dan filter
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="admin-pagination">
          <PaginationControls
            currentPage={currentPage}
            totalItems={filteredItems.length}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="pengaduan"
            variant="admin"
          />
        </div>
      </section>

      <dialog
        ref={detailDialogRef}
        aria-labelledby="admin-complaint-detail-title"
        className="admin-dialog"
        onCancel={(event) => {
          event.preventDefault();
          setSelected(null);
        }}
        onClose={() => setSelected(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setSelected(null);
        }}
      >
        {selected ? (
          <div className="admin-dialog__card admin-dialog__card--lg">
            <div className="admin-dialog__header">
              <div>
                <p className="admin-eyebrow">
                  Kode {selected.id.slice(-8).toUpperCase()}
                </p>
                <h2 id="admin-complaint-detail-title">Detail Pengaduan</h2>
                <p>{selected.title}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                className="admin-icon-btn"
                aria-label="Tutup detail"
                ref={closeDetailRef}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="admin-dialog__body">
              <div className="flex flex-wrap items-center gap-2">
                <span className={statusBadgeClass(selected.status)}>
                  Status: {statusLabel(selected.status)}
                </span>
                <span className={priorityBadgeClass(selected.priority)}>
                  Prioritas: {selected.priority}
                </span>
              </div>

              <div className="admin-detail-grid">
                <div className="admin-detail-cell">
                  <span className="admin-detail-cell__label">Judul Pengaduan</span>
                  <span className="admin-detail-cell__value">
                    {selected.title}
                  </span>
                </div>

                <div className="admin-detail-cell">
                  <span className="admin-detail-cell__label">Kategori</span>
                  <span className="admin-detail-cell__value">
                    {selected.category || "-"}
                  </span>
                </div>

                <div className="admin-detail-cell">
                  <span className="admin-detail-cell__label">Lokasi</span>
                  <span className="admin-detail-cell__value">
                    {selected.location}
                  </span>
                </div>

                <div className="admin-detail-cell">
                  <span className="admin-detail-cell__label">Pelapor</span>
                  <span className="admin-detail-cell__value">
                    {selected.reporter.name} ({selected.reporter.email})
                  </span>
                </div>
              </div>

              <div>
                <p className="admin-detail-cell__label mb-1.5">
                  Deskripsi Kerusakan
                </p>
                <div className="admin-surface-note">{selected.description}</div>
              </div>

              <div>
                <p className="admin-detail-cell__label mb-2">
                  Dokumentasi Sebelum dan Sesudah Perbaikan
                </p>
                <BeforeAfterComparison
                  complaintTitle={selected.title}
                  beforeMedia={resolveBeforeMediaFallback(selected)}
                  afterMedia={selected.afterMedia ?? []}
                  complaintCreatedAt={selected.createdAt}
                  reporterName={selected.reporter.name}
                  reporterRole={selected.reporter.role ?? null}
                  technicianName={selected.technician?.name ?? null}
                />
              </div>

              <div className="admin-panel" style={{ background: "var(--admin-surface-subtle)" }}>
                <div className="flex items-center gap-2 mb-3">
                  <Wrench size={16} color="var(--admin-blue)" aria-hidden="true" />
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: "var(--admin-navy)" }}>
                    Laporan Hasil Pekerjaan Teknisi
                  </h3>
                </div>

                <div className="grid gap-3">
                  <div className="admin-detail-grid">
                    <div className="admin-detail-cell" style={{ background: "var(--admin-surface)" }}>
                      <span className="admin-detail-cell__label">
                        Teknisi yang Ditugaskan
                      </span>
                      <span className="admin-detail-cell__value">
                        {selected.technician?.name || "Belum ada teknisi"}
                      </span>
                    </div>

                    <div className="admin-detail-cell" style={{ background: "var(--admin-surface)" }}>
                      <span className="admin-detail-cell__label">
                        Terakhir Diperbarui
                      </span>
                      <span className="admin-detail-cell__value inline-flex items-center gap-1.5">
                        <Clock size={13} aria-hidden="true" />
                        {new Date(selected.updatedAt).toLocaleString("id-ID", {
                          dateStyle: "long",
                          timeStyle: "short",
                        })}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="admin-detail-cell__label mb-1.5 inline-flex items-center gap-1.5">
                      <FileText size={13} aria-hidden="true" />
                      Hasil Pemeriksaan dan Perbaikan
                    </p>
                    <div
                      className="admin-surface-note"
                      style={{ background: "var(--admin-surface)" }}
                    >
                      {selected.technicianReport ||
                        "Teknisi belum mengirimkan laporan hasil pekerjaan."}
                    </div>
                  </div>
                </div>
              </div>

              <div
                style={{
                  borderTop: "1px solid var(--admin-border)",
                  paddingTop: "16px",
                }}
              >
                <h3
                  style={{
                    margin: "0 0 12px",
                    fontSize: "15px",
                    fontWeight: 700,
                    color: "var(--admin-navy)",
                  }}
                >
                  Tindakan Administrator
                </h3>

                <div className="grid gap-4">
                  <div className="admin-detail-grid">
                    <div className="admin-field">
                      <label htmlFor="admin-complaint-status">
                        Ubah Status Pengaduan
                      </label>
                      <select
                        id="admin-complaint-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="admin-select"
                      >
                        {statusOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="admin-field">
                      <label htmlFor="admin-complaint-technician">
                        Tugaskan Teknisi
                      </label>
                      <select
                        id="admin-complaint-technician"
                        value={technicianId}
                        onChange={(e) => setTechnicianId(e.target.value)}
                        className="admin-select"
                      >
                        <option value="">Belum ditugaskan</option>
                        {technicians.map((technician) => (
                          <option key={technician.id} value={technician.id}>
                            {technician.name} ({technician.email})
                          </option>
                        ))}
                      </select>
                      {technicians.length === 0 ? (
                        <p className="admin-field__hint" style={{ color: "#8f5c10" }}>
                          Belum ada akun dengan role TEKNISI. Tambahkan akun
                          teknisi melalui Data Pengguna.
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="admin-field">
                    <label htmlFor="admin-complaint-response">
                      Tanggapan Administrator
                    </label>
                    <textarea
                      id="admin-complaint-response"
                      value={response}
                      onChange={(e) => setResponse(e.target.value)}
                      rows={4}
                      placeholder="Tuliskan hasil pemeriksaan atau tindakan perbaikan..."
                      className="admin-textarea"
                    />
                  </div>
                </div>
              </div>

              {message ? (
                <p className="admin-alert admin-alert--success" role="status" aria-live="polite">
                  {message}
                </p>
              ) : null}

              {error ? (
                <p className="admin-alert admin-alert--error" role="alert">
                  {error}
                </p>
              ) : null}
            </div>

            <div className="admin-dialog__footer">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="admin-btn admin-btn--secondary"
              >
                Tutup
              </button>

              <button
                type="button"
                onClick={saveChanges}
                disabled={loading}
                aria-busy={loading}
                className="admin-btn admin-btn--primary"
              >
                <Save size={15} aria-hidden="true" />
                {loading ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
