"use client";

import { useMemo, useState } from "react";
import PaginationControls from "@/components/pagination-controls";
import {
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle,
  ClipboardList,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Search,
  Wrench,
  XCircle,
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

export default function ReportManager({
  complaints,
}: {
  complaints: Complaint[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("SEMUA");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [exporting, setExporting] = useState<"pdf" | "excel" | null>(null);

  const invalidDateRange = Boolean(startDate && endDate && startDate > endDate);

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

      const matchSearch = !keyword || searchableText.includes(keyword);
      const matchStatus = status === "SEMUA" || item.status === status;

      const date = new Date(item.createdAt);
      const matchStart =
        !startDate || date >= new Date(`${startDate}T00:00:00`);
      const matchEnd =
        !endDate || date <= new Date(`${endDate}T23:59:59.999`);

      return matchSearch && matchStatus && matchStart && matchEnd;
    });
  }, [complaints, search, status, startDate, endDate, invalidDateRange]);

  const { total, waiting, processing, completed, rejected } = useMemo(() => {
    let menunggu = 0;
    let diproses = 0;
    let selesai = 0;
    let ditolak = 0;

    for (const item of filtered) {
      if (item.status === "MENUNGGU") menunggu += 1;
      else if (item.status === "DIPROSES") diproses += 1;
      else if (item.status === "SELESAI") selesai += 1;
      else if (item.status === "DITOLAK") ditolak += 1;
    }

    return {
      total: filtered.length,
      waiting: menunggu,
      processing: diproses,
      completed: selesai,
      rejected: ditolak,
    };
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(
    () =>
      filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filtered, currentPage, pageSize]
  );

  const stats = [
    {
      label: "Total pengaduan",
      value: total,
      description: "Seluruh data sesuai filter",
      icon: ClipboardList,
      iconClass: "admin-kpi-card__icon--blue",
    },
    {
      label: "Menunggu",
      value: waiting,
      description: "Belum ditangani",
      icon: Clock,
      iconClass: "admin-kpi-card__icon--amber",
    },
    {
      label: "Diproses",
      value: processing,
      description: "Sedang ditangani",
      icon: Wrench,
      iconClass: "admin-kpi-card__icon--blue",
    },
    {
      label: "Selesai",
      value: completed,
      description: "Penanganan selesai",
      icon: CheckCircle,
      iconClass: "admin-kpi-card__icon--teal",
    },
    {
      label: "Ditolak",
      value: rejected,
      description: "Pengaduan ditolak",
      icon: XCircle,
      iconClass: "admin-kpi-card__icon--maroon",
    },
  ];

  const categories = useMemo(() => {
    const result: Record<string, number> = {};
    filtered.forEach((item) => {
      const name = item.category || "Tidak dikategorikan";
      result[name] = (result[name] || 0) + 1;
    });
    return Object.entries(result).sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  const facilities = useMemo(() => {
    const result: Record<string, number> = {};
    filtered.forEach((item) => {
      const name = item.facility?.name || "Belum terhubung fasilitas";
      result[name] = (result[name] || 0) + 1;
    });
    return Object.entries(result).sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  function resetFilters() {
    setSearch("");
    setStatus("SEMUA");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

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

  async function exportExcel() {
    if (!filtered.length || exporting) return;

    setExporting("excel");
    try {
      const XLSX = await import("xlsx");
      const workbook = XLSX.utils.book_new();

      const detailSheet = XLSX.utils.json_to_sheet(getExportRows());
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

      XLSX.utils.book_append_sheet(workbook, detailSheet, "Data Pengaduan");

      const summaryRows = [
        { Status: "Total Pengaduan", Jumlah: total },
        { Status: "Menunggu", Jumlah: waiting },
        { Status: "Diproses", Jumlah: processing },
        { Status: "Selesai", Jumlah: completed },
        { Status: "Ditolak", Jumlah: rejected },
      ];
      const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
      XLSX.utils.book_append_sheet(workbook, summarySheet, "Ringkasan Status");

      const categorySheet = XLSX.utils.json_to_sheet(
        categories.map(([name, count]) => ({
          Kategori: name,
          "Jumlah Pengaduan": count,
        }))
      );
      XLSX.utils.book_append_sheet(workbook, categorySheet, "Rekap Kategori");

      const facilitySheet = XLSX.utils.json_to_sheet(
        facilities.map(([name, count]) => ({
          Fasilitas: name,
          "Jumlah Pengaduan": count,
        }))
      );
      XLSX.utils.book_append_sheet(workbook, facilitySheet, "Rekap Fasilitas");

      XLSX.writeFile(workbook, "Laporan-Pengaduan-SIPERFA.xlsx");
    } finally {
      setExporting(null);
    }
  }

  async function exportPDF() {
    if (!filtered.length || exporting) return;

    setExporting("pdf");
    try {
      const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);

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
        head: [
          [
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
          ],
        ],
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
          fillColor: [18, 48, 74],
          textColor: 255,
        },
        alternateRowStyles: {
          fillColor: [245, 242, 233],
        },
        theme: "grid",
        margin: {
          left: 10,
          right: 10,
        },
      });

      doc.save("Laporan-Pengaduan-SIPERFA.pdf");
    } finally {
      setExporting(null);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: "17px",
              fontWeight: 700,
              color: "var(--admin-navy)",
            }}
          >
            Ringkasan Laporan
          </h2>
          <p className="admin-panel__sub">
            Statistik dan rekapitulasi pengaduan fasilitas kampus.
          </p>
        </div>

        <span className="admin-date-chip">
          <CalendarDays size={15} aria-hidden="true" />
          <span>{new Date().toLocaleDateString("id-ID")}</span>
        </span>
      </div>

      <section
        className="admin-kpi-grid admin-kpi-grid--5"
        aria-label="Statistik laporan pengaduan"
      >
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="admin-kpi-card">
              <div className="admin-kpi-card__top">
                <span className="admin-kpi-card__label">{item.label}</span>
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
            <h2 className="inline-flex items-center gap-2">
              <Search size={16} color="var(--admin-blue)" aria-hidden="true" />
              Filter Laporan
            </h2>
            <p className="admin-panel__sub">
              Cari dan saring pengaduan berdasarkan kata kunci, status, dan
              periode tanggal.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="admin-field">
            <label htmlFor="admin-report-search">Pencarian</label>
            <div className="admin-search-box" style={{ minWidth: 0 }}>
              <Search size={15} aria-hidden="true" />
              <input
                id="admin-report-search"
                type="text"
                className="admin-input"
                placeholder="Judul, ID, lokasi, pelapor..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="admin-field">
            <label htmlFor="admin-report-status">Status Pengaduan</label>
            <select
              id="admin-report-status"
              className="admin-select"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="SEMUA">Semua Status</option>
              <option value="MENUNGGU">Menunggu</option>
              <option value="DIPROSES">Diproses</option>
              <option value="SELESAI">Selesai</option>
              <option value="DITOLAK">Ditolak</option>
            </select>
          </div>

          <div className="admin-field">
            <label htmlFor="admin-report-start-date">Dari Tanggal</label>
            <input
              id="admin-report-start-date"
              type="date"
              className="admin-input"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="admin-report-end-date">Sampai Tanggal</label>
            <input
              id="admin-report-end-date"
              type="date"
              className="admin-input"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {invalidDateRange ? (
          <p className="admin-alert admin-alert--error mt-4" role="alert">
            Tanggal awal tidak boleh lebih besar daripada tanggal akhir.
          </p>
        ) : null}

        <div
          className="mt-4 pt-4 flex flex-wrap items-center justify-between gap-3"
          style={{ borderTop: "1px solid var(--admin-border)" }}
        >
          <p className="text-xs text-[#737373]">
            Menampilkan{" "}
            <strong className="text-[#12304a]">{filtered.length}</strong> dari{" "}
            <strong className="text-[#12304a]">{complaints.length}</strong>{" "}
            pengaduan.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={resetFilters}
              className="admin-btn admin-btn--secondary"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Reset Filter
            </button>

            <button
              type="button"
              onClick={() => void exportPDF()}
              disabled={!filtered.length || exporting !== null}
              aria-busy={exporting === "pdf"}
              className="admin-btn admin-btn--navy"
            >
              <Download size={14} aria-hidden="true" />
              {exporting === "pdf" ? "Menyiapkan PDF..." : "Download PDF"}
            </button>

            <button
              type="button"
              onClick={() => void exportExcel()}
              disabled={!filtered.length || exporting !== null}
              aria-busy={exporting === "excel"}
              className="admin-btn admin-btn--primary"
            >
              <FileSpreadsheet size={14} aria-hidden="true" />
              {exporting === "excel" ? "Menyiapkan Excel..." : "Export Excel"}
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className="admin-panel">
          <div className="admin-panel__head">
            <div>
              <h2 className="inline-flex items-center gap-2">
                <BarChart3
                  size={16}
                  color="var(--admin-blue)"
                  aria-hidden="true"
                />
                Rekapitulasi Kategori Kerusakan
              </h2>
              <p className="admin-panel__sub">
                Jumlah pengaduan berdasarkan kategori.
              </p>
            </div>
          </div>

          {categories.length === 0 ? (
            <p className="admin-empty-state">Belum ada data kategori.</p>
          ) : (
            <div className="space-y-4">
              {categories.map(([name, count]) => (
                <div key={name}>
                  <div className="mb-1.5 flex justify-between gap-3 text-sm">
                    <span className="font-medium text-[#263238]">{name}</span>
                    <strong className="text-[#12304a] tabular-nums">
                      {count} pengaduan
                    </strong>
                  </div>

                  <div className="admin-bar-track">
                    <div
                      className="admin-bar-fill"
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

        <section className="admin-panel">
          <div className="admin-panel__head">
            <div>
              <h2 className="inline-flex items-center gap-2">
                <Building2
                  size={16}
                  color="var(--admin-teal)"
                  aria-hidden="true"
                />
                Rekapitulasi Fasilitas
              </h2>
              <p className="admin-panel__sub">
                Jumlah pengaduan berdasarkan fasilitas.
              </p>
            </div>
          </div>

          {facilities.length === 0 ? (
            <p className="admin-empty-state">Belum ada data fasilitas.</p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {facilities.map(([name, count]) => (
                <div key={name} className="admin-quick-stat">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Building2
                      size={14}
                      color="var(--admin-teal)"
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate text-[#263238]">{name}</span>
                  </span>
                  <strong className="shrink-0 tabular-nums">{count}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Daftar Laporan Pengaduan</h2>
            <p className="admin-panel__sub">
              Data pengaduan berdasarkan filter yang dipilih.
            </p>
          </div>

          <span className="admin-badge admin-badge--info">
            {filtered.length} Data
          </span>
        </div>

        <div
          className="admin-table-scroll"
          role="region"
          aria-label="Tabel laporan pengaduan"
          tabIndex={0}
        >
          <table className="admin-data-table" style={{ minWidth: "1020px" }}>
            <thead>
              <tr>
                <th scope="col">No</th>
                <th scope="col">Pengaduan</th>
                <th scope="col">Lokasi</th>
                <th scope="col">Fasilitas</th>
                <th scope="col">Pelapor</th>
                <th scope="col">Teknisi</th>
                <th scope="col">Prioritas</th>
                <th scope="col">Status</th>
                <th scope="col">Tanggal</th>
              </tr>
            </thead>

            <tbody>
              {paginated.map((item, index) => (
                <tr key={item.id}>
                  <td style={{ color: "var(--admin-muted)" }}>
                    {(currentPage - 1) * pageSize + index + 1}
                  </td>

                  <td style={{ maxWidth: "230px" }}>
                    <div className="admin-table-title">{item.title}</div>
                    <div className="admin-table-sub">
                      {item.category || "Tanpa kategori"}
                    </div>
                  </td>

                  <td>{item.location}</td>

                  <td>{item.facility?.name || "-"}</td>

                  <td>
                    <div className="admin-table-title">{item.reporter.name}</div>
                    <div className="admin-table-sub">{item.reporter.email}</div>
                  </td>

                  <td>
                    {item.technician?.name || (
                      <span style={{ color: "var(--admin-muted)" }}>
                        Belum ditugaskan
                      </span>
                    )}
                  </td>

                  <td>
                    <span className={priorityBadgeClass(item.priority)}>
                      {item.priority}
                    </span>
                  </td>

                  <td>
                    <span className={statusBadgeClass(item.status)}>
                      {STATUS_LABELS[item.status] || item.status}
                    </span>
                  </td>

                  <td style={{ whiteSpace: "nowrap" }}>
                    {formatDate(item.createdAt)}
                  </td>
                </tr>
              ))}

              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <div className="admin-empty-state">
                      <FileText
                        size={28}
                        style={{ margin: "0 auto", color: "var(--admin-muted)" }}
                        aria-hidden="true"
                      />
                      <strong>Tidak ada data pengaduan</strong>
                      <p>Coba ubah kata kunci atau filter laporan.</p>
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
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="pengaduan"
            variant="admin"
          />
        </div>
      </section>
    </>
  );
}
