import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Image as ImageIcon,
  ShieldCheck,
  Wrench,
  Zap,
  Building2,
  CircleCheck,
  FileText,
  Sparkles,
} from "lucide-react";

const features = [
  {
    icon: ClipboardList,
    number: "01",
    title: "Pengaduan Terstruktur",
    description:
      "Sampaikan laporan kerusakan fasilitas melalui formulir yang jelas, terarah, dan mudah digunakan.",
    tag: "Pelaporan mudah",
  },
  {
    icon: ImageIcon,
    number: "02",
    title: "Bukti Foto dan Video",
    description:
      "Sertakan foto atau video untuk membantu menjelaskan kondisi fasilitas yang perlu ditangani.",
    tag: "Bukti lebih jelas",
  },
  {
    icon: Clock3,
    number: "03",
    title: "Pantau Status Laporan",
    description:
      "Ketahui perkembangan laporan mulai dari menunggu, diproses, hingga selesai ditangani.",
    tag: "Informasi terpantau",
  },
];

const steps = [
  {
    number: "01",
    title: "Masuk ke sistem",
    description: "Gunakan akun terdaftar untuk mengakses layanan SIPERFA-PNL.",
  },
  {
    number: "02",
    title: "Buat pengaduan",
    description: "Isi informasi fasilitas dan jelaskan kerusakan yang ditemukan.",
  },
  {
    number: "03",
    title: "Tambahkan bukti",
    description: "Lampirkan foto atau video jika diperlukan agar laporan lebih jelas.",
  },
  {
    number: "04",
    title: "Pantau perkembangan",
    description: "Periksa status laporan dan perkembangan penanganannya.",
  },
];

export default function LandingPage() {
  return (
    <main className="landing-page min-h-screen overflow-hidden bg-[#071326] text-white">
      <style>{`
        html {
          scroll-behavior: smooth;
        }

        @keyframes landing-fade-up {
          from {
            opacity: 0;
            transform: translateY(22px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes landing-float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-9px);
          }
        }

        @keyframes landing-pulse {
          0%, 100% {
            opacity: .35;
            transform: scale(1);
          }
          50% {
            opacity: .7;
            transform: scale(1.08);
          }
        }

        .landing-enter {
          animation: landing-fade-up .75s cubic-bezier(.2,.7,.2,1) both;
        }

        .landing-delay-1 {
          animation-delay: .12s;
        }

        .landing-delay-2 {
          animation-delay: .24s;
        }

        .landing-delay-3 {
          animation-delay: .36s;
        }

        .landing-float {
          animation: landing-float 6s ease-in-out infinite;
        }

        .landing-glow {
          animation: landing-pulse 7s ease-in-out infinite;
        }

        .landing-card {
          transition:
            transform .25s ease,
            border-color .25s ease,
            background .25s ease,
            box-shadow .25s ease;
        }

        .landing-card:hover {
          transform: translateY(-5px);
          border-color: rgba(103, 232, 249, .35);
          background: rgba(17, 39, 69, .8);
          box-shadow: 0 18px 45px rgba(0, 0, 0, .16);
        }

        .landing-button {
          transition:
            transform .2s ease,
            box-shadow .2s ease,
            background .2s ease;
        }

        .landing-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 35px rgba(37, 99, 235, .28);
        }

        .landing-button:active {
          transform: translateY(0);
        }

        @media (prefers-reduced-motion: reduce) {
          .landing-page *,
          .landing-page *::before,
          .landing-page *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>

      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="landing-glow absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-blue-600/20 blur-[120px]" />
        <div className="landing-glow absolute -left-48 top-[700px] h-[420px] w-[420px] rounded-full bg-cyan-500/10 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(148,163,184,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.5) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#071326]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 to-blue-700 shadow-lg shadow-blue-900/40">
              <Wrench size={22} className="text-white" />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-wide">
                SIPERFA-PNL
              </p>
              <p className="text-xs text-slate-400">
                Sistem Pengaduan Fasilitas
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-7">
            <a
              href="#fitur"
              className="hidden text-sm font-medium text-slate-300 transition hover:text-cyan-200 sm:inline"
            >
              Fitur
            </a>
            <a
              href="#alur"
              className="hidden text-sm font-medium text-slate-300 transition hover:text-cyan-200 sm:inline"
            >
              Alur Pengaduan
            </a>
            <a
              href="#tentang"
              className="hidden text-sm font-medium text-slate-300 transition hover:text-cyan-200 lg:inline"
            >
              Tentang
            </a>
            <Link
              href="/login"
              className="landing-button inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-400 px-4 py-2.5 text-sm font-bold text-[#071326] shadow-lg shadow-cyan-950/30 sm:px-5"
            >
              Masuk <ArrowRight size={16} />
            </Link>
          </nav>
        </div>

        {/* Mobile navigation */}
        <div className="border-t border-white/5 px-5 py-2 sm:hidden">
          <nav className="mx-auto flex max-w-7xl items-center justify-center gap-7">
            <a
              href="#fitur"
              className="text-xs font-medium text-slate-400 transition hover:text-cyan-200"
            >
              Fitur
            </a>
            <a
              href="#alur"
              className="text-xs font-medium text-slate-400 transition hover:text-cyan-200"
            >
              Alur Pengaduan
            </a>
            <a
              href="#tentang"
              className="text-xs font-medium text-slate-400 transition hover:text-cyan-200"
            >
              Tentang
            </a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-20 md:grid-cols-2 md:py-28">
          <div className="landing-enter">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-4 py-2 text-xs font-semibold text-blue-200 sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(103,232,249,.8)]" />
              Layanan digital Politeknik Negeri Lhokseumawe
            </div>

            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
              Fasilitas kampus
              <span className="block bg-gradient-to-r from-blue-300 via-cyan-200 to-white bg-clip-text text-transparent">
                lebih terjaga.
              </span>
              <span className="mt-2 block text-slate-300">
                Laporan lebih mudah.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
              SIPERFA-PNL membantu sivitas kampus menyampaikan pengaduan
              kerusakan fasilitas dan memantau status penanganannya melalui
              satu sistem berbasis web.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/login"
                className="landing-button inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-6 py-3.5 font-semibold text-white"
              >
                Mulai Pengaduan <ArrowRight size={18} />
              </Link>
              <a
                href="#alur"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-6 py-3.5 font-semibold text-slate-200 transition hover:border-white/30 hover:bg-white/5"
              >
                Lihat Alur <ArrowDown size={17} />
              </a>
            </div>

            <div className="mt-8 flex items-start gap-3 text-sm leading-6 text-slate-500">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-cyan-300" />
              <span>
                Gunakan akun yang telah terdaftar untuk mengakses sistem
                pengaduan.
              </span>
            </div>

            <div className="mt-10 grid max-w-xl grid-cols-3 gap-3 border-t border-white/10 pt-6">
              <div>
                <p className="text-lg font-bold text-white sm:text-2xl">01</p>
                <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                  Lapor kerusakan
                </p>
              </div>
              <div>
                <p className="text-lg font-bold text-white sm:text-2xl">02</p>
                <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                  Pantau status
                </p>
              </div>
              <div>
                <p className="text-lg font-bold text-white sm:text-2xl">03</p>
                <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
                  Tindak lanjut
                </p>
              </div>
            </div>
          </div>

          {/* Dashboard illustration */}
          <div className="landing-enter landing-delay-2 relative">
            <div className="landing-glow absolute -inset-8 rounded-[3rem] bg-blue-500/15 blur-3xl" />

            <div className="landing-float relative rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#142744] to-[#0b192e] p-5 shadow-2xl shadow-black/30 sm:p-7">
              <div className="flex items-start justify-between border-b border-white/10 pb-5">
                <div>
                  <p className="text-sm text-slate-400">Ringkasan Sistem</p>
                  <h2 className="mt-1 text-xl font-bold">Status Pengaduan</h2>
                </div>
                <div className="rounded-xl border border-blue-300/20 bg-blue-400/10 p-3 text-blue-200">
                  <ClipboardList size={23} />
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between rounded-2xl border border-amber-300/10 bg-amber-300/[0.06] p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-amber-300/10 p-2 text-amber-300">
                      <Clock3 size={19} />
                    </div>
                    <span className="font-medium text-slate-200">Menunggu</span>
                  </div>
                  <span className="rounded-full bg-amber-300/10 px-3 py-1 text-xs font-semibold text-amber-200">
                    Menunggu
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-blue-300/10 bg-blue-300/[0.06] p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-blue-300/10 p-2 text-blue-200">
                      <Wrench size={19} />
                    </div>
                    <span className="font-medium text-slate-200">Diproses</span>
                  </div>
                  <span className="rounded-full bg-blue-300/10 px-3 py-1 text-xs font-semibold text-blue-200">
                    Diproses
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-emerald-300/10 bg-emerald-300/[0.06] p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-300/10 p-2 text-emerald-300">
                      <CheckCircle2 size={19} />
                    </div>
                    <span className="font-medium text-slate-200">Selesai</span>
                  </div>
                  <span className="rounded-full bg-emerald-300/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                    Selesai
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="rounded-lg bg-cyan-300/10 p-2 text-cyan-200">
                  <Zap size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-200">
                    Pantau laporan dengan mudah
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Ilustrasi tampilan status pengaduan
                  </p>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-4 hidden rounded-2xl border border-white/10 bg-[#10233e] p-4 shadow-xl sm:block">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-emerald-400/10 p-2 text-emerald-300">
                    <CircleCheck size={20} />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Proses terpantau</p>
                    <p className="text-sm font-semibold text-white">
                      Status laporan
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature strip */}
      <section className="relative z-10 border-y border-white/5 bg-white/[0.025]">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-7 sm:grid-cols-3 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-400/10 p-3 text-blue-200">
              <FileText size={20} />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Pelaporan terarah
              </p>
              <p className="text-xs text-slate-500">
                Informasi tersusun rapi
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-200">
              <Clock3 size={20} />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Status dapat dipantau
              </p>
              <p className="text-xs text-slate-500">
                Perkembangan lebih jelas
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-400/10 p-3 text-violet-200">
              <Building2 size={20} />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Untuk fasilitas kampus
              </p>
              <p className="text-xs text-slate-500">
                Mendukung lingkungan kampus
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="fitur"
        className="relative z-10 scroll-mt-28 border-t border-white/5 py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="landing-enter mx-auto max-w-2xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-300/15 bg-cyan-300/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">
              <Sparkles size={14} />
              Fitur Sistem
            </div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Semua pengaduan, dalam satu tempat.
            </h2>
            <p className="mt-4 leading-7 text-slate-400">
              Dirancang untuk memudahkan penyampaian informasi kerusakan dan
              pemantauan status pengaduan fasilitas kampus.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <article
                  key={feature.title}
                  className={`landing-card landing-enter landing-delay-${
                    index + 1
                  } rounded-2xl border border-white/10 bg-white/[0.035] p-7`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-300/15 bg-blue-400/10 text-blue-200">
                      <Icon size={23} />
                    </div>
                    <span className="text-sm font-semibold tracking-widest text-slate-600">
                      {feature.number}
                    </span>
                  </div>
                  <div className="mt-6 inline-flex rounded-full border border-cyan-300/10 bg-cyan-300/5 px-3 py-1 text-xs font-medium text-cyan-200">
                    {feature.tag}
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{feature.title}</h3>
                  <p className="mt-3 leading-7 text-slate-400">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section
        id="alur"
        className="relative z-10 scroll-mt-28 border-y border-white/5 bg-white/[0.025] py-20 sm:py-24"
      >
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 md:grid-cols-2">
          <div className="landing-enter">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-300/15 bg-blue-300/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">
              <ClipboardList size={14} />
              Alur Penggunaan
            </div>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Dari laporan hingga penanganan.
            </h2>
            <p className="mt-5 max-w-xl leading-7 text-slate-400">
              Ikuti tahapan berikut untuk menyampaikan pengaduan kerusakan
              fasilitas melalui SIPERFA-PNL.
            </p>
            <Link
              href="/login"
              className="landing-button mt-8 inline-flex items-center gap-2 rounded-xl border border-blue-300/20 bg-blue-400/10 px-5 py-3 font-semibold text-blue-100 hover:bg-blue-400/15"
            >
              Masuk ke Sistem <ArrowRight size={17} />
            </Link>
          </div>

          <ol className="space-y-4">
            {steps.map((step, index) => (
              <li
                key={step.number}
                className="landing-card landing-enter flex items-start gap-4 rounded-2xl border border-white/10 bg-[#0c1b31] p-5"
                style={{ animationDelay: `${0.12 * (index + 1)}s` }}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-400 to-blue-700 text-sm font-bold text-white shadow-lg shadow-blue-950/40">
                  {step.number}
                </span>
                <div>
                  <h3 className="font-semibold text-white">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-400">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* About / CTA */}
      <section
        id="tentang"
        className="relative z-10 scroll-mt-28 py-20 sm:py-24"
      >
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div className="landing-enter relative overflow-hidden rounded-3xl border border-blue-300/20 bg-gradient-to-br from-blue-600/20 via-[#102543] to-cyan-500/10 p-8 sm:p-12">
            <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-blue-400/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

            <div className="relative flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
              <div>
                <p className="text-sm font-semibold text-cyan-200">
                  SIPERFA-PNL
                </p>
                <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
                  Mari jaga fasilitas kampus bersama.
                </h2>
                <p className="mt-3 max-w-xl leading-7 text-slate-300">
                  Masuk menggunakan akun terdaftar untuk menyampaikan dan
                  memantau pengaduan fasilitas.
                </p>
              </div>
              <Link
                href="/login"
                className="landing-button inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3.5 font-bold text-[#0b1830]"
              >
                Masuk ke Sistem <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="font-semibold text-slate-300">SIPERFA-PNL</p>
            <p className="mt-1 text-xs">
              Sistem Pengaduan dan Monitoring Kerusakan Fasilitas
            </p>
          </div>
          <p>© {new Date().getFullYear()} Politeknik Negeri Lhokseumawe</p>
        </div>
      </footer>
    </main>
  );
}