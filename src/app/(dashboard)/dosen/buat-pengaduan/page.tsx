import ComplaintCreateForm from "@/components/complaint-create-form";
import { requireDashboardRole } from "@/lib/dashboard-guard";

export const dynamic = "force-dynamic";

export default async function DosenBuatPengaduanPage() {
  await requireDashboardRole("DOSEN");

  return (
    <ComplaintCreateForm
      role="DOSEN"
      homeHref="/dosen"
      historyHref="/dosen/pengaduan-saya"
      homeLabel="Ringkasan"
    />
  );
}
