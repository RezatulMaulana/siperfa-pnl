"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Camera,
  ClipboardList,
  Clock,
  Eye,
  History,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  User,
  Wrench,
  X,
} from "lucide-react";
import BeforeAfterComparison from "@/components/before-after-comparison";
import PaginationControls from "@/components/pagination-controls";
import type { ComplaintMediaItem } from "@/lib/complaint-media-types";

export type ActivityItem = {
  id: string;
  title: string;
  description: string;
  type: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
};

export type ComplaintItem = {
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
  reporterName?: string | null;
  reporterRole?: string | null;
  createdAt: string;
  updatedAt: string;
  activities: ActivityItem[];
  beforeMedia: ComplaintMediaItem[];
  afterMedia: ComplaintMediaItem[];
};

const statusLabels: Record<string, string> = {
  MENUNGGU: "Menunggu",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

const statusColors: Record<string, { color: string; background: string }> = {
  MENUNGGU: { color: "#80510C", background: "#FBF3E4" },
  DIPROSES: { color: "#245477", background: "#EDF3F7" },
  SELESAI: { color: "#216344", background: "#EDF5F0" },
  DITOLAK: { color: "#9B1C2A", background: "#FFF0F1" },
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
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export default function ComplaintHistoryView({
  items,
  createHref = "/mahasiswa/buat-pengaduan",
}: {
  items: ComplaintItem[];
  createHref?: string;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [selected, setSelected] = useState<ComplaintItem | null>(null);
  const [notificationError, setNotificationError] = useState("");
  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const detailCloseRef = useRef<HTMLButtonElement>(null);

  const counts = useMemo(() => {
    const summary = {
      SEMUA: items.length,
      MENUNGGU: 0,
      DIPROSES: 0,
      SELESAI: 0,
      DITOLAK: 0,
    };

    for (const item of items) {
      if (item.status in summary) {
        summary[item.status as keyof typeof summary] += 1;
      }
    }

    return summary;
  }, [items]);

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

  useEffect(() => {
    if (!selected) setNotificationError("");
  }, [selected]);

  // Membuka detail pengaduan dari tautan notifikasi.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const complaintId = params.get("pengaduan");
    const notificationId = params.get("notifikasi");

    if (!complaintId) return;

    const complaint = items.find((item) => item.databaseId === complaintId);

    if (!complaint) return;

    setNotificationError("");
    setSelected(complaint);

    if (notificationId) {
      async function markNotificationRead() {
        try {
          const response = await fetch("/api/notifikasi", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ notificationId }),
          });

          if (!response.ok) {
            throw new Error("Permintaan pembaruan notifikasi gagal.");
          }
        } catch (error) {
          console.error("Gagal menandai notifikasi:", error);
          setNotificationError(
            "Detail terbuka, tetapi notifikasi belum dapat ditandai sudah dibaca."
          );
        }
      }

      void markNotificationRead();
    }

    window.history.replaceState({}, "", window.location.pathname);
  }, [items]);

  const filteredItems = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return items.filter((item) => {
      const matchesStatus = filter === "SEMUA" || item.status === filter;

      const matchesSearch =
        !keyword ||
        item.title.toLowerCase().includes(keyword) ||
        item.location.toLowerCase().includes(keyword) ||
        (item.category ?? "").toLowerCase().includes(keyword) ||
        item.id.toLowerCase().includes(keyword);

      return matchesStatus && matchesSearch;
    });
  }, [items, filter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedItems = useMemo(
    () =>
      filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredItems, currentPage, pageSize]
  );

  const tabs = [
    { value: "SEMUA", label: "Semua" },
    { value: "MENUNGGU", label: "Menunggu" },
    { value: "DIPROSES", label: "Diproses" },
    { value: "SELESAI", label: "Selesai" },
    { value: "DITOLAK", label: "Ditolak" },
  ];

  return (
    <div className="student-history">
      <section className="student-history__panel">
        <header className="student-history__header">
          <div>
            <h2>Riwayat Pengaduan</h2>
            <p>Cari dan pantau perkembangan laporan fasilitas Anda.</p>
          </div>
          <Link className="student-secondary-action" href={createHref}>
            <Plus size={17} aria-hidden="true" />
            Buat Pengaduan
          </Link>
        </header>

        <div className="student-history__search">
          <label htmlFor="student-complaint-search">Cari pengaduan</label>
          <input
            id="student-complaint-search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Cari judul, lokasi, kategori, atau ID..."
            type="search"
            autoComplete="off"
          />
          <Search size={18} aria-hidden="true" />
        </div>

        <div
          className="student-history__filters"
          role="group"
          aria-label="Filter berdasarkan status"
        >
          {tabs.map((tab) => {
            const active = filter === tab.value;

            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setFilter(tab.value);
                  setPage(1);
                }}
                aria-pressed={active}
                className="student-history__filter"
              >
                {tab.label} ({counts[tab.value as keyof typeof counts]})
              </button>
            );
          })}
        </div>

        {filteredItems.length === 0 ? (
          <div className="student-history__empty">
            <ClipboardList size={28} aria-hidden="true" />
            <h3>
              {items.length === 0
                ? "Belum ada pengaduan"
                : "Pengaduan tidak ditemukan"}
            </h3>
            <p>
              {items.length === 0
                ? "Silakan buat pengaduan jika menemukan fasilitas kampus yang bermasalah."
                : `Tidak ada laporan yang cocok dengan pencarian "${search}" dan filter saat ini.`}
            </p>
            {items.length === 0 ? (
              <Link className="student-text-action" href={createHref}>
                Buat Pengaduan <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ) : (
              <button
                className="student-text-action"
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("SEMUA");
                  setPage(1);
                }}
              >
                Hapus pencarian dan filter
              </button>
            )}
          </div>
        ) : (
          <div
            className="student-history__table-wrap"
            role="region"
            aria-label="Daftar pengaduan, geser ke samping untuk melihat kolom lainnya"
            tabIndex={0}
          >
            <table className="student-history__table">
              <caption className="student-visually-hidden">
                Pengaduan yang sesuai dengan pencarian dan filter status.
              </caption>
              <thead>
                <tr>
                  {[
                    "ID / Tanggal",
                    "Pengaduan",
                    "Lokasi",
                    "Prioritas",
                    "Status",
                    "Detail",
                  ].map((heading) => (
                    <th key={heading} scope="col">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {paginatedItems.map((item) => {
                  const statusStyle =
                    statusColors[item.status] ?? statusColors.MENUNGGU;

                  return (
                    <tr key={item.databaseId}>
                      <td className="student-history__nowrap">
                        <div className="student-history__code">#{item.id}</div>
                        <div className="student-history__date">
                          {formatDate(item.createdAt)}
                        </div>
                      </td>

                      <td>
                        <div className="student-history__title">
                          {item.title}
                        </div>
                        <div className="student-history__date">
                          {item.category || "Tanpa kategori"}
                        </div>
                      </td>

                      <td>{item.location}</td>

                      <td>{item.priority}</td>

                      <td>
                        <span
                          className="student-history__status"
                          style={{
                            color: statusStyle.color,
                            background: statusStyle.background,
                          }}
                        >
                          {statusLabels[item.status] ?? item.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          onClick={() => setSelected(item)}
                          className="student-history__detail-button"
                          aria-label={`Lihat detail pengaduan: ${item.title}`}
                        >
                          <Eye size={15} aria-hidden="true" />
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

        <p
          className="student-history__result-count"
          role="status"
          aria-live="polite"
        >
          Menampilkan {filteredItems.length} dari {items.length} pengaduan.
        </p>

        <PaginationControls
          currentPage={currentPage}
          totalItems={filteredItems.length}
          pageSize={pageSize}
          onPageChange={setPage}
          itemLabel="pengaduan"
        />
      </section>

      <dialog
        className="student-detail-dialog"
        ref={detailDialogRef}
        aria-labelledby="student-detail-title"
        onCancel={(event) => {
          event.preventDefault();
          setSelected(null);
        }}
        onClose={() => setSelected(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setSelected(null);
          }
        }}
      >
        {selected ? (
          <div className="student-detail-dialog__content">
            {notificationError ? (
              <p
                role="alert"
                style={{
                  marginBottom: 16,
                  borderLeft: "3px solid #b42332",
                  background: "#fff0f1",
                  padding: "10px 12px",
                  color: "#8e1d29",
                }}
              >
                {notificationError}
              </p>
            ) : null}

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
                    color: "#7d2638",
                    fontWeight: 750,
                    letterSpacing: 1,
                  }}
                >
                  DETAIL PENGADUAN #{selected.id}
                </div>

                <h2
                  id="student-detail-title"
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
                ref={detailCloseRef}
                aria-label="Tutup detail"
                className="student-detail-dialog__close"
              >
                <X size={19} />
              </button>
            </div>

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

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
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

            <DetailSection title="Dokumentasi Sebelum dan Sesudah Perbaikan">
              <BeforeAfterComparison
                complaintTitle={selected.title}
                beforeMedia={selected.beforeMedia}
                afterMedia={selected.afterMedia}
                complaintCreatedAt={selected.createdAt}
                reporterName={selected.reporterName}
                reporterRole={selected.reporterRole}
                technicianName={selected.technicianName}
              />
            </DetailSection>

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
                  color="#7d2638"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />

                <span style={{ whiteSpace: "pre-wrap" }}>
                  {selected.response || "Belum ada tanggapan dari admin."}
                </span>
              </div>
            </DetailSection>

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
                  color="#7d2638"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />

                <span style={{ whiteSpace: "pre-wrap" }}>
                  {selected.technicianReport ||
                    "Belum ada laporan pengerjaan dari teknisi."}
                </span>
              </div>
            </DetailSection>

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
                <History size={16} color="#7d2638" />
                Perkembangan pengaduan dari awal hingga selesai.
              </div>

              <ActivityTimeline activities={selected.activities ?? []} />
            </DetailSection>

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
                className="student-secondary-action"
                onClick={() => setSelected(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}

function ActivityTimeline({ activities }: { activities: ActivityItem[] }) {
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
      color: "#7d2638",
      background: "#f6eef0",
      label: "Pengaduan dibuat",
      icon: Plus,
    },
    STATUS: {
      color: "#365771",
      background: "#edf0f3",
      label: "Perubahan status",
      icon: RefreshCw,
    },
    ASSIGNMENT: {
      color: "#626b75",
      background: "#f0efeb",
      label: "Penugasan teknisi",
      icon: User,
    },
    RESPONSE: {
      color: "#7d2638",
      background: "#f6eef0",
      label: "Tanggapan admin",
      icon: MessageSquare,
    },
    DOCUMENTATION: {
      color: "#216344",
      background: "#edf5f0",
      label: "Dokumentasi perbaikan",
      icon: Camera,
    },
    REPORT: {
      color: "#426c53",
      background: "#eef2ee",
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
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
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
                  boxShadow: isLatest ? `0 0 0 4px ${config.background}` : "none",
                }}
              >
                <Icon size={17} />
              </div>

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
                        color: "#7d2638",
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
                      {roleLabels[activity.actorRole] || activity.actorRole}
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
