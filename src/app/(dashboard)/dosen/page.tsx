
import DashboardShell from "@/components/dashboard-shell";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Activity,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Page() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) redirect("/login");

  const user = await verifyToken(token);

  if (!user || user.role !== "DOSEN") {
    redirect("/login");
  }

  const [
    total,
    menunggu,
    diproses,
    selesai,
    ditolak,
    recentComplaints,
  ] = await Promise.all([
    prisma.complaint.count(),
    prisma.complaint.count({ where: { status: "MENUNGGU" } }),
    prisma.complaint.count({ where: { status: "DIPROSES" } }),
    prisma.complaint.count({ where: { status: "SELESAI" } }),
    prisma.complaint.count({ where: { status: "DITOLAK" } }),
    prisma.complaint.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        reporter: { select: { name: true } },
        facility: { select: { name: true } },
      },
    }),
  ]);

  const cards = [
    {
      title: "Total Pengaduan",
      value: total,
      icon: ClipboardList,
      color: "bg-blue-50 text-blue-600",
      description: "Seluruh pengaduan masuk",
    },
    {
      title: "Menunggu",
      value: menunggu,
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
      description: "Belum ditangani",
    },
    {
      title: "Sedang Diproses",
      value: diproses,
      icon: Activity,
      color: "bg-indigo-50 text-indigo-600",
      description: "Dalam proses perbaikan",
    },
    {
      title: "Selesai",
      value: selesai,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
      description: "Perbaikan telah selesai",
    },
    {
      title: "Ditolak",
      value: ditolak,
      icon: AlertTriangle,
      color: "bg-red-50 text-red-600",
      description: "Pengaduan ditolak",
    },
  ];

  const completion = total > 0
    ? Math.round((selesai / total) * 100)
    : 0;

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);

  return (
    <DashboardShell role="dosen">
      <div className="space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold tracking-wider text-blue-600">
              AREA DOSEN
            </div>
            <h1 className="mt-1 text-3xl font-bold text-slate-800">
              Dashboard Dosen
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Ringkasan kondisi pengaduan dan perbaikan fasilitas kampus.
            </p>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
            Panel Informasi Dosen
          </div>
        </div>

        <section>
          <h2 className="mb-4 text-lg font-bold text-slate-800">
            Ringkasan Pengaduan
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  key={card.title}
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
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {card.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Progres Penyelesaian
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Persentase pengaduan yang telah selesai.
                </p>
              </div>

              <span className="text-3xl font-bold text-emerald-600">
                {completion}%
              </span>
            </div>

            <div className="mt-6 h-4 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${completion}%` }}
              />
            </div>

            <div className="mt-3 flex justify-between text-sm text-slate-500">
              <span>{selesai} pengaduan selesai</span>
              <span>{total} total pengaduan</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-800">
              Status Pengaduan
            </h2>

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
                        width: `${total > 0 ? (Number(value) / total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Pengaduan Terbaru
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Lima pengaduan terakhir yang masuk ke sistem.
              </p>
            </div>

            <a
              href="/dosen/monitoring"
              className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
            >
              Buka Monitoring
            </a>
          </div>

          {recentComplaints.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Belum ada pengaduan yang masuk.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentComplaints.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {item.reporter.name} · {item.facility?.name || item.location}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatDate(item.createdAt)}
                    </p>
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
