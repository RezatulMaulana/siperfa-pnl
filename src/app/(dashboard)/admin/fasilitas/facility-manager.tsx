"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import PaginationControls from "@/components/pagination-controls";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Filter,
  Layers,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  User,
  Wrench,
  X,
} from "lucide-react";

type Facility = {
  id: string;
  name: string;
  category: string;
  location: string;
  condition: string;
  description: string | null;
  createdAt: string;
  _count: {
    complaints: number;
  };
};

type ComplaintDetail = {
  id: string;
  title: string;
  category: string | null;
  description: string;
  location: string;
  priority: string;
  status: string;
  response: string | null;
  technicianReport: string | null;
  createdAt: string;
  updatedAt: string;
  reporter: {
    name: string;
    email: string;
  };
  technician: {
    name: string;
    email: string;
  } | null;
};

type FacilityDetail = Facility & {
  complaints: ComplaintDetail[];
};

type Props = {
  initialFacilities: Facility[];
};

const categoryOptions = [
  { value: "ELEKTRONIK", label: "Elektronik" },
  { value: "PERABOT", label: "Perabot" },
  { value: "INSTALASI_LISTRIK", label: "Instalasi Listrik" },
  { value: "INFRASTRUKTUR", label: "Infrastruktur" },
  { value: "SANITASI", label: "Sanitasi" },
  { value: "PENDINGIN_RUANGAN", label: "Pendingin Ruangan" },
  { value: "LAINNYA", label: "Lainnya" },
];

const conditionOptions = [
  { value: "BAIK", label: "Baik" },
  { value: "RUSAK_RINGAN", label: "Rusak Ringan" },
  { value: "RUSAK_BERAT", label: "Rusak Berat" },
];

const categoryLabel = (value?: string | null) =>
  categoryOptions.find((item) => item.value === (value || "LAINNYA"))
    ?.label ??
  value ??
  "Lainnya";

const conditionLabel = (value: string) =>
  conditionOptions.find((item) => item.value === value)?.label ?? value;

function formatDate(value: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusBadgeClass(status: string) {
  return `admin-badge admin-badge--${status.toLowerCase()}`;
}

function conditionBadgeClass(condition: string) {
  return `admin-badge admin-badge--${condition.toLowerCase()}`;
}

const emptyForm = {
  name: "",
  category: "LAINNYA",
  location: "",
  condition: "BAIK",
  description: "",
};

export default function FacilityManager({ initialFacilities }: Props) {
  const [facilities, setFacilities] = useState<Facility[]>(initialFacilities);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("SEMUA");
  const [categoryFilter, setCategoryFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [modalOpen, setModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Facility | null>(null);

  const [detail, setDetail] = useState<FacilityDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [editing, setEditing] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState(emptyForm);
  const formDialogRef = useRef<HTMLDialogElement>(null);
  const formCloseRef = useRef<HTMLButtonElement>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const detailCloseRef = useRef<HTMLButtonElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const cancelDeleteRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = formDialogRef.current;
    if (!dialog) return;

    if (modalOpen && !dialog.open) {
      dialog.showModal();
      formCloseRef.current?.focus();
    } else if (!modalOpen && dialog.open) {
      dialog.close();
    }
  }, [modalOpen]);

  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (!dialog) return;

    if (detailOpen && !dialog.open) {
      dialog.showModal();
      detailCloseRef.current?.focus();
    } else if (!detailOpen && dialog.open) {
      dialog.close();
    }
  }, [detailOpen]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;

    if (deleteTarget && !dialog.open) {
      dialog.showModal();
      cancelDeleteRef.current?.focus();
    } else if (!deleteTarget && dialog.open) {
      dialog.close();
    }
  }, [deleteTarget]);

  const stats = useMemo(
    () => ({
      total: facilities.length,
      baik: facilities.filter((f) => f.condition === "BAIK").length,
      ringan: facilities.filter((f) => f.condition === "RUSAK_RINGAN").length,
      berat: facilities.filter((f) => f.condition === "RUSAK_BERAT").length,
    }),
    [facilities]
  );

  const categoryStats = useMemo(
    () =>
      categoryOptions.map((category) => ({
        ...category,
        total: facilities.filter(
          (facility) => (facility.category || "LAINNYA") === category.value
        ).length,
      })),
    [facilities]
  );

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return facilities.filter((facility) => {
      const matchSearch =
        facility.name.toLowerCase().includes(keyword) ||
        facility.location.toLowerCase().includes(keyword) ||
        categoryLabel(facility.category).toLowerCase().includes(keyword) ||
        (facility.description ?? "").toLowerCase().includes(keyword);

      const matchCondition =
        filter === "SEMUA" || facility.condition === filter;

      const matchCategory =
        categoryFilter === "SEMUA" ||
        (facility.category || "LAINNYA") === categoryFilter;

      return matchSearch && matchCondition && matchCategory;
    });
  }, [facilities, search, filter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedFacilities = useMemo(
    () =>
      filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filtered, currentPage, pageSize]
  );

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm });
    setError("");
    setMessage("");
    setModalOpen(true);
  }

  function openEdit(facility: Facility) {
    setEditing(facility);

    setForm({
      name: facility.name,
      category: facility.category || "LAINNYA",
      location: facility.location,
      condition: facility.condition,
      description: facility.description ?? "",
    });

    setError("");
    setMessage("");
    setModalOpen(true);
  }

  async function openDetail(facility: Facility) {
    setDetail(null);
    setDetailOpen(true);
    setDetailLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/fasilitas/${encodeURIComponent(facility.id)}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengambil detail fasilitas."
        );
      }

      setDetail(result.facility);
    } catch (err) {
      setDetailOpen(false);
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function saveFacility(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/fasilitas", {
        method: editing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(editing ? { id: editing.id } : {}),
          name: form.name.trim(),
          category: form.category,
          location: form.location.trim(),
          condition: form.condition,
          description: form.description.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan fasilitas.");
      }

      const savedFacility = result.facility as Facility;

      if (editing) {
        setFacilities((current) =>
          current.map((item) =>
            item.id === editing.id
              ? {
                  ...item,
                  ...savedFacility,
                  category: savedFacility.category || "LAINNYA",
                }
              : item
          )
        );
      } else {
        setFacilities((current) => [
          {
            ...savedFacility,
            category: savedFacility.category || "LAINNYA",
          },
          ...current,
        ]);
      }

      setModalOpen(false);
      setEditing(null);
      setForm({ ...emptyForm });
      setMessage(result.message || "Fasilitas berhasil disimpan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  function requestDeleteFacility(facility: Facility) {
    setError("");
    setMessage("");
    setDeleteTarget(facility);
  }

  async function confirmDeleteFacility() {
    const facility = deleteTarget;
    if (!facility || deleting) return;

    setDeleting(true);
    try {
      const response = await fetch("/api/fasilitas", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: facility.id,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus fasilitas.");
      }

      setFacilities((current) =>
        current.filter((item) => item.id !== facility.id)
      );

      setMessage(result.message || "Fasilitas berhasil dihapus.");
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  function resetFilters() {
    setSearch("");
    setFilter("SEMUA");
    setCategoryFilter("SEMUA");
    setPage(1);
  }

  const statItems = [
    {
      title: "Total fasilitas",
      value: stats.total,
      icon: Building2,
      iconClass: "admin-kpi-card__icon--blue",
    },
    {
      title: "Kondisi baik",
      value: stats.baik,
      icon: CheckCircle2,
      iconClass: "admin-kpi-card__icon--teal",
    },
    {
      title: "Rusak ringan",
      value: stats.ringan,
      icon: Wrench,
      iconClass: "admin-kpi-card__icon--amber",
    },
    {
      title: "Rusak berat",
      value: stats.berat,
      icon: AlertTriangle,
      iconClass: "admin-kpi-card__icon--maroon",
    },
  ];

  const hasActiveFilter =
    Boolean(search.trim()) ||
    filter !== "SEMUA" ||
    categoryFilter !== "SEMUA";

  return (
    <>
      {message ? (
        <div
          className="admin-alert admin-alert--success"
          role="status"
          aria-live="polite"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{message}</span>
          </span>
          <button
            type="button"
            className="admin-icon-btn"
            style={{ width: "28px", height: "28px" }}
            onClick={() => setMessage("")}
            aria-label="Tutup notifikasi"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="admin-alert admin-alert--error" role="alert">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            className="admin-icon-btn"
            style={{ width: "28px", height: "28px" }}
            onClick={() => setError("")}
            aria-label="Tutup pesan kesalahan"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <section
        className="admin-kpi-grid admin-kpi-grid--4"
        aria-label="Statistik kondisi fasilitas"
      >
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <div className="admin-kpi-card" key={item.title}>
              <div className="admin-kpi-card__top">
                <span className="admin-kpi-card__label">{item.title}</span>
                <span
                  className={`admin-kpi-card__icon ${item.iconClass}`}
                  aria-hidden="true"
                >
                  <Icon size={16} />
                </span>
              </div>
              <p className="admin-kpi-card__value">{item.value}</p>
            </div>
          );
        })}
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2 className="inline-flex items-center gap-2">
              <Layers size={16} color="var(--admin-blue)" aria-hidden="true" />
              Rekap Kategori Fasilitas
            </h2>
            <p className="admin-panel__sub">
              Pilih kategori untuk menampilkan fasilitas sesuai kelompoknya.
            </p>
          </div>
        </div>

        <div className="admin-chip-grid">
          {categoryStats.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={categoryFilter === item.value}
              onClick={() => {
                setCategoryFilter(
                  categoryFilter === item.value ? "SEMUA" : item.value
                );
                setPage(1);
              }}
              className="admin-chip-tile"
            >
              <span className="admin-chip-tile__label">{item.label}</span>
              <span className="admin-chip-tile__value">{item.total}</span>
              <span className="admin-table-sub">Fasilitas</span>
            </button>
          ))}
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Inventaris Fasilitas</h2>
            <p className="admin-panel__sub">
              Kelola nama, kategori, lokasi, kondisi, dan riwayat fasilitas
              kampus.
            </p>
          </div>

          <button
            type="button"
            onClick={openAdd}
            className="admin-btn admin-btn--primary"
          >
            <Plus size={15} aria-hidden="true" />
            Tambah Fasilitas
          </button>
        </div>

        <div className="admin-toolbar">
          <div className="admin-search-box">
            <Search size={16} aria-hidden="true" />
            <label htmlFor="admin-facility-search" className="admin-visually-hidden">
              Cari nama, lokasi, atau kategori fasilitas
            </label>
            <input
              id="admin-facility-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama, lokasi, kategori..."
              className="admin-input"
            />
          </div>

          <label
            htmlFor="admin-facility-category-filter"
            className="admin-visually-hidden"
          >
            Filter fasilitas berdasarkan kategori
          </label>
          <select
            id="admin-facility-category-filter"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="admin-select admin-select--auto"
          >
            <option value="SEMUA">Semua Kategori</option>
            {categoryOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <label
            htmlFor="admin-facility-condition-filter"
            className="admin-visually-hidden"
          >
            Filter fasilitas berdasarkan kondisi
          </label>
          <select
            id="admin-facility-condition-filter"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
            className="admin-select admin-select--auto"
          >
            <option value="SEMUA">Semua Kondisi</option>
            {conditionOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="admin-filter-bar">
          <div className="inline-flex flex-wrap items-center gap-2">
            <Filter size={13} aria-hidden="true" />
            <span>Filter aktif:</span>
            <strong style={{ color: "var(--admin-navy)" }}>
              {categoryFilter === "SEMUA"
                ? "Semua Kategori"
                : categoryLabel(categoryFilter)}
            </strong>
            <span aria-hidden="true">·</span>
            <strong style={{ color: "var(--admin-navy)" }}>
              {filter === "SEMUA" ? "Semua Kondisi" : conditionLabel(filter)}
            </strong>
          </div>

          {hasActiveFilter ? (
            <button
              type="button"
              onClick={resetFilters}
              className="admin-text-link"
              style={{ border: 0, background: "transparent", cursor: "pointer" }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              Reset Filter
            </button>
          ) : null}
        </div>

        <div
          className="admin-table-scroll"
          role="region"
          aria-label="Tabel inventaris fasilitas"
          tabIndex={0}
        >
          <table className="admin-data-table" style={{ minWidth: "960px" }}>
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Nama Fasilitas</th>
                <th scope="col">Kategori</th>
                <th scope="col">Lokasi</th>
                <th scope="col">Kondisi</th>
                <th scope="col">Pengaduan</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {paginatedFacilities.map((facility, index) => (
                <tr key={facility.id}>
                  <td style={{ color: "var(--admin-muted)" }}>
                    {(currentPage - 1) * pageSize + index + 1}
                  </td>

                  <td>
                    <div className="admin-table-title">{facility.name}</div>
                    <div className="admin-table-sub max-w-xs truncate">
                      {facility.description || "Tidak ada deskripsi"}
                    </div>
                  </td>

                  <td>
                    <span className="admin-badge admin-badge--info">
                      {categoryLabel(facility.category)}
                    </span>
                  </td>

                  <td>{facility.location}</td>

                  <td>
                    <span className={conditionBadgeClass(facility.condition)}>
                      {conditionLabel(facility.condition)}
                    </span>
                  </td>

                  <td className="tabular-nums">
                    {facility._count?.complaints ?? 0}
                  </td>

                  <td>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openDetail(facility)}
                        aria-label={`Lihat detail fasilitas ${facility.name}`}
                        className="admin-icon-btn"
                        title="Detail fasilitas"
                      >
                        <Eye size={15} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => openEdit(facility)}
                        aria-label={`Edit fasilitas ${facility.name}`}
                        className="admin-icon-btn"
                        title="Edit fasilitas"
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => requestDeleteFacility(facility)}
                        aria-label={`Hapus fasilitas ${facility.name}`}
                        className="admin-icon-btn admin-icon-btn--danger"
                        title="Hapus fasilitas"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="admin-empty-state">
                      <Building2
                        size={28}
                        style={{ margin: "0 auto", color: "var(--admin-muted)" }}
                        aria-hidden="true"
                      />
                      <strong>
                        {facilities.length === 0
                          ? "Belum ada fasilitas terdaftar"
                          : "Tidak ada fasilitas yang cocok dengan filter"}
                      </strong>
                      <p>
                        {facilities.length === 0
                          ? "Tambahkan fasilitas baru untuk mulai mencatat inventaris."
                          : "Ubah kata kunci pencarian atau reset filter untuk melihat fasilitas lain."}
                      </p>
                      {facilities.length > 0 && hasActiveFilter ? (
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

        <p className="mt-3 text-xs text-[#737373]">
          Menampilkan {filtered.length} dari {facilities.length} fasilitas.
        </p>
        <div className="admin-pagination">
          <PaginationControls
            currentPage={currentPage}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="fasilitas"
            variant="admin"
          />
        </div>
      </section>

      {/* MODAL TAMBAH DAN EDIT */}
      <dialog
        ref={formDialogRef}
        aria-labelledby="admin-facility-form-title"
        className="admin-dialog"
        onCancel={(event) => {
          event.preventDefault();
          setModalOpen(false);
        }}
        onClose={() => setModalOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setModalOpen(false);
        }}
      >
        {modalOpen ? (
          <div className="admin-dialog__card admin-dialog__card--md">
            <div className="admin-dialog__header">
              <div>
                <h2 id="admin-facility-form-title">
                  {editing ? "Edit Fasilitas" : "Tambah Fasilitas"}
                </h2>
                <p>Lengkapi informasi fasilitas kampus.</p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup formulir fasilitas"
                ref={formCloseRef}
                className="admin-icon-btn"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={saveFacility} style={{ display: "contents" }}>
              <div className="admin-dialog__body">
                <div className="admin-field">
                  <label htmlFor="admin-facility-name">Nama Fasilitas *</label>
                  <input
                    id="admin-facility-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Proyektor Epson"
                    className="admin-input"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="admin-facility-category">
                    Kategori Fasilitas *
                  </label>
                  <select
                    id="admin-facility-category"
                    required
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="admin-select"
                  >
                    {categoryOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field">
                  <label htmlFor="admin-facility-location">Lokasi *</label>
                  <input
                    id="admin-facility-location"
                    required
                    value={form.location}
                    onChange={(e) =>
                      setForm({ ...form, location: e.target.value })
                    }
                    placeholder="Contoh: Gedung TIK, Ruang 101"
                    className="admin-input"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="admin-facility-condition">Kondisi *</label>
                  <select
                    id="admin-facility-condition"
                    required
                    value={form.condition}
                    onChange={(e) =>
                      setForm({ ...form, condition: e.target.value })
                    }
                    className="admin-select"
                  >
                    {conditionOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-field">
                  <label htmlFor="admin-facility-description">Deskripsi</label>
                  <textarea
                    id="admin-facility-description"
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    placeholder="Keterangan tambahan fasilitas..."
                    className="admin-textarea"
                  />
                </div>

                {error ? (
                  <div className="admin-alert admin-alert--error" role="alert">
                    {error}
                  </div>
                ) : null}
              </div>

              <div className="admin-dialog__footer">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="admin-btn admin-btn--secondary"
                >
                  Batal
                </button>

                <button
                  disabled={loading}
                  type="submit"
                  className="admin-btn admin-btn--primary"
                >
                  {loading ? (
                    <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                  ) : null}
                  {loading ? "Menyimpan..." : "Simpan Fasilitas"}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </dialog>

      {/* MODAL DETAIL */}
      <dialog
        ref={detailDialogRef}
        aria-labelledby="admin-facility-detail-title"
        className="admin-dialog"
        onCancel={(event) => {
          event.preventDefault();
          setDetailOpen(false);
          setDetail(null);
        }}
        onClose={() => {
          setDetailOpen(false);
          setDetail(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setDetailOpen(false);
            setDetail(null);
          }
        }}
      >
        {detailOpen ? (
          <div className="admin-dialog__card admin-dialog__card--lg">
            <div className="admin-dialog__header">
              <div>
                <p className="admin-eyebrow">Inventaris Kampus</p>
                <h2 id="admin-facility-detail-title">Detail Fasilitas</h2>
                <p>Informasi dan riwayat pengaduan fasilitas.</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDetailOpen(false);
                  setDetail(null);
                }}
                aria-label="Tutup detail fasilitas"
                ref={detailCloseRef}
                className="admin-icon-btn"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="admin-dialog__body">
              {detailLoading ? (
                <div className="admin-empty-state">
                  <RefreshCw
                    size={26}
                    className="animate-spin mx-auto mb-2"
                    style={{ color: "var(--admin-blue)" }}
                    aria-hidden="true"
                  />
                  <p>Memuat detail fasilitas...</p>
                </div>
              ) : detail ? (
                <>
                  <div className="admin-detail-grid">
                    <DetailInfo
                      icon={<Building2 size={15} aria-hidden="true" />}
                      label="Nama Fasilitas"
                      value={detail.name}
                    />

                    <DetailInfo
                      icon={<MapPin size={15} aria-hidden="true" />}
                      label="Lokasi"
                      value={detail.location}
                    />

                    <div className="admin-detail-cell">
                      <span className="admin-detail-cell__label">
                        Kategori Fasilitas
                      </span>
                      <div className="mt-1.5">
                        <span className="admin-badge admin-badge--info">
                          {categoryLabel(detail.category)}
                        </span>
                      </div>
                    </div>

                    <div className="admin-detail-cell">
                      <span className="admin-detail-cell__label">
                        Kondisi Fasilitas
                      </span>
                      <div className="mt-1.5">
                        <span className={conditionBadgeClass(detail.condition)}>
                          {conditionLabel(detail.condition)}
                        </span>
                      </div>
                    </div>

                    <DetailInfo
                      icon={<CalendarDays size={15} aria-hidden="true" />}
                      label="Tanggal Ditambahkan"
                      value={formatDate(detail.createdAt)}
                    />

                    <DetailInfo
                      icon={<ClipboardList size={15} aria-hidden="true" />}
                      label="Total Pengaduan"
                      value={`${detail._count?.complaints ?? detail.complaints.length} pengaduan`}
                    />
                  </div>

                  <div>
                    <p className="admin-detail-cell__label mb-1.5">
                      Deskripsi Fasilitas
                    </p>
                    <div className="admin-surface-note">
                      {detail.description || "Belum ada deskripsi fasilitas."}
                    </div>
                  </div>

                  <section>
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div>
                        <h3
                          style={{
                            margin: 0,
                            fontSize: "14px",
                            fontWeight: 700,
                            color: "var(--admin-navy)",
                          }}
                        >
                          Riwayat Pengaduan
                        </h3>
                        <p className="admin-table-sub">
                          Daftar pengaduan yang terhubung dengan fasilitas ini.
                        </p>
                      </div>

                      <span className="admin-badge admin-badge--info">
                        {detail.complaints.length} Data
                      </span>
                    </div>

                    {detail.complaints.length === 0 ? (
                      <div
                        className="admin-empty-state"
                        style={{
                          border: "1px dashed var(--admin-border-strong)",
                          borderRadius: "var(--admin-radius-sm)",
                        }}
                      >
                        <ClipboardList
                          size={26}
                          style={{ margin: "0 auto", color: "var(--admin-muted)" }}
                          aria-hidden="true"
                        />
                        <strong>Belum ada pengaduan untuk fasilitas ini</strong>
                        <p>
                          Pengaduan akan tampil jika terhubung dengan fasilitas
                          ini.
                        </p>
                      </div>
                    ) : (
                      <div className="grid gap-3">
                        {detail.complaints.map((complaint) => (
                          <div
                            key={complaint.id}
                            className="admin-panel"
                            style={{ padding: "14px 16px" }}
                          >
                            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                              <div className="min-w-0">
                                <h4
                                  style={{
                                    margin: 0,
                                    fontSize: "14px",
                                    fontWeight: 600,
                                    color: "var(--admin-navy)",
                                  }}
                                >
                                  {complaint.title}
                                </h4>
                                <p className="admin-table-sub">
                                  {complaint.category ||
                                    "Kategori tidak tersedia"}{" "}
                                  · {complaint.location}
                                </p>
                              </div>

                              <div className="flex flex-wrap gap-1.5">
                                <span
                                  className={statusBadgeClass(complaint.status)}
                                >
                                  {complaint.status}
                                </span>
                                <span className="admin-badge">
                                  {complaint.priority}
                                </span>
                              </div>
                            </div>

                            <p
                              className="mt-2.5 text-sm leading-6 text-[#263238] whitespace-pre-wrap"
                            >
                              {complaint.description}
                            </p>

                            <div className="admin-detail-grid mt-3">
                              <div className="admin-detail-cell">
                                <span className="admin-detail-cell__label inline-flex items-center gap-1">
                                  <User size={12} aria-hidden="true" /> Pelapor
                                </span>
                                <span className="admin-detail-cell__value">
                                  {complaint.reporter.name}
                                </span>
                                <span className="admin-table-sub">
                                  {complaint.reporter.email}
                                </span>
                              </div>

                              <div className="admin-detail-cell">
                                <span className="admin-detail-cell__label inline-flex items-center gap-1">
                                  <Wrench size={12} aria-hidden="true" /> Teknisi
                                </span>
                                {complaint.technician ? (
                                  <>
                                    <span className="admin-detail-cell__value">
                                      {complaint.technician.name}
                                    </span>
                                    <span className="admin-table-sub">
                                      {complaint.technician.email}
                                    </span>
                                  </>
                                ) : (
                                  <span className="admin-table-sub">
                                    Belum ditugaskan
                                  </span>
                                )}
                              </div>
                            </div>

                            {complaint.response ? (
                              <div className="admin-alert admin-alert--info mt-3">
                                <div>
                                  <strong>Tanggapan Admin</strong>
                                  <p className="mt-1 whitespace-pre-wrap">
                                    {complaint.response}
                                  </p>
                                </div>
                              </div>
                            ) : null}

                            {complaint.technicianReport ? (
                              <div className="admin-alert admin-alert--success mt-2">
                                <div>
                                  <strong>Laporan Teknisi</strong>
                                  <p className="mt-1 whitespace-pre-wrap">
                                    {complaint.technicianReport}
                                  </p>
                                </div>
                              </div>
                            ) : null}

                            <div
                              className="mt-3 pt-2.5 flex items-center gap-1.5 text-xs text-[#737373]"
                              style={{ borderTop: "1px solid var(--admin-border)" }}
                            >
                              <Clock size={13} aria-hidden="true" />
                              Dibuat: {formatDate(complaint.createdAt)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              ) : (
                <div className="admin-empty-state">
                  Data detail fasilitas tidak tersedia.
                </div>
              )}
            </div>

            <div className="admin-dialog__footer">
              <button
                type="button"
                onClick={() => {
                  setDetailOpen(false);
                  setDetail(null);
                }}
                className="admin-btn admin-btn--secondary"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : null}
      </dialog>

      {/* MODAL KONFIRMASI HAPUS */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="admin-facility-delete-title"
        aria-describedby="admin-facility-delete-description"
        className="admin-dialog"
        onCancel={(event) => {
          event.preventDefault();
          setDeleteTarget(null);
        }}
        onClose={() => setDeleteTarget(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setDeleteTarget(null);
        }}
      >
        {deleteTarget ? (
          <div className="admin-dialog__card admin-dialog__card--sm">
            <div className="admin-dialog__header">
              <div>
                <h2 id="admin-facility-delete-title">
                  Hapus fasilitas {deleteTarget.name}?
                </h2>
              </div>
            </div>
            <div className="admin-dialog__body">
              <p
                id="admin-facility-delete-description"
                className="text-sm leading-6 text-[#263238]"
              >
                Penghapusan fasilitas yang masih terhubung dengan pengaduan dapat
                ditolak oleh sistem. Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="admin-dialog__footer">
              <button
                ref={cancelDeleteRef}
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="admin-btn admin-btn--secondary"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void confirmDeleteFacility()}
                disabled={deleting}
                className="admin-btn admin-btn--danger"
              >
                {deleting ? "Menghapus fasilitas..." : "Hapus fasilitas"}
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}

function DetailInfo({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="admin-detail-cell">
      <span className="admin-detail-cell__label inline-flex items-center gap-1.5">
        {icon}
        {label}
      </span>
      <span className="admin-detail-cell__value">{value}</span>
    </div>
  );
}
