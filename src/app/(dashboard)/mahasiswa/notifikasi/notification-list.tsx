
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  Check,
  Clock,
  ClipboardList,
  MessageSquare,
  UserCheck,
  Wrench,
  RefreshCw,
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

export default function NotificationList({
  initialNotifications,
}: Props) {
  const [notifications, setNotifications] =
    useState(initialNotifications);

  const [filter, setFilter] = useState("SEMUA");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // Memperbarui notifikasi otomatis setiap 10 detik.
  useEffect(() => {
    let active = true;

    async function refreshNotifications() {
      try {
        const response = await fetch("/api/notifikasi", {
          method: "GET",
          cache: "no-store",
        });

        if (!response.ok) return;

        const data = await response.json();

        if (
          active &&
          Array.isArray(data.notifications)
        ) {
          setNotifications(data.notifications);
          setLastUpdated(new Date());
        }
      } catch (error) {
        console.error(
          "Gagal memperbarui notifikasi:",
          error
        );
      }
    }

    const interval = setInterval(
      refreshNotifications,
      10000
    );

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const unreadCount = notifications.filter(
    (item) => !item.isRead
  ).length;

  const filteredNotifications = notifications.filter(
    (item) => {
      if (filter === "BELUM_DIBACA") {
        return !item.isRead;
      }

      if (filter === "SUDAH_DIBACA") {
        return item.isRead;
      }

      return true;
    }
  );

  function getIcon(type: string) {
    switch (type) {
      case "STATUS":
        return <RefreshCw size={20} />;

      case "ASSIGNMENT":
        return <UserCheck size={20} />;

      case "RESPONSE":
        return <MessageSquare size={20} />;

      case "REPORT":
        return <Wrench size={20} />;

      default:
        return <ClipboardList size={20} />;
    }
  }

  function getColor(type: string) {
    switch (type) {
      case "STATUS":
        return "bg-blue-100 text-blue-600";

      case "ASSIGNMENT":
        return "bg-purple-100 text-purple-600";

      case "RESPONSE":
        return "bg-emerald-100 text-emerald-600";

      case "REPORT":
        return "bg-orange-100 text-orange-600";

      default:
        return "bg-sky-100 text-sky-600";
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

    const selected = notifications.find(
      (item) => item.id === id
    );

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
        throw new Error(
          result.message ||
            "Gagal memperbarui notifikasi."
        );
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id
            ? { ...item, isRead: true }
            : item
        )
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan."
      );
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
        throw new Error(
          result.message ||
            "Gagal memperbarui notifikasi."
        );
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        }))
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">

      {/* Statistik Notifikasi */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <Bell className="mb-2 text-blue-600" />

          <p className="text-sm text-slate-500">
            Total Notifikasi
          </p>

          <h2 className="text-2xl font-bold text-slate-800">
            {notifications.length}
          </h2>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <Clock className="mb-2 text-orange-600" />

          <p className="text-sm text-slate-500">
            Belum Dibaca
          </p>

          <h2 className="text-2xl font-bold text-slate-800">
            {unreadCount}
          </h2>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <CheckCheck className="mb-2 text-emerald-600" />

          <p className="text-sm text-slate-500">
            Sudah Dibaca
          </p>

          <h2 className="text-2xl font-bold text-slate-800">
            {notifications.length - unreadCount}
          </h2>
        </div>

      </div>

      {/* Daftar Notifikasi */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Pemberitahuan Terbaru
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Informasi aktivitas pengaduan fasilitas kampus.
            </p>

            <p className="mt-2 text-xs text-slate-400">
              <RefreshCw
                size={12}
                className="mr-1 inline"
              />
              Pembaruan otomatis setiap 10 detik.
              Terakhir diperbarui:{" "}
              {lastUpdated.toLocaleTimeString("id-ID")}
            </p>
          </div>

          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0 || loading}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-slate-300"
          >
            {loading
              ? "Memproses..."
              : "Tandai Semua Dibaca"}
          </button>

        </div>

        {/* Filter */}
        <div className="mt-5 flex flex-wrap gap-2">

          {[
            {
              value: "SEMUA",
              label: "Semua",
            },
            {
              value: "BELUM_DIBACA",
              label: "Belum Dibaca",
            },
            {
              value: "SUDAH_DIBACA",
              label: "Sudah Dibaca",
            },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`rounded-xl px-4 py-2 text-sm font-medium ${
                filter === item.value
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {item.label}
            </button>
          ))}

        </div>

        {/* Pesan Error */}
        {error && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {/* Isi Notifikasi */}
        <div className="mt-5 space-y-3">

          {filteredNotifications.length === 0 ? (

            <div className="rounded-xl border border-dashed py-14 text-center">

              <Bell
                size={40}
                className="mx-auto text-slate-300"
              />

              <h3 className="mt-3 font-semibold text-slate-700">
                Belum Ada Notifikasi
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Notifikasi pengaduan kamu akan muncul di sini.
              </p>

            </div>

          ) : (

            filteredNotifications.map((item) => (

              <div
                key={item.id}
                className={`rounded-xl border p-4 ${
                  item.isRead
                    ? "border-slate-200 bg-white"
                    : "border-blue-200 bg-blue-50/60"
                }`}
              >

                <div className="flex gap-3">

                  {/* Ikon */}
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${getColor(
                      item.type
                    )}`}
                  >
                    {getIcon(item.type)}
                  </div>

                  {/* Informasi */}
                  <div className="min-w-0 flex-1">

                    <div className="flex flex-wrap justify-between gap-2">

                      <h3 className="font-bold text-slate-800">
                        {item.title}
                      </h3>

                      {!item.isRead && (
                        <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700">
                          Baru
                        </span>
                      )}

                    </div>

                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {item.message}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">

                      <span className="text-xs text-slate-400">
                        {formatDate(item.createdAt)}
                      </span>

                      <div className="flex flex-wrap items-center gap-3">

                        <Link
                          href="/mahasiswa/pengaduan-saya"
                          onClick={() => {
                            if (!item.isRead) {
                              void markAsRead(item.id);
                            }
                          }}
                          className="text-sm font-semibold text-blue-600"
                        >
                          Lihat Pengaduan
                        </Link>

                        {!item.isRead && (
                          <button
                            onClick={() =>
                              markAsRead(item.id)
                            }
                            className="flex items-center gap-1 text-sm font-semibold text-emerald-600"
                          >
                            <Check size={15} />
                            Tandai Dibaca
                          </button>
                        )}

                      </div>
                    </div>

                  </div>
                </div>

              </div>

            ))

          )}

        </div>

      </div>
    </div>
  );
}
