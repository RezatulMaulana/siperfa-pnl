
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  X,
  Save,
  RefreshCw,
  ClipboardList,
  Wrench,
  FileText,
  Clock,
} from "lucide-react";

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
  };
  technician: {
    id: string;
    name: string;
  } | null;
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

function statusLabel(status: string) {
  return (
    statusOptions.find((item) => item.value === status)?.label ||
    status
  );
}

export default function ComplaintManager({
  complaints,
  technicians,
}: {
  complaints: Complaint[];
  technicians: Technician[];
}) {
  const router = useRouter();

  const [selected, setSelected] = useState<Complaint | null>(null);
  const [status, setStatus] = useState("MENUNGGU");
  const [technicianId, setTechnicianId] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function openDetail(item: Complaint) {
    setSelected(item);
    setStatus(item.status);
    setTechnicianId(item.technician?.id || "");
    setResponse(item.response || "");
    setMessage("");
    setError("");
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
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2>Daftar Pengaduan Masuk</h2>
            <div className="panel-sub">
              Menampilkan {complaints.length} pengaduan dari database.
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.refresh()}
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Perbarui
          </button>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase text-slate-500">
                <th className="px-3 py-4">Kode</th>
                <th className="px-3 py-4">Pengaduan</th>
                <th className="px-3 py-4">Lokasi</th>
                <th className="px-3 py-4">Pelapor</th>
                <th className="px-3 py-4">Tanggal</th>
                <th className="px-3 py-4">Status</th>
                <th className="px-3 py-4">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {complaints.map((item) => (
                <tr key={item.id} className="border-b last:border-0">
                  <td className="px-3 py-4 font-bold">
                    {item.id.slice(-8).toUpperCase()}
                  </td>

                  <td className="px-3 py-4">
                    <div className="font-semibold">{item.title}</div>
                    <div className="mt-1 text-xs text-slate-500">
                      {item.category || "Tanpa kategori"}
                    </div>
                  </td>

                  <td className="px-3 py-4">{item.location}</td>
                  <td className="px-3 py-4">{item.reporter.name}</td>

                  <td className="px-3 py-4">
                    {new Intl.DateTimeFormat("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    }).format(new Date(item.createdAt))}
                  </td>

                  <td className="px-3 py-4">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {statusLabel(item.status)}
                    </span>
                  </td>

                  <td className="px-3 py-4">
                    <button
                      type="button"
                      onClick={() => openDetail(item)}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <Eye size={15} />
                      Detail
                    </button>
                  </td>
                </tr>
              ))}

              {complaints.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-12 text-center text-slate-500"
                  >
                    <ClipboardList
                      className="mx-auto mb-3"
                      size={32}
                    />
                    Belum ada pengaduan masuk.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  Detail Pengaduan
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Kode: {selected.id.slice(-8).toUpperCase()}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 hover:bg-slate-100"
                aria-label="Tutup detail"
              >
                <X size={21} />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-500">
                    Judul Pengaduan
                  </label>
                  <p className="mt-1 font-semibold">{selected.title}</p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">
                    Kategori
                  </label>
                  <p className="mt-1">{selected.category || "-"}</p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">
                    Lokasi
                  </label>
                  <p className="mt-1">{selected.location}</p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">
                    Prioritas
                  </label>
                  <p className="mt-1 font-semibold">
                    {selected.priority}
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">
                    Nama Pelapor
                  </label>
                  <p className="mt-1">{selected.reporter.name}</p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">
                    Email Pelapor
                  </label>
                  <p className="mt-1">{selected.reporter.email}</p>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500">
                  Deskripsi Kerusakan
                </label>
                <p className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm leading-6">
                  {selected.description}
                </p>
              </div>

              {selected.photoUrl && (
                <div>
                  <label className="text-xs font-semibold text-slate-500">
                    Foto Kerusakan
                  </label>
                  <a
                    href={selected.photoUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <img
                      src={selected.photoUrl}
                      alt="Foto kerusakan fasilitas"
                      className="mt-2 max-h-64 rounded-xl border object-contain"
                    />
                  </a>
                </div>
              )}

                {selected.videoUrl && (
  <div>
    <label className="text-xs font-semibold text-slate-500">
      Video Bukti
    </label>
    <video
      controls
      preload="metadata"
      playsInline
      className="mt-2 w-full max-h-64 rounded-xl border bg-slate-900"
    >
      <source src={selected.videoUrl} />
      Browser kamu tidak mendukung pemutaran video.
    </video>
  </div>
)}

              {/* LAPORAN TEKNISI */}
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                <div className="mb-4 flex items-center gap-2">
                  <Wrench size={19} className="text-blue-700" />
                  <h3 className="font-bold text-blue-900">
                    Laporan Hasil Pekerjaan Teknisi
                  </h3>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Teknisi yang Ditugaskan
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {selected.technician?.name || "Belum ada teknisi"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Status Pengaduan
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {statusLabel(selected.status)}
                    </p>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <FileText size={16} className="text-blue-700" />
                      <p className="text-xs font-semibold text-slate-500">
                        Hasil Pemeriksaan dan Perbaikan
                      </p>
                    </div>

                    <div className="min-h-20 whitespace-pre-wrap rounded-lg border border-blue-100 bg-white p-3 text-sm leading-relaxed text-slate-700">
                      {selected.technicianReport ||
                        "Teknisi belum mengirimkan laporan hasil pekerjaan."}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <Clock size={15} className="text-blue-700" />
                      <p className="text-xs font-semibold text-slate-500">
                        Terakhir Diperbarui
                      </p>
                    </div>

                    <p className="mt-1 text-sm text-slate-700">
                      {new Date(selected.updatedAt).toLocaleString("id-ID", {
                        dateStyle: "long",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {/* TINDAKAN ADMINISTRATOR */}
              <div className="border-t pt-4">
                <h3 className="mb-4 font-bold text-slate-800">
                  Tindakan Administrator
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Ubah Status Pengaduan
                    </label>

                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
                    >
                      {statusOptions.map((option) => (
                        <option
                          key={option.value}
                          value={option.value}
                        >
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Tugaskan Teknisi
                    </label>

                    <select
                      value={technicianId}
                      onChange={(e) =>
                        setTechnicianId(e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="">Belum ditugaskan</option>

                      {technicians.map((technician) => (
                        <option
                          key={technician.id}
                          value={technician.id}
                        >
                          {technician.name} ({technician.email})
                        </option>
                      ))}
                    </select>

                    {technicians.length === 0 && (
                      <p className="mt-2 text-xs text-amber-700">
                        Belum ada akun dengan role TEKNISI.
                        Tambahkan akun teknisi melalui Data Pengguna.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Tanggapan Administrator
                    </label>

                    <textarea
                      value={response}
                      onChange={(e) => setResponse(e.target.value)}
                      rows={4}
                      placeholder="Tuliskan hasil pemeriksaan atau tindakan perbaikan..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {message && (
                <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                  {message}
                </p>
              )}

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-3 border-t pt-4">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>

              <button
                type="button"
                onClick={saveChanges}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={16} />
                {loading ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
