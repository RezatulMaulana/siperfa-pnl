"use client";

import {
  Bell,
  ChartNoAxesCombined,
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
    label: "Utama & Laporan",
    items: [
      { label: "Ringkasan", href: "/dosen", icon: LayoutDashboard },
      {
        label: "Buat Pengaduan",
        href: "/dosen/buat-pengaduan",
        icon: Plus,
      },
      {
        label: "Pengaduan Saya",
        href: "/dosen/pengaduan-saya",
        icon: ClipboardList,
      },
    ],
  },
  {
    label: "Pemantauan",
    items: [
      {
        label: "Monitoring pengaduan",
        href: "/dosen/monitoring",
        icon: ChartNoAxesCombined,
      },
      { label: "Notifikasi", href: "/dosen/notifikasi", icon: Bell },
    ],
  },
];

const routeTitles: { href: string; label: string }[] = [
  { href: "/dosen/buat-pengaduan", label: "Buat Pengaduan" },
  { href: "/dosen/pengaduan-saya", label: "Pengaduan Saya" },
  { href: "/dosen/monitoring", label: "Monitoring pengaduan" },
  { href: "/dosen/notifikasi", label: "Notifikasi" },
  { href: "/dosen", label: "Ringkasan" },
];

function isActiveRoute(pathname: string, href: string) {
  return href === "/dosen"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

function getPageSectionLabel(pathname: string) {
  return (
    routeTitles.find((item) => isActiveRoute(pathname, item.href))?.label ||
    "Dosen"
  );
}

function DosenNavigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="dosen-nav" aria-label="Navigasi dosen">
      {navGroups.map((group) => (
        <div className="dosen-nav__group" key={group.label}>
          <p className="dosen-nav__label">{group.label}</p>
          {group.items.map(({ label, href, icon: Icon }) => {
            const active = isActiveRoute(pathname, href);

            return (
              <Link
                key={href}
                href={href}
                className="dosen-nav__link"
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

function DosenBrand({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      className="dosen-brand"
      href="/dosen"
      aria-label="SIPERFA-PNL, ringkasan dosen"
      onClick={onClick}
    >
      <span className="dosen-brand__mark" aria-hidden="true">
        SP
      </span>
      <span className="dosen-brand__copy">
        <strong className="dosen-brand__name">SIPERFA-PNL</strong>
        <span>Monitoring fasilitas kampus</span>
      </span>
    </Link>
  );
}

export default function DosenDashboardShell({
  children,
  accountName = "Dosen",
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
      .toUpperCase() || "D";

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
      console.error("Gagal mengakhiri sesi dosen:", error);
      setLogoutError("Sesi belum dapat diakhiri. Silakan coba kembali.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="dosen-shell">
      <a className="dosen-skip-link" href="#dosen-main">
        Lewati ke konten utama
      </a>

      <aside className="dosen-sidebar" aria-label="Navigasi dosen">
        <DosenBrand />
        <DosenNavigation pathname={pathname} />

        <div className="dosen-sidebar__account">
          <div className="dosen-sidebar__user">
            <span className="dosen-sidebar__avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="dosen-sidebar__meta">
              <strong>{accountName}</strong>
              <span>{accountEmail || "Dosen"}</span>
            </div>
          </div>

          <button
            type="button"
            className="dosen-sidebar__logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            {loggingOut ? "Mengakhiri sesi..." : "Keluar"}
          </button>

          {logoutError ? (
            <p className="dosen-account__error" role="alert">
              {logoutError}
            </p>
          ) : null}

          <p className="dosen-sidebar__org">Politeknik Negeri Lhokseumawe</p>
        </div>
      </aside>

      <div className="dosen-main">
        <header className="dosen-topbar">
          <div className="dosen-topbar__identity">
            <button
              className="dosen-menu-button"
              type="button"
              aria-label={drawerOpen ? "Tutup navigasi" : "Buka navigasi"}
              aria-expanded={drawerOpen}
              aria-controls="dosen-mobile-navigation"
              onClick={() => setDrawerOpen((isOpen) => !isOpen)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div className="dosen-topbar__context">
              <span className="dosen-topbar__org">Ruang Dosen · PNL</span>
              <span className="dosen-topbar__sep" aria-hidden="true">
                /
              </span>
              <strong>{currentSection}</strong>
            </div>
          </div>

          <details className="dosen-account">
            <summary aria-label={`Menu akun ${accountName}`}>
              <span className="dosen-account__avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="dosen-account__name">
                <strong>{accountName}</strong>
                <span>Dosen</span>
              </span>
              <ChevronDown size={15} aria-hidden="true" />
            </summary>
            <div className="dosen-account__menu">
              <p>
                <strong>{accountName}</strong>
                <span>{accountEmail || "Akun dosen SIPERFA-PNL"}</span>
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
                <p className="dosen-account__error" role="alert">
                  {logoutError}
                </p>
              ) : null}
            </div>
          </details>
        </header>

        <main className="dosen-content" id="dosen-main" tabIndex={-1}>
          {children}
        </main>
      </div>

      <dialog
        className="dosen-drawer"
        id="dosen-mobile-navigation"
        ref={drawerRef}
        aria-labelledby="dosen-drawer-title"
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
        <div className="dosen-drawer__header">
          <div id="dosen-drawer-title">
            <DosenBrand onClick={() => setDrawerOpen(false)} />
          </div>
          <button
            className="dosen-drawer__close"
            type="button"
            aria-label="Tutup navigasi"
            ref={drawerCloseRef}
            onClick={() => setDrawerOpen(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <DosenNavigation
          pathname={pathname}
          onNavigate={() => setDrawerOpen(false)}
        />
        <div className="dosen-sidebar__account">
          <div className="dosen-sidebar__user">
            <span className="dosen-sidebar__avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="dosen-sidebar__meta">
              <strong>{accountName}</strong>
              <span>{accountEmail || "Dosen"}</span>
            </div>
          </div>

          <button
            type="button"
            className="dosen-sidebar__logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            {loggingOut ? "Mengakhiri sesi..." : "Keluar"}
          </button>

          <p className="dosen-sidebar__org">Politeknik Negeri Lhokseumawe</p>
        </div>
      </dialog>
    </div>
  );
}
