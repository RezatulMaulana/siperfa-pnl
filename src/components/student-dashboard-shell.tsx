"use client";

import {
  Bell,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const navGroups = [
  {
    label: "Menu utama",
    items: [
      { label: "Ringkasan", href: "/mahasiswa", icon: LayoutDashboard },
      {
        label: "Buat Pengaduan",
        href: "/mahasiswa/buat-pengaduan",
        icon: Plus,
      },
      {
        label: "Pengaduan Saya",
        href: "/mahasiswa/pengaduan-saya",
        icon: ClipboardList,
      },
    ],
  },
  {
    label: "Informasi",
    items: [
      { label: "Notifikasi", href: "/mahasiswa/notifikasi", icon: Bell },
    ],
  },
];

const routeTitles: { href: string; label: string }[] = [
  { href: "/mahasiswa/buat-pengaduan", label: "Buat Pengaduan" },
  { href: "/mahasiswa/pengaduan-saya", label: "Pengaduan Saya" },
  { href: "/mahasiswa/notifikasi", label: "Notifikasi" },
  { href: "/mahasiswa", label: "Ringkasan" },
];

function isActiveRoute(pathname: string, href: string) {
  return href === "/mahasiswa"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

function getPageSectionLabel(pathname: string) {
  return (
    routeTitles.find((item) => isActiveRoute(pathname, item.href))?.label ||
    "Mahasiswa"
  );
}

function StudentNavigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="student-nav" aria-label="Navigasi mahasiswa">
      {navGroups.map((group) => (
        <div className="student-nav__group" key={group.label}>
          <p className="student-nav__label">{group.label}</p>
          {group.items.map(({ label, href, icon: Icon }) => {
            const active = isActiveRoute(pathname, href);

            return (
              <Link
                key={href}
                href={href}
                className="student-nav__link"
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

function StudentBrand({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      className="student-brand"
      href="/mahasiswa"
      aria-label="SIPERFA-PNL, ringkasan mahasiswa"
      onClick={onClick}
    >
      <span className="student-brand__mark" aria-hidden="true">
        SP
      </span>
      <span className="student-brand__copy">
        <strong className="student-brand__name">SIPERFA-PNL</strong>
        <span>Layanan fasilitas kampus</span>
      </span>
    </Link>
  );
}

export default function StudentDashboardShell({
  children,
  accountName = "Mahasiswa",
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
      .toUpperCase() || "M";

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
      console.error("Gagal mengakhiri sesi mahasiswa:", error);
      setLogoutError("Sesi belum dapat diakhiri. Silakan coba kembali.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="student-shell">
      <a className="student-skip-link" href="#student-main">
        Lewati ke konten utama
      </a>

      <aside className="student-sidebar" aria-label="Navigasi mahasiswa">
        <StudentBrand />
        <StudentNavigation pathname={pathname} />

        <div className="student-sidebar__account">
          <div className="student-sidebar__user">
            <span className="student-sidebar__avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="student-sidebar__meta">
              <strong>{accountName}</strong>
              <span>{accountEmail || "Mahasiswa"}</span>
            </div>
          </div>

          <button
            type="button"
            className="student-sidebar__logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            {loggingOut ? "Mengakhiri sesi..." : "Keluar"}
          </button>

          {logoutError ? (
            <p className="student-account__error" role="alert">
              {logoutError}
            </p>
          ) : null}

          <p className="student-sidebar__org">Politeknik Negeri Lhokseumawe</p>
        </div>
      </aside>

      <div className="student-main">
        <header className="student-topbar">
          <div className="student-topbar__identity">
            <button
              className="student-menu-button"
              type="button"
              aria-label={drawerOpen ? "Tutup navigasi" : "Buka navigasi"}
              aria-expanded={drawerOpen}
              aria-controls="student-mobile-navigation"
              onClick={() => setDrawerOpen((isOpen) => !isOpen)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div className="student-topbar__context">
              <span className="student-topbar__org">
                Ruang Mahasiswa · PNL
              </span>
              <span className="student-topbar__sep" aria-hidden="true">
                /
              </span>
              <strong>{currentSection}</strong>
            </div>
          </div>

          <details className="student-account">
            <summary aria-label={`Menu akun ${accountName}`}>
              <span className="student-account__avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="student-account__name">
                <strong>{accountName}</strong>
                <span>Mahasiswa</span>
              </span>
              <ChevronDown size={15} aria-hidden="true" />
            </summary>
            <div className="student-account__menu">
              <p>
                <strong>{accountName}</strong>
                <span>{accountEmail || "Akun mahasiswa SIPERFA-PNL"}</span>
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
                <p className="student-account__error" role="alert">
                  {logoutError}
                </p>
              ) : null}
            </div>
          </details>
        </header>

        <main className="student-content" id="student-main" tabIndex={-1}>
          {children}
        </main>
      </div>

      <dialog
        className="student-drawer"
        id="student-mobile-navigation"
        ref={drawerRef}
        aria-labelledby="student-drawer-title"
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
        <div className="student-drawer__header">
          <div id="student-drawer-title">
            <StudentBrand onClick={() => setDrawerOpen(false)} />
          </div>
          <button
            className="student-drawer__close"
            type="button"
            aria-label="Tutup navigasi"
            ref={drawerCloseRef}
            onClick={() => setDrawerOpen(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <StudentNavigation
          pathname={pathname}
          onNavigate={() => setDrawerOpen(false)}
        />
        <div className="student-sidebar__account">
          <div className="student-sidebar__user">
            <span className="student-sidebar__avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="student-sidebar__meta">
              <strong>{accountName}</strong>
              <span>{accountEmail || "Mahasiswa"}</span>
            </div>
          </div>

          <button
            type="button"
            className="student-sidebar__logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            {loggingOut ? "Mengakhiri sesi..." : "Keluar"}
          </button>

          <p className="student-sidebar__org">Politeknik Negeri Lhokseumawe</p>
        </div>
      </dialog>
    </div>
  );
}
