import DashboardShell from "@/components/dashboard-shell";
import { verifyToken } from "@/lib/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Page() {
  const store = await cookies();
  const token = store.get("siperfa-token")?.value;
  if (!token) redirect("/login");

  const user = await verifyToken(token);
  if (!user || user.role !== "ADMIN") redirect("/login");

  return (
    <DashboardShell role="admin">
      <div className="page-head">
        <div>
          <div className="eyebrow">PEMELIHARAAN SISTEM</div>
          <h1>Migrasi Foto Pengaduan</h1>
          <p>Pindahkan foto lama ke penyimpanan Blob Private.</p>
        </div>
      </div>

      <form action="/api/admin/migrate-photos" method="POST" encType="multipart/form-data"
        className="mt-6 max-w-xl rounded-2xl border bg-white p-6 space-y-4">
        <label className="block text-sm font-semibold">Pilih lima foto lama dari folder public/uploads</label>
        <input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple required />
        <button type="submit" className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white">
          Pindahkan Foto ke Blob
        </button>
      </form>
    </DashboardShell>
  );
}
