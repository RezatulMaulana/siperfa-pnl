
"use client";

import { useMemo, useState } from "react";
import {
  Users,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Eye,
  X,
  Wrench,
  Search,
  MapPin,
  CalendarDays,
  User,
  Mail,
  Building2,
  FileText,
  Activity,
  Filter,
  RotateCcw,
} from "lucide-react";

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
  return (
    statusOptions.find((item) => item.value === status)?.label ||
    status
  );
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

function statusClass(status: string) {
  const classes: Record<string, string> = {
    MENUNGGU: "bg-amber-50 text-amber-700 border-amber-200",
    DIPROSES: "bg-blue-50 text-blue-700 border-blue-200",
    SELESAI: "bg-green-50 text-green-700 border-green-200",
    DITOLAK: "bg-red-50 text-red-700 border-red-200",
  };

  return classes[status] || "bg-gray-100 text-gray-600 border-gray-200";
}

function priorityClass(priority: string) {
  const classes: Record<string, string> = {
    DARURAT: "bg-red-50 text-red-700",
    TINGGI: "bg-orange-50 text-orange-700",
    SEDANG: "bg-amber-50 text-amber-700",
    RENDAH: "bg-green-50 text-green-700",
  };

  return classes[priority] || "bg-gray-100 text-gray-600";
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
  const [selected, setSelected] = useState<Task | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const stats = useMemo(
    () => ({
      technicians: technicians.length,
      total: tasks.length,
      menunggu: tasks.filter((item) => item.status === "MENUNGGU").length,
      diproses: tasks.filter((item) => item.status === "DIPROSES").length,
      selesai: tasks.filter((item) => item.status === "SELESAI").length,
      ditolak: tasks.filter((item) => item.status === "DITOLAK").length,
    }),
    [technicians, tasks]
  );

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
        !keyword ||
        values.some((value) =>
          value.toLowerCase().includes(keyword)
        );

      const matchesStatus =
        statusFilter === "SEMUA" ||
        item.status === statusFilter;

      const matchesTechnician =
        technicianFilter === "SEMUA" ||
        item.technicianId === technicianFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesTechnician
      );
    });
  }, [tasks, search, statusFilter, technicianFilter]);

  async function refreshData() {
    setLoading(true);
    setMessage("");
    setErrorMessage("");

    try {
      const response = await fetch(
        "/api/admin/monitoring-teknisi",
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal memperbarui data."
        );
      }

      const updatedTechnicians = Array.isArray(result.technicians)
        ? result.technicians
        : [];

      const updatedTasks = Array.isArray(result.tasks)
        ? result.tasks
        : [];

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
        error instanceof Error
          ? error.message
          : "Gagal memperbarui data."
      );
    } finally {
      setLoading(false);
    }
  }

  function resetFilters() {
    setSearch("");
    setTechnicianFilter("SEMUA");
    setStatusFilter("SEMUA");
  }

  return (
    <div className="space-y-6">

      {/* STATISTIK */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat
          title="Total Teknisi"
          value={stats.technicians}
          description="Jumlah teknisi terdaftar"
          icon={<Users size={21} />}
          color="blue"
        />

        <Stat
          title="Total Penugasan"
          value={stats.total}
          description="Seluruh pekerjaan yang ditugaskan"
          icon={<ClipboardList size={21} />}
          color="indigo"
        />

        <Stat
          title="Menunggu"
          value={stats.menunggu}
          description="Pekerjaan belum dimulai"
          icon={<Clock size={21} />}
          color="amber"
        />

        <Stat
          title="Dalam Proses"
          value={stats.diproses}
          description="Pekerjaan sedang diperbaiki"
          icon={<Activity size={21} />}
          color="blue"
        />

        <Stat
          title="Selesai"
          value={stats.selesai}
          description="Pekerjaan telah diselesaikan"
          icon={<CheckCircle2 size={21} />}
          color="green"
        />

        <Stat
          title="Ditolak"
          value={stats.ditolak}
          description="Pekerjaan yang ditolak"
          icon={<XCircle size={21} />}
          color="red"
        />
      </div>

      {/* RINGKASAN TEKNISI */}
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2>Ringkasan Kinerja Teknisi</h2>
            <div className="panel-sub">
              Rekapitulasi pembagian tugas dan progres pekerjaan setiap teknisi.
            </div>
          </div>

          <button
            type="button"
            onClick={refreshData}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            {loading ? "Memperbarui..." : "Perbarui Data"}
          </button>
        </div>

        {message && (
          <p className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        {errorMessage && (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {errorMessage}
          </p>
        )}

        {technicians.length === 0 ? (
          <div className="empty">
            <Users size={32} className="mx-auto mb-3" />
            <p className="font-semibold">Belum ada teknisi</p>
            <p className="mt-1 text-xs">
              Akun teknisi yang terdaftar akan ditampilkan di sini.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {technicians.map((technician) => (
              <div
                key={technician.id}
                className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                    <Wrench size={23} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold text-slate-800">
                      {technician.name}
                    </h3>

                    <p className="mt-1 truncate text-xs text-slate-500">
                      {technician.email}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                    {technician.total} tugas
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Mini
                    label="Menunggu"
                    value={technician.menunggu}
                    color="amber"
                  />

                  <Mini
                    label="Diproses"
                    value={technician.diproses}
                    color="blue"
                  />

                  <Mini
                    label="Selesai"
                    value={technician.selesai}
                    color="green"
                  />

                  <Mini
                    label="Ditolak"
                    value={technician.ditolak}
                    color="red"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setTechnicianFilter(technician.id);
                    setStatusFilter("SEMUA");
                    setSearch("");
                  }}
                  className="mt-4 w-full rounded-lg border border-blue-200 px-3 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                >
                  Lihat Penugasan Teknisi
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* DAFTAR PENUGASAN */}
      <section className="panel">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600">
            <ClipboardList size={21} />
          </div>

          <div>
            <h2>Daftar Penugasan Perbaikan</h2>
            <div className="panel-sub">
              Daftar pengaduan yang telah ditugaskan kepada teknisi.
            </div>
          </div>
        </div>

        {/* FILTER */}
        <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-[1fr_220px_180px]">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari pengaduan, fasilitas, pelapor..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={technicianFilter}
            onChange={(event) =>
              setTechnicianFilter(event.target.value)
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500"
          >
            <option value="SEMUA">Semua Teknisi</option>

            {technicians.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500"
          >
            <option value="SEMUA">Semua Status</option>

            {statusOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {/* FILTER AKTIF */}
        {(search ||
          technicianFilter !== "SEMUA" ||
          statusFilter !== "SEMUA") && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-blue-50 px-3 py-3 text-xs text-blue-700">
            <div className="flex items-center gap-2">
              <Filter size={15} />
              <span>Filter penugasan sedang aktif.</span>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-bold hover:underline"
            >
              <RotateCcw size={13} />
              Reset Filter
            </button>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <p className="text-xs text-slate-500">
            Menampilkan{" "}
            <strong className="text-slate-800">
              {filteredTasks.length}
            </strong>{" "}
            dari{" "}
            <strong className="text-slate-800">
              {tasks.length}
            </strong>{" "}
            penugasan.
          </p>

          <p className="text-xs text-slate-400">
            Data penugasan teknisi
          </p>
        </div>

        {/* TABEL */}
        <div className="table-wrap mt-2">
          <table className="min-w-[900px]">
            <thead>
              <tr>
                <th>Pengaduan</th>
                <th>Pelapor</th>
                <th>Teknisi</th>
                <th>Prioritas</th>
                <th>Status</th>
                <th>Diperbarui</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {filteredTasks.map((task) => (
                <tr key={task.id}>
                  <td>
                    <strong className="text-slate-800">
                      {task.title}
                    </strong>

                    <small className="mt-1 block text-slate-500">
                      {task.category || "Tanpa kategori"} - {task.location}
                    </small>
                  </td>

                  <td>
                    <strong>{task.reporterName}</strong>

                    <small className="mt-1 block text-slate-400">
                      {task.reporterEmail}
                    </small>
                  </td>

                  <td>
                    <strong>{task.technicianName}</strong>

                    <small className="mt-1 block text-slate-400">
                      {task.technicianEmail}
                    </small>
                  </td>

                  <td>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${priorityClass(task.priority)}`}
                    >
                      {task.priority}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-bold ${statusClass(task.status)}`}
                    >
                      {statusLabel(task.status)}
                    </span>
                  </td>

                  <td className="whitespace-nowrap">
                    {formatDate(task.updatedAt)}
                  </td>

                  <td>
                    <button
                      type="button"
                      onClick={() => setSelected(task)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                    >
                      <Eye size={14} />
                      Detail
                    </button>
                  </td>
                </tr>
              ))}

              {filteredTasks.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="py-14 text-center text-slate-500"
                  >
                    <ClipboardList
                      size={34}
                      className="mx-auto mb-3 text-slate-300"
                    />

                    <p className="font-semibold text-slate-700">
                      Tidak ada penugasan ditemukan
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Coba ubah kata kunci atau reset filter.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* MODAL DETAIL */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            {/* HEADER MODAL */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Monitoring Teknisi
                </p>

                <h2 className="mt-2 text-xl font-bold text-slate-800">
                  Detail Penugasan
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {selected.title}
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  ID: {selected.id.slice(-8).toUpperCase()}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                aria-label="Tutup detail"
              >
                <X size={20} />
              </button>
            </div>

            {/* ISI MODAL */}
            <div className="max-h-[65vh] space-y-5 overflow-y-auto p-5 sm:p-6">
              <div className="flex flex-wrap gap-2">
                <span
                  className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-bold ${statusClass(selected.status)}`}
                >
                  {statusLabel(selected.status)}
                </span>

                <span
                  className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${priorityClass(selected.priority)}`}
                >
                  Prioritas: {selected.priority}
                </span>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-800">
                  Informasi Penugasan
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Info
                    icon={<User size={16} />}
                    label="Nama Pelapor"
                    value={selected.reporterName}
                  />

                  <Info
                    icon={<Mail size={16} />}
                    label="Email Pelapor"
                    value={selected.reporterEmail}
                  />

                  <Info
                    icon={<Wrench size={16} />}
                    label="Nama Teknisi"
                    value={selected.technicianName}
                  />

                  <Info
                    icon={<Mail size={16} />}
                    label="Email Teknisi"
                    value={selected.technicianEmail || "-"}
                  />

                  <Info
                    icon={<Building2 size={16} />}
                    label="Fasilitas"
                    value={selected.facilityName || "Belum terhubung"}
                  />

                  <Info
                    icon={<MapPin size={16} />}
                    label="Lokasi"
                    value={
                      selected.facilityLocation ||
                      selected.location ||
                      "-"
                    }
                  />

                  <Info
                    icon={<FileText size={16} />}
                    label="Kategori"
                    value={selected.category || "-"}
                  />

                  <Info
                    icon={<CalendarDays size={16} />}
                    label="Tanggal Pengaduan"
                    value={formatDate(selected.createdAt)}
                  />

                  <Info
                    icon={<Activity size={16} />}
                    label="Terakhir Diperbarui"
                    value={formatDate(selected.updatedAt)}
                  />
                </div>
              </div>

              <Detail title="Deskripsi Pengaduan">
                {selected.description || "-"}
              </Detail>

              <Detail title="Tanggapan Administrator">
                {selected.response ||
                  "Belum ada tanggapan administrator."}
              </Detail>

              <Detail title="Laporan Hasil Perbaikan">
                {selected.technicianReport ||
                  "Teknisi belum mengirimkan laporan hasil perbaikan."}
              </Detail>
            </div>

            {/* FOOTER MODAL */}
            <div className="flex justify-end border-t border-slate-100 p-5">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Tutup Detail
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* KARTU STATISTIK */
function Stat({
  title,
  value,
  description,
  icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ReactNode;
  color: "blue" | "indigo" | "amber" | "green" | "red";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    indigo: "bg-indigo-50 text-indigo-600",
    amber: "bg-amber-50 text-amber-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="stat transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="stat-top">
        <span className="font-semibold">{title}</span>

        <span
          className={`grid h-10 w-10 place-items-center rounded-xl ${colors[color]}`}
        >
          {icon}
        </span>
      </div>

      <strong className="tabular-nums">{value}</strong>

      <small>{description}</small>
    </div>
  );
}

/* STATISTIK KECIL TEKNISI */
function Mini({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: "blue" | "amber" | "green" | "red";
}) {
  const colors = {
    blue: "text-blue-700 bg-blue-50",
    amber: "text-amber-700 bg-amber-50",
    green: "text-green-700 bg-green-50",
    red: "text-red-700 bg-red-50",
  };

  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>

      <p
        className={`mt-1 inline-flex rounded-md px-2 py-0.5 text-lg font-bold ${colors[color]}`}
      >
        {value}
      </p>
    </div>
  );
}

/* INFORMASI DETAIL */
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
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3.5">
      <div className="flex items-center gap-2 text-xs text-slate-500">
        {icon}
        <span>{label}</span>
      </div>

      <p className="mt-2 break-words text-sm font-semibold text-slate-800">
        {value}
      </p>
    </div>
  );
}

/* BAGIAN DESKRIPSI */
function Detail({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-bold text-slate-800">
        {title}
      </h3>

      <div className="whitespace-pre-wrap break-words rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
        {children}
      </div>
    </div>
  );
}
