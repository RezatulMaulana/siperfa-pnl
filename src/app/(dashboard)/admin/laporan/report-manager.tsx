
"use client";

import { useMemo, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

import {
  Download,
  FileSpreadsheet,
  FileText,
  Search,
  ClipboardList,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Building2,
  Wrench,
  CalendarDays,
  BarChart3,
} from "lucide-react";

type Complaint = {
  id: string;
  title: string;
  category: string | null;
  location: string;
  priority: string;
  status: string;
  description: string;
  createdAt: string;
  reporter: {
    name: string;
    email: string;
  };
  technician: {
    name: string;
    email: string;
  } | null;
  facility: {
    name: string;
  } | null;
};

const STATUS_LABELS: Record<string, string> = {
  MENUNGGU: "Menunggu",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusClass(status: string) {
  switch (status) {
    case "MENUNGGU":
      return "bg-amber-100 text-amber-700";
    case "DIPROSES":
      return "bg-blue-100 text-blue-700";
    case "SELESAI":
      return "bg-emerald-100 text-emerald-700";
    case "DITOLAK":
      return "bg-red-100 text-red-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function getPriorityClass(priority: string) {
  const value = priority.toUpperCase();

  if (value === "TINGGI" || value === "HIGH") {
    return "bg-red-100 text-red-700";
  }

  if (value === "SEDANG" || value === "MEDIUM") {
    return "bg-amber-100 text-amber-700";
  }

  return "bg-emerald-100 text-emerald-700";
}

export default function ReportManager({
  complaints,
}: {
  complaints: Complaint[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("SEMUA");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const invalidDateRange =
    Boolean(startDate && endDate && startDate > endDate);

  // FILTER DATA
  const filtered = useMemo(() => {
    if (invalidDateRange) return [];

    return complaints.filter((item) => {
      const keyword = search.trim().toLowerCase();

      const searchableText = [
        item.id,
        item.title,
        item.category || "",
        item.location,
        item.description,
        item.reporter.name,
        item.reporter.email,
        item.technician?.name || "",
        item.facility?.name || "",
        item.status,
        item.priority,
      ]
        .join(" ")
        .toLowerCase();

      const matchSearch =
        !keyword || searchableText.includes(keyword);

      const matchStatus =
        status === "SEMUA" || item.status === status;

      const date = new Date(item.createdAt);

      const matchStart =
        !startDate ||
        date >= new Date(`${startDate}T00:00:00`);

      const matchEnd =
        !endDate ||
        date <= new Date(`${endDate}T23:59:59.999`);

      return (
        matchSearch &&
        matchStatus &&
        matchStart &&
        matchEnd
      );
    });
  }, [
    complaints,
    search,
    status,
    startDate,
    endDate,
    invalidDateRange,
  ]);

  // STATISTIK
  const total = filtered.length;

  const waiting = filtered.filter(
    (item) => item.status === "MENUNGGU"
  ).length;

  const processing = filtered.filter(
    (item) => item.status === "DIPROSES"
  ).length;

  const completed = filtered.filter(
    (item) => item.status === "SELESAI"
  ).length;

  const rejected = filtered.filter(
    (item) => item.status === "DITOLAK"
  ).length;

  const stats = [
    {
      label: "Total Pengaduan",
      value: total,
      description: "Seluruh data sesuai filter",
      icon: ClipboardList,
      color: "text-blue-600",
      background: "bg-blue-50",
    },
    {
      label: "Menunggu",
      value: waiting,
      description: "Belum ditangani",
      icon: Clock,
      color: "text-amber-600",
      background: "bg-amber-50",
    },
    {
      label: "Diproses",
      value: processing,
      description: "Sedang ditangani",
      icon: Wrench,
      color: "text-indigo-600",
      background: "bg-indigo-50",
    },
    {
      label: "Selesai",
      value: completed,
      description: "Penanganan selesai",
      icon: CheckCircle,
      color: "text-emerald-600",
      background: "bg-emerald-50",
    },
    {
      label: "Ditolak",
      value: rejected,
      description: "Pengaduan ditolak",
      icon: XCircle,
      color: "text-red-600",
      background: "bg-red-50",
    },
  ];

  // REKAP KATEGORI
  const categories = useMemo(() => {
    const result: Record<string, number> = {};

    filtered.forEach((item) => {
      const name = item.category || "Tidak dikategorikan";
      result[name] = (result[name] || 0) + 1;
    });

    return Object.entries(result).sort(
      (a, b) => b[1] - a[1]
    );
  }, [filtered]);

  // REKAP FASILITAS
  const facilities = useMemo(() => {
    const result: Record<string, number> = {};

    filtered.forEach((item) => {
      const name = item.facility?.name || "Belum terhubung fasilitas";
      result[name] = (result[name] || 0) + 1;
    });

    return Object.entries(result).sort(
      (a, b) => b[1] - a[1]
    );
  }, [filtered]);

  // RESET FILTER
  function resetFilters() {
    setSearch("");
    setStatus("SEMUA");
    setStartDate("");
    setEndDate("");
  }

  // DATA UNTUK EKSPOR
  function getExportRows() {
    return filtered.map((item, index) => ({
      No: index + 1,
      "ID Pengaduan": item.id,
      "Judul Pengaduan": item.title,
      Kategori: item.category || "-",
      Lokasi: item.location,
      Fasilitas: item.facility?.name || "-",
      Pelapor: item.reporter.name,
      "Email Pelapor": item.reporter.email,
      Teknisi: item.technician?.name || "-",
      "Email Teknisi": item.technician?.email || "-",
      Prioritas: item.priority,
      Status: STATUS_LABELS[item.status] || item.status,
      "Tanggal Pengaduan": formatDateTime(item.createdAt),
      Deskripsi: item.description,
    }));
  }

  // EKSPOR EXCEL
  function exportExcel() {
    if (!filtered.length) return;

    const workbook = XLSX.utils.book_new();

    const detailSheet = XLSX.utils.json_to_sheet(
      getExportRows()
    );

    detailSheet["!cols"] = [
      { wch: 6 },
      { wch: 30 },
      { wch: 35 },
      { wch: 20 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
      { wch: 30 },
      { wch: 25 },
      { wch: 30 },
      { wch: 15 },
      { wch: 18 },
      { wch: 25 },
      { wch: 50 },
    ];

    XLSX.utils.book_append_sheet(
      workbook,
      detailSheet,
      "Data Pengaduan"
    );

    const summaryRows = [
      { Status: "Total Pengaduan", Jumlah: total },
      { Status: "Menunggu", Jumlah: waiting },
      { Status: "Diproses", Jumlah: processing },
      { Status: "Selesai", Jumlah: completed },
      { Status: "Ditolak", Jumlah: rejected },
    ];

    const summarySheet = XLSX.utils.json_to_sheet(
      summaryRows
    );

    XLSX.utils.book_append_sheet(
      workbook,
      summarySheet,
      "Ringkasan Status"
    );

    const categorySheet = XLSX.utils.json_to_sheet(
      categories.map(([name, count]) => ({
        Kategori: name,
        "Jumlah Pengaduan": count,
      }))
    );

    XLSX.utils.book_append_sheet(
      workbook,
      categorySheet,
      "Rekap Kategori"
    );

    const facilitySheet = XLSX.utils.json_to_sheet(
      facilities.map(([name, count]) => ({
        Fasilitas: name,
        "Jumlah Pengaduan": count,
      }))
    );

    XLSX.utils.book_append_sheet(
      workbook,
      facilitySheet,
      "Rekap Fasilitas"
    );

    XLSX.writeFile(
      workbook,
      "Laporan-Pengaduan-SIPERFA.xlsx"
    );
  }

  // EKSPOR PDF
  function exportPDF() {
    if (!filtered.length) return;

    const doc = new jsPDF("landscape");

    doc.setFontSize(17);
    doc.text("LAPORAN PENGADUAN SIPERFA-PNL", 14, 17);

    doc.setFontSize(9);
    doc.text(
      `Tanggal cetak: ${new Date().toLocaleDateString("id-ID")}`,
      14,
      25
    );

    doc.text(
      `Periode: ${startDate || "Semua tanggal"} s/d ${endDate || "Semua tanggal"}`,
      14,
      31
    );

    doc.text(
      `Total: ${total} | Menunggu: ${waiting} | Diproses: ${processing} | Selesai: ${completed} | Ditolak: ${rejected}`,
      14,
      37
    );

    autoTable(doc, {
      startY: 44,
      head: [[
        "No",
        "Judul Pengaduan",
        "Kategori",
        "Lokasi",
        "Fasilitas",
        "Pelapor",
        "Teknisi",
        "Prioritas",
        "Status",
        "Tanggal",
      ]],
      body: filtered.map((item, index) => [
        index + 1,
        item.title,
        item.category || "-",
        item.location,
        item.facility?.name || "-",
        item.reporter.name,
        item.technician?.name || "-",
        item.priority,
        STATUS_LABELS[item.status] || item.status,
        formatDate(item.createdAt),
      ]),
      styles: {
        fontSize: 7,
        cellPadding: 2.5,
        overflow: "linebreak",
      },
      headStyles: {
        fillColor: [30, 64, 110],
        textColor: 255,
      },
      alternateRowStyles: {
        fillColor: [245, 248, 252],
      },
      theme: "grid",
      margin: {
        left: 10,
        right: 10,
      },
    });

    doc.save("Laporan-Pengaduan-SIPERFA.pdf");
  }

  return (
    <div className="space-y-6">

      {/* JUDUL */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-800">
            Ringkasan Laporan
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Statistik dan rekapitulasi pengaduan fasilitas kampus.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700">
          <CalendarDays size={17} />
          <span>{new Date().toLocaleDateString("id-ID")}</span>
        </div>
      </div>

      {/* KARTU STATISTIK */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-gray-500">
                  {item.label}
                </span>

                <div className={`rounded-lg p-2 ${item.background}`}>
                  <Icon size={19} className={item.color} />
                </div>
              </div>

              <div className="mt-3 text-3xl font-bold text-gray-800">
                {item.value}
              </div>

              <p className="mt-1 text-xs text-gray-500">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* FILTER */}
      <section className="panel space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <Search size={19} className="text-blue-600" />
            <h2 className="text-lg font-bold">
              Filter Laporan
            </h2>
          </div>

          <p className="panel-sub">
            Cari dan saring pengaduan berdasarkan kata kunci,
            status, dan periode tanggal.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">

          <div>
            <label className="mb-2 block text-sm font-medium">
              Pencarian
            </label>

            <div className="relative">
              <Search
                className="absolute left-3 top-3 text-gray-400"
                size={17}
              />

              <input
                type="text"
                className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-3 outline-none focus:border-blue-500"
                placeholder="Judul, ID, lokasi, pelapor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Status Pengaduan
            </label>

            <select
              className="w-full rounded-lg border border-gray-300 p-2 outline-none focus:border-blue-500"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="SEMUA">Semua Status</option>
              <option value="MENUNGGU">Menunggu</option>
              <option value="DIPROSES">Diproses</option>
              <option value="SELESAI">Selesai</option>
              <option value="DITOLAK">Ditolak</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Dari Tanggal
            </label>

            <input
              type="date"
              className="w-full rounded-lg border border-gray-300 p-2 outline-none focus:border-blue-500"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Sampai Tanggal
            </label>

            <input
              type="date"
              className="w-full rounded-lg border border-gray-300 p-2 outline-none focus:border-blue-500"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        {invalidDateRange && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            Tanggal awal tidak boleh lebih besar daripada tanggal akhir.
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
          <p className="text-sm text-gray-600">
            Menampilkan{" "}
            <strong>{filtered.length}</strong> dari{" "}
            <strong>{complaints.length}</strong> pengaduan.
          </p>

          <div className="flex flex-wrap gap-2">

            <button
              type="button"
              onClick={resetFilters}
              className="btn"
            >
              <RefreshCw size={15} />
              Reset Filter
            </button>

            <button
              type="button"
              onClick={exportPDF}
              disabled={!filtered.length}
              className="btn disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={15} />
              Download PDF
            </button>

            <button
              type="button"
              onClick={exportExcel}
              disabled={!filtered.length}
              className="btn disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileSpreadsheet size={15} />
              Export Excel
            </button>

          </div>
        </div>
      </section>

      {/* REKAP KATEGORI */}
      <section className="panel">
        <div className="mb-5 flex items-center gap-2">
          <BarChart3 size={20} className="text-blue-600" />
          <div>
            <h2 className="text-lg font-bold">
              Rekapitulasi Kategori Kerusakan
            </h2>
            <p className="text-sm text-gray-500">
              Jumlah pengaduan berdasarkan kategori.
            </p>
          </div>
        </div>

        {categories.length === 0 ? (
          <p className="text-sm text-gray-500">
            Belum ada data kategori.
          </p>
        ) : (
          <div className="space-y-5">
            {categories.map(([name, count]) => (
              <div key={name}>
                <div className="mb-2 flex justify-between gap-3 text-sm">
                  <span className="font-medium text-gray-700">
                    {name}
                  </span>

                  <strong className="text-gray-800">
                    {count} pengaduan
                  </strong>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{
                      width: `${(count / Math.max(total, 1)) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* REKAP FASILITAS */}
      <section className="panel">
        <div className="mb-5 flex items-center gap-2">
          <Building2 size={20} className="text-indigo-600" />

          <div>
            <h2 className="text-lg font-bold">
              Rekapitulasi Fasilitas
            </h2>
            <p className="text-sm text-gray-500">
              Jumlah pengaduan berdasarkan fasilitas.
            </p>
          </div>
        </div>

        {facilities.length === 0 ? (
          <p className="text-sm text-gray-500">
            Belum ada data fasilitas.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {facilities.map(([name, count]) => (
              <div
                key={name}
                className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-lg bg-white p-2 text-indigo-600">
                    <Building2 size={19} />
                  </div>

                  <span className="truncate text-sm font-medium text-gray-700">
                    {name}
                  </span>
                </div>

                <strong className="shrink-0 text-lg text-gray-800">
                  {count}
                </strong>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* TABEL LAPORAN */}
      <section className="panel">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">
              Daftar Laporan Pengaduan
            </h2>

            <p className="text-sm text-gray-500">
              Data pengaduan berdasarkan filter yang dipilih.
            </p>
          </div>

          <div className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
            {filtered.length} Data
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">

            <thead>
              <tr className="border-b bg-gray-50 text-gray-600">
                <th className="p-3">No</th>
                <th className="p-3">Pengaduan</th>
                <th className="p-3">Lokasi</th>
                <th className="p-3">Fasilitas</th>
                <th className="p-3">Pelapor</th>
                <th className="p-3">Teknisi</th>
                <th className="p-3">Prioritas</th>
                <th className="p-3">Status</th>
                <th className="p-3">Tanggal</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((item, index) => (
                <tr
                  key={item.id}
                  className="border-b transition hover:bg-gray-50"
                >
                  <td className="p-3 text-gray-500">
                    {index + 1}
                  </td>

                  <td className="max-w-[230px] p-3">
                    <strong className="block text-gray-800">
                      {item.title}
                    </strong>

                    <span className="mt-1 block text-xs text-gray-500">
                      {item.category || "Tanpa kategori"}
                    </span>
                  </td>

                  <td className="p-3 text-gray-700">
                    {item.location}
                  </td>

                  <td className="p-3 text-gray-700">
                    {item.facility?.name || "-"}
                  </td>

                  <td className="p-3">
                    <span className="block font-medium text-gray-700">
                      {item.reporter.name}
                    </span>

                    <span className="text-xs text-gray-500">
                      {item.reporter.email}
                    </span>
                  </td>

                  <td className="p-3 text-gray-700">
                    {item.technician?.name || "Belum ditugaskan"}
                  </td>

                  <td className="p-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getPriorityClass(item.priority)}`}
                    >
                      {item.priority}
                    </span>
                  </td>

                  <td className="p-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClass(item.status)}`}
                    >
                      {STATUS_LABELS[item.status] || item.status}
                    </span>
                  </td>

                  <td className="whitespace-nowrap p-3 text-gray-600">
                    {formatDate(item.createdAt)}
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="p-10 text-center"
                  >
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <FileText size={35} />

                      <strong className="text-gray-600">
                        Tidak ada data pengaduan
                      </strong>

                      <span className="text-sm">
                        Coba ubah kata kunci atau filter laporan.
                      </span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>
      </section>
    </div>
  );
}
