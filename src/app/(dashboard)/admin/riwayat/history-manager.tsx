
"use client";

import { useMemo, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

import {
  Search,
  History,
  ClipboardList,
  CheckCircle,
  Clock,
  Wrench,
  X,
  MapPin,
  User,
  CalendarDays,
  FileText,
  Download,
  FileSpreadsheet,
} from "lucide-react";

type ComplaintItem = {
  id: string;
  title: string;
  category: string | null;
  description: string;
  photoUrl: string | null;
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
    name: string;
    location: string;
  } | null;
};

export default function HistoryManager({
  complaints,
}: {
  complaints: ComplaintItem[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("SEMUA");
  const [selected, setSelected] = useState<ComplaintItem | null>(null);

  // FILTER PENCARIAN DAN STATUS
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

  // STATISTIK PENGADUAN
  const total = complaints.length;

  const waiting = complaints.filter(
    (item) => item.status === "MENUNGGU"
  ).length;

  const processing = complaints.filter(
    (item) => item.status === "DIPROSES"
  ).length;

  const completed = complaints.filter(
    (item) => item.status === "SELESAI"
  ).length;

  const rejected = complaints.filter(
    (item) => item.status === "DITOLAK"
  ).length;

  // FORMAT TANGGAL
  function formatDate(date: string) {
    return new Date(date).toLocaleString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // LABEL STATUS
  function statusStyle(value: string) {
    switch (value) {
      case "SELESAI":
        return {
          background: "#dcfce7",
          color: "#166534",
          label: "Selesai",
        };

      case "DIPROSES":
        return {
          background: "#dbeafe",
          color: "#1d4ed8",
          label: "Diproses",
        };

      case "DITOLAK":
        return {
          background: "#fee2e2",
          color: "#991b1b",
          label: "Ditolak",
        };

      default:
        return {
          background: "#fef3c7",
          color: "#92400e",
          label: "Menunggu",
        };
    }
  }

  // EXPORT EXCEL
  function exportExcel() {
    if (filteredComplaints.length === 0) {
      alert("Tidak ada data untuk diekspor.");
      return;
    }

    const rows = filteredComplaints.map((item, index) => ({
      No: index + 1,
      "ID Pengaduan": item.id,
      "Judul Pengaduan": item.title,
      Kategori: item.category || "-",
      Lokasi: item.location,
      Fasilitas: item.facility?.name || "-",
      "Pelapor": item.reporter.name,
      "Email Pelapor": item.reporter.email,
      Teknisi: item.technician?.name || "Belum ditugaskan",
      "Email Teknisi": item.technician?.email || "-",
      Prioritas: item.priority,
      Status: statusStyle(item.status).label,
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

    XLSX.writeFile(
      workbook,
      "Riwayat_Pengaduan_SIPERFA.xlsx"
    );
  }

  // EXPORT PDF
  function exportPDF() {
    if (filteredComplaints.length === 0) {
      alert("Tidak ada data untuk diekspor.");
      return;
    }

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);

    doc.text(
      "LAPORAN RIWAYAT PENGADUAN SIPERFA-PNL",
      14,
      16
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    doc.text(
      `Tanggal cetak: ${new Date().toLocaleString("id-ID")}`,
      14,
      23
    );

    doc.text(
      `Jumlah data: ${filteredComplaints.length}`,
      14,
      29
    );

    doc.text(
      `Filter status: ${
        status === "SEMUA" ? "Semua Status" : statusStyle(status).label
      }`,
      14,
      34
    );

    autoTable(doc, {
      startY: 39,

      head: [[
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
      ]],

      body: filteredComplaints.map((item, index) => [
        index + 1,
        item.title,
        item.category || "-",
        item.location,
        item.reporter.name,
        item.technician?.name || "Belum ditugaskan",
        item.priority,
        statusStyle(item.status).label,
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
        fillColor: [30, 64, 175],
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
  }

  return (
    <>
      {/* STATISTIK */}
      <div className="stats">
        <div className="stat">
          <span>Total Pengaduan</span>
          <strong>{total}</strong>
          <small>Seluruh data pengaduan</small>
        </div>

        <div className="stat">
          <span>Menunggu</span>
          <strong>{waiting}</strong>
          <small>Belum ditangani</small>
        </div>

        <div className="stat">
          <span>Diproses</span>
          <strong>{processing}</strong>
          <small>Sedang diperbaiki</small>
        </div>

        <div className="stat">
          <span>Selesai</span>
          <strong>{completed}</strong>
          <small>Perbaikan selesai</small>
        </div>
      </div>

      {/* ARSIP PENGADUAN */}
      <section className="panel" style={{ marginTop: 22 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 20,
          }}
        >
          <div>
            <h2>
              <History
                size={18}
                style={{
                  verticalAlign: "middle",
                  marginRight: 8,
                }}
              />
              Arsip Pengaduan
            </h2>

            <div className="panel-sub">
              Data diambil langsung dari database SIPERFA-PNL
            </div>
          </div>

          {/* TOMBOL EKSPOR */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <strong style={{ fontSize: 13 }}>
              {filteredComplaints.length} data ditemukan
            </strong>

            <button
              type="button"
              className="btn"
              onClick={exportPDF}
              disabled={filteredComplaints.length === 0}
            >
              <Download size={14} />
              Download PDF
            </button>

            <button
              type="button"
              className="btn"
              onClick={exportExcel}
              disabled={filteredComplaints.length === 0}
            >
              <FileSpreadsheet size={14} />
              Export Excel
            </button>
          </div>
        </div>

        {/* PENCARIAN DAN FILTER */}
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              flex: 1,
              minWidth: 220,
              border: "1px solid #dce3ec",
              borderRadius: 9,
              padding: "0 12px",
              background: "#fff",
            }}
          >
            <Search size={17} color="#718096" />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul, lokasi, pelapor, teknisi..."
              style={{
                width: "100%",
                border: 0,
                outline: "none",
                padding: "12px 0",
                background: "transparent",
                fontSize: 13,
              }}
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={{
              minWidth: 170,
              padding: "11px 12px",
              border: "1px solid #dce3ec",
              borderRadius: 9,
              background: "#fff",
              color: "#334155",
            }}
          >
            <option value="SEMUA">Semua Status</option>
            <option value="MENUNGGU">Menunggu</option>
            <option value="DIPROSES">Diproses</option>
            <option value="SELESAI">Selesai</option>
            <option value="DITOLAK">Ditolak</option>
          </select>
        </div>

        {/* TABEL RIWAYAT */}
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: 850,
              fontSize: 13,
            }}
          >
            <thead>
              <tr
                style={{
                  background: "#f5f7fb",
                  textAlign: "left",
                }}
              >
                {[
                  "Pengaduan",
                  "Pelapor",
                  "Teknisi",
                  "Tanggal",
                  "Status",
                  "Aksi",
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: 13,
                      borderBottom: "1px solid #e5eaf1",
                      color: "#64748b",
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredComplaints.map((item) => {
                const badge = statusStyle(item.status);

                return (
                  <tr key={item.id}>
                    <td
                      style={{
                        padding: 13,
                        borderBottom: "1px solid #edf0f5",
                      }}
                    >
                      <strong>{item.title}</strong>

                      <div
                        style={{
                          color: "#718096",
                          marginTop: 5,
                        }}
                      >
                        {item.category || "Tanpa kategori"}
                      </div>

                      <div
                        style={{
                          color: "#718096",
                          marginTop: 4,
                        }}
                      >
                        <MapPin
                          size={12}
                          style={{ display: "inline" }}
                        />{" "}
                        {item.location}
                      </div>
                    </td>

                    <td
                      style={{
                        padding: 13,
                        borderBottom: "1px solid #edf0f5",
                      }}
                    >
                      {item.reporter.name}

                      <div
                        style={{
                          color: "#718096",
                          marginTop: 4,
                        }}
                      >
                        {item.reporter.email}
                      </div>
                    </td>

                    <td
                      style={{
                        padding: 13,
                        borderBottom: "1px solid #edf0f5",
                      }}
                    >
                      {item.technician?.name || "Belum ditugaskan"}
                    </td>

                    <td
                      style={{
                        padding: 13,
                        borderBottom: "1px solid #edf0f5",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {new Date(item.createdAt).toLocaleDateString(
                        "id-ID"
                      )}
                    </td>

                    <td
                      style={{
                        padding: 13,
                        borderBottom: "1px solid #edf0f5",
                      }}
                    >
                      <span
                        style={{
                          background: badge.background,
                          color: badge.color,
                          padding: "5px 9px",
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {badge.label}
                      </span>
                    </td>

                    <td
                      style={{
                        padding: 13,
                        borderBottom: "1px solid #edf0f5",
                      }}
                    >
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setSelected(item)}
                      >
                        <FileText size={14} />
                        Detail
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredComplaints.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    style={{
                      textAlign: "center",
                      padding: 35,
                      color: "#718096",
                    }}
                  >
                    Tidak ada riwayat pengaduan yang sesuai.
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
          onClick={() => setSelected(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(15,23,42,.55)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: 14,
              width: "100%",
              maxWidth: 720,
              maxHeight: "90vh",
              overflowY: "auto",
              padding: 24,
              boxShadow: "0 20px 60px rgba(0,0,0,.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
              }}
            >
              <div>
                <div className="eyebrow">DETAIL ARSIP</div>
                <h2 style={{ margin: 0 }}>
                  Detail Pengaduan
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                style={{
                  border: 0,
                  background: "#f1f5f9",
                  borderRadius: 8,
                  padding: 8,
                  cursor: "pointer",
                }}
              >
                <X size={20} />
              </button>
            </div>

            <h3>{selected.title}</h3>

            <p style={{ color: "#64748b", fontSize: 13 }}>
              {selected.category || "Tanpa kategori"} •{" "}
              {selected.location}
            </p>

            <div style={{ margin: "16px 0" }}>
              <span
                style={{
                  background: statusStyle(selected.status).background,
                  color: statusStyle(selected.status).color,
                  padding: "6px 12px",
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {statusStyle(selected.status).label}
              </span>
            </div>

            {/* INFORMASI PENGADUAN */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit,minmax(210px,1fr))",
                gap: 14,
                marginBottom: 20,
              }}
            >
              <div>
                <small style={{ color: "#718096" }}>
                  <User size={13} /> Pelapor
                </small>

                <p>{selected.reporter.name}</p>
                <small>{selected.reporter.email}</small>
              </div>

              <div>
                <small style={{ color: "#718096" }}>
                  <Wrench size={13} /> Teknisi
                </small>

                <p>
                  {selected.technician?.name || "Belum ditugaskan"}
                </p>

                {selected.technician && (
                  <small>{selected.technician.email}</small>
                )}
              </div>

              <div>
                <small style={{ color: "#718096" }}>
                  <CalendarDays size={13} /> Tanggal Pengaduan
                </small>

                <p>{formatDate(selected.createdAt)}</p>
              </div>

              <div>
                <small style={{ color: "#718096" }}>
                  <Clock size={13} /> Terakhir Diperbarui
                </small>

                <p>{formatDate(selected.updatedAt)}</p>
              </div>
            </div>

            <hr
              style={{
                border: 0,
                borderTop: "1px solid #e5eaf1",
              }}
            />

            {/* DESKRIPSI */}
            <h4>Deskripsi Pengaduan</h4>

            <p
              style={{
                whiteSpace: "pre-wrap",
                lineHeight: 1.7,
              }}
            >
              {selected.description}
            </p>

            {/* FOTO */}
            {selected.photoUrl && (
              <div style={{ margin: "16px 0" }}>
                <h4>Foto Pengaduan</h4>

                <a
                  href={selected.photoUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Lihat foto pengaduan
                </a>
              </div>
            )}

            {/* TANGGAPAN ADMIN */}
            <h4>
              <ClipboardList
                size={15}
                style={{
                  verticalAlign: "middle",
                  marginRight: 6,
                }}
              />
              Tanggapan Administrator
            </h4>

            <div
              style={{
                background: "#f8fafc",
                borderRadius: 9,
                padding: 14,
                fontSize: 13,
                lineHeight: 1.7,
                whiteSpace: "pre-wrap",
              }}
            >
              {selected.response ||
                "Belum ada tanggapan administrator."}
            </div>

            {/* LAPORAN TEKNISI */}
            <h4>
              <CheckCircle
                size={15}
                style={{
                  verticalAlign: "middle",
                  marginRight: 6,
                }}
              />
              Laporan Hasil Perbaikan Teknisi
            </h4>

            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: 9,
                padding: 14,
                fontSize: 13,
                lineHeight: 1.7,
                whiteSpace: "pre-wrap",
              }}
            >
              {selected.technicianReport ||
                "Teknisi belum mengirimkan laporan hasil perbaikan."}
            </div>

            <div
              style={{
                marginTop: 20,
                textAlign: "right",
              }}
            >
              <button
                type="button"
                className="btn"
                onClick={() => setSelected(null)}
              >
                Tutup Detail
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
