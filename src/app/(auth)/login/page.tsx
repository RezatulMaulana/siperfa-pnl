"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import AuthLayout from "@/components/auth/auth-layout";
import {
  AuthPasswordField,
  AuthSubmitButton,
  AuthTextField,
} from "@/components/auth/auth-fields";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("registered") === "1") {
      setNotice(
        "Pendaftaran berhasil. Periksa email Anda untuk verifikasi sebelum masuk."
      );
    } else if (params.get("verified") === "1") {
      setNotice("Email berhasil diverifikasi. Silakan masuk.");
    }

    if (params.get("error") === "verification") {
      setError("Tautan verifikasi tidak valid atau sudah kedaluwarsa.");
    } else if (params.get("error") === "profile") {
      setError("Profil akun tidak ditemukan. Hubungi administrator.");
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setEmailError("");
    setPasswordError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
      setEmailError("Masukkan alamat email yang valid.");
      document.getElementById("email")?.focus();
      return;
    }

    if (!password) {
      setPasswordError("Masukkan password akun Anda.");
      document.getElementById("password")?.focus();
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email: normalizedEmail,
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
    <AuthLayout page="login">
      <header className="auth-intro">
        <h1 className="auth-title">Masuk ke SIPERFA-PNL</h1>
        <p className="auth-description">
          Gunakan email dan password terdaftar untuk mengakses layanan
          informasi serta pengaduan fasilitas kampus.
        </p>
      </header>

      <p aria-atomic="true" className="auth-notice" role="status">
        {notice ? (
          <>
            <CheckCircle2 aria-hidden="true" size={16} />
            <span>{notice}</span>
          </>
        ) : null}
      </p>

      <form
        aria-busy={loading}
        className="auth-form"
        id="auth-form"
        noValidate
        onSubmit={submit}
      >
        <AuthTextField
          autoComplete="email"
          disabled={loading}
          error={emailError}
          id="email"
          inputMode="email"
          label="Email"
          maxLength={254}
          onChange={(event) => {
            setEmail(event.target.value);
            if (emailError) setEmailError("");
          }}
          pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
          placeholder="Masukkan email terdaftar"
          type="email"
          value={email}
        />

        <AuthPasswordField
          autoComplete="current-password"
          disabled={loading}
          error={passwordError}
          id="password"
          label="Password"
          maxLength={128}
          onChange={(event) => {
            setPassword(event.target.value);
            if (passwordError) setPasswordError("");
          }}
          placeholder="Masukkan password"
          value={password}
        />

        <p aria-atomic="true" className="auth-alert" role="alert">
          {error ? (
            <>
              <AlertCircle aria-hidden="true" size={16} />
              <span>{error}</span>
            </>
          ) : null}
        </p>

        <AuthSubmitButton
          isLoading={loading}
          label="Masuk"
          loadingLabel="Memeriksa akun..."
        />

        <p className="auth-form__switch">
          <span>Belum memiliki akun?</span>
          <Link className="auth-inline-link" href="/register">
            Daftar
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
