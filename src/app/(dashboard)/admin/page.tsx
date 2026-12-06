import { ArrowRight, CalendarDays, ClipboardList } from "lucide-react";
import Link from "next/link";
import AdminAnimatedCount from "@/components/admin-animated-count";
import ComplaintTable, {
  type ComplaintTableItem,
} from "@/components/complaint-table";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getAdminDashboardOverview } from "@/lib/dashboard-queries";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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

function DashboardError() {
  return (
    <section
      className="admin-alert admin-alert--error"
      role="alert"
      aria-labelledby="admin-error-title"
    >
      <div>
        <strong id="admin-error-title">Data dashboard belum tersedia</strong>
        <p style={{ margin: "4px 0 8px" }}>
          Halaman tidak dapat memuat ringkasan saat ini. Muat ulang halaman
          untuk mencoba kembali.
        </p>
        <Link className="admin-text-link" href="/admin">
          Muat ulang dashboard <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export default async function AdminPage() {
  await requireDashboardRole("ADMIN");

  let payload: Awaited<ReturnType<typeof getAdminDashboardOverview>>;

  try {
    payload = await getAdminDashboardOverview();
  } catch (error) {
    console.error("Gagal mengambil ringkasan dashboard admin:", error);
    return <DashboardError />;
  }

  const { statistics, pengaduanTerbaru, aktivitasTerbaru } = payload;
  const tableItems: ComplaintTableItem[] = pengaduanTerbaru.map((item) => ({
    id: item.id,
    title: item.title,
    category: item.category,
    priority: item.priority,
    location: item.location || "Lokasi tidak dicantumkan",
    reporter: item.reporter?.name || "Pelapor tidak tersedia",
    date: new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(new Date(item.createdAt)),
    status: item.status,
  }));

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
      value: statistics.totalPengaduan,
      meta: "Seluruh laporan tercatat",
      dotClass: "",
    },
    {
      label: "Menunggu",
      value: statistics.menunggu,
      meta: "Perlu verifikasi admin",
      dotClass: "admin-kpi-card__dot--amber",
    },
    {
      label: "Diproses",
      value: statistics.diproses,
      meta: "Sedang ditangani teknisi",
      dotClass: "admin-kpi-card__dot--blue",
    },
    {
      label: "Selesai",
      value: statistics.selesai,
      meta: "Penanganan tuntas",
      dotClass: "admin-kpi-card__dot--teal",
    },
    {
      label: "Ditolak",
      value: statistics.ditolak,
      meta: "Tidak memenuhi kriteria",
      dotClass: "admin-kpi-card__dot--maroon",
    },
  ];

  return (
    <>
      <header className="admin-page-head">
        <div className="admin-page-head__copy">
          <p className="admin-eyebrow">Ringkasan operasional</p>
          <h1>Dashboard Admin</h1>
          <p className="admin-page-head__desc">
            Pantau pengaduan fasilitas, progres penanganan teknisi, dan
            aktivitas administratif di SIPERFA-PNL.
          </p>
        </div>

        <div className="admin-page-head__actions">
          <span className="admin-date-chip">
            <CalendarDays size={15} aria-hidden="true" />
            <span>{todayLabel}</span>
          </span>
          <Link className="admin-btn admin-btn--primary" href="/admin/pengaduan">
            <ClipboardList size={15} aria-hidden="true" />
            Kelola pengaduan
          </Link>
        </div>
      </header>

      <section aria-labelledby="admin-summary-title">
        <h2 className="admin-visually-hidden" id="admin-summary-title">
          Ringkasan statistik pengaduan
        </h2>
        <div className="admin-kpi-grid admin-kpi-grid--5">
          {kpiCards.map((item) => (
            <div className="admin-kpi-card" key={item.label}>
              <div className="admin-kpi-card__top">
                <span className="admin-kpi-card__label">{item.label}</span>
                <span
                  className={`admin-kpi-card__dot ${item.dotClass}`}
                  aria-hidden="true"
                />
              </div>
              <p className="admin-kpi-card__value">
                <AdminAnimatedCount value={item.value} />
              </p>
              <p className="admin-kpi-card__meta">{item.meta}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="admin-overview-grid">
        <section
          className="admin-panel admin-panel--flush"
          aria-labelledby="admin-recent-title"
        >
          <div className="admin-panel__head">
            <div>
              <h2 id="admin-recent-title">Pengaduan terbaru</h2>
              <p className="admin-panel__sub">
                Lima laporan terakhir yang diterima sistem beserta akses detail.
              </p>
            </div>
            <Link className="admin-text-link" href="/admin/pengaduan">
              Semua pengaduan <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <ComplaintTable items={tableItems} />
        </section>

        <div style={{ display: "grid", gap: "18px" }}>
          <section
            className="admin-panel"
            aria-labelledby="admin-activity-title"
          >
            <div className="admin-panel__head">
              <div>
                <h2 id="admin-activity-title">Aktivitas terbaru</h2>
                <p className="admin-panel__sub">
                  Catatan penugasan dan perubahan status terakhir.
                </p>
              </div>
              <Link className="admin-text-link" href="/admin/riwayat">
                Riwayat <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {aktivitasTerbaru.length > 0 ? (
              <ol className="admin-activity-list">
                {aktivitasTerbaru.map((activity) => {
                  const actor = [activity.actorName, activity.actorRole]
                    .filter((value): value is string => Boolean(value))
                    .join(" · ");

                  return (
                    <li className="admin-activity-item" key={activity.id}>
                      <div className="admin-activity-item__meta">
                        <time dateTime={activity.createdAt}>
                          {formatDateTime(activity.createdAt)}
                        </time>
                        <span>{actor || "Sistem"}</span>
                      </div>
                      <strong className="admin-activity-item__title">
                        {activity.title}
                      </strong>
                      {activity.description ? (
                        <p className="admin-activity-item__desc">
                          {activity.description}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="admin-empty-state" style={{ padding: "18px 0" }}>
                Belum ada aktivitas yang tercatat.
              </p>
            )}
          </section>

          <section
            className="admin-panel"
            aria-labelledby="admin-supporting-title"
          >
            <div className="admin-panel__head">
              <div>
                <h2 id="admin-supporting-title">Data pendukung kampus</h2>
                <p className="admin-panel__sub">
                  Ringkasan inventaris dan akun terdaftar.
                </p>
              </div>
            </div>

            <div className="admin-quick-stats">
              <div className="admin-quick-stat">
                <span>Fasilitas terdaftar</span>
                <strong>
                  <AdminAnimatedCount value={statistics.fasilitas} />
                </strong>
              </div>
              <div className="admin-quick-stat">
                <span>Akun pengguna aktif</span>
                <strong>
                  <AdminAnimatedCount value={statistics.totalPengguna} />
                </strong>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "14px",
                paddingTop: "12px",
                borderTop: "1px solid var(--admin-border)",
              }}
            >
              <Link className="admin-text-link" href="/admin/monitoring-teknisi">
                Monitoring teknisi <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link className="admin-text-link" href="/admin/laporan">
                Rekap laporan <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
