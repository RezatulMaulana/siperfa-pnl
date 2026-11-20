
import DashboardShell from "@/components/dashboard-shell";
import ComplaintTable from "@/components/complaint-table";
import DashboardCharts from "./dashboard-charts";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  Building2,
  ArrowUpRight,
  Wrench,
  XCircle,
  Users,
  Activity,
  ChartNoAxesCombined,
  History,
  Settings,
} from "lucide-react";
import Link from "next/link";
import {
  prisma,
  connectPrismaWithRetry,
} from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) redirect("/login");

  const user = await verifyToken(token);

  if (!user || user.role !== "ADMIN") {
    redirect("/login");
  }

try {
  console.log("[ADMIN DB] Starting connection test");

  await connectPrismaWithRetry();

  console.log("[ADMIN DB] Prisma connected successfully");

  const test = await prisma.$queryRaw<
    Array<{ test: number }>
  >`SELECT 1 AS test`;

  console.log("[ADMIN DB] SELECT 1 successful:", test);

  const complaintCount = await prisma.complaint.count();

  console.log("[ADMIN DB] Complaint count:", complaintCount);

} catch (error) {
  console.error("[ADMIN DB] Connection test failed:", error);
  throw error;
}
  
  const totalPengaduan = await prisma.complaint.count();

  const menunggu = await prisma.complaint.count({
    where: { status: "MENUNGGU" },
  });

  const diproses = await prisma.complaint.count({
    where: { status: "DIPROSES" },
  });

  const selesai = await prisma.complaint.count({
    where: { status: "SELESAI" },
  });

  const ditolak = await prisma.complaint.count({
    where: { status: "DITOLAK" },
  });

  const fasilitas = await prisma.facility.count();

  const totalPengguna = await prisma.user.count();

  const pengaduanTerbaru = await prisma.complaint.findMany({
    include: {
      reporter: {
        select: { name: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const seluruhPengaduan = await prisma.complaint.findMany({
    select: {
      category: true,
      createdAt: true,
    },
  });

  const aktivitasTerbaru = await prisma.complaintActivity.findMany({
    orderBy: { createdAt: "desc" },
    take: 8,
  });


  const items = pengaduanTerbaru.map((item) => ({
    id: item.id.slice(0, 8).toUpperCase(),
    title: item.title,
    location: item.location,
    reporter: item.reporter.name,
    date: new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(item.createdAt),
    status: item.status,
  }));

  const now = new Date();

  const monthly = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - 5 + index,
      1
    );

    const total = seluruhPengaduan.filter((item) => {
      const created = item.createdAt;

      return (
        created.getFullYear() === date.getFullYear() &&
        created.getMonth() === date.getMonth()
      );
    }).length;

    return {
      label: new Intl.DateTimeFormat("id-ID", {
        month: "short",
        year: "2-digit",
      }).format(date),
      total,
    };
  });

  const categoryMap: Record<string, number> = {};

  seluruhPengaduan.forEach((item) => {
    const category = item.category || "Tidak dikategorikan";
    categoryMap[category] = (categoryMap[category] || 0) + 1;
  });

  const categories = Object.entries(categoryMap)
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  const completion = totalPengaduan > 0
    ? Math.round((selesai / totalPengaduan) * 100)
    : 0;

  const stats = [
    {
      label: "Total Pengaduan",
      value: totalPengaduan,
      note: "Seluruh laporan masuk",
      icon: ClipboardList,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Menunggu",
      value: menunggu,
      note: "Perlu verifikasi admin",
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Sedang Diproses",
      value: diproses,
      note: "Dalam penanganan teknisi",
      icon: Wrench,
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
      note: "Laporan tidak diterima",
      icon: XCircle,
      color: "bg-red-50 text-red-600",
    },
    {
      label: "Data Fasilitas",
      value: fasilitas,
      note: "Fasilitas terdaftar",
      icon: Building2,
      color: "bg-cyan-50 text-cyan-600",
    },
    {
      label: "Pengguna",
      value: totalPengguna,
      note: "Seluruh akun sistem",
      icon: Users,
      color: "bg-violet-50 text-violet-600",
    },
  ];

  const quickMenus = [
    {
      title: "Data Pengaduan",
      description: "Kelola laporan kerusakan",
      href: "/admin/pengaduan",
      icon: ClipboardList,
    },
    {
      title: "Data Fasilitas",
      description: "Kelola fasilitas kampus",
      href: "/admin/fasilitas",
      icon: Building2,
    },
    {
      title: "Data Pengguna",
      description: "Kelola akun pengguna",
      href: "/admin/pengguna",
      icon: Users,
    },
    {
      title: "Monitoring Teknisi",
      description: "Pantau pekerjaan teknisi",
      href: "/admin/monitoring-teknisi",
      icon: Activity,
    },
    {
      title: "Riwayat Pengaduan",
      description: "Lihat riwayat laporan",
      href: "/admin/riwayat",
      icon: History,
    },
    {
      title: "Laporan",
      description: "Rekap dan ekspor laporan",
      href: "/admin/laporan",
      icon: ChartNoAxesCombined,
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

  return (
    <DashboardShell role="admin">
      <div className="space-y-7">

        {/* HEADER */}
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold tracking-wider text-blue-600">
              ADMINISTRATOR SIPERFA-PNL
            </div>

            <h1 className="mt-1 text-3xl font-bold text-slate-800">
              Dashboard Admin
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Pusat kendali pengaduan dan pengelolaan fasilitas
              Jurusan Teknologi Informasi dan Komputer.
            </p>
          </div>

          <Link
            href="/admin/pengaduan"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            Kelola Pengaduan
            <ArrowUpRight size={17} />
          </Link>
        </section>

        {/* STATISTIK */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-800">
              Ringkasan Sistem
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Data terbaru dari seluruh aktivitas sistem.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className={`rounded-xl p-3 ${stat.color}`}>
                      <Icon size={22} />
                    </div>

                    <span className="text-3xl font-bold text-slate-800">
                      {stat.value}
                    </span>
                  </div>

                  <h3 className="mt-4 font-semibold text-slate-700">
                    {stat.label}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {stat.note}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* PROGRES */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Progres Penyelesaian Pengaduan
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Perbandingan laporan yang selesai dengan seluruh laporan.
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
            <span>{selesai} pengaduan selesai</span>
            <span>{totalPengaduan} total pengaduan</span>
          </div>
        </section>

        {/* GRAFIK */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-800">
              Analisis Pengaduan
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Perkembangan laporan enam bulan terakhir dan kategori kerusakan.
            </p>
          </div>

          <DashboardCharts
            monthly={monthly}
            categories={categories}
          />
        </section>

        {/* AKSES CEPAT */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-800">
              Akses Cepat Administrasi
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Pilih modul yang ingin dikelola.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {quickMenus.map((menu) => {
              const Icon = menu.icon;

              return (
                <Link
                  key={menu.href}
                  href={menu.href}
                  className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-md"
                >
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                    <Icon size={22} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-800">
                      {menu.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {menu.description}
                    </p>
                  </div>

                  <ArrowUpRight
                    size={18}
                    className="text-slate-400 group-hover:text-blue-600"
                  />
                </Link>
              );
            })}
          </div>
        </section>

        {/* PENGADUAN TERBARU DAN AKTIVITAS */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Pengaduan Terbaru
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Lima laporan terakhir.
                </p>
              </div>

              <Link
                href="/admin/pengaduan"
                className="text-sm font-semibold text-blue-600 hover:text-blue-800"
              >
                Lihat Semua
              </Link>
            </div>

            <div className="p-4">
              {items.length > 0 ? (
                <ComplaintTable items={items} />
              ) : (
                <div className="p-8 text-center text-sm text-slate-500">
                  Belum ada pengaduan masuk.
                </div>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 p-5">
              <h2 className="text-lg font-bold text-slate-800">
                Aktivitas Terbaru
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Riwayat perubahan dan aktivitas pengaduan.
              </p>
            </div>

            <div className="divide-y divide-slate-100">
              {aktivitasTerbaru.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Belum ada aktivitas pengaduan.
                </div>
              ) : (
                aktivitasTerbaru.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex gap-3 p-4"
                  >
                    <div className="mt-1 rounded-lg bg-blue-50 p-2 text-blue-600">
                      <Activity size={17} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-slate-800">
                        {activity.title}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        {activity.description}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-400">
                        <span>{activity.actorName}</span>
                        <span>·</span>
                        <span>{activity.actorRole}</span>
                        <span>·</span>
                        <span>{formatDate(activity.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

      </div>
    </DashboardShell>
  );
}
