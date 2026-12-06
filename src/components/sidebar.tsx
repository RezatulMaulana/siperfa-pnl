
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  Building2,
  Users,
  ChartNoAxesCombined,
  Wrench,
  PlusCircle,
  LogOut,
  GraduationCap,
  History,
  Bell,
  Activity,
} from "lucide-react";

const menus: any = {
  admin: [
    ["Dashboard", "/admin", LayoutDashboard],
    ["Data Pengaduan", "/admin/pengaduan", ClipboardList],
    ["Riwayat Pengaduan", "/admin/riwayat", History],
    ["Data Fasilitas", "/admin/fasilitas", Building2],
    ["Data Pengguna", "/admin/pengguna", Users],
    ["Monitoring Teknisi", "/admin/monitoring-teknisi", Activity],
    ["Laporan", "/admin/laporan", ChartNoAxesCombined],
  ],

  mahasiswa: [
    ["Dashboard", "/mahasiswa", LayoutDashboard],
    ["Buat Pengaduan", "/mahasiswa/buat-pengaduan", PlusCircle],
    ["Pengaduan Saya", "/mahasiswa/pengaduan-saya", ClipboardList],
    ["Notifikasi", "/mahasiswa/notifikasi", Bell],
  ],

  dosen: [
    ["Dashboard", "/dosen", LayoutDashboard],
    ["Buat Pengaduan", "/dosen/buat-pengaduan", PlusCircle],
    ["Pengaduan Saya", "/dosen/pengaduan-saya", ClipboardList],
    ["Monitoring Pengaduan", "/dosen/monitoring", ChartNoAxesCombined],
    ["Notifikasi", "/dosen/notifikasi", Bell],
  ],

  teknisi: [
    ["Dashboard", "/teknisi", LayoutDashboard],
    ["Tugas Perbaikan", "/teknisi/tugas", Wrench],
  ],
};

export default function Sidebar({
  role = "mahasiswa",
}: {
  role?: string;
}) {
  const path = usePathname();
  const router = useRouter();
  const links = menus[role] || menus.mahasiswa;

  // Ambil menu dengan alamat terpanjang yang cocok.
  // Ini mencegah Dashboard ikut aktif pada halaman turunannya.
  const activeUrl = links
    .filter(([, url]: any) => {
      return path === url || path.startsWith(url + "/");
    })
    .sort(
      (a: any, b: any) => b[1].length - a[1].length
    )[0]?.[1];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">S</div>
        <div>
          <strong>SIPERFA-PNL</strong>
          <small>JTI • POLITEKNIK NEGERI</small>
        </div>
      </div>

      <div className="nav-label">MENU UTAMA</div>

      {links.map(([label, url, Icon]: any) => (
        <Link
          key={url + label}
          href={url}
          className={
            "nav-link " +
            (activeUrl === url ? "active" : "")
          }
        >
          <Icon size={17} />
          {label}
        </Link>
      ))}

      <div className="side-bottom">
        <div
          style={{
            display: "flex",
            gap: 9,
            alignItems: "center",
            marginBottom: 15,
          }}
        >
          <GraduationCap size={18} />
          <span>
            Jurusan Teknologi Informasi
            <br />
            dan Komputer
          </span>
        </div>

        <button
          className="nav-link"
          style={{
            background: "transparent",
            border: 0,
            width: "100%",
            cursor: "pointer",
          }}
          onClick={async () => {
            try {
              await fetch("/api/auth/logout", {
                method: "POST",
                cache: "no-store",
              });
            } catch (error) {
              console.error("Gagal mengakhiri sesi:", error);
            }

            router.replace("/login");
            router.refresh();
          }}
        >
          <LogOut size={17} />
          Keluar
        </button>

        <small>© 2026 SIPERFA-PNL</small>
      </div>
    </aside>
  );
}
