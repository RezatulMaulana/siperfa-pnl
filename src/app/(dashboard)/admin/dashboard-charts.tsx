"use client";

type MonthlyItem = {
  label: string;
  total: number;
};

type CategoryItem = {
  name: string;
  total: number;
};

export default function DashboardCharts({
  monthly,
  categories,
}: {
  monthly: MonthlyItem[];
  categories: CategoryItem[];
}) {
  const maxMonthly = Math.max(...monthly.map((item) => item.total), 1);
  const maxCategory = Math.max(...categories.map((item) => item.total), 1);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Grafik Pengaduan Bulanan</h2>
            <p className="admin-panel__sub">
              Jumlah pengaduan selama enam bulan terakhir
            </p>
          </div>
        </div>

        {monthly.length === 0 ? (
          <p className="admin-empty-state">Belum ada data pengaduan.</p>
        ) : (
          <div
            className="mt-4 flex h-60 items-end gap-3 px-2 pb-2"
            style={{ borderBottom: "1px solid var(--admin-border)" }}
          >
            {monthly.map((item) => (
              <div
                key={item.label}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="text-xs font-semibold text-[#12304a] tabular-nums">
                  {item.total}
                </span>

                <div className="flex h-[78%] w-full items-end justify-center">
                  <div
                    className="w-full max-w-10 rounded-t-[4px] bg-[#1677a8]"
                    style={{
                      height: `${Math.max(
                        (item.total / maxMonthly) * 100,
                        item.total > 0 ? 5 : 0
                      )}%`,
                    }}
                    title={`${item.label}: ${item.total} pengaduan`}
                  />
                </div>

                <span className="text-center text-xs text-[#737373]">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Kategori Kerusakan</h2>
            <p className="admin-panel__sub">
              Distribusi pengaduan berdasarkan kategori fasilitas
            </p>
          </div>
        </div>

        {categories.length === 0 ? (
          <p className="admin-empty-state">Belum ada kategori pengaduan.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {categories.map((item) => (
              <div key={item.name}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-[#263238]">
                    {item.name}
                  </span>
                  <strong className="text-[#12304a] tabular-nums">
                    {item.total}
                  </strong>
                </div>

                <div className="admin-bar-track">
                  <div
                    className="admin-bar-fill admin-bar-fill--teal"
                    style={{
                      width: `${(item.total / maxCategory) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
