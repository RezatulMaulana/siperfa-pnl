
"use client";

import { useMemo, useState } from "react";
import type { ElementType } from "react";
import {
  Search,
  RefreshCw,
  Eye,
  X,
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertTriangle,
  User,
  MapPin,
  CalendarDays,
  Wrench,
  MessageSquare,
  History,
  Building2,
  Filter,
  BarChart3,
  TrendingUp,
  PieChart,
  Users,
  FileText,
  UserCheck,
  UserX,
} from "lucide-react";

type Activity = {
  id: string;
  type: string;
  title: string;
  description: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
};

type Complaint = {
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
    id: string;
    name: string;
    email: string;
  } | null;
  facility: {
    id: string;
    name: string;
    category: string;
    location: string;
  } | null;
  activities: Activity[];
};

type Props = {
  complaints: Complaint[];
};

type TechnicianStat = {
  id: string;
  name: string;
  email: string;
  total: number;
  menunggu: number;
  diproses: number;
  selesai: number;
  ditolak: number;
  laporan: number;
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

const statusColors: Record<string, string> = {
  MENUNGGU: "bg-amber-500",
  DIPROSES: "bg-blue-500",
  SELESAI: "bg-green-500",
  DITOLAK: "bg-red-500",
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusBadge({ status }: { status: string }) {
  const className =
    status === "SELESAI"
      ? "status-selesai"
      : status === "DIPROSES"
        ? "status-diproses"
        : status === "DITOLAK"
          ? "status-ditolak"
          : "status-menunggu";

  return (
    <span className={`status ${className}`}>
      {statusLabels[status] || status}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const className =
    priority === "DARURAT" || priority === "TINGGI"
      ? "priority-high"
      : priority === "SEDANG"
        ? "priority-medium"
        : "priority-low";

  return (
    <span className={`priority ${className}`}>
      {priorityLabels[priority] || priority}
    </span>
  );
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: ElementType;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-gray-500">{title}</span>
        <div className={`rounded-lg p-2 ${color}`}>
          <Icon size={21} />
        </div>
      </div>

      <div className="mt-3 text-3xl font-bold text-gray-800">
        {value}
      </div>

      <p className="mt-1 text-xs text-gray-500">{description}</p>
    </div>
  );
}

export default function MonitoringManager({ complaints }: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [priorityFilter, setPriorityFilter] = useState("SEMUA");
  const [selected, setSelected] = useState<Complaint | null>(null);

  // ==========================================
  // STATISTIK PENGADUAN
  // ==========================================

  const total = complaints.length;

  const menunggu = complaints.filter(
    (item) => item.status === "MENUNGGU"
  ).length;

  const diproses = complaints.filter(
    (item) => item.status === "DIPROSES"
  ).length;

  const selesai = complaints.filter(
    (item) => item.status === "SELESAI"
  ).length;

  const ditolak = complaints.filter(
    (item) => item.status === "DITOLAK"
  ).length;

  const persentaseSelesai =
    total > 0 ? Math.round((selesai / total) * 100) : 0;

  const statusStats = [
    { label: "Menunggu", value: menunggu, key: "MENUNGGU" },
    { label: "Diproses", value: diproses, key: "DIPROSES" },
    { label: "Selesai", value: selesai, key: "SELESAI" },
    { label: "Ditolak", value: ditolak, key: "DITOLAK" },
  ];

  // ==========================================
  // KATEGORI PENGADUAN
  // ==========================================

  const categoryStats = useMemo(() => {
    const groups: Record<string, number> = {};

    complaints.forEach((item) => {
      const category =
        item.facility?.category || item.category || "LAINNYA";

      groups[category] = (groups[category] || 0) + 1;
    });

    return Object.entries(groups)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [complaints]);

  // ==========================================
  // PENGADUAN TERBARU
  // ==========================================

  const recentComplaints = useMemo(() => {
    return [...complaints]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      )
      .slice(0, 5);
  }, [complaints]);

  // ==========================================
  // MONITORING PENUGASAN TEKNISI
  // ==========================================

  const assignedComplaints = complaints.filter(
    (item) => item.technician !== null
  ).length;

  const unassignedComplaints = total - assignedComplaints;

  const reportedWork = complaints.filter(
    (item) => Boolean(item.technicianReport?.trim())
  ).length;

  const technicianStats = useMemo(() => {
    const groups: Record<string, TechnicianStat> = {};

    complaints.forEach((item) => {
      if (!item.technician) return;

      const technician = item.technician;

      if (!groups[technician.id]) {
        groups[technician.id] = {
          id: technician.id,
          name: technician.name,
          email: technician.email,
          total: 0,
          menunggu: 0,
          diproses: 0,
          selesai: 0,
          ditolak: 0,
          laporan: 0,
        };
      }

      const current = groups[technician.id];

      current.total += 1;

      if (item.status === "MENUNGGU") current.menunggu += 1;
      if (item.status === "DIPROSES") current.diproses += 1;
      if (item.status === "SELESAI") current.selesai += 1;
      if (item.status === "DITOLAK") current.ditolak += 1;

      if (item.technicianReport?.trim()) {
        current.laporan += 1;
      }
    });

    return Object.values(groups).sort(
      (a, b) => b.total - a.total
    );
  }, [complaints]);

  // ==========================================
  // PENCARIAN DAN FILTER
  // ==========================================

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return complaints.filter((item) => {
      const matchesSearch =
        !keyword ||
        [
          item.id,
          item.title,
          item.category || "",
          item.description,
          item.location,
          item.reporter.name,
          item.reporter.email,
          item.technician?.name || "",
          item.technician?.email || "",
          item.facility?.name || "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword);

      const matchesStatus =
        statusFilter === "SEMUA" ||
        item.status === statusFilter;

      const matchesPriority =
        priorityFilter === "SEMUA" ||
        item.priority === priorityFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority
      );
    });
  }, [complaints, search, statusFilter, priorityFilter]);

  const maxStatus = Math.max(
    ...statusStats.map((item) => item.value),
    1
  );

  const maxCategory = Math.max(
    ...categoryStats.map((item) => item.value),
    1
  );

  // ==========================================
  // TAMPILAN
  // ==========================================

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">
            Monitoring Pengaduan
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Pantau perkembangan pengaduan dan perbaikan fasilitas kampus.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2.5 text-sm font-medium text-gray-600 shadow-sm hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Perbarui Data
        </button>
      </div>

      {/* ====================================== */}
      {/* STATISTIK UTAMA */}
      {/* ====================================== */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Pengaduan"
          value={total}
          description="Seluruh laporan masuk"
          icon={ClipboardList}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Menunggu"
          value={menunggu}
          description="Belum mulai ditangani"
          icon={Clock}
          color="bg-amber-50 text-amber-600"
        />

        <StatCard
          title="Diproses"
          value={diproses}
          description="Sedang dalam perbaikan"
          icon={Wrench}
          color="bg-sky-50 text-sky-600"
        />

        <StatCard
          title="Selesai"
          value={selesai}
          description="Pengaduan telah diselesaikan"
          icon={CheckCircle2}
          color="bg-green-50 text-green-600"
        />

        <StatCard
          title="Ditolak"
          value={ditolak}
          description="Pengaduan tidak diterima"
          icon={AlertTriangle}
          color="bg-red-50 text-red-600"
        />
      </div>

      {/* ====================================== */}
      {/* GRAFIK */}
      {/* ====================================== */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* GRAFIK STATUS */}
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
              <BarChart3 size={21} />
            </div>

            <div>
              <h2 className="font-bold text-gray-800">
                Pengaduan Berdasarkan Status
              </h2>
              <p className="text-xs text-gray-500">
                Distribusi seluruh pengaduan
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {statusStats.map((item) => (
              <div key={item.key}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-600">
                    {item.label}
                  </span>

                  <span className="font-bold text-gray-800">
                    {item.value} pengaduan
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${statusColors[item.key]}`}
                    style={{
                      width: `${(item.value / maxStatus) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-lg bg-gray-50 p-3 text-xs text-gray-500">
            Total data yang dianalisis: {total} pengaduan.
          </div>
        </div>

        {/* GRAFIK KATEGORI */}
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-lg bg-purple-50 p-2.5 text-purple-600">
              <PieChart size={21} />
            </div>

            <div>
              <h2 className="font-bold text-gray-800">
                Pengaduan Berdasarkan Kategori
              </h2>
              <p className="text-xs text-gray-500">
                Kategori fasilitas yang dilaporkan
              </p>
            </div>
          </div>

          {categoryStats.length > 0 ? (
            <div className="space-y-5">
              {categoryStats.map((item) => (
                <div key={item.name}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="truncate font-medium text-gray-600">
                      {item.name.replace(/_/g, " ")}
                    </span>

                    <span className="shrink-0 font-bold text-gray-800">
                      {item.value} laporan
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-purple-500 transition-all duration-500"
                      style={{
                        width: `${(item.value / maxCategory) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg bg-gray-50 py-10 text-center text-sm text-gray-500">
              Belum ada data kategori pengaduan.
            </div>
          )}

          <div className="mt-6 rounded-lg bg-gray-50 p-3 text-xs text-gray-500">
            Kategori diambil dari data fasilitas atau kategori pengaduan.
          </div>
        </div>
      </div>

      {/* ====================================== */}
      {/* PERSENTASE PENYELESAIAN */}
      {/* ====================================== */}

      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-50 p-2.5 text-green-600">
              <TrendingUp size={22} />
            </div>

            <div>
              <h2 className="font-bold text-gray-800">
                Tingkat Penyelesaian Pengaduan
              </h2>
              <p className="text-sm text-gray-500">
                Persentase laporan dengan status selesai
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-3xl font-bold text-green-600">
              {persentaseSelesai}%
            </div>

            <p className="text-xs text-gray-500">
              {selesai} dari {total} pengaduan
            </p>
          </div>
        </div>

        <div className="mt-5 h-4 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-green-500 transition-all duration-700"
            style={{ width: `${persentaseSelesai}%` }}
          />
        </div>

        <p className="mt-3 text-xs text-gray-500">
          {total === 0
            ? "Belum terdapat pengaduan untuk dihitung."
            : `${total - selesai} pengaduan lainnya belum berstatus selesai.`}
        </p>
      </div>

      {/* ====================================== */}
      {/* PENGADUAN TERBARU */}
      {/* ====================================== */}

      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
            <Clock size={21} />
          </div>

          <div>
            <h2 className="font-bold text-gray-800">
              Pengaduan Terbaru
            </h2>
            <p className="text-xs text-gray-500">
              Lima pengaduan terakhir yang masuk
            </p>
          </div>
        </div>

        {recentComplaints.length > 0 ? (
          <div className="divide-y">
            {recentComplaints.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-gray-800">
                    {item.title}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {item.reporter.name} · {item.location}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    {new Date(item.createdAt).toLocaleDateString("id-ID")}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <StatusBadge status={item.status} />

                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    className="rounded-lg border px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-50"
                  >
                    Detail
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-gray-500">
            Belum ada pengaduan terbaru.
          </p>
        )}
      </div>

      {/* ====================================== */}
      {/* MONITORING PERBAIKAN TEKNISI */}
      {/* ====================================== */}

      <section className="space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <Wrench size={21} className="text-blue-600" />
            <h2 className="text-lg font-bold text-gray-800">
              Monitoring Perbaikan Teknisi
            </h2>
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Rekap penugasan dan perkembangan pekerjaan teknisi kampus.
          </p>
        </div>

        {/* KARTU STATISTIK TEKNISI */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            title="Sudah Ditugaskan"
            value={assignedComplaints}
            description="Pengaduan memiliki teknisi"
            icon={UserCheck}
            color="bg-blue-50 text-blue-600"
          />

          <StatCard
            title="Belum Ditugaskan"
            value={unassignedComplaints}
            description="Belum memiliki teknisi"
            icon={UserX}
            color="bg-amber-50 text-amber-600"
          />

          <StatCard
            title="Sedang Dikerjakan"
            value={diproses}
            description="Pengaduan berstatus diproses"
            icon={RefreshCw}
            color="bg-sky-50 text-sky-600"
          />

          <StatCard
            title="Laporan Teknisi"
            value={reportedWork}
            description="Laporan pengerjaan telah diisi"
            icon={FileText}
            color="bg-green-50 text-green-600"
          />
        </div>

        {/* REKAP PEKERJAAN TEKNISI */}
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
            <div>
              <h3 className="font-bold text-gray-800">
                Rekap Pekerjaan Per Teknisi
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                Jumlah penugasan dan laporan pengerjaan setiap teknisi.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
              <Users size={15} />
              {technicianStats.length} teknisi
            </div>
          </div>

          {technicianStats.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Teknisi</th>
                    <th className="px-5 py-3 text-center">Total Tugas</th>
                    <th className="px-5 py-3 text-center">Menunggu</th>
                    <th className="px-5 py-3 text-center">Diproses</th>
                    <th className="px-5 py-3 text-center">Selesai</th>
                    <th className="px-5 py-3 text-center">Laporan</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {technicianStats.map((technician) => (
                    <tr
                      key={technician.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                            <User size={19} />
                          </div>

                          <div>
                            <p className="font-semibold text-gray-800">
                              {technician.name}
                            </p>

                            <p className="text-xs text-gray-500">
                              {technician.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-center font-bold text-gray-800">
                        {technician.total}
                      </td>

                      <td className="px-5 py-4 text-center">
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                          {technician.menunggu}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center">
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                          {technician.diproses}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center">
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                          {technician.selesai}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center">
                        <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                          {technician.laporan}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 py-12 text-center">
              <Wrench
                className="mx-auto mb-3 text-gray-300"
                size={36}
              />

              <p className="font-semibold text-gray-600">
                Belum ada teknisi yang ditugaskan.
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Rekap akan muncul setelah Admin memberikan penugasan.
              </p>
            </div>
          )}

          <div className="border-t bg-gray-50 px-5 py-3">
            <p className="text-xs text-gray-500">
              Data rekap dihitung dari pengaduan yang memiliki teknisi.
              Dosen hanya memiliki akses pemantauan.
            </p>
          </div>
        </div>

        {/* DAFTAR PENGADUAN DAN TEKNISI */}
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="border-b px-5 py-4">
            <h3 className="font-bold text-gray-800">
              Daftar Penanganan Pengaduan
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              Lihat teknisi yang menangani setiap pengaduan.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Pengaduan</th>
                  <th className="px-5 py-3">Teknisi</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Laporan</th>
                  <th className="px-5 py-3 text-center">Detail</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {complaints
                  .filter((item) => item.technician !== null)
                  .map((item) => (
                    <tr
                      key={item.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-800">
                          {item.title}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {item.location}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-700">
                          {item.technician?.name}
                        </p>

                        <p className="text-xs text-gray-500">
                          {item.technician?.email}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={item.status} />
                      </td>

                      <td className="px-5 py-4">
                        {item.technicianReport?.trim() ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                            <CheckCircle2 size={13} />
                            Sudah diisi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                            <Clock size={13} />
                            Belum diisi
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-center">
                        <button
                          type="button"
                          onClick={() => setSelected(item)}
                          className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-50"
                        >
                          <Eye size={14} />
                          Detail
                        </button>
                      </td>
                    </tr>
                  ))}

                {assignedComplaints === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-10 text-center text-sm text-gray-500"
                    >
                      Belum ada pengaduan yang ditugaskan kepada teknisi.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ====================================== */}
      {/* DAFTAR MONITORING PENGADUAN */}
      {/* ====================================== */}

      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-gray-800">
            Daftar Monitoring Pengaduan
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Data pengaduan mahasiswa dari database SIPERFA-PNL.
          </p>
        </div>

        {/* FILTER */}
        <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari judul, lokasi, pelapor, teknisi..."
              className="w-full rounded-lg border py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="SEMUA">Semua Status</option>
            <option value="MENUNGGU">Menunggu</option>
            <option value="DIPROSES">Diproses</option>
            <option value="SELESAI">Selesai</option>
            <option value="DITOLAK">Ditolak</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
            className="rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="SEMUA">Semua Prioritas</option>
            <option value="RENDAH">Rendah</option>
            <option value="SEDANG">Sedang</option>
            <option value="TINGGI">Tinggi</option>
            <option value="DARURAT">Darurat</option>
          </select>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-500">
          <span className="flex items-center gap-2">
            <Filter size={15} />
            Hasil pencarian: {filtered.length} pengaduan
          </span>

          <span>{ditolak} pengaduan ditolak</span>
        </div>

        {/* TABEL PENGADUAN */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-xs uppercase text-gray-500">
                <th className="px-4 py-3">Pengaduan</th>
                <th className="px-4 py-3">Pelapor</th>
                <th className="px-4 py-3">Lokasi</th>
                <th className="px-4 py-3">Prioritas</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3 text-center">Detail</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <div className="font-semibold text-gray-800">
                      {item.title}
                    </div>

                    <div className="mt-1 text-xs text-gray-500">
                      {item.category || "Tidak dikategorikan"}
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <div className="font-medium text-gray-700">
                      {item.reporter.name}
                    </div>

                    <div className="text-xs text-gray-500">
                      {item.reporter.email}
                    </div>
                  </td>

                  <td className="px-4 py-4 text-gray-600">
                    {item.location}
                  </td>

                  <td className="px-4 py-4">
                    <PriorityBadge priority={item.priority} />
                  </td>

                  <td className="px-4 py-4">
                    <StatusBadge status={item.status} />
                  </td>

                  <td className="px-4 py-4 text-xs text-gray-500">
                    {new Date(item.createdAt).toLocaleDateString("id-ID")}
                  </td>

                  <td className="px-4 py-4 text-center">
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-50"
                    >
                      <Eye size={14} />
                      Detail
                    </button>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-gray-500"
                  >
                    Tidak ada pengaduan yang sesuai dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ====================================== */}
      {/* MODAL DETAIL PENGADUAN */}
      {/* ====================================== */}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-6 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-xl">

            {/* HEADER MODAL */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Detail Pengaduan
                </h2>

                <p className="text-xs text-gray-500">
                  Informasi dan perkembangan penanganan.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-6">

              {/* JUDUL DAN STATUS */}
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={selected.status} />
                  <PriorityBadge priority={selected.priority} />
                </div>

                <h3 className="text-xl font-bold text-gray-800">
                  {selected.title}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {selected.category || "Tidak dikategorikan"}
                </p>
              </div>

              {/* INFORMASI UTAMA */}
              <div className="grid gap-4 sm:grid-cols-2">

                <div className="rounded-xl bg-gray-50 p-4">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <User size={16} />
                    Informasi Pelapor
                  </div>

                  <p className="text-sm text-gray-700">
                    {selected.reporter.name}
                  </p>

                  <p className="text-xs text-gray-500">
                    {selected.reporter.email}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <MapPin size={16} />
                    Lokasi Pengaduan
                  </div>

                  <p className="text-sm text-gray-700">
                    {selected.location}
                  </p>

                  {selected.facility && (
                    <p className="mt-1 text-xs text-gray-500">
                      Fasilitas: {selected.facility.name}
                    </p>
                  )}
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <CalendarDays size={16} />
                    Waktu Pengaduan
                  </div>

                  <p className="text-sm text-gray-700">
                    {formatDate(selected.createdAt)}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <Building2 size={16} />
                    Fasilitas
                  </div>

                  <p className="text-sm text-gray-700">
                    {selected.facility?.name ||
                      "Belum terhubung ke data fasilitas"}
                  </p>

                  <p className="text-xs text-gray-500">
                    {selected.facility?.category ||
                      selected.category ||
                      "Tidak dikategorikan"}
                  </p>
                </div>
              </div>

              {/* DESKRIPSI */}
              <section>
                <h4 className="mb-2 font-semibold text-gray-800">
                  Deskripsi Pengaduan
                </h4>

                <div className="rounded-xl border p-4 text-sm leading-6 text-gray-700">
                  {selected.description}
                </div>
              </section>

              {/* INFORMASI TEKNISI */}
              <section>
                <h4 className="mb-2 flex items-center gap-2 font-semibold text-gray-800">
                  <Wrench size={17} />
                  Teknisi yang Ditugaskan
                </h4>

                <div className="rounded-xl border p-4 text-sm text-gray-700">
                  {selected.technician ? (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                          <User size={19} />
                        </div>

                        <div>
                          <p className="font-semibold">
                            {selected.technician.name}
                          </p>

                          <p className="text-xs text-gray-500">
                            {selected.technician.email}
                          </p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-gray-500">
                      Belum ada teknisi yang ditugaskan.
                    </p>
                  )}
                </div>
              </section>

              {/* TANGGAPAN ADMIN */}
              <section>
                <h4 className="mb-2 flex items-center gap-2 font-semibold text-gray-800">
                  <MessageSquare size={17} />
                  Tanggapan Admin
                </h4>

                <div className="rounded-xl border p-4 text-sm leading-6 text-gray-700">
                  {selected.response ||
                    "Belum ada tanggapan dari Admin."}
                </div>
              </section>

              {/* LAPORAN TEKNISI */}
              <section>
                <h4 className="mb-2 flex items-center gap-2 font-semibold text-gray-800">
                  <FileText size={17} />
                  Laporan Pengerjaan Teknisi
                </h4>

                <div className="rounded-xl border p-4 text-sm leading-6 text-gray-700">
                  {selected.technicianReport?.trim() ||
                    "Belum ada laporan pengerjaan dari teknisi."}
                </div>
              </section>

              {/* RIWAYAT AKTIVITAS */}
              <section>
                <h4 className="mb-3 flex items-center gap-2 font-semibold text-gray-800">
                  <History size={17} />
                  Riwayat Aktivitas
                </h4>

                {selected.activities.length > 0 ? (
                  <div className="space-y-3">
                    {selected.activities.map((activity) => (
                      <div
                        key={activity.id}
                        className="rounded-xl border p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-gray-800">
                            {activity.title}
                          </p>

                          <span className="text-xs text-gray-400">
                            {formatDate(activity.createdAt)}
                          </span>
                        </div>

                        <p className="mt-1 text-sm text-gray-600">
                          {activity.description}
                        </p>

                        <p className="mt-2 text-xs text-gray-500">
                          Oleh {activity.actorName} ({activity.actorRole})
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border p-4 text-sm text-gray-500">
                    Belum ada riwayat aktivitas.
                  </div>
                )}
              </section>

              {/* INFORMASI HAK AKSES */}
              <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
                <AlertTriangle
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <p>
                  Halaman ini hanya untuk pemantauan. Dosen tidak dapat
                  mengubah pengaduan, penugasan teknisi, status perbaikan,
                  maupun laporan pengerjaan. Perubahan tetap dilakukan
                  oleh Admin atau Teknisi sesuai hak akses.
                </p>
              </div>
            </div>

            {/* FOOTER MODAL */}
            <div className="flex justify-end border-t px-6 py-4">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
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
