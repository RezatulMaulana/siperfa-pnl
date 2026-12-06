import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import { getReporterComplaintHistory } from "@/lib/dashboard-queries";
import ComplaintHistory from "./complaint-history";

export const dynamic = "force-dynamic";

function ComplaintLoadError() {
  return (
    <section className="student-error" role="alert">
      <p className="student-eyebrow">Riwayat pengaduan</p>
      <h1>Pengaduan belum dapat dimuat</h1>
      <p>
        Riwayat laporanmu belum tersedia. Kamu bisa mencoba kembali atau tetap
        membuat pengaduan baru.
      </p>
      <div className="student-error__actions">
        <Link className="student-primary-action" href="/mahasiswa/pengaduan-saya">
          Muat ulang riwayat
        </Link>
        <Link className="student-text-action" href="/mahasiswa/buat-pengaduan">
          Buat pengaduan
        </Link>
      </div>
    </section>
  );
}

export default async function PengaduanSayaPage() {
  const user = await requireDashboardRole("MAHASISWA");

  try {
    const items = await getReporterComplaintHistory({
      id: user.id,
      role: "MAHASISWA",
    });

    return (
      <div className="student-history-page">
        <nav className="student-breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/mahasiswa">Ringkasan</Link>
            </li>
            <li aria-current="page">Pengaduan Saya</li>
          </ol>
        </nav>

        <header className="student-page-heading">
          <p className="student-eyebrow">Perkembangan laporan</p>
          <h1>Pengaduan Saya</h1>
          <p>
            Cari laporan yang pernah kamu kirim dan lihat pembaruan
            penanganannya.
          </p>
        </header>

        {items.length > 0 ? (
          <ComplaintHistory items={items} />
        ) : (
          <section
            className="student-first-use"
            aria-labelledby="student-history-empty-title"
          >
            <p className="student-eyebrow">Riwayat pengaduan</p>
            <h2 id="student-history-empty-title">Belum ada laporan</h2>
            <p>
              Pengaduan yang kamu kirim akan tercatat di sini agar mudah
              dipantau.
            </p>
            <Link
              className="student-text-action"
              href="/mahasiswa/buat-pengaduan"
            >
              Buat pengaduan pertama <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
        )}
      </div>
    );
  } catch (error) {
    console.error("Gagal mengambil riwayat pengaduan mahasiswa:", error);
    return <ComplaintLoadError />;
  }
}
