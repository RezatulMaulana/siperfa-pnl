"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Bell, CheckCheck, MailCheck } from "lucide-react";

type TechnicianNotification = {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  complaint: {
    id: string;
    title: string;
    status: string;
  } | null;
};

type FilterMode = "SEMUA" | "BELUM_DIBACA" | "SUDAH_DIBACA";

const STATUS_LABELS: Record<string, string> = {
  MENUNGGU: "Menunggu",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

const STATUS_BADGE_CLASSES: Record<string, string> = {
  MENUNGGU: "teknisi-badge teknisi-badge--menunggu",
  DIPROSES: "teknisi-badge teknisi-badge--diproses",
  SELESAI: "teknisi-badge teknisi-badge--selesai",
  DITOLAK: "teknisi-badge teknisi-badge--ditolak",
};

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function resolveTaskHref(item: TechnicianNotification) {
  if (!item.complaint) return null;

  const params = new URLSearchParams({
    pengaduan: item.complaint.id,
    notifikasi: item.id,
  });
  return `/teknisi/tugas?${params.toString()}`;
}

export default function TechnicianNotificationsManager({
  notifications: initialNotifications,
  unreadCount: initialUnreadCount,
}: {
  notifications: TechnicianNotification[];
  unreadCount: number;
}) {
  const [notifications, setNotifications] =
    useState<TechnicianNotification[]>(initialNotifications);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [filterMode, setFilterMode] = useState<FilterMode>("SEMUA");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const readCount = Math.max(0, notifications.length - unreadCount);

  const visibleNotifications = useMemo(() => {
    if (filterMode === "BELUM_DIBACA") {
      return notifications.filter((item) => !item.isRead);
    }
    if (filterMode === "SUDAH_DIBACA") {
      return notifications.filter((item) => item.isRead);
    }
    return notifications;
  }, [notifications, filterMode]);

  async function markAsRead(notificationId: string) {
    setBusyId(notificationId);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/notifikasi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Gagal memperbarui status notifikasi.");
      }

      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notificationId ? { ...item, isRead: true } : item
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal menandai notifikasi."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function markAllAsRead() {
    setMarkingAll(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/notifikasi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Gagal menandai semua notifikasi.");
      }

      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Gagal menandai seluruh notifikasi."
      );
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="teknisi-overview">
      <nav aria-label="Breadcrumb" className="teknisi-breadcrumb">
        <ol>
          <li>
            <Link href="/teknisi">Ringkasan</Link>
          </li>
          <li aria-current="page">Notifikasi</li>
        </ol>
      </nav>

      <header className="teknisi-page-heading">
        <div className="teknisi-page-heading__copy">
          <p className="teknisi-eyebrow">Informasi &amp; penugasan</p>
          <h1>Notifikasi teknisi</h1>
          <p className="teknisi-page-heading__desc">
            Pemberitahuan penugasan baru, perubahan prioritas, dan instruksi lanjutan terkait pekerjaan pemeliharaan fasilitas Anda.
          </p>
        </div>
        <div className="teknisi-page-heading__actions">
          <button
            type="button"
            className="teknisi-button teknisi-button--secondary"
            disabled={unreadCount === 0 || markingAll}
            onClick={() => void markAllAsRead()}
          >
            <CheckCheck size={15} aria-hidden="true" />
            {markingAll ? "Memproses..." : "Tandai semua dibaca"}
          </button>
          <Link className="teknisi-button teknisi-button--navy" href="/teknisi/tugas">
            Buka tugas saya
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </header>

      {errorMessage ? (
        <div className="teknisi-alert teknisi-alert--error" role="alert">
          <span>{errorMessage}</span>
          <button
            type="button"
            className="teknisi-text-button"
            onClick={() => setErrorMessage(null)}
          >
            Tutup
          </button>
        </div>
      ) : null}

      <section
        className="teknisi-kpi-grid teknisi-kpi-grid--3"
        aria-label="Ringkasan notifikasi teknisi"
      >
        <article className="teknisi-kpi-card">
          <div className="teknisi-kpi-card__top">
            <span className="teknisi-kpi-card__label">Total notifikasi</span>
            <span className="teknisi-kpi-card__dot" aria-hidden="true" />
          </div>
          <p className="teknisi-kpi-card__value">{notifications.length}</p>
          <p className="teknisi-kpi-card__meta">Riwayat pembaruan tugas Anda</p>
        </article>

        <article className="teknisi-kpi-card">
          <div className="teknisi-kpi-card__top">
            <span className="teknisi-kpi-card__label">Belum dibaca</span>
            <span
              className="teknisi-kpi-card__dot teknisi-kpi-card__dot--blue"
              aria-hidden="true"
            />
          </div>
          <p className="teknisi-kpi-card__value">{unreadCount}</p>
          <p className="teknisi-kpi-card__meta">Menunggu konfirmasi baca Anda</p>
        </article>

        <article className="teknisi-kpi-card">
          <div className="teknisi-kpi-card__top">
            <span className="teknisi-kpi-card__label">Sudah dibaca</span>
            <span
              className="teknisi-kpi-card__dot teknisi-kpi-card__dot--teal"
              aria-hidden="true"
            />
          </div>
          <p className="teknisi-kpi-card__value">{readCount}</p>
          <p className="teknisi-kpi-card__meta">Telah ditinjau</p>
        </article>
      </section>

      <section className="teknisi-panel" aria-labelledby="teknisi-notifikasi-heading">
        <div className="teknisi-panel__head">
          <div>
            <h2 id="teknisi-notifikasi-heading">Daftar pemberitahuan</h2>
            <p className="teknisi-panel__sub">
              Klik tautan tugas pada notifikasi untuk langsung membuka detail penanganan terkait.
            </p>
          </div>
          <div className="teknisi-filter-pills" role="group" aria-label="Filter status baca">
            <button
              type="button"
              className="teknisi-filter-pill"
              aria-pressed={filterMode === "SEMUA"}
              onClick={() => setFilterMode("SEMUA")}
            >
              Semua <span>{notifications.length}</span>
            </button>
            <button
              type="button"
              className="teknisi-filter-pill"
              aria-pressed={filterMode === "BELUM_DIBACA"}
              onClick={() => setFilterMode("BELUM_DIBACA")}
            >
              Belum dibaca <span>{unreadCount}</span>
            </button>
            <button
              type="button"
              className="teknisi-filter-pill"
              aria-pressed={filterMode === "SUDAH_DIBACA"}
              onClick={() => setFilterMode("SUDAH_DIBACA")}
            >
              Sudah dibaca <span>{readCount}</span>
            </button>
          </div>
        </div>

        {visibleNotifications.length === 0 ? (
          <div className="teknisi-empty">
            {filterMode === "BELUM_DIBACA"
              ? "Semua notifikasi telah dibaca."
              : "Belum ada notifikasi untuk filter yang dipilih."}
          </div>
        ) : (
          <ul className="teknisi-notification-list">
            {visibleNotifications.map((item) => {
              const taskHref = resolveTaskHref(item);
              return (
                <li
                  key={item.id}
                  className={`teknisi-notification ${
                    !item.isRead ? "teknisi-notification--unread" : ""
                  }`}
                >
                  <div className="teknisi-notification__icon" aria-hidden="true">
                    {item.isRead ? <MailCheck size={16} /> : <Bell size={16} />}
                  </div>

                  <div className="teknisi-notification__main">
                    <div className="teknisi-notification__heading">
                      <h3>{item.title}</h3>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        {!item.isRead ? (
                          <span className="teknisi-badge teknisi-badge--info">Baru</span>
                        ) : null}
                        {item.complaint ? (
                          <span
                            className={
                              STATUS_BADGE_CLASSES[item.complaint.status] ??
                              "teknisi-badge"
                            }
                          >
                            {STATUS_LABELS[item.complaint.status] ??
                              item.complaint.status}
                          </span>
                        ) : null}
                        <time
                          style={{
                            color: "var(--teknisi-muted)",
                            fontSize: "11.5px",
                          }}
                        >
                          {formatDateTime(item.createdAt)}
                        </time>
                      </div>
                    </div>

                    <p>{item.message}</p>

                    {item.complaint ? (
                      <p className="teknisi-notification__task">
                        Tugas: {item.complaint.title}
                      </p>
                    ) : null}

                    <div className="teknisi-notification__actions">
                      {taskHref ? (
                        <Link className="teknisi-text-link" href={taskHref}>
                          Buka tugas terkait
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                      ) : null}

                      {!item.isRead ? (
                        <button
                          type="button"
                          className="teknisi-text-button"
                          disabled={busyId === item.id}
                          onClick={() => void markAsRead(item.id)}
                        >
                          {busyId === item.id
                            ? "Menyimpan..."
                            : "Tandai sudah dibaca"}
                        </button>
                      ) : (
                        <span className="teknisi-notification__read">
                          Sudah dibaca
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
