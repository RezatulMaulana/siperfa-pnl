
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
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <section className="panel">
        <h2>Grafik Pengaduan Bulanan</h2>
        <div className="panel-sub">
          Jumlah pengaduan selama enam bulan terakhir
        </div>

        {monthly.length === 0 ? (
          <p className="py-8 text-sm text-gray-500">
            Belum ada data pengaduan.
          </p>
        ) : (
          <div className="mt-6 flex h-64 items-end gap-3 border-b border-gray-200 px-2">
            {monthly.map((item) => (
              <div
                key={item.label}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="text-xs font-semibold text-gray-600">
                  {item.total}
                </span>

                <div className="flex h-[78%] w-full items-end justify-center">
                  <div
                    className="w-full max-w-12 rounded-t-lg bg-blue-600 transition-all"
                    style={{
                      height: `${Math.max(
                        (item.total / maxMonthly) * 100,
                        item.total > 0 ? 5 : 0
                      )}%`,
                    }}
                    title={`${item.label}: ${item.total} pengaduan`}
                  />
                </div>

                <span className="text-center text-xs text-gray-500">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Kategori Kerusakan</h2>
        <div className="panel-sub">
          Distribusi pengaduan berdasarkan kategori fasilitas
        </div>

        {categories.length === 0 ? (
          <p className="py-8 text-sm text-gray-500">
            Belum ada kategori pengaduan.
          </p>
        ) : (
          <div className="mt-6 space-y-5">
            {categories.map((item, index) => (
              <div key={item.name}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-gray-700">
                    {item.name}
                  </span>
                  <strong className="text-sm text-gray-800">
                    {item.total}
                  </strong>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{
                      width: `${(item.total / maxCategory) * 100}%`,
                      opacity: 1 - index * 0.09,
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
