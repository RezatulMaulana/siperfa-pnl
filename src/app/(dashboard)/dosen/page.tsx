import { ArrowRight, Bell, CalendarDays, Plus } from "lucide-react";
import Link from "next/link";
import AnimatedCount from "@/components/animated-count";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import {
  getDosenDashboardOverview,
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
    return "dosen-badge dosen-badge--tinggi";
  }
  if (value === "RENDAH" || value === "LOW") {
    return "dosen-badge dosen-badge--rendah";
  }
  return "dosen-badge dosen-badge--sedang";
}

function DashboardError() {
  return (
    <section className="dosen-error" role="alert">
      <h1>Ringkasan belum dapat dimuat</h1>
      <p>
        Data pengaduan tidak tersedia saat ini. Muat ulang halaman untuk
        mencoba kembali.
      </p>
      <Link className="dosen-action dosen-action--secondary" href="/dosen">
        Muat ulang ringkasan
      </Link>
    </section>
  );
}

export default async function DosenPage() {
  const user = await requireDashboardRole("DOSEN");
  const accountName = user.name.trim() || "Dosen";

  let payload: Awaited<ReturnType<typeof getDosenDashboardOverview>>;
  let notificationPayload: Awaited<ReturnType<typeof getUserNotifications>>;

  try {
    [payload, notificationPayload] = await Promise.all([
      getDosenDashboardOverview(),
      getUserNotifications(user.id, 4),
    ]);
  } catch (error) {
    console.error("Gagal mengambil ringkasan dashboard dosen:", error);
    return <DashboardError />;
  }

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
      value: payload.total,
      meta: "Dapat dipantau akun dosen",
      dotClass: "",
    },
    {
      label: "Menunggu",
      value: payload.menunggu,
      meta: "Menunggu verifikasi",
      dotClass: "dosen-kpi-card__dot--amber",
    },
    {
      label: "Diproses",
      value: payload.diproses,
      meta: "Sedang ditindaklanjuti",
      dotClass: "dosen-kpi-card__dot--blue",
    },
    {
      label: "Selesai",
      value: payload.selesai,
      meta: "Penanganan tuntas",
      dotClass: "dosen-kpi-card__dot--teal",
    },
    {
      label: "Ditolak",
      value: payload.ditolak,
      meta: "Tidak diproses lanjut",
      dotClass: "dosen-kpi-card__dot--maroon",
    },
  ];

  const progressSegments = [
    {
      key: "SELESAI",
      label: "Selesai",
      count: payload.selesai,
      segClass: "dosen-progress-bar__seg--selesai",
      dotClass: "dosen-kpi-card__dot--teal",
    },
    {
      key: "DIPROSES",
      label: "Diproses",
      count: payload.diproses,
      segClass: "dosen-progress-bar__seg--diproses",
      dotClass: "dosen-kpi-card__dot--blue",
    },
    {
      key: "MENUNGGU",
      label: "Menunggu",
      count: payload.menunggu,
      segClass: "dosen-progress-bar__seg--menunggu",
      dotClass: "dosen-kpi-card__dot--amber",
    },
    {
      key: "DITOLAK",
      label: "Ditolak",
      count: payload.ditolak,
      segClass: "dosen-progress-bar__seg--ditolak",
      dotClass: "dosen-kpi-card__dot--maroon",
    },
  ];

  const completionPercent =
    payload.total > 0
      ? Math.round((payload.selesai / payload.total) * 100)
      : 0;

  return (
    <div className="dosen-overview">
      <header className="dosen-page-heading">
        <div className="dosen-page-heading__copy">
          <p className="dosen-eyebrow">Dashboard dosen</p>
          <h1>
            Selamat datang, <span>{accountName}</span>
          </h1>
          <p className="dosen-page-heading__desc">
            Pantau status, prioritas, dan perkembangan pengaduan fasilitas yang
            tersedia untuk akun dosen.
          </p>
        </div>

        <div className="dosen-page-heading__actions">
          <span className="dosen-date-chip">
            <CalendarDays size={15} aria-hidden="true" />
            <span>{todayLabel}</span>
          </span>
          <Link
            className="dosen-action dosen-action--secondary"
            href="/dosen/buat-pengaduan"
          >
            <Plus size={15} aria-hidden="true" />
            Buat Pengaduan
          </Link>
          <Link
            className="dosen-action dosen-action--primary"
            href="/dosen/monitoring"
          >
            Buka monitoring
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section aria-labelledby="dosen-summary-title">
        <h2 className="dosen-visually-hidden" id="dosen-summary-title">
          Ringkasan statistik pengaduan
        </h2>
        <div className="dosen-kpi-grid">
          {kpiCards.map((item) => (
            <div className="dosen-kpi-card" key={item.label}>
              <div className="dosen-kpi-card__top">
                <span className="dosen-kpi-card__label">{item.label}</span>
                <span
                  className={`dosen-kpi-card__dot ${item.dotClass}`}
                  aria-hidden="true"
                />
              </div>
              <p className="dosen-kpi-card__value">
                <AnimatedCount value={item.value} />
              </p>
              <p className="dosen-kpi-card__meta">{item.meta}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="dosen-overview-grid">
        <section
          className="dosen-panel dosen-panel--flush"
          aria-labelledby="dosen-recent-title"
        >
          <div className="dosen-panel__head">
            <div>
              <h2 id="dosen-recent-title">Pengaduan terbaru</h2>
              <p className="dosen-panel__sub">
                Lima laporan terbaru yang tersedia melalui layanan pemantauan
                DOSEN.
              </p>
            </div>
            <Link className="dosen-text-link" href="/dosen/monitoring">
              Lihat semua pengaduan
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {payload.recentComplaints.length > 0 ? (
            <div
              className="dosen-table-scroll"
              role="region"
              aria-label="Tabel pengaduan terbaru untuk pemantauan dosen"
              tabIndex={0}
            >
              <table className="dosen-table">
                <thead>
                  <tr>
                    <th scope="col">Pengaduan</th>
                    <th scope="col">Kategori</th>
                    <th scope="col">Prioritas</th>
                    <th scope="col">Pelapor</th>
                    <th scope="col">Tanggal</th>
                    <th scope="col">Status</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {payload.recentComplaints.map((item) => {
                    const detailHref = `/dosen/monitoring?pengaduan=${encodeURIComponent(item.id)}`;

                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="dosen-table__title">{item.title}</div>
                          <div className="dosen-table__sub">
                            {item.facility?.name ||
                              item.location ||
                              "Lokasi tidak dicantumkan"}
                          </div>
                        </td>
                        <td>{item.category || "Tidak dicantumkan"}</td>
                        <td>
                          <span className={priorityBadgeClass(item.priority)}>
                            {item.priority}
                          </span>
                        </td>
                        <td>
                          {item.reporter?.name || "Informasi tidak tersedia"}
                        </td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          {formatDate(item.createdAt)}
                        </td>
                        <td>
                          <span
                            className={`dosen-badge dosen-badge--${item.status.toLowerCase()}`}
                          >
                            {statusLabel(item.status)}
                          </span>
                        </td>
                        <td>
                          <Link
                            className="dosen-text-link"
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
          ) : (
            <div style={{ padding: "20px" }}>
              <p className="dosen-empty">
                Belum ada pengaduan yang tersedia untuk ditampilkan.
              </p>
            </div>
          )}
        </section>

        <div style={{ display: "grid", gap: "18px" }}>
          <section
            className="dosen-panel"
            aria-labelledby="dosen-progress-title"
          >
            <div className="dosen-panel__head">
              <div>
                <h2 id="dosen-progress-title">Distribusi status</h2>
                <p className="dosen-panel__sub">
                  Ringkasan dari {payload.total} laporan tercatat.
                </p>
              </div>
              <span className="dosen-badge dosen-badge--selesai tabular-nums">
                {completionPercent}% selesai
              </span>
            </div>

            <div
              className="dosen-progress-bar"
              role="img"
              aria-label={`Selesai ${payload.selesai}, Diproses ${payload.diproses}, Menunggu ${payload.menunggu}, Ditolak ${payload.ditolak} dari ${payload.total} pengaduan`}
            >
              {progressSegments.map((segment) =>
                segment.count > 0 && payload.total > 0 ? (
                  <span
                    key={segment.key}
                    className={segment.segClass}
                    style={{
                      width: `${(segment.count / payload.total) * 100}%`,
                    }}
                  />
                ) : null
              )}
            </div>

            <div className="dosen-progress-legend">
              {progressSegments.map((segment) => (
                <div
                  className="dosen-progress-legend__row"
                  key={segment.key}
                >
                  <span className="inline-flex items-center gap-2 text-[#263238]">
                    <span
                      className={`dosen-kpi-card__dot ${segment.dotClass}`}
                      aria-hidden="true"
                    />
                    <span>{segment.label}</span>
                  </span>
                  <strong className="text-[#12304a] tabular-nums">
                    {segment.count}
                  </strong>
                </div>
              ))}
            </div>
          </section>

          <section
            className="dosen-panel"
            aria-labelledby="dosen-notif-summary-title"
          >
            <div className="dosen-panel__head">
              <div>
                <h2
                  id="dosen-notif-summary-title"
                  className="inline-flex items-center gap-2"
                >
                  <Bell
                    size={16}
                    color="var(--dosen-blue)"
                    aria-hidden="true"
                  />
                  Notifikasi terbaru
                </h2>
                <p className="dosen-panel__sub">
                  {notificationPayload.unreadCount > 0
                    ? `${notificationPayload.unreadCount} belum dibaca.`
                    : "Semua pemberitahuan sudah dibaca."}
                </p>
              </div>
              <Link className="dosen-text-link" href="/dosen/notifikasi">
                Semua <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {notificationPayload.notifications.length === 0 ? (
              <p className="dosen-panel__sub" style={{ padding: "8px 0" }}>
                Belum ada notifikasi untuk akun Anda.
              </p>
            ) : (
              <ul className="dosen-notif-summary">
                {notificationPayload.notifications.map((item) => {
                  const href = item.complaint?.id
                    ? `/dosen/monitoring?pengaduan=${encodeURIComponent(item.complaint.id)}&notifikasi=${encodeURIComponent(item.id)}`
                    : "/dosen/notifikasi";

                  return (
                    <li className="dosen-notif-summary__item" key={item.id}>
                      <div className="dosen-notif-summary__top">
                        <Link
                          className="dosen-notif-summary__title"
                          href={href}
                        >
                          {item.title}
                        </Link>
                        {!item.isRead ? (
                          <span className="dosen-badge dosen-badge--info">
                            Baru
                          </span>
                        ) : null}
                      </div>
                      <p className="dosen-notif-summary__msg">
                        {item.message}
                      </p>
                      <time
                        className="dosen-notif-summary__time"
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
        </div>
      </div>
    </div>
  );
}
