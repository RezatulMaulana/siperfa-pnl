"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  ClipboardList,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertCircle,
  Wrench,
  MapPin,
  User,
  CalendarDays,
  Search,
  Filter,
  FileText,
  Image as ImageIcon,
} from "lucide-react";

type Task = {
  id: string;
  title: string;
  category: string | null;
  description: string;
  photoUrl: string | null;
  location: string;
  priority: string;
  status: string;
  technicianReport: string | null;
  response: string | null;
  createdAt: string;
  reporter: {
    name: string;
    email: string;
  };
};

type Props = {
  tasks: Task[];
};

const statusLabels: Record<string, string> = {
  MENUNGGU: "Menunggu",
  DIPROSES: "Dalam Proses",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

const priorityLabels: Record<string, string> = {
  RENDAH: "Rendah",
  SEDANG: "Sedang",
  TINGGI: "Tinggi",
  DARURAT: "Darurat",
};

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    MENUNGGU: "bg-amber-50 text-amber-700 border-amber-200",
    DIPROSES: "bg-blue-50 text-blue-700 border-blue-200",
    SELESAI: "bg-emerald-50 text-emerald-700 border-emerald-200",
    DITOLAK: "bg-red-50 text-red-700 border-red-200",
  };

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${styles[status] || "bg-slate-50 text-slate-600 border-slate-200"}`}>
      {statusLabels[status] || status}
    </span>
  );
}

function TaskCard({ task }: { task: Task }) {
  const router = useRouter();

  const [status, setStatus] = useState(task.status);
  const [report, setReport] = useState(task.technicianReport || "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const completed = task.status === "SELESAI";
  const rejected = task.status === "DITOLAK";
  const locked = completed || rejected;

  async function handleSave() {
    if (!report.trim()) {
      setSuccess(false);
      setMessage("Laporan hasil pekerjaan wajib diisi.");
      return;
    }

    if (status === "SELESAI" && report.trim().length < 10) {
      setSuccess(false);
      setMessage("Laporan penyelesaian minimal 10 karakter.");
      return;
    }

    setLoading(true);
    setMessage("");
    setSuccess(false);

    try {
      const response = await fetch("/api/pengaduan", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          complaintId: task.id,
          status,
          technicianReport: report.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan laporan.");
      }

      setSuccess(true);
      setMessage(result.message || "Laporan berhasil disimpan.");
      router.refresh();
    } catch (error) {
      setSuccess(false);
      setMessage(
        error instanceof Error ? error.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div className="border-b border-slate-100 p-5 md:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold tracking-wide text-blue-700">
                #{task.id.slice(-8).toUpperCase()}
              </span>
              <StatusBadge status={task.status} />
            </div>

            <h3 className="break-words text-lg font-bold text-slate-800 md:text-xl">
              {task.title}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {task.category || "Tanpa kategori"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className={`rounded-lg px-3 py-2 text-xs font-semibold ${
              task.priority === "DARURAT" || task.priority === "TINGGI"
                ? "bg-red-50 text-red-700"
                : task.priority === "SEDANG"
                ? "bg-orange-50 text-orange-700"
                : "bg-slate-100 text-slate-600"
            }`}>
              Prioritas {priorityLabels[task.priority] || task.priority}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
            <MapPin size={18} className="mt-0.5 shrink-0 text-blue-600" />
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Lokasi</p>
              <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                {task.location}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
            <User size={18} className="mt-0.5 shrink-0 text-blue-600" />
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Pelapor</p>
              <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                {task.reporter.name}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 sm:col-span-2 lg:col-span-1">
            <CalendarDays size={18} className="mt-0.5 shrink-0 text-blue-600" />
            <div>
              <p className="text-xs text-slate-500">Tanggal Pengaduan</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {formatDate(task.createdAt)}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <FileText size={16} />
          {expanded ? "Tutup Detail" : "Lihat Detail Tugas"}
        </button>
      </div>

      {expanded && (
        <div className="space-y-5 bg-slate-50/70 p-5 md:p-6">
          <section>
            <h4 className="mb-2 text-sm font-bold text-slate-800">
              Deskripsi Kerusakan
            </h4>
            <p className="whitespace-pre-line rounded-xl border border-slate-200 bg-white p-4 text-sm leading-7 text-slate-700">
              {task.description}
            </p>
          </section>

          {task.photoUrl && (
            <section>
              <h4 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                <ImageIcon size={17} />
                Foto Kerusakan
              </h4>
              <a
                href={task.photoUrl}
                target="_blank"
                rel="noreferrer"
                className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
              >
                <ExternalLink size={15} />
                Buka foto ukuran penuh
              </a>
              <div>
                <img
                  src={task.photoUrl}
                  alt="Foto kerusakan fasilitas"
                  className="max-h-72 max-w-full rounded-xl border border-slate-200 object-contain"
                />
              </div>
            </section>
          )}

          {task.response && (
            <section className="rounded-xl border border-blue-200 bg-blue-50 p-4">
              <h4 className="mb-2 flex items-center gap-2 text-sm font-bold text-blue-800">
                <ClipboardList size={17} />
                Instruksi Administrator
              </h4>
              <p className="whitespace-pre-line text-sm leading-7 text-blue-900">
                {task.response}
              </p>
            </section>
          )}

          <section className="rounded-xl border border-slate-200 bg-white p-4 md:p-5">
            <div className="mb-4 flex items-center gap-2">
              <Wrench size={19} className="text-blue-600" />
              <h4 className="font-bold text-slate-800">
                Pembaruan Pekerjaan Teknisi
              </h4>
            </div>

            {completed && (
              <div className="mb-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-sm font-bold text-emerald-800">
                    Pekerjaan telah selesai
                  </p>
                  <p className="mt-1 text-sm leading-6 text-emerald-700">
                    Laporan pekerjaan sudah tersimpan.
                  </p>
                </div>
              </div>
            )}

            {rejected && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                Tugas ini berstatus ditolak. Hubungi administrator jika diperlukan tindak lanjut.
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Status Pekerjaan
                </label>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  disabled={locked || loading}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                >
                  <option value="DIPROSES">Dalam Proses</option>
                  <option value="SELESAI">Selesai</option>
                </select>
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-slate-700">
                    Laporan Hasil Pemeriksaan / Perbaikan
                  </label>
                  <span className="text-xs text-slate-400">
                    {report.length}/5000 karakter
                  </span>
                </div>

                <textarea
                  value={report}
                  onChange={(event) => setReport(event.target.value)}
                  maxLength={5000}
                  rows={5}
                  disabled={locked || loading}
                  placeholder="Tuliskan kondisi fasilitas, hasil pemeriksaan, tindakan perbaikan, komponen yang diganti, dan hasil pengujian..."
                  className="w-full resize-y rounded-xl border border-slate-300 bg-white p-4 text-sm leading-6 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                />
              </div>

              {message && (
                <div className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${
                  success
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}>
                  {success ? (
                    <CheckCircle2 size={18} className="shrink-0" />
                  ) : (
                    <AlertCircle size={18} className="shrink-0" />
                  )}
                  <span>{message}</span>
                </div>
              )}

              {!locked && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    <Save size={17} />
                    {loading ? "Menyimpan..." : "Simpan Laporan"}
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </article>
  );
}

export default function TechnicianTaskManager({ tasks }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("SEMUA");

  const filteredTasks = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return tasks.filter((task) => {
      const matchesSearch =
        !keyword ||
        task.title.toLowerCase().includes(keyword) ||
        task.location.toLowerCase().includes(keyword) ||
        (task.category || "").toLowerCase().includes(keyword) ||
        task.reporter.name.toLowerCase().includes(keyword);

      const matchesStatus =
        filter === "SEMUA" || task.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [tasks, search, filter]);

  if (tasks.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
        <ClipboardList size={44} className="mx-auto mb-4 text-slate-300" />
        <h3 className="text-lg font-bold text-slate-800">
          Belum Ada Tugas
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          Belum ada pengaduan yang ditugaskan kepada Anda oleh Administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="font-bold text-slate-800">
            Daftar Penugasan
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Cari dan kelola tugas perbaikan fasilitas kampus.
          </p>
        </div>

        <span className="w-fit rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
          {filteredTasks.length} dari {tasks.length} tugas
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari judul, lokasi, kategori, atau pelapor..."
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="relative">
          <Filter
            size={17}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="SEMUA">Semua Status</option>
            <option value="MENUNGGU">Menunggu</option>
            <option value="DIPROSES">Dalam Proses</option>
            <option value="SELESAI">Selesai</option>
            <option value="DITOLAK">Ditolak</option>
          </select>
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center">
          <Search size={35} className="mx-auto mb-3 text-slate-300" />
          <p className="font-semibold text-slate-700">
            Tugas tidak ditemukan
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Coba ubah kata kunci pencarian atau filter status.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </div>
      )}
    </div>
  );
}