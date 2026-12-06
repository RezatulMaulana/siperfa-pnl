# Laporan Verifikasi Environment Produksi & Persiapan Supabase Storage SIPERFA-PNL

Tanggal: 6 Desember 2026
Proyek: `siperfa-pnl` (`~/Documents/siperfa-pnl`)
Laporan terkait:
- [storage-hardening-migration-report.md](file:///home/raihan/Documents/siperfa-pnl/docs/storage-hardening-migration-report.md)
- [storage-migration-readiness-report.md](file:///home/raihan/Documents/siperfa-pnl/docs/storage-migration-readiness-report.md)

---

## Status Akhir

**`ENVIRONMENT NOT VERIFIED`**

Alasan teknis:
1. Vercel CLI tidak terpasang pada workspace lokal (`no vercel cli`), sehingga project Supabase, koneksi database, dan environment variable pada **Vercel Production** tidak dapat diverifikasi secara otomatis dari lokal.
2. Pada project Supabase lokal yang terhubung melalui `.env.local` (`inbf****owij`), database berisi data awal kosong (`complaints: 0`, `complaintMedia: 0`) dan bucket target **`pengaduan-media` belum tersedia (`Bucket not found`)**.
3. Sesuai aturan keselamatan Tahap C, pembuatan bucket pada project lokal dihentikan sampai project Supabase yang dipakai **Vercel Production** terkonfirmasi.

---

## 1. Status Environment Lokal (Tahap A)

Pemeriksaan dilakukan secara aman terhadap `.env.local` dan `process.env` tanpa membaca ke terminal ataupun menampilkan nilai secret, token, username, password, hostname, atau query parameter.

| Variabel | Status (`.env.local`) | Validasi Format Aman | Catatan |
|---|---|---|---|
| `DATABASE_URL` | **SET** | Format URL PostgreSQL valid (mode pooler, port `6543`, parameter `sslmode` eksplisit belum tercantum) | Dipakai runtime aplikasi oleh Prisma Client. |
| `DIRECT_URL` | **SET** | Format URL PostgreSQL valid (mode session pooler, port `5432`, parameter `sslmode` eksplisit belum tercantum) | Dipakai Prisma CLI (`prisma validate`, `migrate`). |
| `NEXT_PUBLIC_SUPABASE_URL` | **SET** | URL `https://` valid pada domain `.supabase.co` | Merujuk ke project tersamarkan `inbf****owij`. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **SET** | Format dikenali (`sb_publishable_*`) | Hanya dipakai client/SSR Auth (`client.ts`, `server.ts`, `middleware.ts`). |
| `SUPABASE_SECRET_KEY` | **SET** | Format dikenali (`sb_secret_*`) | Terisolasi server-only (`src/lib/supabase/admin.ts` + script CLI admin). |
| `SUPABASE_STORAGE_BUCKET` | **UNSET** | — | Kode fallback ke `"pengaduan-media"` (`src/lib/supabase/storage.ts`). |
| `BLOB_READ_WRITE_TOKEN` | **UNSET** | — | Tidak tersedia di workspace lokal. |
| `BLOB_STORE_ID` | **UNSET** | — | Tidak tersedia di workspace lokal. |
| `BLOB_WEBHOOK_PUBLIC_KEY` | **UNSET** | — | Tidak tersedia di workspace lokal (tidak dipakai aplikasi). |
| `JWT_SECRET` | **UNSET** | — | Tidak tersedia di workspace lokal (legacy pra-Supabase Auth). |

### Perilaku Loading Environment: Next.js vs Prisma CLI
- `.env` tidak ada (`false`); hanya `.env.local` yang ada (`true`).
- **Next.js (`next build` / `next dev`)** otomatis membaca `.env.local`.
- **Prisma CLI (`npx prisma validate` tanpa injeksi env)** **tidak** membaca `.env.local` secara otomatis dan berhenti dengan error `P1012: Environment variable not found: DIRECT_URL`. Prisma CLI baru valid jika `DATABASE_URL` dan `DIRECT_URL` tersedia di environment shell/CI atau `.env` (file `.env.local` tidak diubah).

---

## 2. Status Environment Vercel Production (Tahap B)

- **Vercel CLI**: tidak terpasang (`no vercel cli`); instalasi global tidak dilakukan tanpa persetujuan.
- **Metadata linking lokal (`.vercel/repo.json`)**: repositori terhubung ke project Vercel bernama `siperfa-pnl` (`projectId`: `prj_WduQ****DcCa`, `orgId`: `team_nr2f****OGgD0`).
- **Status verifikasi environment Vercel (Production / Preview / Development)**:

| Variabel Wajib Vercel | Production | Preview | Development | Catatan |
|---|---|---|---|---|
| `DATABASE_URL` | **NOT VERIFIED** | **NOT VERIFIED** | **NOT VERIFIED** | Perlu pemeriksaan manual di Vercel Dashboard. |
| `DIRECT_URL` | **NOT VERIFIED** | **NOT VERIFIED** | **NOT VERIFIED** | Perlu pemeriksaan manual di Vercel Dashboard. |
| `NEXT_PUBLIC_SUPABASE_URL` | **NOT VERIFIED** | **NOT VERIFIED** | **NOT VERIFIED** | Menentukan project Supabase target Production. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **NOT VERIFIED** | **NOT VERIFIED** | **NOT VERIFIED** | Harus berasal dari project Supabase yang sama dengan `NEXT_PUBLIC_SUPABASE_URL`. |
| `SUPABASE_SECRET_KEY` | **NOT VERIFIED** | **NOT VERIFIED** | **NOT VERIFIED** | Harus berscope Server-only & berasal dari project yang sama. |
| `SUPABASE_STORAGE_BUCKET` | **NOT VERIFIED** | **NOT VERIFIED** | **NOT VERIFIED** | Pastikan diset `pengaduan-media` (atau kosong dengan default `"pengaduan-media"`). |
| `BLOB_READ_WRITE_TOKEN` | **NOT VERIFIED** | **NOT VERIFIED** | **NOT VERIFIED** | Wajib tetap ada di Production selama fallback/migrasi Blob aktif. |
| `BLOB_STORE_ID` | **NOT VERIFIED** | **NOT VERIFIED** | **NOT VERIFIED** | Digunakan tidak langsung oleh `@vercel/blob` saat Vercel OIDC aktif. |

---

## 3. Identitas & Perbandingan Supabase Project (Tahap C)

| Konteks | Identitas Project (Tersamarkan) | Sumber Data / Kondisi |
|---|---|---|
| Project Lokal (`.env.local`) | **`Project: inbf****owij`** | `NEXT_PUBLIC_SUPABASE_URL`, `DATABASE_URL`, dan `DIRECT_URL` semuanya merujuk ke project ref `inbf****owij`. |
| Project Production Vercel | **`NOT VERIFIED`** | Vercel CLI tidak tersedia; URL/env Production di Vercel belum terverifikasi. |
| Project Konfigurasi Aplikasi | Mengikuti env runtime (`NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SECRET_KEY`) | Bucket target kode: `pengaduan-media` (`src/lib/supabase/storage.ts`). |

**Hasil perbandingan (Tahap C):** **Project belum dapat diverifikasi sama** antara lokal (`inbf****owij`) dan Vercel Production. Sesuai aturan keselamatan, persiapan/pembuatan bucket **dihentikan** hingga project Supabase Production dikonfirmasi secara eksplisit.

---

## 4. Status Koneksi Database (Tanpa Membocorkan URL)

- **Koneksi PostgreSQL dari `.env.local`**: **BERHASIL** (`SELECT 1` melalui Prisma Client berhasil ketika environment `.env.local` dimuat di memori).
- **Kesesuaian project**: `DATABASE_URL` dan `DIRECT_URL` di `.env.local` mengarah ke project Supabase yang sama (`inbf****owij`).
- **Ringkasan isi tabel (read-only `SELECT COUNT`)**:
  - `User`: `4`
  - `Facility`: `0`
  - `Complaint`: `0`
  - `ComplaintMedia`: `0`
- **Catatan konfigurasi TLS**: URL koneksi di `.env.local` tidak mencantumkan query `sslmode=require` secara eksplisit (tidak diubah sesuai batasan).

---

## 5. Status & Konfigurasi Bucket `pengaduan-media` (Tahap D & E)

### 5.1 Kebutuhan Aktual Kode Aplikasi
Berdasarkan audit `src/lib/supabase/storage.ts`, `src/lib/complaint-media.ts`, `src/app/api/pengaduan/route.ts`, dan `src/app/api/pengaduan/[id]/dokumentasi/route.ts`:

| Properti | Kebutuhan Aplikasi | Keterangan Teknis |
|---|---|---|
| Nama bucket | `pengaduan-media` | `COMPLAINT_MEDIA_BUCKET = process.env.SUPABASE_STORAGE_BUCKET?.trim() \|\| "pengaduan-media"`, divalidasi oleh `validateStorageBucketName` (tidak mengizinkan spasi). |
| Visibility (`public`) | `false` (Private) | Seluruh akses baca melewati endpoint privat terautentikasi `/api/pengaduan/foto` dan `/api/pengaduan/video` menggunakan `createAdminClient()`. |
| File size limit | Minimal **20 MB** (`20971520` bytes) | Foto max `4 MB` (`4194304` bytes), video max `20 MB` (`20971520` bytes). |
| Image MIME | `image/jpeg`, `image/png`, `image/webp` | Divalidasi magic-byte + ekstensi + Content-Type. |
| Video MIME | `video/mp4`, `video/quicktime`, `video/webm` | Divalidasi magic-byte ISO BMFF/EBML + ekstensi + Content-Type. |

### 5.2 Inventory Bucket Aktual pada Project Lokal (`inbf****owij`)

| Bucket | Public | File Size Limit | Allowed MIME Types | Jumlah Objek (Top-level) | Kesesuaian |
|---|---|---|---|---:|---|
| `pengaduan-media` | — | — | — | — | **TIDAK ADA (`Bucket not found`)** |
| `siperfa vidio` | `false` | `10485760` (10 MB) | `video/mp4`, `video/webm`, `video/quicktime` | 0 | **Tidak sesuai**: nama berspasi (ditolak validator bucket), limit 10 MB < batas video 20 MB, tidak mendukung foto. |
| `siperfa galeri` | `false` | `20971520` (20 MB) | `image/jpeg`, `image/png`, `image/webp` | 0 | **Tidak sesuai**: nama berspasi (ditolak validator bucket), tidak mendukung video. |

### 5.3 Audit Storage RLS / Access Policy
- Server-side `uploadComplaintMedia`, `downloadComplaintMedia`, `streamComplaintMedia`, `getComplaintMediaInfo`, `verifyComplaintMediaRead`, dan `deleteComplaintMedia` memakai `createAdminClient()` (`SUPABASE_SECRET_KEY`), yang memiliki otoritas server-side penuh dan tidak bergantung pada policy anon/authenticated.
- Tidak boleh ada Storage RLS policy `SELECT` / `INSERT` / `UPDATE` / `DELETE` untuk role `anon`, `public`, atau `authenticated` pada `storage.objects` untuk bucket `pengaduan-media`, guna menjamin media privat hanya bisa diakses melalui verifikasi sesi dan policy role pada endpoint Next.js (`ADMIN`, `DOSEN`, `MAHASISWA` pemilik, `TEKNISI` yang ditugaskan).

---

## 6. Status Environment Variable (Ringkasan)

| Variabel | Status Lokal | Status Vercel Production | Isolasi & Kesesuaian |
|---|---|---|---|
| `DATABASE_URL` | `SET` | `NOT VERIFIED` | Server-only (PostgreSQL runtime) |
| `DIRECT_URL` | `SET` | `NOT VERIFIED` | Server-only (PostgreSQL CLI/migrasi) |
| `NEXT_PUBLIC_SUPABASE_URL` | `SET` | `NOT VERIFIED` | Publik (`inbf****owij` lokal) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `SET` | `NOT VERIFIED` | Publik (`sb_publishable_*`), hanya untuk Auth |
| `SUPABASE_SECRET_KEY` | `SET` | `NOT VERIFIED` | Terisolasi server-only (`admin.ts` + CLI scripts) |
| `SUPABASE_STORAGE_BUCKET` | `UNSET` | `NOT VERIFIED` | Default kode `"pengaduan-media"` |
| `BLOB_READ_WRITE_TOKEN` | `UNSET` | `NOT VERIFIED` | Diperlukan di Production selama transisi |
| `BLOB_STORE_ID` | `UNSET` | `NOT VERIFIED` | Dibaca SDK `@vercel/blob` (OIDC auth) |
| `BLOB_WEBHOOK_PUBLIC_KEY` | `UNSET` | `NOT VERIFIED` | Tidak digunakan kode |
| `JWT_SECRET` | `UNSET` | `NOT VERIFIED` | Tidak digunakan kode (legacy) |

---

## 7. Keterbatasan Verifikasi

1. **Tidak ada akses Vercel CLI / Vercel Dashboard** dari workspace lokal (`no vercel cli`), sehingga konfigurasi Production Vercel dan status deployment terakhir tidak dapat dibaca langsung.
2. **Database dan Supabase lokal belum tentu sama dengan Production** — isi DB `.env.local` kosong (`0 complaints`) dan tidak memiliki kredensial Vercel Blob, sehingga tidak membuktikan kondisi store produksi.
3. **Validasi koneksi non-destruktif bucket `pengaduan-media` (Tahap G)** belum dapat diselesaikan karena bucket `pengaduan-media` belum ada dan target project Production belum terkonfirmasi.

---

## 8. Panduan Manual yang Diperlukan (Tahap B, F, dan G)

### 8.1 Verifikasi Environment Variable & Project di Vercel Dashboard
1. Buka **Vercel Dashboard** → pilih team/org terkait → pilih project **`siperfa-pnl`**.
2. Buka **Deployments** → catat status dan commit deployment **Production** terakhir.
3. Buka **Settings → Environment Variables**, lalu filter terpisah untuk **Production**, **Preview**, dan **Development** (tanpa menyalin nilai ke log):
   - Cocokkan apakah host/project ref pada `NEXT_PUBLIC_SUPABASE_URL`, `DATABASE_URL`, dan `DIRECT_URL` di **Production** sama dengan `inbf****owij` atau merujuk ke project Supabase Production yang berbeda.
   - Pastikan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dan `SUPABASE_SECRET_KEY` berasal dari project Supabase yang sama dengan `NEXT_PUBLIC_SUPABASE_URL` Production.
   - Pastikan `SUPABASE_STORAGE_BUCKET` bernilai `pengaduan-media` (atau tidak diset agar memakai default `"pengaduan-media"`).
   - Pastikan `BLOB_READ_WRITE_TOKEN` (dan `BLOB_STORE_ID` bila memakai OIDC) tetap aktif pada **Production** selama migrasi & masa transisi.
   - Pastikan `SUPABASE_SECRET_KEY` **tidak** pernah memakai prefix `NEXT_PUBLIC_`.

### 8.2 Pembuatan Bucket `pengaduan-media` di Supabase Dashboard (Hanya Setelah Project Target Dikonfirmasi)
1. Buka **Supabase Dashboard**.
2. **Pastikan Anda memilih project Supabase yang benar** (project Production yang dikonfirmasi pada langkah 8.1 — **jangan** membuat di project lokal/sandbox jika project Production ternyata berbeda, tanpa konfirmasi tim).
3. Buka menu **Storage**.
4. Klik **New bucket**, isi nama persis: `pengaduan-media`.
5. Pastikan opsi **Public bucket** dalam kondisi **OFF (`false` / Private)** — **jangan** jadikan public.
6. Atur **File size limit** minimal **20 MB** (`20971520` bytes atau mis. `25 MB` agar aman terhadap overhead kecil, sementara aplikasi tetap membatasi foto `4 MB` dan video `20 MB`).
7. Atur **Allowed MIME types**:
   - `image/jpeg`
   - `image/png`
   - `image/webp`
   - `video/mp4`
   - `video/quicktime`
   - `video/webm`
8. Simpan bucket (**Create bucket**).
9. Buka **Storage → Policies** pada bucket `pengaduan-media` dan pastikan **tidak ada** policy `SELECT` / `INSERT` / `UPDATE` / `DELETE` untuk role `anon`, `public`, maupun `authenticated` (akses hanya melalui server route dengan `SUPABASE_SECRET_KEY`).

### 8.3 Daftar Validasi Non-Destruktif Setelah Bucket Tersedia (Tahap G)
Setelah target project dikonfirmasi dan bucket `pengaduan-media` dibuat:
1. Jalankan pemeriksaan read-only `getBucket("pengaduan-media")` untuk memastikan: `exists = true`, `public = false`, `file_size_limit >= 20971520`, dan seluruh 6 MIME type diizinkan.
2. Pastikan `SUPABASE_SECRET_KEY` hanya dipakai di server (`src/lib/supabase/admin.ts` + script CLI).
3. Pastikan `/api/pengaduan/foto` dan `/api/pengaduan/video` menyelesaikan bucket ke `pengaduan-media` (`COMPLAINT_MEDIA_BUCKET`).
4. Lanjutkan ke tahap **Production Media Inventory** (read-only `GET /api/admin/migrate-photos` sebagai `ADMIN`) pada environment Production; pengujian upload baru hanya dilakukan pada tahap terpisah memakai file fixture non-produksi atas persetujuan pengguna.

---

## 9. Hasil Pengujian Lokal (Tahap H)

Seluruh pemeriksaan dijalankan secara non-destruktif tanpa menyentuh atau menulis ke database produksi maupun storage:

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| TypeScript check | `npx tsc --noEmit` | Lulus (`exit 0`) |
| Validasi media & migrasi foto | `npm run test:media` | **17/17 lulus** |
| Hardening storage, Range, fallback & batch migration | `npx tsx scripts/test-media-storage-hardening.ts` | **8/8 lulus** |
| Otorisasi teknisi | `npm run test:teknisi` | **8/8 lulus** |
| Kebijakan lintas role | `npm run test:roles` | **5/5 lulus** |
| Regresi before/after media | `npm run test:before-after` | **4/4 lulus** |
| Validasi Prisma schema (tanpa env) | `npx prisma validate` | Gagal `P1012` (`DIRECT_URL` not found — karena Prisma CLI tidak membaca `.env.local`) |
| Validasi Prisma schema (placeholder aman) | `DATABASE_URL=... DIRECT_URL=... npx prisma validate` | **Valid** (`prisma/schema.prisma is valid`) |
| Production build | `npm run build` (`prisma generate && next build`) | **Lulus** (`Compiled successfully`, `Linting and checking validity of types`, 6/6 static pages) |

---

## 10. Keputusan Kesiapan Tahap Berikutnya

- **Status:** **`ENVIRONMENT NOT VERIFIED`**
- **Keputusan:** Belum dapat memasuki tahap *Production Media Inventory* atau *Staged Migration* secara otomatis hingga:
  1. Project Supabase dan environment variable **Vercel Production** diverifikasi secara manual oleh pemilik/operator melalui Vercel Dashboard (langkah 8.1), dan
  2. Bucket privat **`pengaduan-media`** dibuat dan diverifikasi konfigurasinya pada project Supabase target yang telah dikonfirmasi (langkah 8.2 & 8.3).
