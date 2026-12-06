import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ComplaintHistoryView from "@/components/complaint-history-view";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getReporterComplaintHistory } from "@/lib/dashboard-queries";

export const dynamic = "force-dynamic";

function DosenComplaintLoadError() {
  return (
    <section className="dosen-error" role="alert">
      <h1>Pengaduan saya belum dapat dimuat</h1>
      <p>
        Riwayat laporan yang Anda buat belum tersedia saat ini. Muat ulang
        halaman atau buat pengaduan baru.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          className="dosen-action dosen-action--secondary"
          href="/dosen/pengaduan-saya"
        >
          Muat ulang riwayat
        </Link>
        <Link
          className="dosen-action dosen-action--primary"
          href="/dosen/buat-pengaduan"
        >
          Buat pengaduan
        </Link>
      </div>
    </section>
  );
}

export default async function DosenPengaduanSayaPage() {
  const user = await requireDashboardRole("DOSEN");

  try {
    const items = await getReporterComplaintHistory({
      id: user.id,
      role: "DOSEN",
    });

    return (
      <div className="student-history-page">
        <nav className="student-breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/dosen">Ringkasan</Link>
            </li>
            <li aria-current="page">Pengaduan Saya</li>
          </ol>
        </nav>

        <header className="student-page-heading">
          <p className="student-eyebrow">Riwayat laporan pribadi</p>
          <h1>Pengaduan Saya</h1>
          <p>
            Pantau pengaduan fasilitas yang Anda kirimkan beserta bukti
            sebelum dan sesudah perbaikan oleh teknisi.
          </p>
        </header>

        {items.length > 0 ? (
          <ComplaintHistoryView
            items={items}
            createHref="/dosen/buat-pengaduan"
          />
        ) : (
          <section
            className="student-first-use"
            aria-labelledby="dosen-history-empty-title"
          >
            <p className="student-eyebrow">Riwayat pengaduan</p>
            <h2 id="dosen-history-empty-title">Belum ada pengaduan</h2>
            <p>
              Pengaduan fasilitas yang Anda kirim akan tampil di halaman ini
              lengkap dengan status, laporan teknisi, dan bukti perbaikan.
            </p>
            <Link
              className="student-text-action"
              href="/dosen/buat-pengaduan"
            >
              Buat pengaduan pertama <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
        )}
      </div>
    );
  } catch (error) {
    console.error("Gagal mengambil riwayat pengaduan dosen:", error);
    return <DosenComplaintLoadError />;
  }
}
