"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import AuthLayout from "@/components/auth/auth-layout";
import {
  AuthPasswordField,
  AuthSubmitButton,
  AuthTextField,
} from "@/components/auth/auth-fields";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNameError("");
    setEmailError("");
    setPasswordError("");
    setConfirmPasswordError("");

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedName || trimmedName.length > 100) {
      setNameError("Masukkan nama lengkap (maksimal 100 karakter).");
      document.getElementById("name")?.focus();
      return;
    }

    if (
      !normalizedEmail ||
      normalizedEmail.length > 254 ||
      !EMAIL_PATTERN.test(normalizedEmail)
    ) {
      setEmailError("Masukkan alamat email yang valid.");
      document.getElementById("email")?.focus();
      return;
    }

    if (password.length < 8 || password.length > 128) {
      setPasswordError("Password harus terdiri dari 8 sampai 128 karakter.");
      document.getElementById("password")?.focus();
      return;
    }

    if (password !== confirmPassword) {
      setConfirmPasswordError("Password dan konfirmasi tidak sama.");
      document.getElementById("confirmPassword")?.focus();
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: normalizedEmail,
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

  return (
    <AuthLayout page="register">
      <header className="auth-intro">
        <h1 className="auth-title">Buat Akun SIPERFA-PNL</h1>
        <p className="auth-description">
          Daftar untuk mengakses layanan informasi dan pengaduan fasilitas
          kampus.
        </p>
      </header>

      <form
        aria-busy={loading}
        className="auth-form"
        id="auth-form"
        noValidate
        onSubmit={submit}
      >
        <AuthTextField
          autoComplete="name"
          disabled={loading}
          error={nameError}
          id="name"
          label="Nama lengkap"
          maxLength={100}
          onBlur={(event) => {
            if (
              event.currentTarget.value &&
              !event.currentTarget.value.trim()
            ) {
              setNameError("Masukkan nama lengkap.");
            }
          }}
          onChange={(event) => {
            setName(event.target.value);
            if (nameError && event.target.value.trim()) {
              setNameError("");
            }
          }}
          placeholder="Masukkan nama lengkap"
          type="text"
          value={name}
        />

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
          placeholder="Masukkan email aktif"
          type="email"
          value={email}
        />

        <AuthPasswordField
          autoComplete="new-password"
          disabled={loading}
          error={passwordError}
          hint="Gunakan 8 sampai 128 karakter."
          id="password"
          label="Password"
          maxLength={128}
          minLength={8}
          onBlur={(event) => {
            if (
              event.currentTarget.value &&
              event.currentTarget.value.length < 8
            ) {
              setPasswordError("Password minimal 8 karakter.");
            }
          }}
          onChange={(event) => {
            setPassword(event.target.value);
            if (passwordError && event.target.value.length >= 8) {
              setPasswordError("");
            }
          }}
          placeholder="Buat password"
          value={password}
        />

        <AuthPasswordField
          autoComplete="new-password"
          disabled={loading}
          error={confirmPasswordError}
          id="confirmPassword"
          label="Konfirmasi password"
          maxLength={128}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            if (
              confirmPasswordError &&
              event.target.value === password
            ) {
              setConfirmPasswordError("");
            }
          }}
          placeholder="Masukkan ulang password"
          value={confirmPassword}
        />

        <p className="auth-note">
          <strong>Peran Akun:</strong> Pendaftaran publik membuat akun{" "}
          <strong>Mahasiswa</strong> dan memerlukan verifikasi email sebelum
          masuk.
        </p>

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
          label="Daftar akun"
          loadingLabel="Membuat akun..."
        />

        <p className="auth-form__switch">
          <span>Sudah memiliki akun?</span>
          <Link className="auth-inline-link" href="/login">
            Masuk
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
