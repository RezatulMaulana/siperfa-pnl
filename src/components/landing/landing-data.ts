import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ClipboardList,
  GraduationCap,
  LogIn,
  ShieldCheck,
  Wrench,
} from "lucide-react";

export type NavItem = {
  id: string;
  label: string;
  href: string;
};

export const navItems: NavItem[] = [
  { id: "beranda", label: "Beranda", href: "#beranda" },
  { id: "tentang", label: "Tentang", href: "#tentang" },
  { id: "alur", label: "Alur Pengaduan", href: "#alur" },
  { id: "layanan", label: "Layanan", href: "#layanan" },
  { id: "visi", label: "Visi", href: "#visi" },
  { id: "peran", label: "Peran", href: "#peran" },
];

export const heroImage = {
  src: "/images/kampus-pnl-header-enhanced.webp",
  alt: "Gedung utama dan papan nama Kampus Politeknik Negeri Lhokseumawe",
  width: 1500,
  height: 840,
};

export type ProcessStep = {
  icon: LucideIcon;
  step: string;
  title: string;
  description: string;
};

export const workflowSteps: ProcessStep[] = [
  {
    icon: LogIn,
    step: "01",
    title: "Akses SIPERFA",
    description:
      "Masuk dengan akun sivitas kampus atau buat akun Mahasiswa baru.",
  },
  {
    icon: ClipboardList,
    step: "02",
    title: "Sampaikan Pengaduan",
    description:
      "Isi detail kendala fasilitas, lokasi, prioritas, serta foto atau video.",
  },
  {
    icon: ShieldCheck,
    step: "03",
    title: "Verifikasi Pengaduan",
    description:
      "Admin memeriksa laporan masuk dan menugaskan teknisi yang sesuai.",
  },
  {
    icon: Wrench,
    step: "04",
    title: "Proses Penanganan",
    description:
      "Teknisi melakukan perbaikan dan mencatat dokumentasi sesudah penanganan.",
  },
  {
    icon: Activity,
    step: "05",
    title: "Pantau Status",
    description:
      "Pelapor memantau status menunggu, diproses, hingga selesai atau ditolak.",
  },
];

export type ServiceCardItem = {
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  ctaLabel: string;
  ctaHref: string;
};

export const serviceCards: ServiceCardItem[] = [
  {
    title: "Informasi Fasilitas",
    description:
      "Data fasilitas kampus beserta lokasi dan kondisi terkini tercatat sebagai acuan pelaporan civitas akademika.",
    image: "/landing/courtyard.svg",
    imageAlt: "Ilustrasi lingkungan gedung dan halaman kampus",
    ctaLabel: "Akses melalui akun",
    ctaHref: "/login",
  },
  {
    title: "Pengaduan Fasilitas",
    description:
      "Penyampaian laporan kerusakan dilengkapi kategori, tingkat urgensi, lokasi ruang, dan unggah bukti foto atau video.",
    image: "/landing/classroom.svg",
    imageAlt: "Ilustrasi ruang kelas perkuliahan kampus",
    ctaLabel: "Buat pengaduan",
    ctaHref: "/login",
  },
  {
    title: "Pemantauan Pengaduan",
    description:
      "Riwayat tindak lanjut dapat dipantau secara berurutan mulai dari verifikasi admin hingga dokumentasi selesai.",
    image: "/landing/lab.svg",
    imageAlt: "Ilustrasi ruang laboratorium praktik kampus",
    ctaLabel: "Pantau status",
    ctaHref: "/login",
  },
];

export type InstitutionalStat = {
  value: number;
  label: string;
  caption: string;
};

// Angka terverifikasi langsung dari struktur skema Prisma dan kebijakan sistem SIPERFA-PNL.
export const institutionalStats: InstitutionalStat[] = [
  {
    value: 4,
    label: "Peran Pengguna",
    caption: "Mahasiswa, Dosen, Admin, dan Teknisi",
  },
  {
    value: 5,
    label: "Tahap Penanganan",
    caption: "Pelaporan hingga verifikasi selesai",
  },
  {
    value: 7,
    label: "Kategori Fasilitas",
    caption: "Elektronik hingga infrastruktur kampus",
  },
  {
    value: 4,
    label: "Status Pengaduan",
    caption: "Menunggu, Diproses, Selesai, Ditolak",
  },
];

export type RoleDirectoryItem = {
  role: string;
  subtitle: string;
  description: string;
  image: string;
  imageAlt: string;
};

export const roleCards: RoleDirectoryItem[] = [
  {
    role: "Mahasiswa",
    subtitle: "Pelapor & Pendaftar Publik",
    description:
      "Mendaftar akun secara mandiri, mengirim laporan kerusakan fasilitas, serta memantau progres dan bukti perbaikan.",
    image: "/landing/classroom.svg",
    imageAlt: "Ilustrasi ruang kelas untuk layanan pelaporan mahasiswa",
  },
  {
    role: "Dosen",
    subtitle: "Pelapor & Pemantau Akademik",
    description:
      "Menyampaikan pengaduan kendala sarana pembelajaran dan memantau status penanganan sesuai cakupan izin akses.",
    image: "/landing/library.svg",
    imageAlt: "Ilustrasi ruang akademik dan perpustakaan kampus",
  },
  {
    role: "Admin",
    subtitle: "Verifikator & Pengelola Data",
    description:
      "Mengelola daftar fasilitas kampus, memverifikasi laporan masuk, mengatur penugasan teknisi, serta menyusun rekap.",
    image: "/landing/corridor.svg",
    imageAlt: "Ilustrasi koridor gedung administrasi kampus",
  },
  {
    role: "Teknisi",
    subtitle: "Petugas Penanganan Lapangan",
    description:
      "Menerima penugasan perbaikan, memperbarui progres penanganan, dan mengunggah foto dokumentasi sesudah perbaikan.",
    image: "/landing/workshop.svg",
    imageAlt: "Ilustrasi bengkel dan sarana teknis kampus",
  },
];

export type GalleryItem = {
  src: string;
  alt: string;
};

export const galleryItems: GalleryItem[] = [
  { src: "/landing/classroom.svg", alt: "Ruang kelas" },
  { src: "/landing/lab.svg", alt: "Laboratorium" },
  { src: "/landing/library.svg", alt: "Perpustakaan" },
];

export type UserGuide = {
  icon: LucideIcon;
  role: string;
  title: string;
  description: string;
};

export const userGuides: UserGuide[] = [
  {
    icon: GraduationCap,
    role: "Mahasiswa & Dosen",
    title: "Sampaikan pengaduan",
    description:
      "Laporkan kerusakan fasilitas lengkap dengan bukti foto atau video dan pantau progres penanganannya.",
  },
  {
    icon: ShieldCheck,
    role: "Admin",
    title: "Verifikasi & tugaskan",
    description:
      "Kelola fasilitas kampus, verifikasi pengaduan masuk, dan tugaskan teknisi lapangan.",
  },
  {
    icon: Wrench,
    role: "Teknisi",
    title: "Tangani & dokumentasikan",
    description:
      "Catat laporan perbaikan dan unggah bukti foto sesudah penanganan.",
  },
];
