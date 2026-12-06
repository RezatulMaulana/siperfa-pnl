import type { Metadata, Viewport } from "next";
import LandingPage from "@/components/landing/landing-page";

export const viewport: Viewport = {
  themeColor: "#F5F2E9",
};

export const metadata: Metadata = {
  title: "SIPERFA-PNL | Sistem Informasi Fasilitas & Pengaduan Kampus",
  description:
    "Sistem Informasi Pengaduan dan Pemeliharaan Fasilitas Kampus Politeknik Negeri Lhokseumawe untuk menyampaikan kendala fasilitas dan memantau tindak lanjut.",
  openGraph: {
    title: "SIPERFA-PNL | Sistem Informasi Fasilitas & Pengaduan Kampus",
    description:
      "Sampaikan pengaduan kerusakan fasilitas Politeknik Negeri Lhokseumawe dan pantau tindak lanjut penanganannya secara terstruktur.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "SIPERFA-PNL | Sistem Informasi Fasilitas & Pengaduan Kampus",
    description:
      "Sampaikan kendala fasilitas kampus dan pantau informasi penanganannya melalui SIPERFA-PNL.",
  },
};

export default function Page() {
  return <LandingPage />;
}
