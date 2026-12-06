import type { Metadata } from "next";
import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-heading",
  weight: ["400", "500", "600", "700", "800"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "SIPERFA-PNL | Pelaporan Fasilitas Kampus",
  description:
    "Sistem Pelaporan Fasilitas Politeknik Negeri Lhokseumawe untuk menyampaikan kerusakan dan memantau penanganannya.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" data-type="software">
      <body className={`${jakarta.variable} ${dmSans.variable}`}>{children}</body>
    </html>
  );
}
