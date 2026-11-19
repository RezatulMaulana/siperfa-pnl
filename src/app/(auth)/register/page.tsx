"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  UserRound, Mail, LockKeyhole, Eye, EyeOff,
  ShieldCheck, Building2, ArrowRight, Loader2,
  CheckCircle2,
} from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak sama.");
      return;
    }

    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Pendaftaran gagal.");
        return;
      }

      router.replace("/login?registered=1");
    } catch {
      setError("Tidak dapat terhubung ke server. Silakan coba kembali.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:opacity-60";

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-950 via-blue-900 to-indigo-950 p-12 text-white lg:flex">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full border border-white/10" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl font-black text-blue-900">S</div>
          <div>
            <h2 className="text-xl font-extrabold">SIPERFA-PNL</h2>
            <p className="text-[10px] tracking-widest text-blue-200">SISTEM INFORMASI PENGADUAN FASILITAS</p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-white/10 px-4 py-2 text-xs font-semibold text-blue-100">
            <Building2 size={15} />
            POLITEKNIK NEGERI LHOKSEUMAWE
          </div>
          <h1 className="text-4xl font-extrabold leading-tight xl:text-5xl">
            Bergabung dengan SIPERFA.
            <br />
            Laporkan Kerusakan.
            <br />
            Jaga Fasilitas Kampus.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-8 text-blue-100/80">
            Buat akun mahasiswa untuk mengajukan pengaduan dan memantau perkembangan perbaikan fasilitas kampus.
          </p>
          <div className="mt-9 rounded-2xl border border-white/10 bg-white/5 p-5">
            <CheckCircle2 className="mb-3 text-blue-300" size={25} />
            <h3 className="font-bold">Pendaftaran Mahasiswa</h3>
            <p className="mt-1 text-xs leading-5 text-blue-100/70">
              Setiap akun baru otomatis mendapatkan hak akses Mahasiswa.
            </p>
          </div>
        </div>

        <div className="relative z-10 text-xs text-blue-200/70">
          © 2026 Politeknik Negeri Lhokseumawe
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 text-2xl font-black text-white">S</div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-800">SIPERFA-PNL</h2>
              <p className="text-[10px] tracking-wider text-slate-500">PENDAFTARAN MAHASISWA</p>
            </div>
          </div>

          <div className="mb-7">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
              <UserRound size={24} />
            </div>
            <p className="text-xs font-bold tracking-[0.2em] text-blue-600">BUAT AKUN BARU</p>
            <h1 className="mt-2 text-3xl font-extrabold text-slate-800">Daftar Mahasiswa</h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Isi data berikut untuk membuat akun SIPERFA PNL.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
            <div>
              <label htmlFor="name" className="mb-2 block text-sm font-semibold text-slate-700">Nama Lengkap</label>
              <div className="relative">
                <UserRound size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input id="name" type="text" autoComplete="name" placeholder="Masukkan nama lengkap" value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} disabled={loading} className={inputClass} />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">Email Aktif</label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input id="email" type="email" autoComplete="email" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={loading} className={inputClass} />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
              <div className="relative">
                <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Minimal 8 karakter" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} maxLength={128} disabled={loading} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-12 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:opacity-60" />
                <button type="button" aria-label="Tampilkan atau sembunyikan password" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold text-slate-700">Konfirmasi Password</label>
              <div className="relative">
                <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input id="confirmPassword" type={showConfirm ? "text" : "password"} autoComplete="new-password" placeholder="Ulangi password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required disabled={loading} className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-12 text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:opacity-60" />
                <button type="button" aria-label="Tampilkan atau sembunyikan konfirmasi password" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600">
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-700">
              <ShieldCheck size={16} className="mr-2 inline" />
              Akun baru otomatis terdaftar sebagai Mahasiswa.
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? <><Loader2 size={18} className="animate-spin" /> Membuat akun...</> : <>Daftar Akun Mahasiswa <ArrowRight size={18} /></>}
            </button>

            <div className="border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
              Sudah memiliki akun?{" "}
              <Link href="/login" className="font-bold text-blue-700 hover:text-blue-900">Masuk di sini</Link>
            </div>
          </form>

          <p className="mt-6 text-center text-xs leading-6 text-slate-400">
            © 2026 SIPERFA-PNL
            <br />
            Politeknik Negeri Lhokseumawe
          </p>
        </div>
      </section>
    </main>
  );
}
