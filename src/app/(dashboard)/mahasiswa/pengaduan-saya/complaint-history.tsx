"use client";

import ComplaintHistoryView, {
  type ActivityItem,
  type ComplaintItem,
} from "@/components/complaint-history-view";

export type { ActivityItem, ComplaintItem };

export default function ComplaintHistory({
  items,
}: {
  items: ComplaintItem[];
}) {
  return (
    <ComplaintHistoryView
      items={items}
      createHref="/mahasiswa/buat-pengaduan"
    />
  );
}
