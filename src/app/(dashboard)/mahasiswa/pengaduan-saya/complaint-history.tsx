
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  MapPin,
  CalendarDays,
  User,
  Wrench,
  MessageSquare,
  Image as ImageIcon,
  Plus,
  History,
  RefreshCw,
} from "lucide-react";

type ActivityItem = {
  id: string;
  title: string;
  description: string;
  type: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
};

type ComplaintItem = {
  id: string;
  databaseId: string;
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
  technicianName: string | null;
  createdAt: string;
  updatedAt: string;
  activities: ActivityItem[];
};

const statusLabels: Record<string, string> = {
  MENUNGGU: "Menunggu",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

const statusColors: Record<
  string,
  { color: string; background: string }
> = {
  MENUNGGU: { color: "#a16207", background: "#fef3c7" },
  DIPROSES: { color: "#1d4ed8", background: "#dbeafe" },
  SELESAI: { color: "#15803d", background: "#dcfce7" },
  DITOLAK: { color: "#b91c1c", background: "#fee2e2" },
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function ComplaintHistory({
  items,
}: {
  items: ComplaintItem[];
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("SEMUA");
  const [selected, setSelected] = useState<ComplaintItem | null>(null);

  // Membuka detail pengaduan dari tautan notifikasi.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const complaintId = params.get("pengaduan");
    const notificationId = params.get("notifikasi");

    if (!complaintId) return;

    const complaint = items.find(
      (item) => item.databaseId === complaintId
    );

    if (!complaint) return;

    setSelected(complaint);

    if (notificationId) {
      fetch("/api/notifikasi", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          notificationId,
        }),
      }).catch((error) => {
        console.error("Gagal menandai notifikasi:", error);
      });
    }

    window.history.replaceState(
      {},
      "",
      window.location.pathname
    );
  }, [items]);

  // Statistik pengaduan.
  const counts = useMemo(
    () => ({
      SEMUA: items.length,
      MENUNGGU: items.filter(
        (item) => item.status === "MENUNGGU"
      ).length,
      DIPROSES: items.filter(
        (item) => item.status === "DIPROSES"
      ).length,
      SELESAI: items.filter(
        (item) => item.status === "SELESAI"
      ).length,
      DITOLAK: items.filter(
        (item) => item.status === "DITOLAK"
      ).length,
    }),
    [items]
  );

  // Pencarian dan filter.
  const filteredItems = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return items.filter((item) => {
      const matchesStatus =
        filter === "SEMUA" || item.status === filter;

      const matchesSearch =
        !keyword ||
        item.title.toLowerCase().includes(keyword) ||
        item.location.toLowerCase().includes(keyword) ||
        (item.category ?? "").toLowerCase().includes(keyword) ||
        item.id.toLowerCase().includes(keyword);

      return matchesStatus && matchesSearch;
    });
  }, [items, filter, search]);

  const tabs = [
    { value: "SEMUA", label: "Semua" },
    { value: "MENUNGGU", label: "Menunggu" },
    { value: "DIPROSES", label: "Diproses" },
    { value: "SELESAI", label: "Selesai" },
    { value: "DITOLAK", label: "Ditolak" },
  ];

  const statistics = [
    {
      label: "Total Pengaduan",
      value: counts.SEMUA,
      icon: ClipboardList,
      color: "#2563eb",
      background: "#eff6ff",
    },
    {
      label: "Menunggu",
      value: counts.MENUNGGU,
      icon: Clock,
      color: "#d97706",
      background: "#fffbeb",
    },
    {
      label: "Diproses",
      value: counts.DIPROSES,
      icon: Wrench,
      color: "#2563eb",
      background: "#eff6ff",
    },
    {
      label: "Selesai",
      value: counts.SELESAI,
      icon: CheckCircle2,
      color: "#16a34a",
      background: "#f0fdf4",
    },
    {
      label: "Ditolak",
      value: counts.DITOLAK,
      icon: XCircle,
      color: "#dc2626",
      background: "#fef2f2",
    },
  ];

  return (
    <>
      {/* STATISTIK */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(145px, 1fr))",
          gap: 14,
          marginBottom: 22,
        }}
      >
        {statistics.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              style={{
                background: "#fff",
                border: "1px solid #e5eaf2",
                borderRadius: 14,
                padding: 17,
                boxShadow: "0 2px 8px rgba(15,23,42,0.035)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <span style={{ color: "#64748b", fontSize: 12 }}>
                  {stat.label}
                </span>

                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: stat.background,
                  }}
                >
                  <Icon size={18} color={stat.color} />
                </span>
              </div>

              <div
                style={{
                  fontSize: 27,
                  fontWeight: 750,
                  color: "#142d4e",
                  marginTop: 9,
                }}
              >
                {stat.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* RIWAYAT PENGADUAN */}
      <section className="panel">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 18,
          }}
        >
          <div>
            <h2>Riwayat Pengaduan</h2>
            <div className="panel-sub">
              Cari dan pantau perkembangan laporan fasilitas Anda.
            </div>
          </div>

          <a
            href="/mahasiswa/buat-pengaduan"
            className="btn"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              textDecoration: "none",
            }}
          >
            <Plus size={17} />
            Buat Pengaduan
          </a>
        </div>

        {/* PENCARIAN */}
        <div
          style={{
            position: "relative",
            marginBottom: 17,
            maxWidth: 440,
          }}
        >
          <Search
            size={18}
            color="#94a3b8"
            style={{
              position: "absolute",
              left: 13,
              top: 13,
            }}
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari judul, lokasi, kategori, atau ID..."
            style={{
              width: "100%",
              height: 44,
              border: "1px solid #dbe3ee",
              borderRadius: 10,
              padding: "0 13px 0 40px",
              outlineColor: "#2563eb",
              background: "#fff",
              color: "#142d4e",
              fontSize: 13,
            }}
          />
        </div>

        {/* FILTER STATUS */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 18,
          }}
        >
          {tabs.map((tab) => {
            const active = filter === tab.value;

            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilter(tab.value)}
                style={{
                  border: active
                    ? "1px solid #2563eb"
                    : "1px solid #e2e8f0",
                  background: active ? "#eff6ff" : "#fff",
                  color: active ? "#1d4ed8" : "#64748b",
                  borderRadius: 9,
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 650,
                  cursor: "pointer",
                }}
              >
                {tab.label} (
                {counts[tab.value as keyof typeof counts]})
              </button>
            );
          })}
        </div>

        {/* TABEL */}
        {filteredItems.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "42px 15px",
              color: "#64748b",
            }}
          >
            <ClipboardList
              size={38}
              style={{
                margin: "0 auto 12px",
                color: "#94a3b8",
              }}
            />

            <div style={{ fontWeight: 700, color: "#334155" }}>
              {items.length === 0
                ? "Belum ada pengaduan"
                : "Pengaduan tidak ditemukan"}
            </div>

            <p style={{ fontSize: 13, marginTop: 6 }}>
              {items.length === 0
                ? "Silakan buat pengaduan jika menemukan fasilitas kampus yang bermasalah."
                : "Coba gunakan kata kunci atau filter status yang berbeda."}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: 650,
                fontSize: 13,
              }}
            >
              <thead>
                <tr style={{ background: "#f8fafc", color: "#64748b" }}>
                  {[
                    "ID / Tanggal",
                    "Pengaduan",
                    "Lokasi",
                    "Prioritas",
                    "Status",
                    "Detail",
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        textAlign: "left",
                        padding: "12px 10px",
                        borderBottom: "1px solid #e2e8f0",
                        fontWeight: 650,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredItems.map((item) => {
                  const statusStyle =
                    statusColors[item.status] ?? statusColors.MENUNGGU;

                  return (
                    <tr key={item.databaseId}>
                      <td
                        style={{
                          padding: "14px 10px",
                          borderBottom: "1px solid #edf1f6",
                          whiteSpace: "nowrap",
                        }}
                      >
                        <div style={{ fontWeight: 700, color: "#1e3a5f" }}>
                          #{item.id}
                        </div>

                        <div
                          style={{
                            color: "#94a3b8",
                            fontSize: 11,
                            marginTop: 4,
                          }}
                        >
                          {formatDate(item.createdAt)}
                        </div>
                      </td>

                      <td
                        style={{
                          padding: "14px 10px",
                          borderBottom: "1px solid #edf1f6",
                        }}
                      >
                        <div style={{ fontWeight: 650, color: "#243b53" }}>
                          {item.title}
                        </div>

                        <div
                          style={{
                            color: "#94a3b8",
                            fontSize: 11,
                            marginTop: 4,
                          }}
                        >
                          {item.category || "Tanpa kategori"}
                        </div>
                      </td>

                      <td
                        style={{
                          padding: "14px 10px",
                          borderBottom: "1px solid #edf1f6",
                          color: "#64748b",
                        }}
                      >
                        {item.location}
                      </td>

                      <td
                        style={{
                          padding: "14px 10px",
                          borderBottom: "1px solid #edf1f6",
                          color: "#64748b",
                        }}
                      >
                        {item.priority}
                      </td>

                      <td
                        style={{
                          padding: "14px 10px",
                          borderBottom: "1px solid #edf1f6",
                        }}
                      >
                        <span
                          style={{
                            color: statusStyle.color,
                            background: statusStyle.background,
                            borderRadius: 20,
                            padding: "5px 9px",
                            fontSize: 11,
                            fontWeight: 700,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {statusLabels[item.status] ?? item.status}
                        </span>
                      </td>

                      <td
                        style={{
                          padding: "14px 10px",
                          borderBottom: "1px solid #edf1f6",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setSelected(item)}
                          title="Lihat detail pengaduan"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            border: "1px solid #bfdbfe",
                            color: "#1d4ed8",
                            background: "#eff6ff",
                            borderRadius: 8,
                            padding: "7px 10px",
                            cursor: "pointer",
                            fontSize: 12,
                            fontWeight: 650,
                          }}
                        >
                          <Eye size={15} />
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div
          style={{
            marginTop: 14,
            color: "#94a3b8",
            fontSize: 12,
          }}
        >
          Menampilkan {filteredItems.length} dari {items.length} pengaduan.
        </div>
      </section>

      {/* MODAL DETAIL */}
      {selected && (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelected(null);
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(15,23,42,0.55)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 720,
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#fff",
              borderRadius: 16,
              padding: 23,
              boxShadow: "0 20px 60px rgba(15,23,42,0.2)",
            }}
          >
            {/* HEADER MODAL */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 12,
                marginBottom: 18,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 11,
                    color: "#2563eb",
                    fontWeight: 750,
                    letterSpacing: 1,
                  }}
                >
                  DETAIL PENGADUAN #{selected.id}
                </div>

                <h2
                  style={{
                    color: "#142d4e",
                    fontSize: 20,
                    marginTop: 7,
                    fontWeight: 750,
                  }}
                >
                  {selected.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Tutup detail"
                style={{
                  border: 0,
                  background: "#f1f5f9",
                  borderRadius: 9,
                  padding: 8,
                  cursor: "pointer",
                  color: "#475569",
                }}
              >
                <X size={19} />
              </button>
            </div>

            {/* STATUS DAN PRIORITAS */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                marginBottom: 18,
              }}
            >
              <span
                style={{
                  background:
                    (statusColors[selected.status] ?? statusColors.MENUNGGU)
                      .background,
                  color:
                    (statusColors[selected.status] ?? statusColors.MENUNGGU)
                      .color,
                  padding: "6px 11px",
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {statusLabels[selected.status] ?? selected.status}
              </span>

              <span
                style={{
                  background: "#f1f5f9",
                  color: "#475569",
                  padding: "6px 11px",
                  borderRadius: 20,
                  fontSize: 12,
                }}
              >
                Prioritas: {selected.priority}
              </span>
            </div>

            {/* INFORMASI PENGADUAN */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(190px, 1fr))",
                gap: 13,
                marginBottom: 18,
              }}
            >
              <DetailInfo
                icon={<MapPin size={16} />}
                label="Lokasi"
                value={selected.location}
              />

              <DetailInfo
                icon={<ClipboardList size={16} />}
                label="Kategori"
                value={selected.category || "Tidak disebutkan"}
              />

              <DetailInfo
                icon={<CalendarDays size={16} />}
                label="Tanggal laporan"
                value={formatDate(selected.createdAt)}
              />

              <DetailInfo
                icon={<User size={16} />}
                label="Teknisi"
                value={selected.technicianName || "Belum ditugaskan"}
              />
            </div>

            {/* DESKRIPSI */}
            <DetailSection title="Deskripsi Pengaduan">
              <p
                style={{
                  whiteSpace: "pre-wrap",
                  color: "#475569",
                  lineHeight: 1.7,
                  fontSize: 13,
                }}
              >
                {selected.description}
              </p>
            </DetailSection>

            {/* FOTO */}
            {selected.photoUrl && (
              <DetailSection title="Foto Bukti">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    marginBottom: 9,
                    color: "#64748b",
                    fontSize: 12,
                  }}
                >
                  <ImageIcon size={15} />
                  Foto yang dilampirkan pada laporan
                </div>

                <a
                  href={selected.photoUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <img
                    src={selected.photoUrl}
                    alt="Foto bukti pengaduan"
                    style={{
                      width: "100%",
                      maxHeight: 300,
                      objectFit: "contain",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: 10,
                    }}
                  />
                </a>
              </DetailSection>
            )}

            {/* VIDEO BUKTI */}
{selected.videoUrl && (
  <DetailSection title="Video Bukti">
    <div
      style={{
        marginBottom: 9,
        color: "#64748b",
        fontSize: 12,
      }}
    >
      Video yang dilampirkan pada laporan
    </div>

    <video
      controls
      preload="metadata"
      playsInline
      style={{
        width: "100%",
        maxHeight: 360,
        background: "#0f172a",
        borderRadius: 10,
        border: "1px solid #e2e8f0",
      }}
    >
      <source src={selected.videoUrl} />
      Browser kamu tidak mendukung pemutaran video.
    </video>
  </DetailSection>
)}

            {/* TANGGAPAN ADMIN */}
            <DetailSection title="Tanggapan Admin">
              <div
                style={{
                  display: "flex",
                  gap: 9,
                  color: "#475569",
                  fontSize: 13,
                  lineHeight: 1.7,
                }}
              >
                <MessageSquare
                  size={17}
                  color="#2563eb"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />

                <span style={{ whiteSpace: "pre-wrap" }}>
                  {selected.response ||
                    "Belum ada tanggapan dari admin."}
                </span>
              </div>
            </DetailSection>

            {/* LAPORAN TEKNISI */}
            <DetailSection title="Laporan Teknisi">
              <div
                style={{
                  display: "flex",
                  gap: 9,
                  color: "#475569",
                  fontSize: 13,
                  lineHeight: 1.7,
                }}
              >
                <Wrench
                  size={17}
                  color="#2563eb"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />

                <span style={{ whiteSpace: "pre-wrap" }}>
                  {selected.technicianReport ||
                    "Belum ada laporan pengerjaan dari teknisi."}
                </span>
              </div>
            </DetailSection>

            {/* TIMELINE AKTIVITAS */}
            <DetailSection title="Riwayat Aktivitas Pengaduan">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  color: "#64748b",
                  fontSize: 12,
                  marginBottom: 15,
                }}
              >
                <History size={16} color="#2563eb" />
                Perkembangan pengaduan dari awal hingga selesai.
              </div>

              <ActivityTimeline
                activities={selected.activities ?? []}
              />
            </DetailSection>

            {/* PEMBARUAN TERAKHIR */}
            <div
              style={{
                color: "#94a3b8",
                fontSize: 11,
                marginTop: 15,
              }}
            >
              Pembaruan terakhir: {formatDate(selected.updatedAt)}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: 20,
              }}
            >
              <button
                type="button"
                className="btn"
                onClick={() => setSelected(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// TIMELINE AKTIVITAS
function ActivityTimeline({
  activities,
}: {
  activities: ActivityItem[];
}) {
  const roleLabels: Record<string, string> = {
    MAHASISWA: "Mahasiswa",
    ADMIN: "Administrator",
    TEKNISI: "Teknisi",
    DOSEN: "Dosen",
  };

  const activityStyles: Record<
    string,
    {
      color: string;
      background: string;
      label: string;
      icon: typeof History;
    }
  > = {
    CREATED: {
      color: "#2563eb",
      background: "#eff6ff",
      label: "Pengaduan dibuat",
      icon: Plus,
    },
    STATUS: {
      color: "#0d9488",
      background: "#f0fdfa",
      label: "Perubahan status",
      icon: RefreshCw,
    },
    ASSIGNMENT: {
      color: "#7c3aed",
      background: "#f5f3ff",
      label: "Penugasan teknisi",
      icon: User,
    },
    RESPONSE: {
      color: "#d97706",
      background: "#fffbeb",
      label: "Tanggapan admin",
      icon: MessageSquare,
    },
    REPORT: {
      color: "#0891b2",
      background: "#ecfeff",
      label: "Laporan teknisi",
      icon: Wrench,
    },
  };

  if (!activities || activities.length === 0) {
    return (
      <div
        style={{
          padding: 25,
          background: "#f8fafc",
          border: "1px dashed #cbd5e1",
          borderRadius: 14,
          color: "#64748b",
          fontSize: 13,
          textAlign: "center",
        }}
      >
        <History
          size={32}
          color="#94a3b8"
          style={{ margin: "0 auto 10px" }}
        />

        <strong style={{ display: "block", color: "#334155" }}>
          Belum ada aktivitas
        </strong>

        <p style={{ marginTop: 5 }}>
          Riwayat perkembangan pengaduan akan muncul di sini.
        </p>
      </div>
    );
  }

  const sortedActivities = [...activities].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() -
      new Date(b.createdAt).getTime()
  );

  return (
    <div
      style={{
        background: "#f8fafc",
        border: "1px solid #e5eaf2",
        borderRadius: 16,
        padding: "20px 16px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 23,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 14,
              fontWeight: 750,
              color: "#142d4e",
            }}
          >
            Perjalanan Pengaduan
          </div>

          <div
            style={{
              fontSize: 11,
              color: "#64748b",
              marginTop: 4,
            }}
          >
            {sortedActivities.length} aktivitas tercatat
          </div>
        </div>

        <span
          style={{
            background: "#eff6ff",
            color: "#1d4ed8",
            borderRadius: 20,
            padding: "6px 11px",
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          <History
            size={13}
            style={{
              display: "inline",
              verticalAlign: "middle",
              marginRight: 5,
            }}
          />
          Riwayat aktivitas
        </span>
      </div>

      <div style={{ position: "relative" }}>
        {sortedActivities.map((activity, index) => {
          const config = activityStyles[activity.type] ?? {
            color: "#64748b",
            background: "#f1f5f9",
            label: "Aktivitas lainnya",
            icon: History,
          };

          const Icon = config.icon;
          const isLatest = index === sortedActivities.length - 1;

          const activityDate = new Date(activity.createdAt);

          const dateText = Number.isNaN(activityDate.getTime())
            ? "-"
            : activityDate.toLocaleDateString("id-ID", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              });

          const timeText = Number.isNaN(activityDate.getTime())
            ? "-"
            : activityDate.toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              });

          return (
            <div
              key={activity.id}
              style={{
                display: "flex",
                gap: 13,
                position: "relative",
                paddingBottom: isLatest ? 0 : 23,
              }}
            >
              {!isLatest && (
                <div
                  style={{
                    position: "absolute",
                    left: 17,
                    top: 37,
                    bottom: 0,
                    width: 2,
                    background: "#dbe3ee",
                  }}
                />
              )}

              {/* IKON */}
              <div
                style={{
                  width: 36,
                  height: 36,
                  minWidth: 36,
                  borderRadius: 12,
                  background: config.background,
                  border: `1px solid ${config.color}30`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: config.color,
                  position: "relative",
                  zIndex: 1,
                  boxShadow: isLatest
                    ? `0 0 0 4px ${config.background}`
                    : "none",
                }}
              >
                <Icon size={17} />
              </div>

              {/* KARTU AKTIVITAS */}
              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                  background: "#fff",
                  border: isLatest
                    ? `1px solid ${config.color}55`
                    : "1px solid #e5eaf2",
                  borderRadius: 13,
                  padding: "13px 14px",
                  boxShadow: isLatest
                    ? "0 3px 12px rgba(15,23,42,0.05)"
                    : "none",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 9,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <span
                      style={{
                        display: "inline-block",
                        color: config.color,
                        background: config.background,
                        padding: "4px 8px",
                        borderRadius: 20,
                        fontSize: 10,
                        fontWeight: 750,
                        marginBottom: 7,
                      }}
                    >
                      {config.label}
                    </span>

                    {isLatest && (
                      <span
                        style={{
                          marginLeft: 6,
                          display: "inline-block",
                          color: "#15803d",
                          background: "#dcfce7",
                          padding: "4px 8px",
                          borderRadius: 20,
                          fontSize: 9,
                          fontWeight: 750,
                        }}
                      >
                        TERBARU
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      color: "#94a3b8",
                      fontSize: 10,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {dateText}
                  </div>
                </div>

                <h4
                  style={{
                    color: "#1e3a5f",
                    fontSize: 13,
                    fontWeight: 750,
                    lineHeight: 1.5,
                    marginTop: 2,
                    overflowWrap: "anywhere",
                  }}
                >
                  {activity.title}
                </h4>

                <p
                  style={{
                    color: "#64748b",
                    fontSize: 12,
                    lineHeight: 1.75,
                    marginTop: 6,
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere",
                  }}
                >
                  {activity.description}
                </p>

                {/* PELAKU DAN WAKTU */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 9,
                    borderTop: "1px solid #f1f5f9",
                    marginTop: 12,
                    paddingTop: 10,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      style={{
                        width: 25,
                        height: 25,
                        borderRadius: "50%",
                        background: "#eff6ff",
                        color: "#2563eb",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <User size={13} />
                    </span>

                    <span
                      style={{
                        color: "#334155",
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      {activity.actorName || "Pengguna"}
                    </span>

                    <span
                      style={{
                        color: "#64748b",
                        background: "#f1f5f9",
                        padding: "4px 8px",
                        borderRadius: 20,
                        fontSize: 10,
                      }}
                    >
                      {roleLabels[activity.actorRole] ||
                        activity.actorRole}
                    </span>
                  </div>

                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                      color: "#94a3b8",
                      fontSize: 10,
                    }}
                  >
                    <Clock size={12} />
                    {timeText} WIB
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// INFORMASI DETAIL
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
    <div
      style={{
        border: "1px solid #e5eaf2",
        borderRadius: 10,
        padding: 12,
        background: "#fbfdff",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 7,
          color: "#64748b",
          fontSize: 11,
          marginBottom: 7,
        }}
      >
        {icon}
        {label}
      </div>

      <div
        style={{
          color: "#243b53",
          fontSize: 13,
          fontWeight: 650,
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </div>
    </div>
  );
}

// BAGIAN DETAIL
function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        borderTop: "1px solid #e8edf4",
        paddingTop: 15,
        marginTop: 15,
      }}
    >
      <h3
        style={{
          fontSize: 13,
          color: "#142d4e",
          fontWeight: 750,
          marginBottom: 10,
        }}
      >
        {title}
      </h3>

      {children}
    </div>
  );
}
