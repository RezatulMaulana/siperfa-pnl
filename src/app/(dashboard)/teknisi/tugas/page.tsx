
import DashboardShell from "@/components/dashboard-shell";
import TechnicianTaskManager from "./technician-task-manager";
import { verifyToken } from "@/lib/auth";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Page() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) redirect("/login");

  const user = await verifyToken(token);

  if (
    !user ||
    user.role !== "TEKNISI" ||
    typeof user.id !== "string"
  ) {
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

  const complaints: any[] = await response.json();
  if (!Array.isArray(complaints)) throw new Error("Format tugas tidak valid");

  const tasks = complaints.map((item: any) => ({
    ...item,
    createdAt: new Date(item.createdAt).toISOString(),
  }));

  const total = complaints.length;

  const menunggu = complaints.filter(
    (item) => item.status === "MENUNGGU"
  ).length;

  const diproses = complaints.filter(
    (item) => item.status === "DIPROSES"
  ).length;

  const selesai = complaints.filter(
    (item) => item.status === "SELESAI"
  ).length;

  return (
    <DashboardShell role="teknisi">
      <div className="page-head">
        <div>
          <div className="eyebrow">WORK ORDER</div>
          <h1>Tugas Perbaikan</h1>
          <p>
            Kelola dan laporkan progres pekerjaan perbaikan
            fasilitas yang ditugaskan kepada Anda.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="panel">
          <p className="text-sm text-slate-500">Total Tugas</p>
          <h2 className="text-3xl font-bold mt-2">{total}</h2>
        </div>

        <div className="panel">
          <p className="text-sm text-slate-500">Menunggu</p>
          <h2 className="text-3xl font-bold mt-2">{menunggu}</h2>
        </div>

        <div className="panel">
          <p className="text-sm text-slate-500">Dalam Proses</p>
          <h2 className="text-3xl font-bold mt-2">{diproses}</h2>
        </div>

        <div className="panel">
          <p className="text-sm text-slate-500">Selesai</p>
          <h2 className="text-3xl font-bold mt-2">{selesai}</h2>
        </div>
      </div>

      <section className="panel">
        <h2>Daftar Tugas Saya</h2>

        <div className="panel-sub">
          Menampilkan {total} tugas dari database berdasarkan
          penugasan Administrator.
        </div>

        <div className="mt-5">
          <TechnicianTaskManager tasks={tasks} />
        </div>
      </section>
    </DashboardShell>
  );
}

