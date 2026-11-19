# SIPERFA-PNL
**Rancang Bangun Sistem Informasi Pengaduan dan Monitoring Kerusakan Fasilitas Berbasis Web pada Jurusan Teknologi Informasi dan Komputer Politeknik Negeri Lhokseumawe**

## Teknologi
- Next.js App Router + TypeScript
- React + CSS responsif
- Prisma ORM + SQLite
- JWT (jose) dan bcryptjs untuk fondasi autentikasi API

## Cara menjalankan di Windows / VS Code
1. Ekstrak ZIP ke folder, misalnya `D:\siperfa-pnl`.
2. Buka folder `siperfa-pnl` di VS Code.
3. Pastikan Node.js versi LTS terpasang.
4. Buka Terminal VS Code dan jalankan:
   ```bash
   npm install
   ```
5. Siapkan database:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
6. Jalankan website:
   ```bash
   npm run dev
   ```
7. Buka `http://localhost:3000`.

## Akun demo tampilan
Password semua akun: `Siperfa123!`
- Admin: `admin@siperfa.pnl.ac.id`
- Mahasiswa: `mahasiswa@pnl.ac.id`
- Dosen: `dosen@pnl.ac.id`
- Teknisi: `teknisi@pnl.ac.id`

## Catatan pengembangan
Halaman antarmuka sudah disediakan sebagai prototipe navigasi dengan data contoh agar tampilan dan pembagian role dapat diperiksa. Login demo pada halaman masih menggunakan simulasi browser (localStorage), sedangkan endpoint API login dan pengaduan serta skema Prisma sudah disiapkan sebagai fondasi integrasi database. Sebelum digunakan sungguhan, hubungkan halaman login/formulir ke API, implementasikan pemeriksaan role di seluruh route/API, validasi input, upload foto ke penyimpanan, CRUD fasilitas/pengguna, notifikasi, audit log, dan pengujian keamanan. Middleware saat ini hanya contoh proteksi awal dan bukan pengganti otorisasi server-side.
