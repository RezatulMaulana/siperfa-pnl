import { ArrowRight, Bell, CalendarDays, Plus } from "lucide-react";
import Link from "next/link";
import AnimatedCount from "@/components/animated-count";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import {
  getStudentDashboardOverview,
  getUserNotifications,
} from "@/lib/dashboard-queries";

export const dynamic = "force-dynamic";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    MENUNGGU: "Menunggu",
    DIPROSES: "Diproses",
    SELESAI: "Selesai",
    DITOLAK: "Ditolak",
  };

  return labels[status] ?? status;
}

function priorityBadgeClass(priority: string) {
  const value = priority.toUpperCase();
  if (value === "DARURAT" || value === "TINGGI" || value === "HIGH") {
    return "student-badge student-badge--tinggi";
  }
  if (value === "RENDAH" || value === "LOW") {
    return "student-badge student-badge--rendah";
  }
  return "student-badge student-badge--sedang";
}

function DashboardError() {
  return (
    <section
      className="student-error"
      role="alert"
      aria-labelledby="student-error-title"
    >
      <h2 id="student-error-title">Pengaduan belum dapat dimuat</h2>
      <p>
        Ringkasan laporanmu belum tersedia. Muat ulang halaman untuk mencoba
        kembali.
      </p>
      <Link className="student-link" href="/mahasiswa">
        Muat ulang dashboard <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  );
}

export default async function MahasiswaPage() {
  const user = await requireDashboardRole("MAHASISWA");

  let overview: Awaited<ReturnType<typeof getStudentDashboardOverview>>;
  let notificationPayload: Awaited<ReturnType<typeof getUserNotifications>>;

  try {
    [overview, notificationPayload] = await Promise.all([
      getStudentDashboardOverview(user.id),
      getUserNotifications(user.id, 4),
    ]);
  } catch (error) {
    console.error("Gagal mengambil pengaduan mahasiswa:", error);
    return <DashboardError />;
  }

  const { total, counts, recentComplaints } = overview;
  const { notifications, unreadCount } = notificationPayload;
  const accountName = user.name.trim() || "Mahasiswa";

  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  const kpiCards = [
    {
      label: "Total pengaduan",
      value: total,
      meta: "Tercatat pada akunmu",
      dotClass: "",
    },
    {
      label: "Menunggu",
      value: counts.MENUNGGU,
      meta: "Menunggu verifikasi",
      dotClass: "student-kpi-card__dot--amber",
    },
    {
      label: "Diproses",
      value: counts.DIPROSES,
      meta: "Sedang ditindaklanjuti",
      dotClass: "student-kpi-card__dot--blue",
    },
    {
      label: "Selesai",
      value: counts.SELESAI,
      meta: "Penanganan tuntas",
      dotClass: "student-kpi-card__dot--teal",
    },
  ];

  const progressSegments = [
    {
      key: "SELESAI",
      label: "Selesai",
      count: counts.SELESAI,
      segClass: "student-progress-bar__seg--selesai",
      dotClass: "student-kpi-card__dot--teal",
    },
    {
      key: "DIPROSES",
      label: "Diproses",
      count: counts.DIPROSES,
      segClass: "student-progress-bar__seg--diproses",
      dotClass: "student-kpi-card__dot--blue",
    },
    {
      key: "MENUNGGU",
      label: "Menunggu",
      count: counts.MENUNGGU,
      segClass: "student-progress-bar__seg--menunggu",
      dotClass: "student-kpi-card__dot--amber",
    },
    {
      key: "DITOLAK",
      label: "Ditolak",
      count: counts.DITOLAK,
      segClass: "student-progress-bar__seg--ditolak",
      dotClass: "student-kpi-card__dot--maroon",
    },
  ];

  const completionPercent =
    total > 0 ? Math.round((counts.SELESAI / total) * 100) : 0;

  return (
    <div className="student-overview">
      <section className="student-welcome" aria-labelledby="student-welcome-title">
        <div className="student-welcome__copy">
          <p className="student-eyebrow">Dashboard mahasiswa</p>
          <h1 id="student-welcome-title">
            Selamat datang, <span>{accountName}</span>
          </h1>
          <p>
            Sampaikan kendala fasilitas kampus dan pantau perkembangan
            pengaduan yang kamu kirimkan.
          </p>
        </div>
        <div className="student-welcome__actions">
          <span className="student-date-chip">
            <CalendarDays size={15} aria-hidden="true" />
            <span>{todayLabel}</span>
          </span>
          <Link
            className="student-primary-action"
            href="/mahasiswa/buat-pengaduan"
          >
            <Plus size={16} aria-hidden="true" />
            Buat Pengaduan
          </Link>
        </div>
      </section>

      <section aria-labelledby="student-status-title">
        <h2 className="student-visually-hidden" id="student-status-title">
          Ringkasan status pengaduan
        </h2>
        <div className="student-kpi-grid">
          {kpiCards.map((item) => (
            <div className="student-kpi-card" key={item.label}>
              <div className="student-kpi-card__top">
                <span className="student-kpi-card__label">{item.label}</span>
                <span
                  className={`student-kpi-card__dot ${item.dotClass}`}
                  aria-hidden="true"
                />
              </div>
              <p className="student-kpi-card__value">
                <AdminSafeCount value={item.value} />
              </p>
              <p className="student-kpi-card__meta">{item.meta}</p>
            </div>
          ))}
        </div>
      </section>

      {total === 0 ? (
        <div className="student-overview-grid">
          <section
            className="student-first-use"
            aria-labelledby="student-first-use-title"
          >
            <p className="student-eyebrow">Langkah pertama</p>
            <h2 id="student-first-use-title">Belum ada pengaduan</h2>
            <p>
              Jika menemukan fasilitas kampus yang bermasalah, buat laporan
              pertamamu. Status dan pembaruannya akan tampil di ruang ini.
            </p>
            <Link
              className="student-text-action"
              href="/mahasiswa/buat-pengaduan"
            >
              Mulai buat pengaduan{" "}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </section>

          <NotificationSummaryPanel
            notifications={notifications}
            unreadCount={unreadCount}
          />
        </div>
      ) : (
        <div className="student-overview-grid">
          <section
            className="student-panel student-panel--flush"
            aria-labelledby="student-recent-title"
          >
            <div className="student-panel__head">
              <div>
                <h2 id="student-recent-title">Pengaduan terbaru</h2>
                <p className="student-panel__sub">
                  Maksimal lima laporan terbaru yang kamu kirimkan.
                </p>
              </div>
              <Link className="student-link" href="/mahasiswa/pengaduan-saya">
                Lihat semua <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <div
              className="student-table-scroll"
              role="region"
              aria-label="Tabel pengaduan terbaru mahasiswa"
              tabIndex={0}
            >
              <table className="student-table">
                <thead>
                  <tr>
                    <th scope="col">Pengaduan</th>
                    <th scope="col">Kategori</th>
                    <th scope="col">Tanggal</th>
                    <th scope="col">Prioritas</th>
                    <th scope="col">Status</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {recentComplaints.map((item) => {
                    const detailHref = `/mahasiswa/pengaduan-saya?pengaduan=${encodeURIComponent(item.id)}`;

                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="student-table__title">
                            {item.title}
                          </div>
                          <div className="student-table__sub">
                            {item.location}
                          </div>
                        </td>
                        <td>{item.category || "Tidak dicantumkan"}</td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          {formatDate(item.createdAt)}
                        </td>
                        <td>
                          <span className={priorityBadgeClass(item.priority)}>
                            {item.priority}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`student-badge student-badge--${item.status.toLowerCase()}`}
                          >
                            {statusLabel(item.status)}
                          </span>
                        </td>
                        <td>
                          <Link
                            className="student-link"
                            href={detailHref}
                            aria-label={`Lihat detail pengaduan: ${item.title}`}
                          >
                            Detail
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <div style={{ display: "grid", gap: "18px" }}>
            <section
              className="student-panel"
              aria-labelledby="student-progress-title"
            >
              <div className="student-panel__head">
                <div>
                  <h2 id="student-progress-title">Progres pengaduan</h2>
                  <p className="student-panel__sub">
                    Distribusi status dari {total} laporan tercatat.
                  </p>
                </div>
                <span className="student-badge student-badge--selesai tabular-nums">
                  {completionPercent}% selesai
                </span>
              </div>

              <div
                className="student-progress-bar"
                role="img"
                aria-label={`Selesai ${counts.SELESAI}, Diproses ${counts.DIPROSES}, Menunggu ${counts.MENUNGGU}, Ditolak ${counts.DITOLAK} dari ${total} pengaduan`}
              >
                {progressSegments.map((segment) =>
                  segment.count > 0 ? (
                    <span
                      key={segment.key}
                      className={segment.segClass}
                      style={{
                        width: `${(segment.count / total) * 100}%`,
                      }}
                    />
                  ) : null
                )}
              </div>

              <div className="student-progress-legend">
                {progressSegments.map((segment) => (
                  <div
                    className="student-progress-legend__row"
                    key={segment.key}
                  >
                    <span className="student-progress-legend__label">
                      <span
                        className={`student-kpi-card__dot ${segment.dotClass}`}
                        aria-hidden="true"
                      />
                      <span>{segment.label}</span>
                    </span>
                    <span className="student-progress-legend__value">
                      {segment.count}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <NotificationSummaryPanel
              notifications={notifications}
              unreadCount={unreadCount}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function AdminSafeCount({ value }: { value: number }) {
  return <AnimatedCount value={value} />;
}

function NotificationSummaryPanel({
  notifications,
  unreadCount,
}: {
  notifications: Awaited<ReturnType<typeof getUserNotifications>>["notifications"];
  unreadCount: number;
}) {
  return (
    <section
      className="student-panel"
      aria-labelledby="student-notif-summary-title"
    >
      <div className="student-panel__head">
        <div>
          <h2
            id="student-notif-summary-title"
            className="inline-flex items-center gap-2"
          >
            <Bell size={16} color="var(--student-blue)" aria-hidden="true" />
            Notifikasi terbaru
          </h2>
          <p className="student-panel__sub">
            {unreadCount > 0
              ? `${unreadCount} pemberitahuan belum dibaca.`
              : "Semua pemberitahuan sudah dibaca."}
          </p>
        </div>
        <Link className="student-link" href="/mahasiswa/notifikasi">
          Semua <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {notifications.length === 0 ? (
        <p className="student-panel__sub" style={{ padding: "8px 0" }}>
          Belum ada notifikasi untuk akunmu.
        </p>
      ) : (
        <ul className="student-notif-summary">
          {notifications.map((item) => {
            const href = item.complaint?.id
              ? `/mahasiswa/pengaduan-saya?pengaduan=${encodeURIComponent(item.complaint.id)}&notifikasi=${encodeURIComponent(item.id)}`
              : "/mahasiswa/notifikasi";

            return (
              <li className="student-notif-summary__item" key={item.id}>
                <div className="student-notif-summary__top">
                  <Link className="student-notif-summary__title" href={href}>
                    {item.title}
                  </Link>
                  {!item.isRead ? (
                    <span className="student-badge student-badge--info">
                      Baru
                    </span>
                  ) : null}
                </div>
                <p className="student-notif-summary__msg">{item.message}</p>
                <time
                  className="student-notif-summary__time"
                  dateTime={item.createdAt}
                >
                  {formatDateTime(item.createdAt)}
                </time>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
