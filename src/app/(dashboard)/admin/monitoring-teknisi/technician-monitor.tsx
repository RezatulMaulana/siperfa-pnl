"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  FileText,
  Filter,
  Mail,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  User,
  Users,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import BeforeAfterComparison from "@/components/before-after-comparison";
import PaginationControls from "@/components/pagination-controls";
import type { ComplaintMediaItem } from "@/lib/complaint-media-types";

type Technician = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  total: number;
  menunggu: number;
  diproses: number;
  selesai: number;
  ditolak: number;
};

type Task = {
  id: string;
  title: string;
  category: string | null;
  description: string;
  location: string;
  priority: string;
  status: string;
  technicianReport: string | null;
  response: string | null;
  createdAt: string;
  updatedAt: string;
  reporterName: string;
  reporterEmail: string;
  technicianId: string;
  technicianName: string;
  technicianEmail: string;
  facilityName: string;
  facilityLocation: string;
  beforeMedia?: ComplaintMediaItem[];
  afterMedia?: ComplaintMediaItem[];
};

type Props = {
  initialTechnicians: Technician[];
  initialTasks: Task[];
};

const statusOptions = [
  { value: "MENUNGGU", label: "Menunggu" },
  { value: "DIPROSES", label: "Diproses" },
  { value: "SELESAI", label: "Selesai" },
  { value: "DITOLAK", label: "Ditolak" },
];

function statusLabel(status: string) {
  return statusOptions.find((item) => item.value === status)?.label || status;
}

function formatDate(date: string) {
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "-";

  return value.toLocaleString("id-ID", {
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

function priorityBadgeClass(priority: string) {
  const value = priority.toUpperCase();
  if (value === "DARURAT" || value === "TINGGI" || value === "HIGH") {
    return "admin-badge admin-badge--tinggi";
  }
  if (value === "RENDAH" || value === "LOW") {
    return "admin-badge admin-badge--rendah";
  }
  return "admin-badge admin-badge--sedang";
}

export default function TechnicianMonitor({
  initialTechnicians,
  initialTasks,
}: Props) {
  const [technicians, setTechnicians] = useState(initialTechnicians);
  const [tasks, setTasks] = useState(initialTasks);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [technicianFilter, setTechnicianFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [selected, setSelected] = useState<Task | null>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const closeDetailRef = useRef<HTMLButtonElement>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const stats = useMemo(() => {
    let menunggu = 0;
    let diproses = 0;
    let selesai = 0;
    let ditolak = 0;

    for (const item of tasks) {
      if (item.status === "MENUNGGU") menunggu += 1;
      else if (item.status === "DIPROSES") diproses += 1;
      else if (item.status === "SELESAI") selesai += 1;
      else if (item.status === "DITOLAK") ditolak += 1;
    }

    return {
      technicians: technicians.length,
      total: tasks.length,
      menunggu,
      diproses,
      selesai,
      ditolak,
    };
  }, [technicians, tasks]);

  const filteredTasks = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return tasks.filter((item) => {
      const values = [
        item.title,
        item.category || "",
        item.location,
        item.reporterName,
        item.reporterEmail,
        item.technicianName,
        item.technicianEmail,
        item.facilityName,
      ];

      const matchesSearch =
        !keyword || values.some((value) => value.toLowerCase().includes(keyword));

      const matchesStatus =
        statusFilter === "SEMUA" || item.status === statusFilter;

      const matchesTechnician =
        technicianFilter === "SEMUA" ||
        item.technicianId === technicianFilter;

      return matchesSearch && matchesStatus && matchesTechnician;
    });
  }, [tasks, search, statusFilter, technicianFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedTasks = useMemo(
    () =>
      filteredTasks.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
      ),
    [filteredTasks, currentPage, pageSize]
  );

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

  async function refreshData() {
    setLoading(true);
    setMessage("");
    setErrorMessage("");

    try {
      const response = await fetch("/api/admin/monitoring-teknisi", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal memperbarui data.");
      }

      const updatedTechnicians = Array.isArray(result.technicians)
        ? result.technicians
        : [];

      const updatedTasks = Array.isArray(result.tasks) ? result.tasks : [];

      setTechnicians(updatedTechnicians);
      setTasks(updatedTasks);

      if (selected) {
        const updated = updatedTasks.find(
          (item: Task) => item.id === selected.id
        );
        setSelected(updated || null);
      }

      setMessage("Data monitoring berhasil diperbarui.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal memperbarui data."
      );
    } finally {
      setLoading(false);
    }
  }

  function resetFilters() {
    setSearch("");
    setTechnicianFilter("SEMUA");
    setStatusFilter("SEMUA");
    setPage(1);
  }

  const statItems = [
    {
      title: "Total teknisi",
      value: stats.technicians,
      description: "Teknisi terdaftar",
      icon: Users,
      iconClass: "admin-kpi-card__icon--blue",
    },
    {
      title: "Total penugasan",
      value: stats.total,
      description: "Seluruh tugas tercatat",
      icon: ClipboardList,
      iconClass: "",
    },
    {
      title: "Menunggu",
      value: stats.menunggu,
      description: "Belum dimulai",
      icon: Clock,
      iconClass: "admin-kpi-card__icon--amber",
    },
    {
      title: "Dalam proses",
      value: stats.diproses,
      description: "Sedang diperbaiki",
      icon: Activity,
      iconClass: "admin-kpi-card__icon--blue",
    },
    {
      title: "Selesai",
      value: stats.selesai,
      description: "Pekerjaan tuntas",
      icon: CheckCircle2,
      iconClass: "admin-kpi-card__icon--teal",
    },
    {
      title: "Ditolak",
      value: stats.ditolak,
      description: "Pekerjaan ditolak",
      icon: XCircle,
      iconClass: "admin-kpi-card__icon--maroon",
    },
  ];

  const hasActiveFilter =
    Boolean(search.trim()) ||
    technicianFilter !== "SEMUA" ||
    statusFilter !== "SEMUA";

  return (
    <>
      <section
        className="admin-kpi-grid admin-kpi-grid--3"
        aria-label="Statistik penugasan teknisi"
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
              <p className="admin-kpi-card__meta">{item.description}</p>
            </div>
          );
        })}
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Ringkasan Kinerja Teknisi</h2>
            <p className="admin-panel__sub">
              Rekapitulasi pembagian tugas dan progres pekerjaan setiap teknisi.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshData}
            disabled={loading}
            className="admin-btn admin-btn--secondary"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
              aria-hidden="true"
            />
            {loading ? "Memperbarui..." : "Perbarui Data"}
          </button>
        </div>

        {message ? (
          <p
            className="admin-alert admin-alert--success mb-4"
            role="status"
            aria-live="polite"
          >
            {message}
          </p>
        ) : null}

        {errorMessage ? (
          <p className="admin-alert admin-alert--error mb-4" role="alert">
            {errorMessage}
          </p>
        ) : null}

        {technicians.length === 0 ? (
          <div className="admin-empty-state">
            <Users
              size={28}
              style={{ margin: "0 auto", color: "var(--admin-muted)" }}
              aria-hidden="true"
            />
            <strong>Belum ada teknisi</strong>
            <p>Akun teknisi yang terdaftar akan ditampilkan di sini.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {technicians.map((technician) => (
              <div
                key={technician.id}
                className="admin-panel"
                style={{
                  background: "var(--admin-surface-subtle)",
                  padding: "16px",
                }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="admin-kpi-card__icon admin-kpi-card__icon--blue"
                    style={{ width: "38px", height: "38px", background: "#fff" }}
                    aria-hidden="true"
                  >
                    <Wrench size={17} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3
                      className="truncate text-sm font-bold text-[#12304a]"
                      style={{ margin: 0 }}
                    >
                      {technician.name}
                    </h3>
                    <p className="truncate text-xs text-[#737373]">
                      {technician.email}
                    </p>
                  </div>

                  <span className="admin-badge admin-badge--info">
                    {technician.total} tugas
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Mini label="Menunggu" value={technician.menunggu} tone="menunggu" />
                  <Mini label="Diproses" value={technician.diproses} tone="diproses" />
                  <Mini label="Selesai" value={technician.selesai} tone="selesai" />
                  <Mini label="Ditolak" value={technician.ditolak} tone="ditolak" />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setTechnicianFilter(technician.id);
                    setStatusFilter("SEMUA");
                    setSearch("");
                    setPage(1);
                  }}
                  className="admin-btn admin-btn--secondary w-full mt-3"
                >
                  Lihat Penugasan Teknisi
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2 className="inline-flex items-center gap-2">
              <ClipboardList
                size={16}
                color="var(--admin-blue)"
                aria-hidden="true"
              />
              Daftar Penugasan Perbaikan
            </h2>
            <p className="admin-panel__sub">
              Menampilkan {filteredTasks.length} dari {tasks.length} penugasan
              teknisi.
            </p>
          </div>
        </div>

        <div className="admin-toolbar">
          <div className="admin-search-box">
            <Search size={16} aria-hidden="true" />
            <label
              htmlFor="admin-technician-search"
              className="admin-visually-hidden"
            >
              Cari penugasan berdasarkan pengaduan, fasilitas, atau pelapor
            </label>
            <input
              id="admin-technician-search"
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Cari pengaduan, fasilitas, pelapor..."
              className="admin-input"
            />
          </div>

          <label
            htmlFor="admin-technician-filter"
            className="admin-visually-hidden"
          >
            Filter penugasan berdasarkan teknisi
          </label>
          <select
            id="admin-technician-filter"
            value={technicianFilter}
            onChange={(event) => {
              setTechnicianFilter(event.target.value);
              setPage(1);
            }}
            className="admin-select admin-select--auto"
          >
            <option value="SEMUA">Semua Teknisi</option>
            {technicians.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <label
            htmlFor="admin-technician-status-filter"
            className="admin-visually-hidden"
          >
            Filter penugasan berdasarkan status
          </label>
          <select
            id="admin-technician-status-filter"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="admin-select admin-select--auto"
          >
            <option value="SEMUA">Semua Status</option>
            {statusOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilter ? (
          <div className="admin-alert admin-alert--info mb-4">
            <span className="inline-flex items-center gap-2">
              <Filter size={14} aria-hidden="true" />
              <span>Filter penugasan sedang aktif.</span>
            </span>

            <button
              type="button"
              onClick={resetFilters}
              className="admin-text-link"
              style={{
                border: 0,
                background: "transparent",
                cursor: "pointer",
                minHeight: "auto",
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              Reset Filter
            </button>
          </div>
        ) : null}

        <div
          className="admin-table-scroll"
          role="region"
          aria-label="Tabel penugasan teknisi"
          tabIndex={0}
        >
          <table className="admin-data-table" style={{ minWidth: "900px" }}>
            <thead>
              <tr>
                <th scope="col">Pengaduan</th>
                <th scope="col">Pelapor</th>
                <th scope="col">Teknisi</th>
                <th scope="col">Prioritas</th>
                <th scope="col">Status</th>
                <th scope="col">Diperbarui</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {paginatedTasks.map((task) => (
                <tr key={task.id}>
                  <td>
                    <div className="admin-table-title">{task.title}</div>
                    <div className="admin-table-sub">
                      {task.category || "Tanpa kategori"} · {task.location}
                    </div>
                  </td>

                  <td>
                    <div className="admin-table-title">{task.reporterName}</div>
                    <div className="admin-table-sub">{task.reporterEmail}</div>
                  </td>

                  <td>
                    <div className="admin-table-title">{task.technicianName}</div>
                    <div className="admin-table-sub">{task.technicianEmail}</div>
                  </td>

                  <td>
                    <span className={priorityBadgeClass(task.priority)}>
                      {task.priority}
                    </span>
                  </td>

                  <td>
                    <span className={statusBadgeClass(task.status)}>
                      {statusLabel(task.status)}
                    </span>
                  </td>

                  <td style={{ whiteSpace: "nowrap" }}>
                    {formatDate(task.updatedAt)}
                  </td>

                  <td>
                    <button
                      type="button"
                      onClick={() => setSelected(task)}
                      className="admin-btn admin-btn--navy admin-btn--sm"
                    >
                      <Eye size={14} aria-hidden="true" />
                      Detail
                    </button>
                  </td>
                </tr>
              ))}

              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="admin-empty-state">
                      <ClipboardList
                        size={28}
                        style={{ margin: "0 auto", color: "var(--admin-muted)" }}
                        aria-hidden="true"
                      />
                      <strong>
                        {tasks.length === 0
                          ? "Belum ada data penugasan teknisi"
                          : "Tidak ada penugasan yang cocok dengan filter"}
                      </strong>
                      <p>
                        {tasks.length === 0
                          ? "Penugasan teknisi akan ditampilkan di sini saat tersedia."
                          : "Ubah kriteria pencarian atau reset filter untuk melihat penugasan lain."}
                      </p>
                      {tasks.length > 0 && hasActiveFilter ? (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="admin-btn admin-btn--secondary admin-btn--sm mt-3"
                        >
                          Reset filter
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
            totalItems={filteredTasks.length}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="penugasan"
            variant="admin"
          />
        </div>
      </section>

      <dialog
        ref={detailDialogRef}
        aria-labelledby="admin-technician-detail-title"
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
                  ID {selected.id.slice(-8).toUpperCase()} · Monitoring Teknisi
                </p>
                <h2 id="admin-technician-detail-title">Detail Penugasan</h2>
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
              <div className="flex flex-wrap gap-2">
                <span className={statusBadgeClass(selected.status)}>
                  {statusLabel(selected.status)}
                </span>
                <span className={priorityBadgeClass(selected.priority)}>
                  Prioritas: {selected.priority}
                </span>
              </div>

              <div>
                <h3
                  style={{
                    margin: "0 0 10px",
                    fontSize: "14px",
                    fontWeight: 700,
                    color: "var(--admin-navy)",
                  }}
                >
                  Informasi Penugasan
                </h3>

                <div className="admin-detail-grid">
                  <Info
                    icon={<User size={13} aria-hidden="true" />}
                    label="Nama Pelapor"
                    value={selected.reporterName}
                  />
                  <Info
                    icon={<Mail size={13} aria-hidden="true" />}
                    label="Email Pelapor"
                    value={selected.reporterEmail}
                  />
                  <Info
                    icon={<Wrench size={13} aria-hidden="true" />}
                    label="Nama Teknisi"
                    value={selected.technicianName}
                  />
                  <Info
                    icon={<Mail size={13} aria-hidden="true" />}
                    label="Email Teknisi"
                    value={selected.technicianEmail || "-"}
                  />
                  <Info
                    icon={<Building2 size={13} aria-hidden="true" />}
                    label="Fasilitas"
                    value={selected.facilityName || "Belum terhubung"}
                  />
                  <Info
                    icon={<MapPin size={13} aria-hidden="true" />}
                    label="Lokasi"
                    value={
                      selected.facilityLocation || selected.location || "-"
                    }
                  />
                  <Info
                    icon={<FileText size={13} aria-hidden="true" />}
                    label="Kategori"
                    value={selected.category || "-"}
                  />
                  <Info
                    icon={<CalendarDays size={13} aria-hidden="true" />}
                    label="Tanggal Pengaduan"
                    value={formatDate(selected.createdAt)}
                  />
                  <Info
                    icon={<Activity size={13} aria-hidden="true" />}
                    label="Terakhir Diperbarui"
                    value={formatDate(selected.updatedAt)}
                  />
                </div>
              </div>

              <Detail title="Deskripsi Pengaduan">
                {selected.description || "-"}
              </Detail>

              <div>
                <p className="admin-detail-cell__label mb-2">
                  Dokumentasi Sebelum dan Sesudah Perbaikan
                </p>
                <BeforeAfterComparison
                  complaintTitle={selected.title}
                  beforeMedia={selected.beforeMedia ?? []}
                  afterMedia={selected.afterMedia ?? []}
                  complaintCreatedAt={selected.createdAt}
                  reporterName={selected.reporterName}
                  technicianName={selected.technicianName}
                />
              </div>

              <Detail title="Tanggapan Administrator">
                {selected.response || "Belum ada tanggapan administrator."}
              </Detail>

              <Detail title="Laporan Hasil Perbaikan">
                {selected.technicianReport ||
                  "Teknisi belum mengirimkan laporan hasil perbaikan."}
              </Detail>
            </div>

            <div className="admin-dialog__footer">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="admin-btn admin-btn--navy"
              >
                Tutup Detail
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}

function Mini({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "menunggu" | "diproses" | "selesai" | "ditolak";
}) {
  return (
    <div
      className="admin-detail-cell"
      style={{ background: "var(--admin-surface)" }}
    >
      <span className="admin-detail-cell__label">{label}</span>
      <div className="mt-1">
        <span className={`admin-badge admin-badge--${tone} tabular-nums`}>
          {value}
        </span>
      </div>
    </div>
  );
}

function Info({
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

function Detail({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="admin-detail-cell__label mb-1.5">{title}</p>
      <div className="admin-surface-note">{children}</div>
    </div>
  );
}
