
import DashboardShell from "@/components/dashboard-shell";
import ComplaintHistory from "./complaint-history";
import { cookies, headers } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PengaduanSayaPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("siperfa-token")?.value;

  if (!token) redirect("/login");

  const user = await verifyToken(token);

  if (!user || typeof user.id !== "string") {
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

  if (!response.ok) throw new Error("Gagal mengambil pengaduan");

  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("Format pengaduan tidak valid");

  const items = data.map((item: any) => ({
    id: item.id.slice(0, 8).toUpperCase(),
    databaseId: item.id,

    title: item.title,
    category: item.category,
    description: item.description,
    photoUrl: item.photoUrl,
    videoUrl: item.videoUrl ?? null,
    location: item.location,
    priority: item.priority,
    status: item.status,
    response: item.response,
    technicianReport: item.technicianReport,
    technicianName: item.technician?.name ?? null,

    createdAt: new Date(item.createdAt).toISOString(),
    updatedAt: new Date(item.updatedAt).toISOString(),

    activities: item.activities.map((activity: any) => ({
      id: activity.id,
      title: activity.title,
      description: activity.description,
      type: activity.type,
      actorName: activity.actorName,
      actorRole: activity.actorRole,
      createdAt: new Date(activity.createdAt).toISOString(),
    })),
  }));

  return (
    <DashboardShell role="mahasiswa">
      <div className="page-head">
        <div>
          <div className="eyebrow">RIWAYAT PELAPORAN</div>
          <h1>Pengaduan Saya</h1>
          <p>
            Lihat riwayat, pantau status, dan periksa tanggapan
            admin serta laporan pengerjaan teknisi.
          </p>
        </div>
      </div>

      <ComplaintHistory items={items} />
    </DashboardShell>
  );
}


