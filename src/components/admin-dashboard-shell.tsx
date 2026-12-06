"use client";

import {
  Activity,
  Building2,
  ChartNoAxesCombined,
  ChevronDown,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const navGroups = [
  {
    label: "Operasional",
    items: [
      { label: "Ringkasan", href: "/admin", icon: LayoutDashboard },
      { label: "Pengaduan", href: "/admin/pengaduan", icon: ClipboardList },
      {
        label: "Monitoring teknisi",
        href: "/admin/monitoring-teknisi",
        icon: Activity,
      },
      { label: "Riwayat", href: "/admin/riwayat", icon: History },
    ],
  },
  {
    label: "Inventaris & Akses",
    items: [
      { label: "Fasilitas", href: "/admin/fasilitas", icon: Building2 },
      { label: "Pengguna", href: "/admin/pengguna", icon: Users },
    ],
  },
  {
    label: "Rekapitulasi",
    items: [
      { label: "Laporan", href: "/admin/laporan", icon: ChartNoAxesCombined },
    ],
  },
];

const routeTitles: { href: string; label: string }[] = [
  { href: "/admin/pengaduan", label: "Pengaduan" },
  { href: "/admin/monitoring-teknisi", label: "Monitoring teknisi" },
  { href: "/admin/riwayat", label: "Riwayat" },
  { href: "/admin/fasilitas", label: "Fasilitas" },
  { href: "/admin/pengguna", label: "Pengguna" },
  { href: "/admin/laporan", label: "Laporan" },
  { href: "/admin/migrasi-foto", label: "Migrasi foto" },
  { href: "/admin", label: "Ringkasan" },
];

function isActiveRoute(pathname: string, href: string) {
  return href === "/admin"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

function getPageSectionLabel(pathname: string) {
  return (
    routeTitles.find((item) => isActiveRoute(pathname, item.href))?.label ||
    "Administrasi"
  );
}

function AdminNavigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="admin-nav" aria-label="Navigasi administrasi">
      {navGroups.map((group) => (
        <div className="admin-nav__group" key={group.label}>
          <p className="admin-nav__label">{group.label}</p>
          {group.items.map(({ label, href, icon: Icon }) => {
            const active = isActiveRoute(pathname, href);

            return (
              <Link
                key={href}
                href={href}
                className="admin-nav__link"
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

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      className="admin-brand"
      href="/admin"
      aria-label="SIPERFA-PNL, ringkasan admin"
      onClick={onClick}
    >
      <span className="admin-brand__mark" aria-hidden="true">
        SP
      </span>
      <span className="admin-brand__copy">
        <strong className="admin-brand__name">SIPERFA-PNL</strong>
        <span>Administrasi Fasilitas</span>
      </span>
    </Link>
  );
}

export default function AdminDashboardShell({
  children,
  accountName = "Administrator",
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
      .toUpperCase() || "A";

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
      console.error("Gagal mengakhiri sesi admin:", error);
      setLogoutError("Sesi belum dapat diakhiri. Silakan coba kembali.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="admin-shell">
      <a className="admin-skip-link" href="#admin-main">
        Lewati ke konten utama
      </a>

      <aside className="admin-sidebar" aria-label="Navigasi admin">
        <Brand />
        <AdminNavigation pathname={pathname} />

        <div className="admin-sidebar__account">
          <div className="admin-sidebar__user">
            <span className="admin-sidebar__avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="admin-sidebar__meta">
              <strong>{accountName}</strong>
              <span>{accountEmail || "Administrator"}</span>
            </div>
          </div>

          <button
            type="button"
            className="admin-sidebar__logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            {loggingOut ? "Mengakhiri sesi..." : "Keluar"}
          </button>

          {logoutError ? (
            <p className="admin-account__error" role="alert">
              {logoutError}
            </p>
          ) : null}

          <p className="admin-sidebar__org">Politeknik Negeri Lhokseumawe</p>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar__identity">
            <button
              className="admin-menu-button"
              type="button"
              aria-label={drawerOpen ? "Tutup navigasi" : "Buka navigasi"}
              aria-expanded={drawerOpen}
              aria-controls="admin-mobile-navigation"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div className="admin-topbar__context">
              <span className="admin-topbar__org">
                Ruang kerja Admin · PNL
              </span>
              <span className="admin-topbar__sep" aria-hidden="true">
                /
              </span>
              <strong>{currentSection}</strong>
            </div>
          </div>

          <details className="admin-account">
            <summary aria-label={`Menu akun ${accountName}`}>
              <span className="admin-account__avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="admin-account__name">
                <strong>{accountName}</strong>
                <span>Administrator</span>
              </span>
              <ChevronDown size={15} aria-hidden="true" />
            </summary>
            <div className="admin-account__menu">
              <p>
                <strong>{accountName}</strong>
                <span>{accountEmail || "Akun administrator SIPERFA-PNL"}</span>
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
                <p className="admin-account__error" role="alert">
                  {logoutError}
                </p>
              ) : null}
            </div>
          </details>
        </header>

        <main className="admin-content" id="admin-main" tabIndex={-1}>
          {children}
        </main>
      </div>

      <dialog
        className="admin-drawer"
        id="admin-mobile-navigation"
        ref={drawerRef}
        aria-labelledby="admin-drawer-title"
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
        <div className="admin-drawer__header">
          <div id="admin-drawer-title">
            <Brand onClick={() => setDrawerOpen(false)} />
          </div>
          <button
            className="admin-drawer__close"
            type="button"
            aria-label="Tutup navigasi"
            ref={drawerCloseRef}
            onClick={() => setDrawerOpen(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <AdminNavigation
          pathname={pathname}
          onNavigate={() => setDrawerOpen(false)}
        />
        <div className="admin-sidebar__account">
          <div className="admin-sidebar__user">
            <span className="admin-sidebar__avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="admin-sidebar__meta">
              <strong>{accountName}</strong>
              <span>{accountEmail || "Administrator"}</span>
            </div>
          </div>

          <button
            type="button"
            className="admin-sidebar__logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={15} aria-hidden="true" />
            {loggingOut ? "Mengakhiri sesi..." : "Keluar"}
          </button>

          <p className="admin-sidebar__org">Politeknik Negeri Lhokseumawe</p>
        </div>
      </dialog>
    </div>
  );
}
