"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Building2, Menu, X } from "lucide-react";
import { BrandWordmark } from "./brand-mark";
import { navItems } from "./landing-data";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("beranda");
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;

    if (open && !menu.open) {
      menu.showModal();
    } else if (!open && menu.open) {
      menu.close();
    }
  }, [open]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 56);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const sections = navItems
      .map((item) => document.getElementById(item.id))
      .filter((section): section is HTMLElement => Boolean(section));

    const observer = new IntersectionObserver(
      (entries) => {
        let current: IntersectionObserverEntry | undefined;
        for (const entry of entries) {
          if (
            entry.isIntersecting &&
            (!current || entry.intersectionRatio > current.intersectionRatio)
          ) {
            current = entry;
          }
        }
        if (current) {
          setActive(current.target.id);
        }
      },
      {
        rootMargin: "-35% 0px -45% 0px",
        threshold: [0, 0.2, 0.45, 0.8],
      }
    );

    for (const section of sections) {
      observer.observe(section);
    }

    return () => observer.disconnect();
  }, []);

  function closeMenu() {
    setOpen(false);
  }

  return (
    <>
      {/* SECTION A — Top Utility Header */}
      <div className="lp-utility">
        <div className="lp-wrap lp-utility__inner">
          <div className="lp-utility__meta">
            <Building2 aria-hidden="true" className="lp-utility__icon" size={16} />
            <div>
              <span className="lp-utility__kicker">Institusi Resmi</span>
              <span className="lp-utility__value">
                Politeknik Negeri Lhokseumawe
              </span>
            </div>
          </div>

          <Link
            aria-label="SIPERFA-PNL Politeknik Negeri Lhokseumawe, ke beranda"
            className="lp-utility__brand"
            href="#beranda"
          >
            <BrandWordmark size="md" tone="dark" />
          </Link>

          <div className="lp-utility__access">
            <span className="lp-utility__kicker">Layanan Kampus</span>
            <Link className="lp-utility__link" href="#alur">
              Alur Pengaduan
            </Link>
          </div>
        </div>
      </div>

      {/* SECTION B — Primary Navy Navigation */}
      <header className={`lp-nav-bar${scrolled ? " is-scrolled" : ""}`}>
        <div className="lp-wrap lp-nav-bar__inner">
          <Link
            aria-label="SIPERFA-PNL, ke beranda"
            className="lp-nav-bar__mobile-brand"
            href="#beranda"
            onClick={closeMenu}
          >
            <BrandWordmark size="sm" tone="light" />
          </Link>

          <nav aria-label="Navigasi utama" className="lp-nav">
            {navItems.map((item) => (
              <a
                aria-current={active === item.id ? "location" : undefined}
                className={`lp-nav__link${active === item.id ? " is-active" : ""}`}
                href={item.href}
                key={item.id}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="lp-nav-bar__actions">
            <Link className="lp-nav-btn lp-nav-btn--ghost" href="/login">
              Masuk
            </Link>
            <Link className="lp-nav-btn lp-nav-btn--solid" href="/register">
              Daftar
            </Link>

            <button
              aria-controls="navigasi-seluler"
              aria-expanded={open}
              aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
              className="lp-menu-toggle"
              onClick={() => setOpen((current) => !current)}
              type="button"
            >
              {open ? (
                <X aria-hidden="true" size={20} />
              ) : (
                <Menu aria-hidden="true" size={20} />
              )}
            </button>
          </div>
        </div>

        <dialog
          aria-labelledby="navigasi-seluler-title"
          className="lp-mobile-drawer"
          id="navigasi-seluler"
          onCancel={(event) => {
            event.preventDefault();
            closeMenu();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeMenu();
            }
          }}
          ref={menuRef}
        >
          <div className="lp-mobile-drawer__inner">
            <div className="lp-mobile-drawer__head">
              <h2 id="navigasi-seluler-title">Navigasi SIPERFA-PNL</h2>
              <button
                aria-label="Tutup menu navigasi"
                className="lp-mobile-drawer__close"
                onClick={closeMenu}
                type="button"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>

            <nav aria-label="Navigasi seluler" className="lp-mobile-drawer__nav">
              {navItems.map((item) => (
                <a
                  className={active === item.id ? "is-active" : undefined}
                  href={item.href}
                  key={item.id}
                  onClick={closeMenu}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="lp-mobile-drawer__actions">
              <Link
                className="lp-btn lp-btn--navy"
                href="/login"
                onClick={closeMenu}
              >
                Masuk ke SIPERFA
              </Link>
              <Link
                className="lp-btn lp-btn--outline"
                href="/register"
                onClick={closeMenu}
              >
                Daftar Akun Mahasiswa
              </Link>
            </div>
          </div>
        </dialog>
      </header>
    </>
  );
}
