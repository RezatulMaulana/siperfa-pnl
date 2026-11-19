
"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Building2,
  X,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  RefreshCw,
  Eye,
  MapPin,
  CalendarDays,
  ClipboardList,
  User,
  Clock,
  Layers,
  Filter,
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
    ?.label ?? value ?? "Lainnya";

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

function statusClass(status: string) {
  switch (status) {
    case "SELESAI":
      return "bg-green-100 text-green-700";
    case "DIPROSES":
      return "bg-blue-100 text-blue-700";
    case "DITOLAK":
      return "bg-red-100 text-red-700";
    default:
      return "bg-yellow-100 text-yellow-700";
  }
}

function conditionClass(condition: string) {
  switch (condition) {
    case "BAIK":
      return "bg-green-100 text-green-700";
    case "RUSAK_RINGAN":
      return "bg-yellow-100 text-yellow-700";
    default:
      return "bg-red-100 text-red-700";
  }
}

const emptyForm = {
  name: "",
  category: "LAINNYA",
  location: "",
  condition: "BAIK",
  description: "",
};

export default function FacilityManager({
  initialFacilities,
}: Props) {
  const [facilities, setFacilities] = useState<Facility[]>(
    initialFacilities
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("SEMUA");
  const [categoryFilter, setCategoryFilter] = useState("SEMUA");

  const [modalOpen, setModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  const [detail, setDetail] = useState<FacilityDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [editing, setEditing] = useState<Facility | null>(null);
  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState(emptyForm);

  // Statistik kondisi fasilitas
  const stats = useMemo(
    () => ({
      total: facilities.length,
      baik: facilities.filter((f) => f.condition === "BAIK").length,
      ringan: facilities.filter(
        (f) => f.condition === "RUSAK_RINGAN"
      ).length,
      berat: facilities.filter(
        (f) => f.condition === "RUSAK_BERAT"
      ).length,
    }),
    [facilities]
  );

  // Statistik kategori
  const categoryStats = useMemo(
    () =>
      categoryOptions.map((category) => ({
        ...category,
        total: facilities.filter(
          (facility) =>
            (facility.category || "LAINNYA") === category.value
        ).length,
      })),
    [facilities]
  );

  // Pencarian dan filter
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
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setDetailLoading(false);
    }
  }

  async function saveFacility(
    e: React.FormEvent<HTMLFormElement>
  ) {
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
        throw new Error(
          result.message || "Gagal menyimpan fasilitas."
        );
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
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

  async function deleteFacility(facility: Facility) {
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus fasilitas "${facility.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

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
        throw new Error(
          result.message || "Gagal menghapus fasilitas."
        );
      }

      setFacilities((current) =>
        current.filter((item) => item.id !== facility.id)
      );

      setMessage(result.message || "Fasilitas berhasil dihapus.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    }
  }

  function resetFilters() {
    setSearch("");
    setFilter("SEMUA");
    setCategoryFilter("SEMUA");
  }

  return (
    <div className="space-y-6">
      {/* NOTIFIKASI */}
      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{message}</span>
          <button
            className="ml-auto"
            onClick={() => setMessage("")}
            aria-label="Tutup notifikasi"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle size={18} className="shrink-0" />
          <span>{error}</span>
          <button
            className="ml-auto"
            onClick={() => setError("")}
            aria-label="Tutup pesan kesalahan"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* STATISTIK KONDISI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Fasilitas"
          value={stats.total}
          icon={<Building2 size={22} />}
          color="blue"
        />

        <StatCard
          title="Kondisi Baik"
          value={stats.baik}
          icon={<CheckCircle2 size={22} />}
          color="green"
        />

        <StatCard
          title="Rusak Ringan"
          value={stats.ringan}
          icon={<Wrench size={22} />}
          color="yellow"
        />

        <StatCard
          title="Rusak Berat"
          value={stats.berat}
          icon={<AlertTriangle size={22} />}
          color="red"
        />
      </div>

      {/* REKAP KATEGORI */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
            <Layers size={21} />
          </div>

          <div>
            <h3 className="font-bold text-gray-800">
              Rekap Kategori Fasilitas
            </h3>
            <p className="text-xs text-gray-500">
              Pilih kategori untuk menampilkan fasilitas sesuai kelompoknya.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7">
          {categoryStats.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() =>
                setCategoryFilter(
                  categoryFilter === item.value
                    ? "SEMUA"
                    : item.value
                )
              }
              className={`rounded-xl border p-3 text-left transition ${
                categoryFilter === item.value
                  ? "border-blue-400 bg-blue-50"
                  : "border-gray-100 bg-gray-50 hover:border-blue-200 hover:bg-blue-50"
              }`}
            >
              <p className="text-xs leading-5 text-gray-500">
                {item.label}
              </p>
              <p className="mt-2 text-2xl font-bold text-gray-800">
                {item.total}
              </p>
              <p className="mt-1 text-[11px] text-gray-400">
                Fasilitas
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* INVENTARIS */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 md:flex-row md:items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              Inventaris Fasilitas
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Kelola nama, kategori, lokasi, kondisi, dan riwayat fasilitas kampus.
            </p>
          </div>

          <button
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={17} />
            Tambah Fasilitas
          </button>
        </div>

        {/* PENCARIAN DAN FILTER */}
        <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative xl:col-span-2">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, lokasi, kategori..."
              className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="SEMUA">Semua Kategori</option>
            {categoryOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="SEMUA">Semua Kondisi</option>
            {conditionOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
            <Filter size={14} />
            <span>Filter aktif:</span>
            <span className="font-semibold text-gray-700">
              {categoryFilter === "SEMUA"
                ? "Semua Kategori"
                : categoryLabel(categoryFilter)}
            </span>
            <span>·</span>
            <span className="font-semibold text-gray-700">
              {filter === "SEMUA"
                ? "Semua Kondisi"
                : conditionLabel(filter)}
            </span>
          </div>

          <button
            onClick={resetFilters}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800"
          >
            Reset Filter
          </button>
        </div>

        {/* TABEL */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4">No.</th>
                <th className="px-5 py-4">Nama Fasilitas</th>
                <th className="px-5 py-4">Kategori</th>
                <th className="px-5 py-4">Lokasi</th>
                <th className="px-5 py-4">Kondisi</th>
                <th className="px-5 py-4">Pengaduan</th>
                <th className="px-5 py-4">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {filtered.map((facility, index) => (
                <tr key={facility.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 text-gray-500">
                    {index + 1}
                  </td>

                  <td className="px-5 py-4">
                    <div className="font-semibold text-gray-800">
                      {facility.name}
                    </div>
                    <div className="mt-1 max-w-xs truncate text-xs text-gray-400">
                      {facility.description || "Tidak ada deskripsi"}
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {categoryLabel(facility.category)}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-gray-600">
                    {facility.location}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${conditionClass(
                        facility.condition
                      )}`}
                    >
                      {conditionLabel(facility.condition)}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-gray-600">
                    {facility._count?.complaints ?? 0}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openDetail(facility)}
                        title="Lihat detail fasilitas"
                        className="rounded-lg border border-green-200 p-2 text-green-600 hover:bg-green-50"
                      >
                        <Eye size={15} />
                      </button>

                      <button
                        onClick={() => openEdit(facility)}
                        title="Edit fasilitas"
                        className="rounded-lg border border-blue-200 p-2 text-blue-600 hover:bg-blue-50"
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        onClick={() => deleteFacility(facility)}
                        title="Hapus fasilitas"
                        className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    <Building2
                      size={32}
                      className="mx-auto mb-3 text-gray-300"
                    />
                    Tidak ada fasilitas yang ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-100 px-5 py-4 text-xs text-gray-500">
          Menampilkan {filtered.length} dari {facilities.length} fasilitas.
        </div>
      </section>

      {/* MODAL TAMBAH DAN EDIT */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  {editing ? "Edit Fasilitas" : "Tambah Fasilitas"}
                </h3>
                <p className="text-sm text-gray-500">
                  Lengkapi informasi fasilitas kampus.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveFacility} className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Nama Fasilitas *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Contoh: Proyektor Epson"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Kategori Fasilitas *
                </label>
                <select
                  required
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  {categoryOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Lokasi *
                </label>
                <input
                  required
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  placeholder="Contoh: Gedung TIK, Ruang 101"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Kondisi *
                </label>
                <select
                  required
                  value={form.condition}
                  onChange={(e) =>
                    setForm({ ...form, condition: e.target.value })
                  }
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                >
                  {conditionOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Deskripsi
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Keterangan tambahan fasilitas..."
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>

                <button
                  disabled={loading}
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading && (
                    <RefreshCw size={15} className="animate-spin" />
                  )}
                  {loading ? "Menyimpan..." : "Simpan Fasilitas"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETAIL */}
      {detailOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-6 w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  Detail Fasilitas
                </h3>
                <p className="text-sm text-gray-500">
                  Informasi dan riwayat pengaduan fasilitas.
                </p>
              </div>

              <button
                onClick={() => {
                  setDetailOpen(false);
                  setDetail(null);
                }}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                <RefreshCw
                  size={30}
                  className="mb-3 animate-spin text-blue-600"
                />
                <p className="text-sm">Memuat detail fasilitas...</p>
              </div>
            ) : detail ? (
              <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <DetailInfo
                    icon={<Building2 />}
                    label="Nama Fasilitas"
                    value={detail.name}
                  />

                  <DetailInfo
                    icon={<MapPin />}
                    label="Lokasi"
                    value={detail.location}
                  />

                  <div className="rounded-xl border border-gray-200 p-4">
                    <p className="mb-2 text-xs font-medium text-gray-500">
                      Kategori Fasilitas
                    </p>
                    <span className="inline-flex rounded-full bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700">
                      {categoryLabel(detail.category)}
                    </span>
                  </div>

                  <div className="rounded-xl border border-gray-200 p-4">
                    <p className="mb-2 text-xs font-medium text-gray-500">
                      Kondisi Fasilitas
                    </p>
                    <span
                      className={`inline-flex rounded-full px-3 py-1.5 text-sm font-semibold ${conditionClass(
                        detail.condition
                      )}`}
                    >
                      {conditionLabel(detail.condition)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <DetailInfo
                    icon={<CalendarDays />}
                    label="Tanggal Ditambahkan"
                    value={formatDate(detail.createdAt)}
                  />

                  <DetailInfo
                    icon={<ClipboardList />}
                    label="Total Pengaduan"
                    value={`${detail._count?.complaints ?? detail.complaints.length} pengaduan`}
                  />
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                  <h4 className="mb-2 text-sm font-bold text-gray-800">
                    Deskripsi Fasilitas
                  </h4>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-gray-600">
                    {detail.description || "Belum ada deskripsi fasilitas."}
                  </p>
                </div>

                {/* RIWAYAT PENGADUAN */}
                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-gray-800">
                        Riwayat Pengaduan
                      </h4>
                      <p className="mt-1 text-xs text-gray-500">
                        Daftar pengaduan yang terhubung dengan fasilitas ini.
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      {detail.complaints.length} Data
                    </span>
                  </div>

                  {detail.complaints.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-300 py-10 text-center">
                      <ClipboardList
                        size={32}
                        className="mx-auto mb-3 text-gray-300"
                      />
                      <p className="text-sm font-medium text-gray-600">
                        Belum ada pengaduan untuk fasilitas ini.
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Pengaduan akan tampil jika terhubung dengan fasilitas ini.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {detail.complaints.map((complaint) => (
                        <div
                          key={complaint.id}
                          className="rounded-xl border border-gray-200 p-4"
                        >
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                            <div className="min-w-0">
                              <h5 className="font-semibold text-gray-800">
                                {complaint.title}
                              </h5>
                              <p className="mt-1 text-xs text-gray-500">
                                {complaint.category || "Kategori tidak tersedia"}
                                {" · "}
                                {complaint.location}
                              </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(
                                  complaint.status
                                )}`}
                              >
                                {complaint.status}
                              </span>
                              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                                {complaint.priority}
                              </span>
                            </div>
                          </div>

                          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                            {complaint.description}
                          </p>

                          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-gray-100 pt-3 sm:grid-cols-2">
                            <div className="flex items-start gap-2 text-xs text-gray-500">
                              <User
                                size={15}
                                className="mt-0.5 shrink-0"
                              />
                              <div>
                                <p className="font-semibold text-gray-700">
                                  Pelapor
                                </p>
                                <p>{complaint.reporter.name}</p>
                                <p>{complaint.reporter.email}</p>
                              </div>
                            </div>

                            <div className="flex items-start gap-2 text-xs text-gray-500">
                              <Wrench
                                size={15}
                                className="mt-0.5 shrink-0"
                              />
                              <div>
                                <p className="font-semibold text-gray-700">
                                  Teknisi
                                </p>
                                {complaint.technician ? (
                                  <>
                                    <p>{complaint.technician.name}</p>
                                    <p>{complaint.technician.email}</p>
                                  </>
                                ) : (
                                  <p>Belum ditugaskan</p>
                                )}
                              </div>
                            </div>
                          </div>

                          {complaint.response && (
                            <div className="mt-3 rounded-lg bg-blue-50 p-3 text-xs text-blue-800">
                              <p className="mb-1 font-semibold">
                                Tanggapan Admin
                              </p>
                              <p className="whitespace-pre-wrap">
                                {complaint.response}
                              </p>
                            </div>
                          )}

                          {complaint.technicianReport && (
                            <div className="mt-2 rounded-lg bg-green-50 p-3 text-xs text-green-800">
                              <p className="mb-1 font-semibold">
                                Laporan Teknisi
                              </p>
                              <p className="whitespace-pre-wrap">
                                {complaint.technicianReport}
                              </p>
                            </div>
                          )}

                          <div className="mt-3 flex items-center gap-2 border-t border-gray-100 pt-3 text-xs text-gray-400">
                            <Clock size={14} />
                            Dibuat: {formatDate(complaint.createdAt)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            ) : (
              <div className="p-10 text-center text-sm text-gray-500">
                Data detail fasilitas tidak tersedia.
              </div>
            )}

            <div className="flex justify-end border-t border-gray-100 p-4">
              <button
                onClick={() => {
                  setDetailOpen(false);
                  setDetail(null);
                }}
                className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// KOMPONEN DETAIL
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
    <div className="flex items-start gap-3 rounded-xl border border-gray-200 p-4">
      <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-gray-800">
          {value}
        </p>
      </div>
    </div>
  );
}

// KOMPONEN STATISTIK
function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "blue" | "green" | "yellow" | "red";
}) {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    yellow: "bg-yellow-50 text-yellow-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-gray-800">
            {value}
          </p>
        </div>
        <div className={`rounded-xl p-3 ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
