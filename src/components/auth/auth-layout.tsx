"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import "./auth.css";

type AuthLayoutProps = {
  children: ReactNode;
  page: "login" | "register";
};

export function AuthBrand() {
  return (
    <span className="auth-brand">
      <span aria-hidden="true" className="auth-brand__mark">
        <svg
          fill="none"
          height="20"
          viewBox="0 0 24 24"
          width="20"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4 5.5C4 4.67157 4.67157 4 5.5 4H18.5C19.3284 4 20 4.67157 20 5.5V12.5C20 16.9183 16.4183 20.5 12 20.5C7.58172 20.5 4 16.9183 4 12.5V5.5Z"
            stroke="#12304A"
            strokeWidth="1.75"
          />
          <path d="M8 10.25L12 7.5L16 10.25V15.5H8V10.25Z" fill="#12304A" />
          <path
            d="M11 15.5V12.25H13V15.5"
            stroke="#FFFFFF"
            strokeWidth="1.4"
          />
          <rect fill="#7D2638" height="2" rx="0.5" width="10" x="7" y="16.5" />
        </svg>
      </span>
      <span className="auth-brand__copy">
        <span className="auth-brand__title">
          SIPERFA<span className="auth-brand__accent">-PNL</span>
        </span>
        <span className="auth-brand__sub">Politeknik Negeri Lhokseumawe</span>
      </span>
    </span>
  );
}

export default function AuthLayout({ children, page }: AuthLayoutProps) {
  return (
    <div className={`auth-shell auth-shell--${page}`}>
      <a className="auth-skip-link" href="#auth-main">
        Lewati ke formulir utama
      </a>

      <section
        aria-label={
          page === "login"
            ? "Area masuk SIPERFA-PNL"
            : "Area pendaftaran SIPERFA-PNL"
        }
        className="auth-form-pane"
      >
        <header className="auth-header">
          <Link className="auth-brand-link" href="/">
            <AuthBrand />
          </Link>
          <Link className="auth-back-link" href="/">
            <ArrowLeft aria-hidden="true" size={14} />
            <span>Beranda</span>
          </Link>
        </header>

        <main className="auth-main" id="auth-main" tabIndex={-1}>
          <div className="auth-form-wrap">{children}</div>
        </main>

        <footer className="auth-footer">
          <p>
            &copy; {new Date().getFullYear()} SIPERFA-PNL. Politeknik Negeri
            Lhokseumawe.
          </p>
        </footer>
      </section>

      <div className="auth-media-pane">
        <Image
          alt="Gedung utama dan papan nama Kampus Politeknik Negeri Lhokseumawe"
          className="auth-media-pane__image"
          fill
          priority
          quality={90}
          sizes="(max-width: 1023px) 100vw, 60vw"
          src="/images/kampus-pnl-header-enhanced.webp"
        />
        <div aria-hidden="true" className="auth-media-pane__seam" />
      </div>
    </div>
  );
}
