
import DashboardShell from "@/components/dashboard-shell";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  Wrench,
  XCircle,
  ArrowRight,
  MapPin,
  CalendarDays,
  AlertTriangle,
  Activity,
} from "lucide-react";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TechnicianDashboard() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) redirect("/login");

  const user = await verifyToken(token);

  if (!user || user.role !== "TEKNISI" || typeof user.id !== "string") {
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
  if (!response.ok) throw new Error("Gagal mengambil tugas teknisi");

  const raw: any = await response.json();
  if (!Array.isArray(raw)) throw new Error("Format tugas tidak valid");

  const assigned: any[] = raw.map((x: any) => ({
    ...x,
    createdAt: new Date(x.createdAt),
    updatedAt: new Date(x.updatedAt),
  }));

  const total = assigned.length;
  const menunggu = assigned.filter((x: any) => x.status === "MENUNGGU").length;
  const diproses = assigned.filter((x: any) => x.status === "DIPROSES").length;
  const selesai = assigned.filter((x: any) => x.status === "SELESAI").length;
  const ditolak = assigned.filter((x: any) => x.status === "DITOLAK").length;

  const tugasTerbaru = [...assigned]
    .sort((a: any, b: any) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 5);

  const prioritasTinggi = assigned
    .filter((x: any) => ["MENUNGGU", "DIPROSES"].includes(x.status) && ["TINGGI", "HIGH"].includes(x.priority))
    .sort((a: any, b: any) => a.createdAt.getTime() - b.createdAt.getTime())
    .slice(0, 5);

  const completion = total > 0
    ? Math.round((selesai / total) * 100)
    : 0;

  const cards = [
    {
      label: "Total Tugas",
      value: total,
      note: "Seluruh tugas ditugaskan",
      icon: ClipboardList,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Menunggu",
      value: menunggu,
      note: "Belum mulai dikerjakan",
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Dalam Proses",
      value: diproses,
      note: "Sedang dalam perbaikan",
      icon: Wrench,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Selesai",
      value: selesai,
      note: "Pekerjaan dituntaskan",
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Ditolak",
      value: ditolak,
      note: "Tugas berstatus ditolak",
      icon: XCircle,
      color: "bg-red-50 text-red-600",
    },
  ];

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

  const priorityLabel: Record<string, string> = {
    TINGGI: "Tinggi",
    HIGH: "Tinggi",
    SEDANG: "Sedang",
    MEDIUM: "Sedang",
    RENDAH: "Rendah",
    LOW: "Rendah",
  };

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);

  return (
    <DashboardShell role="teknisi">
      <div className="space-y-7">

        {/* HEADER */}
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold tracking-wider text-blue-600">
              AREA TEKNISI
            </div>

            <h1 className="mt-1 text-3xl font-bold text-slate-800">
              Dashboard Teknisi
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Pantau tugas dan perkembangan perbaikan fasilitas
              yang ditugaskan kepada Anda.
            </p>
          </div>

          <Link
            href="/teknisi/tugas"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            Lihat Tugas
            <ArrowRight size={17} />
          </Link>
        </section>

        {/* STATISTIK */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-800">
              Ringkasan Pekerjaan
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Statistik berdasarkan tugas yang diberikan kepada akun Anda.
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
                      <Icon size={22} />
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

        {/* PROGRES PEKERJAAN */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Activity size={20} className="text-blue-600" />
                <h2 className="text-lg font-bold text-slate-800">
                  Progres Penyelesaian
                </h2>
              </div>

              <p className="mt-1 text-sm text-slate-500">
                Persentase tugas yang sudah diselesaikan.
              </p>
            </div>

            <span className="text-3xl font-bold text-emerald-600">
              {completion}%
            </span>
          </div>

          <div className="mt-5 h-4 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${completion}%` }}
            />
          </div>

          <div className="mt-3 flex justify-between text-sm text-slate-500">
            <span>{selesai} tugas selesai</span>
            <span>{total} total tugas</span>
          </div>
        </section>

        {/* PRIORITAS */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div>
              <div className="flex items-center gap-2">
                <AlertTriangle size={19} className="text-amber-600" />
                <h2 className="text-lg font-bold text-slate-800">
                  Prioritas Pekerjaan
                </h2>
              </div>

              <p className="mt-1 text-sm text-slate-500">
                Tugas prioritas tinggi yang belum selesai.
              </p>
            </div>

            <Link
              href="/teknisi/tugas"
              className="text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              Lihat Semua
            </Link>
          </div>

          {prioritasTinggi.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2
                size={34}
                className="mx-auto text-emerald-500"
              />

              <p className="mt-3 font-semibold text-slate-700">
                Tidak Ada Prioritas Tinggi
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Belum ada tugas prioritas tinggi yang perlu ditindaklanjuti.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {prioritasTinggi.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-800">
                      {task.title}
                    </h3>

                    <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                      <MapPin size={14} />
                      {task.facility?.name || task.location}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Dibuat {formatDate(task.createdAt)}
                    </p>
                  </div>

                  <span className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
                    Prioritas Tinggi
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* TUGAS TERBARU */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Tugas Terbaru
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Lima tugas terakhir berdasarkan pembaruan data.
              </p>
            </div>

            <Link
              href="/teknisi/tugas"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
            >
              Buka Tugas
              <ArrowRight size={16} />
            </Link>
          </div>

          {tugasTerbaru.length === 0 ? (
            <div className="p-10 text-center">
              <ClipboardList
                size={36}
                className="mx-auto text-slate-300"
              />

              <h3 className="mt-3 font-semibold text-slate-700">
                Belum Ada Tugas
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Belum ada pengaduan yang ditugaskan kepada Anda.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {tugasTerbaru.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-5 transition hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-800">
                      {task.title}
                    </h3>

                    <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                      <MapPin size={14} />
                      {task.facility?.name || task.location}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Pelapor: {task.reporter.name}
                    </p>

                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                      <CalendarDays size={13} />
                      Diperbarui {formatDate(task.updatedAt)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      statusStyle[task.status] ||
                      "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {statusLabel[task.status] || task.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* INFORMASI */}
        <section className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <div className="flex items-start gap-3">
            <Activity
              size={21}
              className="mt-0.5 text-blue-600"
            />

            <div>
              <h2 className="font-bold text-slate-800">
                Informasi Pekerjaan Teknisi
              </h2>

              <p className="mt-1 text-sm leading-6 text-slate-600">
                Gunakan menu Tugas Perbaikan untuk melihat detail
                kerusakan, memperbarui status pengerjaan, dan mengisi
                laporan hasil perbaikan. Pastikan setiap pekerjaan
                diperbarui sesuai kondisi sebenarnya.
              </p>

              <Link
                href="/teknisi/tugas"
                className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"
              >
                Kelola Tugas Perbaikan
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

      </div>
    </DashboardShell>
  );
}


