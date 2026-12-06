"use client";

import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  Clock,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export type DosenNotification = {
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
  };
};

function formatDate(value: string) {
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

function detailHref(notification: DosenNotification) {
  const params = new URLSearchParams({
    pengaduan: notification.complaint.id,
    notifikasi: notification.id,
  });
  return `/dosen/monitoring?${params.toString()}`;
}

export default function NotificationsManager({
  notifications: initialNotifications,
  unreadCount: initialUnreadCount,
}: {
  notifications: DosenNotification[];
  unreadCount: number;
}) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [filter, setFilter] = useState<"SEMUA" | "BELUM_DIBACA" | "SUDAH_DIBACA">(
    "SEMUA"
  );
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const filteredNotifications = useMemo(() => {
    if (filter === "BELUM_DIBACA") {
      return notifications.filter((item) => !item.isRead);
    }
    if (filter === "SUDAH_DIBACA") {
      return notifications.filter((item) => item.isRead);
    }
    return notifications;
  }, [notifications, filter]);

  async function markRead(notificationId: string) {
    if (pendingId || markingAll) return;

    setError("");
    setMessage("");
    setPendingId(notificationId);

    try {
      const response = await fetch("/api/notifikasi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId }),
      });

      if (!response.ok) {
        throw new Error(`Permintaan gagal dengan status ${response.status}`);
      }

      setNotifications((current) =>
        current.map((item) =>
          item.id === notificationId ? { ...item, isRead: true } : item
        )
      );
      setUnreadCount((count) => Math.max(0, count - 1));
      setMessage("Notifikasi ditandai sudah dibaca.");
    } catch (requestError) {
      console.error("Gagal menandai notifikasi dosen:", requestError);
      setError("Notifikasi belum dapat diperbarui. Coba kembali.");
    } finally {
      setPendingId(null);
    }
  }

  async function markAllRead() {
    if (!unreadCount || pendingId || markingAll) return;

    setError("");
    setMessage("");
    setMarkingAll(true);

    try {
      const response = await fetch("/api/notifikasi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });

      if (!response.ok) {
        throw new Error(`Permintaan gagal dengan status ${response.status}`);
      }

      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
      setMessage("Semua notifikasi ditandai sudah dibaca.");
    } catch (requestError) {
      console.error("Gagal menandai semua notifikasi dosen:", requestError);
      setError("Notifikasi belum dapat diperbarui. Coba kembali.");
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="dosen-overview">
      <header className="dosen-page-heading">
        <div className="dosen-page-heading__copy">
          <nav className="dosen-breadcrumb" aria-label="Breadcrumb">
            <ol>
              <li>
                <Link href="/dosen">Ringkasan</Link>
              </li>
              <li aria-current="page">Notifikasi</li>
            </ol>
          </nav>
          <p className="dosen-eyebrow">Pembaruan akun</p>
          <h1>Notifikasi</h1>
          <p className="dosen-page-heading__desc">
            Perkembangan pengaduan yang dikirim ke akun dosen Anda.
          </p>
        </div>

        <div className="dosen-page-heading__actions">
          <button
            className="dosen-action dosen-action--primary"
            type="button"
            onClick={markAllRead}
            disabled={!unreadCount || markingAll || pendingId !== null}
          >
            <CheckCheck size={15} aria-hidden="true" />
            {markingAll ? "Memperbarui..." : "Tandai semua dibaca"}
          </button>
        </div>
      </header>

      <div className="dosen-kpi-grid dosen-kpi-grid--3">
        <div className="dosen-kpi-card">
          <div className="dosen-kpi-card__top">
            <span className="dosen-kpi-card__label">Total notifikasi</span>
            <span className="dosen-kpi-card__icon dosen-kpi-card__icon--blue" aria-hidden="true">
              <Bell size={16} />
            </span>
          </div>
          <p className="dosen-kpi-card__value">{notifications.length}</p>
        </div>

        <div className="dosen-kpi-card">
          <div className="dosen-kpi-card__top">
            <span className="dosen-kpi-card__label">Belum dibaca</span>
            <span className="dosen-kpi-card__icon dosen-kpi-card__icon--amber" aria-hidden="true">
              <Clock size={16} />
            </span>
          </div>
          <p className="dosen-kpi-card__value">{unreadCount}</p>
        </div>

        <div className="dosen-kpi-card">
          <div className="dosen-kpi-card__top">
            <span className="dosen-kpi-card__label">Sudah dibaca</span>
            <span className="dosen-kpi-card__icon dosen-kpi-card__icon--teal" aria-hidden="true">
              <CheckCheck size={16} />
            </span>
          </div>
          <p className="dosen-kpi-card__value">
            {Math.max(0, notifications.length - unreadCount)}
          </p>
        </div>
      </div>

      <section
        className="dosen-panel"
        aria-labelledby="dosen-notification-list-title"
      >
        <div className="dosen-panel__head">
          <div>
            <h2 id="dosen-notification-list-title">Pembaruan terbaru</h2>
            <p className="dosen-panel__sub">
              {unreadCount} belum dibaca dari {notifications.length} notifikasi.
            </p>
          </div>
        </div>

        <div className="dosen-filter-pills" role="group" aria-label="Filter status baca">
          {[
            { value: "SEMUA" as const, label: "Semua", count: notifications.length },
            { value: "BELUM_DIBACA" as const, label: "Belum dibaca", count: unreadCount },
            {
              value: "SUDAH_DIBACA" as const,
              label: "Sudah dibaca",
              count: Math.max(0, notifications.length - unreadCount),
            },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              className="dosen-filter-pill"
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span>{item.count}</span>
            </button>
          ))}
        </div>

        {error ? (
          <p className="dosen-alert dosen-alert--error mb-4" role="alert">
            {error}
          </p>
        ) : null}
        {message ? (
          <p className="dosen-alert dosen-alert--success mb-4" role="status" aria-live="polite">
            {message}
          </p>
        ) : null}

        {filteredNotifications.length > 0 ? (
          <ol className="dosen-notification-list">
            {filteredNotifications.map((notification) => (
              <li
                key={notification.id}
                className={`dosen-notification ${
                  notification.isRead ? "" : "dosen-notification--unread"
                }`}
              >
                <div className="dosen-notification__icon" aria-hidden="true">
                  <Bell size={16} />
                </div>
                <div className="dosen-notification__main">
                  <div className="dosen-notification__heading">
                    <h3>{notification.title}</h3>
                    <div className="flex items-center gap-2">
                      {!notification.isRead ? (
                        <span className="dosen-badge dosen-badge--info">
                          Baru
                        </span>
                      ) : null}
                      <time
                        className="text-xs text-[#737373]"
                        dateTime={notification.createdAt}
                      >
                        {formatDate(notification.createdAt)}
                      </time>
                    </div>
                  </div>
                  <p>{notification.message}</p>
                  <p className="dosen-notification__complaint">
                    Pengaduan: {notification.complaint.title}
                  </p>
                  <div className="dosen-notification__actions">
                    <Link
                      className="dosen-text-link"
                      href={detailHref(notification)}
                    >
                      Buka detail pengaduan
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    {!notification.isRead ? (
                      <button
                        type="button"
                        className="dosen-text-button"
                        style={{ color: "var(--dosen-teal)" }}
                        onClick={() => void markRead(notification.id)}
                        disabled={pendingId !== null || markingAll}
                      >
                        <Check size={14} aria-hidden="true" />
                        {pendingId === notification.id
                          ? "Memperbarui..."
                          : "Tandai dibaca"}
                      </button>
                    ) : (
                      <span className="dosen-notification__read">
                        Sudah dibaca
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="dosen-empty">
            <p className="m-0">
              {notifications.length === 0
                ? "Belum ada notifikasi untuk akun Anda."
                : "Tidak ada notifikasi pada filter ini."}
            </p>
            {notifications.length > 0 && filter !== "SEMUA" ? (
              <button
                type="button"
                className="dosen-action dosen-action--secondary dosen-action--sm mt-3"
                onClick={() => setFilter("SEMUA")}
              >
                Tampilkan semua notifikasi
              </button>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
