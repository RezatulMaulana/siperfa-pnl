import Link from "next/link";
import { ArrowUpRight, Bell, Calendar } from "lucide-react";
import AnimatedCount from "@/components/animated-count";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getTechnicianDashboardOverview, getUserNotifications } from "@/lib/dashboard-queries";

export const dynamic = "force-dynamic";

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

const PRIORITY_LABELS: Record<string, string> = {
  DARURAT: "Darurat",
  TINGGI: "Tinggi",
  SEDANG: "Sedang",
  RENDAH: "Rendah",
};

const PRIORITY_BADGE_CLASSES: Record<string, string> = {
  DARURAT: "teknisi-badge teknisi-badge--darurat",
  TINGGI: "teknisi-badge teknisi-badge--tinggi",
  SEDANG: "teknisi-badge teknisi-badge--sedang",
  RENDAH: "teknisi-badge teknisi-badge--rendah",
};

function shortTaskCode(id: string) {
  return `#${id.slice(-6).toUpperCase()}`;
}

function formatDateChip(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function formatDateTime(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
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

function OverviewError() {
  return (
    <section className="teknisi-error" role="alert">
      <h1>Ringkasan Teknisi Tidak Dapat Dimuat</h1>
      <p>Terjadi kendala saat mengambil data tugas yang ditugaskan kepada akun Anda.</p>
      <Link className="teknisi-button teknisi-button--secondary teknisi-button--sm" href="/teknisi">
        Muat ulang halaman
      </Link>
    </section>
  );
}

export default async function TechnicianOverviewPage() {
  try {
    const user = await requireDashboardRole("TEKNISI");
    const [overview, notificationData] = await Promise.all([
      getTechnicianDashboardOverview(user.id),
      getUserNotifications(user.id, 4),
    ]);

    const { summary, attentionTasks, recentTasks } = overview;
    const { notifications, unreadCount } = notificationData;

    return (
      <div className="teknisi-overview">
        <header className="teknisi-page-heading">
          <div className="teknisi-page-heading__copy">
            <p className="teknisi-eyebrow">Ruang kerja teknisi</p>
            <h1>
              Selamat datang, <span>{user.name}</span>
            </h1>
            <p className="teknisi-page-heading__desc">
              Pantau tugas pemeliharaan yang ditugaskan kepada Anda, prioritaskan penanganan mendesak, dan laporkan progres lapangan.
            </p>
          </div>
          <div className="teknisi-page-heading__actions">
            <span className="teknisi-date-chip">
              <Calendar size={14} aria-hidden="true" />
              {formatDateChip(new Date())}
            </span>
            <Link className="teknisi-button teknisi-button--primary" href="/teknisi/tugas">
              Buka tugas saya
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </header>

        <section className="teknisi-kpi-grid" aria-label="Ringkasan beban tugas teknisi">
          <article className="teknisi-kpi-card">
            <div className="teknisi-kpi-card__top">
              <span className="teknisi-kpi-card__label">Total tugas</span>
              <span className="teknisi-kpi-card__dot" aria-hidden="true" />
            </div>
            <p className="teknisi-kpi-card__value">
              <AnimatedCount value={summary.total} />
            </p>
            <p className="teknisi-kpi-card__meta">
              {summary.ditolak > 0
                ? `${summary.ditolak} laporan ditutup/ditolak`
                : "Seluruh pengaduan yang ditugaskan"}
            </p>
          </article>

          <article className="teknisi-kpi-card">
            <div className="teknisi-kpi-card__top">
              <span className="teknisi-kpi-card__label">Menunggu</span>
              <span className="teknisi-kpi-card__dot teknisi-kpi-card__dot--amber" aria-hidden="true" />
            </div>
            <p className="teknisi-kpi-card__value">
              <AnimatedCount value={summary.menunggu} />
            </p>
            <p className="teknisi-kpi-card__meta">Perlu pemeriksaan awal teknisi</p>
          </article>

          <article className="teknisi-kpi-card">
            <div className="teknisi-kpi-card__top">
              <span className="teknisi-kpi-card__label">Dalam proses</span>
              <span className="teknisi-kpi-card__dot teknisi-kpi-card__dot--blue" aria-hidden="true" />
            </div>
            <p className="teknisi-kpi-card__value">
              <AnimatedCount value={summary.diproses} />
            </p>
            <p className="teknisi-kpi-card__meta">Sedang dikerjakan di lapangan</p>
          </article>

          <article className="teknisi-kpi-card">
            <div className="teknisi-kpi-card__top">
              <span className="teknisi-kpi-card__label">Selesai</span>
              <span className="teknisi-kpi-card__dot teknisi-kpi-card__dot--teal" aria-hidden="true" />
            </div>
            <p className="teknisi-kpi-card__value">
              <AnimatedCount value={summary.selesai} />
            </p>
            <p className="teknisi-kpi-card__meta">Tuntas dengan dokumentasi hasil</p>
          </article>
        </section>

        <div className="teknisi-overview-grid">
          <section
            className="teknisi-panel teknisi-panel--flush"
            aria-labelledby="teknisi-priority-heading"
          >
            <div className="teknisi-panel__head">
              <div>
                <h2 id="teknisi-priority-heading">Tugas prioritas lapangan</h2>
                <p className="teknisi-panel__sub">
                  Penugasan aktif berstatus menunggu atau diproses yang diurutkan menurut urgensi.
                </p>
              </div>
              <Link className="teknisi-text-link" href="/teknisi/tugas">
                Semua tugas
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {attentionTasks.length === 0 ? (
              <div style={{ padding: "20px" }}>
                <div className="teknisi-empty">
                  Belum ada tugas aktif yang perlu segera ditindaklanjuti.
                </div>
              </div>
            ) : (
              <div className="teknisi-table-scroll">
                <table className="teknisi-table">
                  <thead>
                    <tr>
                      <th scope="col">Kode</th>
                      <th scope="col">Pengaduan &amp; lokasi</th>
                      <th scope="col">Prioritas</th>
                      <th scope="col">Status</th>
                      <th scope="col">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attentionTasks.map((task) => {
                      const lokasi = task.facility?.location ?? task.location;
                      return (
                        <tr key={task.id}>
                          <td>
                            <span className="teknisi-code">{shortTaskCode(task.id)}</span>
                          </td>
                          <td>
                            <div className="teknisi-table__title">{task.title}</div>
                            <div className="teknisi-table__sub">
                              {task.category} · {lokasi}
                            </div>
                          </td>
                          <td>
                            <span
                              className={
                                PRIORITY_BADGE_CLASSES[task.priority] ?? "teknisi-badge"
                              }
                            >
                              {PRIORITY_LABELS[task.priority] ?? task.priority}
                            </span>
                          </td>
                          <td>
                            <span
                              className={
                                STATUS_BADGE_CLASSES[task.status] ?? "teknisi-badge"
                              }
                            >
                              {STATUS_LABELS[task.status] ?? task.status}
                            </span>
                          </td>
                          <td>
                            <Link
                              className="teknisi-button teknisi-button--secondary teknisi-button--sm"
                              href={`/teknisi/tugas?pengaduan=${encodeURIComponent(task.id)}`}
                            >
                              Tangani
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div style={{ display: "grid", gap: "18px" }}>
            <section className="teknisi-panel" aria-labelledby="teknisi-recent-heading">
              <div className="teknisi-panel__head">
                <div>
                  <h2 id="teknisi-recent-heading">Pembaruan terbaru</h2>
                  <p className="teknisi-panel__sub">Aktivitas terakhir dari tugas Anda.</p>
                </div>
              </div>

              {recentTasks.length === 0 ? (
                <div className="teknisi-empty">Belum ada tugas yang ditugaskan.</div>
              ) : (
                <ul className="teknisi-compact-list">
                  {recentTasks.map((task) => (
                    <li key={task.id} className="teknisi-compact-item">
                      <div className="teknisi-compact-item__top">
                        <Link
                          className="teknisi-compact-item__title"
                          href={`/teknisi/tugas?pengaduan=${encodeURIComponent(task.id)}`}
                        >
                          {task.title}
                        </Link>
                        <span
                          className={
                            STATUS_BADGE_CLASSES[task.status] ?? "teknisi-badge"
                          }
                        >
                          {STATUS_LABELS[task.status] ?? task.status}
                        </span>
                      </div>
                      <p className="teknisi-compact-item__meta">
                        {shortTaskCode(task.id)} · {task.facility?.location ?? task.location} ·{" "}
                        {formatDateTime(task.updatedAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="teknisi-panel" aria-labelledby="teknisi-notif-heading">
              <div className="teknisi-panel__head">
                <div>
                  <h2 id="teknisi-notif-heading">Notifikasi tugas</h2>
                  <p className="teknisi-panel__sub">
                    {unreadCount > 0
                      ? `${unreadCount} notifikasi belum dibaca`
                      : "Semua notifikasi telah dibaca"}
                  </p>
                </div>
                <Link className="teknisi-text-link" href="/teknisi/notifikasi">
                  <Bell size={14} aria-hidden="true" />
                  Buka semua
                </Link>
              </div>

              {notifications.length === 0 ? (
                <div className="teknisi-empty">Belum ada notifikasi tugas.</div>
              ) : (
                <ul className="teknisi-compact-list">
                  {notifications.map((item) => {
                    const targetHref = item.complaint
                      ? `/teknisi/tugas?pengaduan=${encodeURIComponent(item.complaint.id)}&notifikasi=${encodeURIComponent(item.id)}`
                      : "/teknisi/notifikasi";

                    return (
                      <li key={item.id} className="teknisi-compact-item">
                        <div className="teknisi-compact-item__top">
                          <Link className="teknisi-compact-item__title" href={targetHref}>
                            {item.title}
                          </Link>
                          {!item.isRead ? (
                            <span className="teknisi-badge teknisi-badge--info">Baru</span>
                          ) : null}
                        </div>
                        <p className="teknisi-compact-item__meta">{item.message}</p>
                        <p className="teknisi-compact-item__meta">
                          {formatDateTime(item.createdAt)}
                        </p>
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
  } catch (error) {
    console.error("Technician overview error:", error);
    return <OverviewError />;
  }
}
