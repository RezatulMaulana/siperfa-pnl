
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Check,
  CheckCheck,
  ClipboardList,
  Clock,
  MessageSquare,
  UserCheck,
  Wrench,
  X,
  ExternalLink,
} from "lucide-react";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  complaint?: {
    id: string;
    title: string;
    status: string;
  } | null;
};

export default function Navbar({
  role = "mahasiswa",
}: {
  role?: string;
}) {
  const names: Record<string, string> = {
    admin: "Administrator",
    mahasiswa: "Mahasiswa",
    dosen: "Dosen",
    teknisi: "Teknisi",
  };

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Mengambil data notifikasi dari database
  const fetchNotifications = useCallback(
    async (signal?: AbortSignal) => {
      if (role !== "mahasiswa") return;

      try {
        const response = await fetch("/api/notifikasi?limit=20", {
          cache: "no-store",
          signal,
        });

        if (!response.ok) return;

        const data = await response.json();

        setNotifications(
          Array.isArray(data.notifications)
            ? data.notifications.slice(0, 5)
            : []
        );

        setUnreadCount(Number(data.unreadCount) || 0);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        console.error("Gagal mengambil notifikasi:", error);
      }
    },
    [role]
  );

  // Memperbarui notifikasi otomatis setiap 30 detik saat tab aktif
  useEffect(() => {
    if (role !== "mahasiswa") return;

    const controller = new AbortController();
    void fetchNotifications(controller.signal);

    const interval = setInterval(() => {
      if (!document.hidden) {
        void fetchNotifications(controller.signal);
      }
    }, 30000);

    const onVisibilityChange = () => {
      if (!document.hidden) {
        void fetchNotifications(controller.signal);
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      controller.abort();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [role, fetchNotifications]);

  // Menandai satu notifikasi sebagai sudah dibaca
  const markAsRead = async (id: string) => {
    const notification = notifications.find((item) => item.id === id);

    if (!notification || notification.isRead) return;

    try {
      setLoading(true);

      const response = await fetch("/api/notifikasi", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          notificationId: id,
        }),
      });

      if (!response.ok) {
        throw new Error("Gagal memperbarui notifikasi");
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === id
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      console.error("Gagal menandai notifikasi:", error);
    } finally {
      setLoading(false);
    }
  };

  // Menandai seluruh notifikasi sebagai sudah dibaca
  const markAllAsRead = async () => {
    if (unreadCount === 0) return;

    try {
      setLoading(true);

      const response = await fetch("/api/notifikasi", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          markAll: true,
        }),
      });

      if (!response.ok) {
        throw new Error("Gagal memperbarui semua notifikasi");
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Gagal menandai semua notifikasi:", error);
    } finally {
      setLoading(false);
    }
  };

  // Ikon berdasarkan jenis notifikasi
  const getIcon = (type: string) => {
    switch (type) {
      case "STATUS":
        return <ClipboardList size={17} />;

      case "ASSIGNMENT":
        return <UserCheck size={17} />;

      case "RESPONSE":
        return <MessageSquare size={17} />;

      case "REPORT":
        return <Wrench size={17} />;

      default:
        return <Bell size={17} />;
    }
  };

  // Format tanggal notifikasi
  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Membuat URL menuju detail pengaduan
  const getComplaintUrl = (item: NotificationItem) => {
    if (!item.complaint?.id) {
      return "/mahasiswa/notifikasi";
    }

    const params = new URLSearchParams({
      pengaduan: item.complaint.id,
      notifikasi: item.id,
    });

    return `/mahasiswa/pengaduan-saya?${params.toString()}`;
  };

  return (
    <header className="topbar">
      <div>
        <strong style={{ fontSize: 14 }}>
          Sistem Pengaduan Fasilitas
        </strong>

        <br />

        <small>
          Jurusan Teknologi Informasi dan Komputer
        </small>
      </div>

      <div className="user-pill">
        {/* NOTIFIKASI MAHASISWA */}
        {role === "mahasiswa" && (
          <div style={{ position: "relative" }}>
            <button
              type="button"
              onClick={() => {
                const nextOpen = !open;
                setOpen(nextOpen);

                if (nextOpen) {
                  fetchNotifications();
                }
              }}
              aria-label="Buka notifikasi"
              title="Notifikasi"
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 38,
                height: 38,
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                color: "#718096",
                background: open ? "#edf2f7" : "#f7fafc",
                cursor: "pointer",
              }}
            >
              <Bell size={19} />

              {unreadCount > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: -5,
                    right: -5,
                    minWidth: 18,
                    height: 18,
                    padding: "0 4px",
                    borderRadius: 20,
                    background: "#e53e3e",
                    color: "#ffffff",
                    fontSize: 10,
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "2px solid white",
                  }}
                >
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {open && (
              <>
                {/* AREA KLIK DI LUAR DROPDOWN */}
                <button
                  type="button"
                  aria-label="Tutup notifikasi"
                  onClick={() => setOpen(false)}
                  style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 40,
                    border: "none",
                    background: "transparent",
                    cursor: "default",
                  }}
                />

                {/* DROPDOWN */}
                <div
                  style={{
                    position: "absolute",
                    top: 48,
                    right: 0,
                    width: 350,
                    maxWidth: "calc(100vw - 30px)",
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 14,
                    boxShadow: "0 12px 35px rgba(0,0,0,0.14)",
                    zIndex: 50,
                    overflow: "hidden",
                    color: "#1a202c",
                  }}
                >
                  {/* HEADER DROPDOWN */}
                  <div
                    style={{
                      padding: "15px 16px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      borderBottom: "1px solid #edf2f7",
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 14 }}>
                        Notifikasi
                      </strong>

                      <div
                        style={{
                          fontSize: 11,
                          color: "#718096",
                          marginTop: 3,
                        }}
                      >
                        {unreadCount} belum dibaca
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Tutup dropdown"
                      style={{
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        color: "#718096",
                      }}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {/* TANDAI SEMUA */}
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={markAllAsRead}
                      style={{
                        width: "100%",
                        padding: "10px 16px",
                        border: "none",
                        background: "#f7fafc",
                        color: "#3182ce",
                        fontSize: 12,
                        fontWeight: 600,
                        textAlign: "left",
                        cursor: loading ? "not-allowed" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 7,
                      }}
                    >
                      <CheckCheck size={15} />
                      Tandai semua dibaca
                    </button>
                  )}

                  {/* DAFTAR NOTIFIKASI */}
                  <div
                    style={{
                      maxHeight: 360,
                      overflowY: "auto",
                    }}
                  >
                    {notifications.length === 0 ? (
                      <div
                        style={{
                          padding: 30,
                          textAlign: "center",
                          color: "#a0aec0",
                        }}
                      >
                        <Bell
                          size={28}
                          style={{ margin: "0 auto 8px" }}
                        />

                        <p style={{ fontSize: 13 }}>
                          Belum ada notifikasi
                        </p>
                      </div>
                    ) : (
                      notifications.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            padding: "13px 15px",
                            display: "flex",
                            gap: 10,
                            borderBottom: "1px solid #edf2f7",
                            background: item.isRead
                              ? "#ffffff"
                              : "#ebf8ff",
                          }}
                        >
                          {/* IKON */}
                          <div
                            style={{
                              width: 34,
                              height: 34,
                              flexShrink: 0,
                              borderRadius: 10,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              background: "#ebf4ff",
                              color: "#3182ce",
                            }}
                          >
                            {getIcon(item.type)}
                          </div>

                          {/* ISI NOTIFIKASI */}
                          <div
                            style={{
                              flex: 1,
                              minWidth: 0,
                            }}
                          >
                            <Link
                              href={getComplaintUrl(item)}
                              onClick={() => {
                                setOpen(false);

                                // Notifikasi tanpa pengaduan
                                // ditandai dibaca sebelum membuka halaman
                                if (!item.complaint?.id) {
                                  markAsRead(item.id);
                                }
                              }}
                              style={{
                                textDecoration: "none",
                                color: "inherit",
                                display: "block",
                              }}
                            >
                              <strong
                                style={{
                                  fontSize: 12,
                                  display: "block",
                                  marginBottom: 4,
                                  color: "#1e3a5f",
                                }}
                              >
                                {item.title}
                              </strong>

                              <p
                                style={{
                                  fontSize: 11,
                                  color: "#4a5568",
                                  lineHeight: 1.5,
                                  margin: 0,
                                }}
                              >
                                {item.message}
                              </p>

                              {item.complaint && (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                    marginTop: 7,
                                    fontSize: 10,
                                    color: "#2563eb",
                                    fontWeight: 650,
                                  }}
                                >
                                  <ExternalLink size={11} />
                                  Buka detail pengaduan
                                </span>
                              )}
                            </Link>

                            {/* TANGGAL DAN TOMBOL BACA */}
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 5,
                                marginTop: 7,
                              }}
                            >
                              <span
                                style={{
                                  fontSize: 10,
                                  color: "#a0aec0",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                <Clock size={11} />
                                {formatDate(item.createdAt)}
                              </span>

                              {!item.isRead && (
                                <button
                                  type="button"
                                  disabled={loading}
                                  onClick={() => markAsRead(item.id)}
                                  style={{
                                    border: "none",
                                    background: "transparent",
                                    color: "#3182ce",
                                    fontSize: 10,
                                    cursor: loading
                                      ? "not-allowed"
                                      : "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 3,
                                  }}
                                >
                                  <Check size={12} />
                                  Dibaca
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* LIHAT SEMUA */}
                  <Link
                    href="/mahasiswa/notifikasi"
                    onClick={() => setOpen(false)}
                    style={{
                      display: "block",
                      padding: 13,
                      textAlign: "center",
                      color: "#3182ce",
                      fontWeight: 600,
                      fontSize: 12,
                      textDecoration: "none",
                      borderTop: "1px solid #edf2f7",
                    }}
                  >
                    Lihat Semua Notifikasi
                  </Link>
                </div>
              </>
            )}
          </div>
        )}

        {/* IKON UNTUK ROLE LAIN */}
        {role !== "mahasiswa" && (
          <Bell size={18} color="#718096" />
        )}

        {/* PROFIL PENGGUNA */}
        <div className="avatar">
          {names[role]?.[0] || "U"}
        </div>

        <div>
          <strong>{names[role] || "Pengguna"}</strong>

          <br />

          <small>
            Area {names[role] || "Pengguna"}
          </small>
        </div>
      </div>
    </header>
  );
}
