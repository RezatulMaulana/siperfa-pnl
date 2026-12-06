"use client";

import {
  Bell,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const navGroups = [
  {
    label: "Ruang kerja",
    items: [
      { label: "Ringkasan", href: "/teknisi", icon: LayoutDashboard },
      { label: "Tugas saya", href: "/teknisi/tugas", icon: ClipboardList },
    ],
  },
  {
    label: "Informasi",
    items: [
      { label: "Notifikasi", href: "/teknisi/notifikasi", icon: Bell },
    ],
  },
];

const routeTitles: { href: string; label: string }[] = [
  { href: "/teknisi/tugas", label: "Tugas saya" },
  { href: "/teknisi/notifikasi", label: "Notifikasi" },
  { href: "/teknisi", label: "Ringkasan" },
];

function isActiveRoute(pathname: string, href: string) {
  return href === "/teknisi"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

function getPageSectionLabel(pathname: string) {
  return (
    routeTitles.find((item) => isActiveRoute(pathname, item.href))?.label ||
    "Teknisi"
  );
}

function TechnicianNavigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="teknisi-nav" aria-label="Navigasi teknisi">
      {navGroups.map((group) => (
        <div className="teknisi-nav__group" key={group.label}>
          <p className="teknisi-nav__label">{group.label}</p>
          {group.items.map(({ label, href, icon: Icon }) => {
            const active = isActiveRoute(pathname, href);

            return (
              <Link
                key={href}
                href={href}
                className="teknisi-nav__link"
                aria-current={active ? "page" : undefined}
                onClick={onNavigate}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function TechnicianBrand({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      className="teknisi-brand"
      href="/teknisi"
      aria-label="SIPERFA-PNL, ringkasan teknisi"
      onClick={onClick}
    >
      <span className="teknisi-brand__mark" aria-hidden="true">
        SP
      </span>
      <span className="teknisi-brand__copy">
        <strong className="teknisi-brand__name">SIPERFA-PNL</strong>
        <span>Penanganan fasilitas kampus</span>
      </span>
    </Link>
  );
}

export default function TechnicianDashboardShell({
  children,
  accountName = "Teknisi",
  accountEmail,
}: {
  children: ReactNode;
  accountName?: string;
  accountEmail?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const initials =
    accountName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "T";

  const currentSection = getPageSectionLabel(pathname);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;

    if (drawerOpen && !dialog.open) {
      dialog.showModal();
      drawerCloseRef.current?.focus();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  async function handleLogout() {
    if (loggingOut) return;

    setLogoutError("");
    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`Logout gagal dengan status ${response.status}`);
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Gagal mengakhiri sesi teknisi:", error);
      setLogoutError("Sesi belum dapat diakhiri. Silakan coba kembali.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="teknisi-shell">
      <a className="teknisi-skip-link" href="#teknisi-main">
        Lewati ke konten utama
      </a>

      <aside className="teknisi-sidebar" aria-label="Navigasi teknisi">
        <TechnicianBrand />
        <TechnicianNavigation pathname={pathname} />

        <div className="teknisi-sidebar__account">
          <div className="teknisi-sidebar__user">
            <span className="teknisi-sidebar__avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="teknisi-sidebar__meta">
              <strong>{accountName}</strong>
              <span>{accountEmail || "Teknisi"}</span>
            </div>
          </div>

          <button
            type="button"
            className="teknisi-sidebar__logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            {loggingOut ? "Mengakhiri sesi..." : "Keluar"}
          </button>

          {logoutError ? (
            <p className="teknisi-account__error" role="alert">
              {logoutError}
            </p>
          ) : null}

          <p className="teknisi-sidebar__org">Politeknik Negeri Lhokseumawe</p>
        </div>
      </aside>

      <div className="teknisi-main">
        <header className="teknisi-topbar">
          <div className="teknisi-topbar__identity">
            <button
              className="teknisi-menu-button"
              type="button"
              aria-label={drawerOpen ? "Tutup navigasi" : "Buka navigasi"}
              aria-expanded={drawerOpen}
              aria-controls="teknisi-mobile-navigation"
              onClick={() => setDrawerOpen((isOpen) => !isOpen)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div className="teknisi-topbar__context">
              <span className="teknisi-topbar__org">Ruang Teknisi · PNL</span>
              <span className="teknisi-topbar__sep" aria-hidden="true">
                /
              </span>
              <strong>{currentSection}</strong>
            </div>
          </div>

          <details className="teknisi-account">
            <summary aria-label={`Menu akun ${accountName}`}>
              <span className="teknisi-account__avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="teknisi-account__name">
                <strong>{accountName}</strong>
                <span>Teknisi</span>
              </span>
              <ChevronDown size={15} aria-hidden="true" />
            </summary>
            <div className="teknisi-account__menu">
              <p>
                <strong>{accountName}</strong>
                <span>{accountEmail || "Akun teknisi SIPERFA-PNL"}</span>
              </p>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                <LogOut size={16} aria-hidden="true" />
                {loggingOut ? "Mengakhiri sesi..." : "Keluar"}
              </button>
              {logoutError ? (
                <p className="teknisi-account__error" role="alert">
                  {logoutError}
                </p>
              ) : null}
            </div>
          </details>
        </header>

        <main className="teknisi-content" id="teknisi-main" tabIndex={-1}>
          {children}
        </main>
      </div>

      <dialog
        className="teknisi-drawer"
        id="teknisi-mobile-navigation"
        ref={drawerRef}
        aria-labelledby="teknisi-drawer-title"
        onCancel={(event) => {
          event.preventDefault();
          setDrawerOpen(false);
        }}
        onClose={() => setDrawerOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setDrawerOpen(false);
          }
        }}
      >
        <div className="teknisi-drawer__header">
          <div id="teknisi-drawer-title">
            <TechnicianBrand onClick={() => setDrawerOpen(false)} />
          </div>
          <button
            className="teknisi-drawer__close"
            type="button"
            aria-label="Tutup navigasi"
            ref={drawerCloseRef}
            onClick={() => setDrawerOpen(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <TechnicianNavigation
          pathname={pathname}
          onNavigate={() => setDrawerOpen(false)}
        />
        <div className="teknisi-sidebar__account">
          <div className="teknisi-sidebar__user">
            <span className="teknisi-sidebar__avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="teknisi-sidebar__meta">
              <strong>{accountName}</strong>
              <span>{accountEmail || "Teknisi"}</span>
            </div>
          </div>

          <button
            type="button"
            className="teknisi-sidebar__logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            {loggingOut ? "Mengakhiri sesi..." : "Keluar"}
          </button>

          <p className="teknisi-sidebar__org">Politeknik Negeri Lhokseumawe</p>
        </div>
      </dialog>
    </div>
  );
}
