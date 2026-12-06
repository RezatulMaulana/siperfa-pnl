import Link from "next/link";
import { requireDashboardRole } from "@/lib/dashboard-guard";
import TechnicianTaskManager from "./technician-task-manager";
import {
  fetchAssignedTechnicianTasks,
  type TechnicianTask,
} from "../technician-data";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function normalizeText(value: string | undefined, maxLength: number) {
  return value?.trim().slice(0, maxLength) ?? "";
}

function isStatusFilter(value: string | undefined) {
  return (
    value === "MENUNGGU" ||
    value === "DIPROSES" ||
    value === "SELESAI" ||
    value === "DITOLAK"
  )
    ? value
    : "SEMUA";
}

function isPriorityFilter(value: string | undefined) {
  return (
    value === "RENDAH" ||
    value === "SEDANG" ||
    value === "TINGGI" ||
    value === "DARURAT"
  )
    ? value
    : "SEMUA";
}

function TasksError() {
  return (
    <section className="teknisi-error" role="alert">
      <h1>Daftar tugas belum dapat dimuat</h1>
      <p>
        Data penugasan tidak tersedia saat ini. Muat ulang halaman untuk
        mencoba kembali.
      </p>
      <Link
        className="teknisi-button teknisi-button--secondary"
        href="/teknisi/tugas"
      >
        Muat ulang tugas
      </Link>
    </section>
  );
}

export default async function TechnicianTasksPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireDashboardRole("TEKNISI");

  const params = await searchParams;
  const initialFilters = {
    query: normalizeText(firstValue(params.q), 100),
    status: isStatusFilter(firstValue(params.status)),
    priority: isPriorityFilter(firstValue(params.priority)),
  };
  const deepLinkTaskId = normalizeText(firstValue(params.pengaduan), 100) || null;
  const notificationId =
    normalizeText(firstValue(params.notifikasi), 100) || null;

  try {
    const tasks: TechnicianTask[] = await fetchAssignedTechnicianTasks(user.id);
    return (
      <TechnicianTaskManager
        tasks={tasks}
        initialFilters={initialFilters}
        deepLinkTaskId={deepLinkTaskId}
        notificationId={notificationId}
      />
    );
  } catch (error) {
    console.error("Gagal memuat daftar tugas teknisi:", error);
    return <TasksError />;
  }
}
