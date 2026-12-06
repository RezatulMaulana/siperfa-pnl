import Link from "next/link";

export type ComplaintTableItem = {
  id: string;
  title: string;
  category?: string | null;
  priority?: string;
  location: string;
  reporter: string;
  date: string;
  status: string;
};

const statusLabels: Record<string, string> = {
  MENUNGGU: "Menunggu",
  DIPROSES: "Diproses",
  SELESAI: "Selesai",
  DITOLAK: "Ditolak",
};

function priorityModifier(priority?: string) {
  const value = (priority || "").toUpperCase();
  if (value === "TINGGI" || value === "HIGH") return "tinggi";
  if (value === "RENDAH" || value === "LOW") return "rendah";
  return "sedang";
}

export default function ComplaintTable({
  items,
}: {
  items: ComplaintTableItem[];
}) {
  if (items.length === 0) {
    return <p className="admin-empty-state">Belum ada pengaduan masuk.</p>;
  }

  return (
    <div
      className="admin-table-scroll"
      role="region"
      aria-label="Tabel pengaduan terbaru"
      tabIndex={0}
    >
      <table className="admin-data-table" style={{ minWidth: "760px" }}>
        <caption className="admin-visually-hidden">
          Daftar pengaduan terbaru beserta kategori, prioritas, pelapor, tanggal, dan status.
        </caption>
        <thead>
          <tr>
            <th scope="col">Kode</th>
            <th scope="col">Pengaduan</th>
            <th scope="col">Kategori</th>
            <th scope="col">Prioritas</th>
            <th scope="col">Pelapor</th>
            <th scope="col">Tanggal</th>
            <th scope="col">Status</th>
            <th scope="col">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <span className="admin-code">
                  {item.id.slice(-8).toUpperCase()}
                </span>
              </td>
              <td>
                <div className="admin-table-title">{item.title}</div>
                <div className="admin-table-sub">{item.location}</div>
              </td>
              <td>{item.category || "Tanpa kategori"}</td>
              <td>
                {item.priority ? (
                  <span
                    className={`admin-badge admin-badge--${priorityModifier(item.priority)}`}
                  >
                    {item.priority}
                  </span>
                ) : (
                  "-"
                )}
              </td>
              <td>{item.reporter}</td>
              <td style={{ whiteSpace: "nowrap" }}>{item.date}</td>
              <td>
                <span
                  className={`admin-badge admin-badge--${item.status.toLowerCase()}`}
                >
                  {statusLabels[item.status] ?? item.status}
                </span>
              </td>
              <td>
                <Link
                  className="admin-text-link"
                  href={`/admin/pengaduan?detail=${item.id}`}
                >
                  Detail
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
