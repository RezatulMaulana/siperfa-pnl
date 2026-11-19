import type { Metadata } from "next"; import "./globals.css";
export const metadata:Metadata={title:"SIPERFA-PNL | Sistem Pengaduan Fasilitas",description:"Sistem Informasi Pengaduan dan Monitoring Kerusakan Fasilitas JTI PNL"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="id"><body>{children}</body></html>}
