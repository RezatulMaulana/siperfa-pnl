
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Building2,
  ArrowRight,
  Loader2,
  CheckCircle2,
  UserPlus,
} from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Email atau password salah.");
        return;
      }

      const routes: Record<string, string> = {
        ADMIN: "/admin",
        MAHASISWA: "/mahasiswa",
        DOSEN: "/dosen",
        TEKNISI: "/teknisi",
      };

      const destination = routes[data.user?.role];

      if (!destination) {
        setError("Role akun tidak dikenali.");
        return;
      }

      router.replace(destination);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Silakan coba kembali.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      {/* PANEL INFORMASI */}
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-950 p-12 text-white lg:flex">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full border border-white/10" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl font-black text-blue-900">
            S
          </div>
          <div>
            <h2 className="text-xl font-extrabold">SIPERFA-PNL</h2>
            <p className="text-[10px] tracking-widest text-blue-200">
              SISTEM INFORMASI PENGADUAN FASILITAS
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-white/10 px-4 py-2 text-xs font-semibold text-blue-100">
            <Building2 size={15} />
            POLITEKNIK NEGERI LHOKSEUMAWE
          </div>

          <h1 className="text-4xl font-extrabold leading-tight xl:text-5xl">
            Laporkan Kerusakan.
            <br />
            Pantau Perbaikan.
            <br />
            Jaga Fasilitas Kampus.
          </h1>

          <p className="mt-6 max-w-lg text-base leading-8 text-blue-100/80">
            Sistem informasi pengaduan dan monitoring kerusakan fasilitas
            berbasis web pada Politeknik Negeri Lhokseumawe.
          </p>

          <div className="mt-9 grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <ShieldCheck className="mb-3 text-blue-300" size={25} />
              <h3 className="font-bold">Akses Terlindungi</h3>
              <p className="mt-1 text-xs leading-5 text-blue-100/70">
                Autentikasi berdasarkan hak akses pengguna.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <CheckCircle2 className="mb-3 text-blue-300" size={25} />
              <h3 className="font-bold">Monitoring Terpadu</h3>
              <p className="mt-1 text-xs leading-5 text-blue-100/70">
                Pantau perkembangan pengaduan dan perbaikan.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-blue-200/70">
          © 2026 Politeknik Negeri Lhokseumawe
        </div>
      </section>

      {/* FORM LOGIN */}
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 text-2xl font-black text-white">
              S
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-800">
                SIPERFA-PNL
              </h2>
              <p className="text-[10px] tracking-wider text-slate-500">
                PENGADUAN FASILITAS KAMPUS
              </p>
            </div>
          </div>

          <div className="mb-8">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
              <LockKeyhole size={24} />
            </div>

            <p className="text-xs font-bold tracking-[0.2em] text-blue-600">
              SELAMAT DATANG
            </p>

            <h1 className="mt-2 text-3xl font-extrabold text-slate-800">
              Masuk ke SIPERFA
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Gunakan email dan password akun yang telah terdaftar.
            </p>
          </div>

          <form
            onSubmit={submit}
            className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8"
          >
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email Pengguna
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="nama@pnl.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:opacity-60"
                />

                <button
                  type="button"
                  aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
                  onClick={() => setShow(!show)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600"
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Memeriksa akun...
                </>
              ) : (
                <>
                  Masuk ke Dashboard
                  <ArrowRight size={18} />
                </>
              )}
            </button>

            {/* PENDAFTARAN MAHASISWA */}
            <div className="border-t border-slate-100 pt-5 text-center">
              <p className="text-sm text-slate-500">
                Belum memiliki akun?
              </p>

              <a
                href="/register"
                className="mt-2 inline-flex items-center justify-center gap-2 font-bold text-blue-700 transition hover:text-blue-900"
              >
                <UserPlus size={17} />
                Daftar sebagai Mahasiswa
              </a>
            </div>

            <div className="flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-400">
              <ShieldCheck size={15} className="text-emerald-600" />
              Akses menggunakan akun terdaftar
            </div>
          </form>

          <p className="mt-7 text-center text-xs leading-6 text-slate-400">
            © 2026 SIPERFA-PNL
            <br />
            Politeknik Negeri Lhokseumawe
          </p>
        </div>
      </section>
    </main>
  );
}
