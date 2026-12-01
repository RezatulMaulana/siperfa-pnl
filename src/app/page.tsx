import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  Image as ImageIcon,
  CheckCircle2,
  Clock3,
  ShieldCheck,
  Wrench,
} from "lucide-react";

const features = [
  {
    icon: ClipboardList,
    title: "Pengaduan Terstruktur",
    description:
      "Sampaikan laporan kerusakan fasilitas melalui formulir pengaduan yang terstruktur.",
  },
  {
    icon: ImageIcon,
    title: "Bukti Foto dan Video",
    description:
      "Sertakan foto atau video untuk membantu menjelaskan kondisi fasilitas yang dilaporkan.",
  },
  {
    icon: Clock3,
    title: "Pantau Status",
    description:
      "Lihat status pengaduan yang tercatat, mulai dari Menunggu hingga selesai ditangani.",
  },
];

const steps = [
  "Masuk ke akun SIPERFA-PNL",
  "Isi formulir pengaduan fasilitas",
  "Tambahkan bukti foto atau video jika diperlukan",
  "Pantau perkembangan status pengaduan",
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navigasi */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-900 text-white">
              <Wrench size={23} />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">SIPERFA-PNL</p>
              <p className="text-xs text-slate-500">
                Sistem Pengaduan Fasilitas
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-5">
            <a
              href="#fitur"
              className="hidden text-sm font-medium text-slate-600 hover:text-blue-900 sm:inline"
            >
              Fitur
            </a>
            <a
              href="#alur"
              className="hidden text-sm font-medium text-slate-600 hover:text-blue-900 sm:inline"
            >
              Alur Pengaduan
            </a>
            <Link
              href="/login"
              className="rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Masuk
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="overflow-hidden bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-900">
              <ShieldCheck size={17} />
              Layanan pengaduan fasilitas kampus
            </div>

            <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Laporkan Kerusakan Fasilitas
              <span className="text-blue-900"> dengan Mudah</span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              SIPERFA-PNL membantu proses penyampaian pengaduan dan pemantauan
              status kerusakan fasilitas di lingkungan Politeknik Negeri
              Lhokseumawe melalui satu sistem berbasis web.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-6 py-3.5 font-semibold text-white transition hover:bg-blue-800"
              >
                Mulai Pengaduan
                <ArrowRight size={18} />
              </Link>
              <a
                href="#alur"
                className="rounded-lg border border-slate-300 px-6 py-3.5 font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Lihat Alur
              </a>
            </div>

            <p className="mt-5 text-sm text-slate-500">
              Gunakan akun yang telah terdaftar untuk mengakses sistem.
            </p>
          </div>

          {/* Ilustrasi visual berbasis elemen UI */}
          <div className="relative">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-blue-100 blur-3xl" />
            <div className="absolute -bottom-8 -left-8 h-40 w-40 rounded-full bg-cyan-100 blur-3xl" />

            <div className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-5">
                <div>
                  <p className="text-sm text-slate-500">Ringkasan Pengaduan</p>
                  <h2 className="mt-1 text-xl font-bold">Status Pengaduan</h2>
                </div>
                <div className="rounded-xl bg-blue-50 p-3 text-blue-900">
                  <ClipboardList size={25} />
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-amber-50 p-4">
                  <div className="flex items-center gap-3">
                    <Clock3 className="text-amber-700" size={20} />
                    <span className="font-medium text-slate-700">Menunggu</span>
                  </div>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                    Menunggu
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-blue-50 p-4">
                  <div className="flex items-center gap-3">
                    <Wrench className="text-blue-800" size={20} />
                    <span className="font-medium text-slate-700">Diproses</span>
                  </div>
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
                    Diproses
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="text-emerald-700" size={20} />
                    <span className="font-medium text-slate-700">Selesai</span>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                    Selesai
                  </span>
                </div>
              </div>

              <p className="mt-5 text-xs leading-5 text-slate-500">
                Ilustrasi status. Data pengaduan sebenarnya ditampilkan setelah
                pengguna masuk ke sistem.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Fitur */}
      <section id="fitur" className="py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-semibold text-blue-900">Fitur Sistem</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight">
              Pengaduan fasilitas dalam satu sistem
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Fitur utama dirancang untuk membantu penyampaian informasi
              kerusakan dan pemantauan status pengaduan.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <article
                  key={feature.title}
                  className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-900">
                    <Icon size={24} />
                  </div>
                  <h3 className="mt-5 text-lg font-bold">{feature.title}</h3>
                  <p className="mt-3 leading-7 text-slate-600">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Alur */}
      <section id="alur" className="bg-blue-950 py-20 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 md:grid-cols-2">
          <div>
            <p className="font-semibold text-blue-200">Alur Penggunaan</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight">
              Cara menyampaikan pengaduan
            </h2>
            <p className="mt-5 max-w-xl leading-7 text-blue-100">
              Ikuti tahapan berikut untuk mengirim dan memantau pengaduan
              kerusakan fasilitas melalui SIPERFA-PNL.
            </p>
          </div>

          <ol className="space-y-4">
            {steps.map((step, index) => (
              <li
                key={step}
                className="flex items-start gap-4 rounded-xl border border-blue-800 bg-blue-900/60 p-4"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white font-bold text-blue-950">
                  {index + 1}
                </span>
                <p className="pt-1 leading-6 text-blue-50">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="mx-auto max-w-5xl px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200 md:flex-row md:items-center md:p-10">
            <div>
              <h2 className="text-2xl font-bold">
                Siap menyampaikan pengaduan?
              </h2>
              <p className="mt-2 text-slate-600">
                Masuk menggunakan akun terdaftar untuk melanjutkan.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-900 px-6 py-3 font-semibold text-white transition hover:bg-blue-800"
            >
              Masuk ke Sistem
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} SIPERFA-PNL</p>
          <p>Politeknik Negeri Lhokseumawe</p>
        </div>
      </footer>
    </main>
  );
}