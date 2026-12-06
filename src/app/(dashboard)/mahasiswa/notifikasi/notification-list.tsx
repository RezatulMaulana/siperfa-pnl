"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import PaginationControls from "@/components/pagination-controls";
import {
  Bell,
  Check,
  CheckCheck,
  ClipboardList,
  Clock,
  MessageSquare,
  RefreshCw,
  UserCheck,
  Wrench,
} from "lucide-react";

type NotificationItem = {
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

type Props = {
  initialNotifications: NotificationItem[];
};

export default function NotificationList({ initialNotifications }: Props) {
  const [notifications, setNotifications] = useState(initialNotifications);

  const [filter, setFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const lastFetchedAtRef = useRef<number>(Date.now());

  function detailHref(item: NotificationItem) {
    if (!item.complaint?.id) return "/mahasiswa/pengaduan-saya";

    const params = new URLSearchParams({
      pengaduan: item.complaint.id,
      notifikasi: item.id,
    });

    return `/mahasiswa/pengaduan-saya?${params.toString()}`;
  }

  useEffect(() => {
    setLastUpdated(new Date());
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function refreshNotifications() {
      try {
        const response = await fetch("/api/notifikasi", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Respons server tidak berhasil.");
        }

        const data = await response.json();

        if (active && Array.isArray(data.notifications)) {
          setNotifications(data.notifications);
          const now = new Date();
          setLastUpdated(now);
          lastFetchedAtRef.current = now.getTime();
          setRefreshError("");
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        console.error("Gagal memperbarui notifikasi:", err);
        if (active) {
          setRefreshError(
            "Notifikasi belum dapat diperbarui. Data terakhir yang dimuat tetap ditampilkan."
          );
        }
      }
    }

    if (refreshKey > 0) {
      void refreshNotifications();
    }

    const interval = setInterval(() => {
      if (!document.hidden) {
        void refreshNotifications();
      }
    }, 30000);

    const onVisibilityChange = () => {
      if (
        !document.hidden &&
        Date.now() - lastFetchedAtRef.current >= 30000
      ) {
        void refreshNotifications();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      active = false;
      controller.abort();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [refreshKey]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(
    () =>
      notifications.filter((item) => {
        if (filter === "BELUM_DIBACA") return !item.isRead;
        if (filter === "SUDAH_DIBACA") return item.isRead;
        return true;
      }),
    [notifications, filter]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredNotifications.length / pageSize)
  );
  const currentPage = Math.min(page, totalPages);
  const paginatedNotifications = useMemo(
    () =>
      filteredNotifications.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
      ),
    [filteredNotifications, currentPage, pageSize]
  );

  function getIcon(type: string) {
    switch (type) {
      case "STATUS":
        return <RefreshCw size={17} aria-hidden="true" />;
      case "ASSIGNMENT":
        return <UserCheck size={17} aria-hidden="true" />;
      case "RESPONSE":
        return <MessageSquare size={17} aria-hidden="true" />;
      case "REPORT":
        return <Wrench size={17} aria-hidden="true" />;
      default:
        return <ClipboardList size={17} aria-hidden="true" />;
    }
  }

  function getIconToneClass(type: string) {
    switch (type) {
      case "STATUS":
        return "student-notif-card__icon--blue";
      case "RESPONSE":
        return "student-notif-card__icon--teal";
      case "REPORT":
        return "student-notif-card__icon--maroon";
      default:
        return "";
    }
  }

  function formatDate(date: string) {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(date));
  }

  async function markAsRead(id: string) {
    setError("");

    const selected = notifications.find((item) => item.id === id);
    if (!selected || selected.isRead) return;

    try {
      const response = await fetch("/api/notifikasi", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          notificationId: id,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal memperbarui notifikasi.");
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, isRead: true } : item
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    }
  }

  async function markAllAsRead() {
    if (unreadCount === 0) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/notifikasi", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          markAll: true,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal memperbarui notifikasi.");
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="student-kpi-grid student-kpi-grid--3">
        <div className="student-kpi-card">
          <div className="student-kpi-card__top">
            <span className="student-kpi-card__label">Total notifikasi</span>
            <span className="student-kpi-card__icon student-kpi-card__icon--blue" aria-hidden="true">
              <Bell size={16} />
            </span>
          </div>
          <p className="student-kpi-card__value">{notifications.length}</p>
        </div>

        <div className="student-kpi-card">
          <div className="student-kpi-card__top">
            <span className="student-kpi-card__label">Belum dibaca</span>
            <span className="student-kpi-card__icon student-kpi-card__icon--amber" aria-hidden="true">
              <Clock size={16} />
            </span>
          </div>
          <p className="student-kpi-card__value">{unreadCount}</p>
        </div>

        <div className="student-kpi-card">
          <div className="student-kpi-card__top">
            <span className="student-kpi-card__label">Sudah dibaca</span>
            <span className="student-kpi-card__icon student-kpi-card__icon--teal" aria-hidden="true">
              <CheckCheck size={16} />
            </span>
          </div>
          <p className="student-kpi-card__value">
            {notifications.length - unreadCount}
          </p>
        </div>
      </div>

      <section className="student-panel">
        <div className="student-panel__head">
          <div>
            <h2>Pemberitahuan Terbaru</h2>
            <p className="student-panel__sub">
              Pembaruan otomatis setiap 30 detik. Terakhir diperbarui:{" "}
              {lastUpdated
                ? lastUpdated.toLocaleTimeString("id-ID")
                : "Baru dimuat"}
            </p>
          </div>

          <button
            type="button"
            onClick={markAllAsRead}
            disabled={unreadCount === 0 || loading}
            aria-busy={loading}
            className="student-primary-action"
          >
            <CheckCheck size={15} aria-hidden="true" />
            {loading ? "Memproses..." : "Tandai Semua Dibaca"}
          </button>
        </div>

        <div className="student-notif-filters mb-4">
          {[
            { value: "SEMUA", label: "Semua" },
            { value: "BELUM_DIBACA", label: "Belum Dibaca" },
            { value: "SUDAH_DIBACA", label: "Sudah Dibaca" },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => {
                setFilter(item.value);
                setPage(1);
              }}
              aria-pressed={filter === item.value}
              className="student-notif-filter"
            >
              {item.label}
            </button>
          ))}
        </div>

        {error ? (
          <p className="student-alert student-alert--error mb-4" role="alert">
            {error}
          </p>
        ) : null}

        {refreshError ? (
          <div
            className="student-alert student-alert--warning mb-4"
            role="status"
          >
            <p>{refreshError}</p>
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              className="student-secondary-action"
              style={{ minHeight: "34px" }}
            >
              Coba perbarui
            </button>
          </div>
        ) : null}

        <div className="space-y-3">
          {filteredNotifications.length === 0 ? (
            <div className="student-history__empty">
              <Bell size={30} aria-hidden="true" />
              <h3>
                {notifications.length === 0
                  ? "Belum Ada Notifikasi"
                  : "Tidak Ada Notifikasi yang Cocok"}
              </h3>
              <p>
                {notifications.length === 0
                  ? "Pembaruan pengaduan yang dikirim ke akun kamu akan muncul di sini."
                  : "Ubah filter untuk melihat notifikasi lain."}
              </p>
              {notifications.length > 0 && filter !== "SEMUA" ? (
                <button
                  type="button"
                  onClick={() => setFilter("SEMUA")}
                  className="student-secondary-action mt-3"
                >
                  Tampilkan semua notifikasi
                </button>
              ) : null}
            </div>
          ) : (
            paginatedNotifications.map((item) => (
              <div
                key={item.id}
                className={`student-notif-card${
                  item.isRead ? "" : " student-notif-card--unread"
                }`}
              >
                <div
                  className={`student-notif-card__icon ${getIconToneClass(
                    item.type
                  )}`}
                >
                  {getIcon(item.type)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3
                      style={{
                        margin: 0,
                        fontSize: "14px",
                        fontWeight: 700,
                        color: "var(--student-navy)",
                      }}
                    >
                      {item.title}
                    </h3>

                    {!item.isRead ? (
                      <span className="student-badge student-badge--info">
                        Baru
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-1 text-sm leading-6 text-[#263238]">
                    {item.message}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <time
                      className="text-xs text-[#737373]"
                      dateTime={item.createdAt}
                    >
                      {formatDate(item.createdAt)}
                    </time>

                    <div className="flex flex-wrap items-center gap-4">
                      <Link
                        href={detailHref(item)}
                        onClick={() => {
                          if (!item.isRead && !item.complaint?.id) {
                            void markAsRead(item.id);
                          }
                        }}
                        className="student-link"
                      >
                        Lihat Pengaduan
                      </Link>

                      {!item.isRead ? (
                        <button
                          type="button"
                          onClick={() => markAsRead(item.id)}
                          className="student-text-action"
                          style={{ color: "var(--student-teal)" }}
                        >
                          <Check size={14} aria-hidden="true" />
                          Tandai Dibaca
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="student-pagination">
          <PaginationControls
            currentPage={currentPage}
            totalItems={filteredNotifications.length}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="notifikasi"
          />
        </div>
      </section>
    </div>
  );
}
