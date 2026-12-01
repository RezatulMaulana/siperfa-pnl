
import DashboardShell from "@/components/dashboard-shell";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  Plus,
  XCircle,
  FileText,
  Info,
  ArrowRight,
  Activity,
} from "lucide-react";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function MahasiswaPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) redirect("/login");

  const user = await verifyToken(token);

  if (!user || user.role !== "MAHASISWA" || typeof user.id !== "string") {
    redirect("/login");
  }

  const h = await headers();
  const host = h.get("host");
  const protocol = h.get("x-forwarded-proto") || (process.env.VERCEL ? "https" : "http");

  if (!host) throw new Error("Host tidak ditemukan");

  const response = await fetch(`${protocol}://${host}/api/pengaduan`, {
    headers: { cookie: h.get("cookie") || "" },
    cache: "no-store",
  });

 if (!response.ok) {
  const errorText = await response.text();
  console.error("API PENGADUAN MAHASISWA:", response.status, errorText);
  throw new Error(`Gagal mengambil pengaduan mahasiswa: HTTP ${response.status}`);
}

  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("Format data tidak valid");

  const studentComplaints = data.map((item: any) => ({
    ...item,
    createdAt: new Date(item.createdAt),
    updatedAt: new Date(item.updatedAt),
  }));

  const total = studentComplaints.length;
  const menunggu = studentComplaints.filter((x: any) => x.status === "MENUNGGU").length;
  const diproses = studentComplaints.filter((x: any) => x.status === "DIPROSES").length;
  const selesai = studentComplaints.filter((x: any) => x.status === "SELESAI").length;
  const ditolak = studentComplaints.filter((x: any) => x.status === "DITOLAK").length;
  const terbaru = studentComplaints.slice(0, 5);

  const completion = total > 0
    ? Math.round((selesai / total) * 100)
    : 0;

  const cards = [
    {
      label: "Pengaduan Saya",
      value: total,
      note: "Total laporan dibuat",
      icon: ClipboardList,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Menunggu",
      value: menunggu,
      note: "Menunggu verifikasi admin",
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Diproses",
      value: diproses,
      note: "Sedang ditangani teknisi",
      icon: Activity,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Selesai",
      value: selesai,
      note: "Berhasil ditangani",
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Ditolak",
      value: ditolak,
      note: "Laporan tidak disetujui",
      icon: XCircle,
      color: "bg-red-50 text-red-600",
    },
  ];

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);

  const statusStyle: Record<string, string> = {
    MENUNGGU: "bg-amber-50 text-amber-700",
    DIPROSES: "bg-blue-50 text-blue-700",
    SELESAI: "bg-emerald-50 text-emerald-700",
    DITOLAK: "bg-red-50 text-red-700",
  };

  const statusLabel: Record<string, string> = {
    MENUNGGU: "Menunggu",
    DIPROSES: "Diproses",
    SELESAI: "Selesai",
    DITOLAK: "Ditolak",
  };

  return (
    <DashboardShell role="mahasiswa">
      <div className="space-y-7">

        {/* HEADER */}
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold tracking-wider text-blue-600">
              AREA MAHASISWA
            </div>

            <h1 className="mt-1 text-3xl font-bold text-slate-800">
              Dashboard Mahasiswa
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Selamat datang di SIPERFA-PNL. Pantau perkembangan
              pengaduan kerusakan fasilitas kampus melalui dashboard ini.
            </p>
          </div>

          <Link
            href="/mahasiswa/buat-pengaduan"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus size={18} />
            Buat Pengaduan
          </Link>
        </section>

        {/* STATISTIK */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-800">
              Ringkasan Pengaduan
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Statistik laporan yang telah kamu kirimkan.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className={`rounded-xl p-3 ${card.color}`}>
                      <Icon size={21} />
                    </div>

                    <span className="text-3xl font-bold text-slate-800">
                      {card.value}
                    </span>
                  </div>

                  <h3 className="mt-4 font-semibold text-slate-700">
                    {card.label}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {card.note}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* PROGRES DAN STATUS */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Progres Penyelesaian
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Persentase laporan yang telah selesai ditangani.
                </p>
              </div>

              <span className="text-3xl font-bold text-emerald-600">
                {completion}%
              </span>
            </div>

            <div className="mt-6 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${completion}%` }}
              />
            </div>

            <div className="mt-3 flex justify-between text-sm text-slate-500">
              <span>{selesai} laporan selesai</span>
              <span>{total} laporan</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-800">
              Kondisi Pengaduan
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Jumlah laporan berdasarkan status.
            </p>

            <div className="mt-5 space-y-4">
              {[
                ["Menunggu", menunggu, "bg-amber-500"],
                ["Diproses", diproses, "bg-blue-500"],
                ["Selesai", selesai, "bg-emerald-500"],
                ["Ditolak", ditolak, "bg-red-500"],
              ].map(([label, value, color]) => (
                <div key={String(label)}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-slate-600">{label}</span>
                    <strong className="text-slate-800">{value}</strong>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${color}`}
                      style={{
                        width: `${
                          total > 0
                            ? (Number(value) / total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RIWAYAT TERBARU */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Pengaduan Terbaru
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Lima laporan terakhir yang kamu kirimkan.
              </p>
            </div>

            <Link
              href="/mahasiswa/pengaduan-saya"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
            >
              Lihat Semua
              <ArrowRight size={16} />
            </Link>
          </div>

          {terbaru.length === 0 ? (
            <div className="p-10 text-center">
              <ClipboardList
                size={36}
                className="mx-auto text-slate-300"
              />

              <h3 className="mt-3 font-semibold text-slate-700">
                Belum Ada Pengaduan
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Kamu belum mengirimkan laporan kerusakan fasilitas.
              </p>

              <Link
                href="/mahasiswa/buat-pengaduan"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus size={16} />
                Buat Pengaduan
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {terbaru.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-5 transition hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold text-slate-800">
                      {item.title}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {item.location}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {formatDate(item.createdAt)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      statusStyle[item.status] || "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {statusLabel[item.status] || item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ALUR PENGADUAN */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <Info className="text-blue-600" size={20} />
            <h2 className="text-lg font-bold text-slate-800">
              Alur Penanganan Pengaduan
            </h2>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Tahapan penanganan laporan kerusakan fasilitas kampus.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                number: "01",
                title: "Buat Laporan",
                description:
                  "Mahasiswa mengisi informasi kerusakan, lokasi, kategori, dan foto pendukung.",
                icon: FileText,
              },
              {
                number: "02",
                title: "Verifikasi Admin",
                description:
                  "Admin memeriksa laporan dan menentukan penanganan yang diperlukan.",
                icon: Clock,
              },
              {
                number: "03",
                title: "Perbaikan Teknisi",
                description:
                  "Teknisi melakukan perbaikan dan memperbarui status pekerjaan.",
                icon: CheckCircle2,
              },
            ].map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.number}
                  className="rounded-xl bg-slate-50 p-5"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-blue-100 p-3 text-blue-600">
                      <Icon size={20} />
                    </div>

                    <span className="text-sm font-bold text-blue-600">
                      {step.number}
                    </span>
                  </div>

                  <h3 className="mt-4 font-bold text-slate-800">
                    {step.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

      </div>
    </DashboardShell>
  );
}


