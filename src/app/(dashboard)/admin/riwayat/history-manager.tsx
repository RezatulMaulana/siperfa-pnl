"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import BeforeAfterComparison from "@/components/before-after-comparison";
import PaginationControls from "@/components/pagination-controls";
import {
  resolveBeforeMediaFallback,
  type ComplaintMediaItem,
} from "@/lib/complaint-media-types";

import {
  CalendarDays,
  CheckCircle,
  ClipboardList,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  MapPin,
  RotateCcw,
  Search,
  User,
  Wrench,
  X,
} from "lucide-react";

type ComplaintItem = {
  id: string;
  title: string;
  category: string | null;
  description: string;
  photoUrl: string | null;
  videoUrl: string | null;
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
    role?: string;
  };

  technician: {
    id: string;
    name: string;
    email: string;
  } | null;

  facility: {
    name: string;
    location: string;
  } | null;

  beforeMedia?: ComplaintMediaItem[];
  afterMedia?: ComplaintMediaItem[];
};

const statusLabelMap: Record<string, string> = {
  MENUNGGU: "Menunggu",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

function getStatusLabel(value: string) {
  return statusLabelMap[value] || value;
}

function getStatusBadgeClass(value: string) {
  return `admin-badge admin-badge--${value.toLowerCase()}`;
}

export default function HistoryManager({
  complaints,
}: {
  complaints: ComplaintItem[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [exporting, setExporting] = useState<"pdf" | "excel" | null>(null);
  const [selected, setSelected] = useState<ComplaintItem | null>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const detailCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (!dialog) return;

    if (selected && !dialog.open) {
      dialog.showModal();
      detailCloseRef.current?.focus();
    } else if (!selected && dialog.open) {
      dialog.close();
    }
  }, [selected]);

  const filteredComplaints = useMemo(() => {
    return complaints.filter((item) => {
      const keyword = search.toLowerCase().trim();

      const matchesSearch =
        item.title.toLowerCase().includes(keyword) ||
        item.location.toLowerCase().includes(keyword) ||
        item.reporter.name.toLowerCase().includes(keyword) ||
        item.reporter.email.toLowerCase().includes(keyword) ||
        (item.technician?.name || "").toLowerCase().includes(keyword);

      const matchesStatus =
        status === "SEMUA" || item.status === status;

      return matchesSearch && matchesStatus;
    });
  }, [complaints, search, status]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredComplaints.length / pageSize)
  );
  const currentPage = Math.min(page, totalPages);
  const paginatedComplaints = useMemo(
    () =>
      filteredComplaints.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
      ),
    [filteredComplaints, currentPage, pageSize]
  );

  const { total, waiting, processing, completed } = useMemo(() => {
    let menunggu = 0;
    let diproses = 0;
    let selesai = 0;

    for (const item of complaints) {
      if (item.status === "MENUNGGU") menunggu += 1;
      else if (item.status === "DIPROSES") diproses += 1;
      else if (item.status === "SELESAI") selesai += 1;
    }

    return {
      total: complaints.length,
      waiting: menunggu,
      processing: diproses,
      completed: selesai,
    };
  }, [complaints]);

  function formatDate(date: string) {
    return new Date(date).toLocaleString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  async function exportExcel() {
    if (filteredComplaints.length === 0 || exporting) {
      return;
    }

    setExporting("excel");
    try {
      const XLSX = await import("xlsx");

      const rows = filteredComplaints.map((item, index) => ({
        No: index + 1,
        "ID Pengaduan": item.id,
        "Judul Pengaduan": item.title,
        Kategori: item.category || "-",
        Lokasi: item.location,
        Fasilitas: item.facility?.name || "-",
        Pelapor: item.reporter.name,
        "Email Pelapor": item.reporter.email,
        Teknisi: item.technician?.name || "Belum ditugaskan",
        "Email Teknisi": item.technician?.email || "-",
        Prioritas: item.priority,
        Status: getStatusLabel(item.status),
        "Tanggal Pengaduan": formatDate(item.createdAt),
        "Terakhir Diperbarui": formatDate(item.updatedAt),
        Deskripsi: item.description,
        "Tanggapan Administrator": item.response || "-",
        "Laporan Hasil Perbaikan": item.technicianReport || "-",
      }));

      const worksheet = XLSX.utils.json_to_sheet(rows);

      worksheet["!cols"] = [
        { wch: 6 },
        { wch: 25 },
        { wch: 30 },
        { wch: 18 },
        { wch: 30 },
        { wch: 25 },
        { wch: 22 },
        { wch: 30 },
        { wch: 22 },
        { wch: 30 },
        { wch: 12 },
        { wch: 15 },
        { wch: 25 },
        { wch: 25 },
        { wch: 50 },
        { wch: 50 },
        { wch: 60 },
      ];

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Riwayat Pengaduan"
      );

      XLSX.writeFile(workbook, "Riwayat_Pengaduan_SIPERFA.xlsx");
    } finally {
      setExporting(null);
    }
  }

  async function exportPDF() {
    if (filteredComplaints.length === 0 || exporting) {
      return;
    }

    setExporting("pdf");
    try {
      const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);

      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("LAPORAN RIWAYAT PENGADUAN SIPERFA-PNL", 14, 16);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text(`Tanggal cetak: ${new Date().toLocaleString("id-ID")}`, 14, 23);
      doc.text(`Jumlah data: ${filteredComplaints.length}`, 14, 29);
      doc.text(
        `Filter status: ${
          status === "SEMUA" ? "Semua Status" : getStatusLabel(status)
        }`,
        14,
        34
      );

      autoTable(doc, {
        startY: 39,
        head: [
          [
            "No",
            "Pengaduan",
            "Kategori",
            "Lokasi",
            "Pelapor",
            "Teknisi",
            "Prioritas",
            "Status",
            "Tanggal",
            "Laporan Teknisi",
          ],
        ],
        body: filteredComplaints.map((item, index) => [
          index + 1,
          item.title,
          item.category || "-",
          item.location,
          item.reporter.name,
          item.technician?.name || "Belum ditugaskan",
          item.priority,
          getStatusLabel(item.status),
          new Date(item.createdAt).toLocaleDateString("id-ID"),
          item.technicianReport || "Belum ada laporan",
        ]),
        styles: {
          fontSize: 7,
          cellPadding: 2,
          overflow: "linebreak",
          valign: "middle",
        },
        headStyles: {
          fillColor: [18, 48, 74],
          textColor: 255,
          fontStyle: "bold",
        },
        columnStyles: {
          0: { cellWidth: 9 },
          1: { cellWidth: 32 },
          2: { cellWidth: 20 },
          3: { cellWidth: 32 },
          4: { cellWidth: 25 },
          5: { cellWidth: 25 },
          6: { cellWidth: 17 },
          7: { cellWidth: 18 },
          8: { cellWidth: 22 },
          9: { cellWidth: 65 },
        },
        margin: {
          top: 39,
          left: 10,
          right: 10,
          bottom: 15,
        },
        didDrawPage: () => {
          const pageNumber = doc.getNumberOfPages();
          doc.setFontSize(8);
          doc.text(
            `SIPERFA-PNL | Halaman ${pageNumber}`,
            14,
            doc.internal.pageSize.height - 7
          );
        },
      });

      doc.save("Riwayat_Pengaduan_SIPERFA.pdf");
    } finally {
      setExporting(null);
    }
  }

  const statItems = [
    {
      label: "Total pengaduan",
      value: total,
      meta: "Seluruh data pengaduan",
      dotClass: "",
    },
    {
      label: "Menunggu",
      value: waiting,
      meta: "Belum ditangani",
      dotClass: "admin-kpi-card__dot--amber",
    },
    {
      label: "Diproses",
      value: processing,
      meta: "Sedang diperbaiki",
      dotClass: "admin-kpi-card__dot--blue",
    },
    {
      label: "Selesai",
      value: completed,
      meta: "Perbaikan selesai",
      dotClass: "admin-kpi-card__dot--teal",
    },
  ];

  const hasActiveFilter = Boolean(search.trim()) || status !== "SEMUA";

  return (
    <>
      <section className="admin-kpi-grid admin-kpi-grid--4" aria-label="Statistik riwayat pengaduan">
        {statItems.map((item) => (
          <div className="admin-kpi-card" key={item.label}>
            <div className="admin-kpi-card__top">
              <span className="admin-kpi-card__label">{item.label}</span>
              <span
                className={`admin-kpi-card__dot ${item.dotClass}`}
                aria-hidden="true"
              />
            </div>
            <p className="admin-kpi-card__value">{item.value}</p>
            <p className="admin-kpi-card__meta">{item.meta}</p>
          </div>
        ))}
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2 className="inline-flex items-center gap-2">
              <History size={17} color="var(--admin-navy)" aria-hidden="true" />
              Arsip Pengaduan
            </h2>
            <p className="admin-panel__sub">
              Data diambil langsung dari database SIPERFA-PNL ({filteredComplaints.length} data ditemukan).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="admin-btn admin-btn--navy"
              onClick={() => void exportPDF()}
              disabled={filteredComplaints.length === 0 || exporting !== null}
              aria-busy={exporting === "pdf"}
            >
              <Download size={14} aria-hidden="true" />
              {exporting === "pdf" ? "Menyiapkan PDF..." : "Download PDF"}
            </button>

            <button
              type="button"
              className="admin-btn admin-btn--primary"
              onClick={() => void exportExcel()}
              disabled={filteredComplaints.length === 0 || exporting !== null}
              aria-busy={exporting === "excel"}
            >
              <FileSpreadsheet size={14} aria-hidden="true" />
              {exporting === "excel" ? "Menyiapkan Excel..." : "Export Excel"}
            </button>
          </div>
        </div>

        <p role="status" aria-live="polite" className="admin-visually-hidden">
          {filteredComplaints.length === 0
            ? "Tidak ada data yang dapat diekspor dengan filter saat ini."
            : `${filteredComplaints.length} data riwayat siap ditampilkan.`}
        </p>

        <div className="admin-toolbar">
          <div className="admin-search-box">
            <Search size={16} aria-hidden="true" />
            <label className="admin-visually-hidden" htmlFor="admin-history-search">
              Cari judul, lokasi, pelapor, atau teknisi
            </label>
            <input
              id="admin-history-search"
              type="search"
              className="admin-input"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari judul, lokasi, pelapor, teknisi..."
            />
          </div>

          <label className="admin-visually-hidden" htmlFor="admin-history-status">
            Filter berdasarkan status
          </label>
          <select
            id="admin-history-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="admin-select admin-select--auto"
          >
            <option value="SEMUA">Semua Status</option>
            <option value="MENUNGGU">Menunggu</option>
            <option value="DIPROSES">Diproses</option>
            <option value="SELESAI">Selesai</option>
            <option value="DITOLAK">Ditolak</option>
          </select>

          {hasActiveFilter ? (
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => {
                setSearch("");
                setStatus("SEMUA");
                setPage(1);
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset
            </button>
          ) : null}
        </div>

        <div
          className="admin-table-scroll"
          role="region"
          aria-label="Tabel riwayat pengaduan"
          tabIndex={0}
        >
          <table className="admin-data-table" style={{ minWidth: "850px" }}>
            <thead>
              <tr>
                <th scope="col">Pengaduan</th>
                <th scope="col">Pelapor</th>
                <th scope="col">Teknisi</th>
                <th scope="col">Tanggal</th>
                <th scope="col">Status</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {paginatedComplaints.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="admin-table-title">{item.title}</div>
                    <div className="admin-table-sub">
                      {item.category || "Tanpa kategori"}
                    </div>
                    <div className="admin-table-sub inline-flex items-center gap-1 mt-0.5">
                      <MapPin size={12} aria-hidden="true" />
                      <span>{item.location}</span>
                    </div>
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
                    {new Date(item.createdAt).toLocaleDateString("id-ID")}
                  </td>

                  <td>
                    <span className={getStatusBadgeClass(item.status)}>
                      {getStatusLabel(item.status)}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="admin-btn admin-btn--navy admin-btn--sm"
                      onClick={() => setSelected(item)}
                      aria-label={`Lihat detail pengaduan ${item.title}`}
                    >
                      <FileText size={14} aria-hidden="true" />
                      Detail
                    </button>
                  </td>
                </tr>
              ))}

              {filteredComplaints.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="admin-empty-state">
                      <strong>
                        {complaints.length === 0
                          ? "Belum ada riwayat pengaduan"
                          : "Tidak ada riwayat pengaduan yang sesuai filter"}
                      </strong>
                      <p>
                        {complaints.length === 0
                          ? "Riwayat pengaduan yang masuk ke sistem akan muncul di sini."
                          : "Ubah kata kunci pencarian atau pilih status lain."}
                      </p>
                      {complaints.length > 0 && hasActiveFilter ? (
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm mt-3"
                          onClick={() => {
                            setSearch("");
                            setStatus("SEMUA");
                            setPage(1);
                          }}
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
            totalItems={filteredComplaints.length}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="riwayat"
            variant="admin"
          />
        </div>
      </section>

      <dialog
        ref={detailDialogRef}
        aria-labelledby="admin-history-detail-title"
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
                <p className="admin-eyebrow">Detail Arsip</p>
                <h2 id="admin-history-detail-title">Detail Pengaduan</h2>
                <p>
                  {selected.category || "Tanpa kategori"} · {selected.location}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                ref={detailCloseRef}
                aria-label="Tutup detail pengaduan"
                className="admin-icon-btn"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="admin-dialog__body">
              <div>
                <h3
                  style={{
                    margin: "0 0 8px",
                    fontSize: "16px",
                    fontWeight: 700,
                    color: "var(--admin-navy)",
                  }}
                >
                  {selected.title}
                </h3>
                <span className={getStatusBadgeClass(selected.status)}>
                  {getStatusLabel(selected.status)}
                </span>
              </div>

              <div className="admin-detail-grid">
                <div className="admin-detail-cell">
                  <span className="admin-detail-cell__label inline-flex items-center gap-1">
                    <User size={12} aria-hidden="true" /> Pelapor
                  </span>
                  <span className="admin-detail-cell__value">
                    {selected.reporter.name}
                  </span>
                  <span className="admin-table-sub">{selected.reporter.email}</span>
                </div>

                <div className="admin-detail-cell">
                  <span className="admin-detail-cell__label inline-flex items-center gap-1">
                    <Wrench size={12} aria-hidden="true" /> Teknisi
                  </span>
                  <span className="admin-detail-cell__value">
                    {selected.technician?.name || "Belum ditugaskan"}
                  </span>
                  {selected.technician ? (
                    <span className="admin-table-sub">
                      {selected.technician.email}
                    </span>
                  ) : null}
                </div>

                <div className="admin-detail-cell">
                  <span className="admin-detail-cell__label inline-flex items-center gap-1">
                    <CalendarDays size={12} aria-hidden="true" /> Tanggal Pengaduan
                  </span>
                  <span className="admin-detail-cell__value">
                    {formatDate(selected.createdAt)}
                  </span>
                </div>

                <div className="admin-detail-cell">
                  <span className="admin-detail-cell__label inline-flex items-center gap-1">
                    <Clock size={12} aria-hidden="true" /> Terakhir Diperbarui
                  </span>
                  <span className="admin-detail-cell__value">
                    {formatDate(selected.updatedAt)}
                  </span>
                </div>
              </div>

              <div>
                <p className="admin-detail-cell__label mb-1.5">
                  Deskripsi Pengaduan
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

              <div>
                <p className="admin-detail-cell__label mb-1.5 inline-flex items-center gap-1">
                  <ClipboardList size={12} aria-hidden="true" />
                  Tanggapan Administrator
                </p>
                <div className="admin-surface-note">
                  {selected.response || "Belum ada tanggapan administrator."}
                </div>
              </div>

              <div>
                <p className="admin-detail-cell__label mb-1.5 inline-flex items-center gap-1">
                  <CheckCircle size={12} aria-hidden="true" />
                  Laporan Hasil Perbaikan Teknisi
                </p>
                <div
                  className="admin-surface-note"
                  style={{
                    background: "#edf8f6",
                    borderColor: "#bee3e2",
                  }}
                >
                  {selected.technicianReport ||
                    "Teknisi belum mengirimkan laporan hasil perbaikan."}
                </div>
              </div>
            </div>

            <div className="admin-dialog__footer">
              <button
                type="button"
                className="admin-btn admin-btn--navy"
                onClick={() => setSelected(null)}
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
