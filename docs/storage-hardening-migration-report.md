# Laporan Audit, Hardening, dan Penyempurnaan Arsitektur Media Storage SIPERFA-PNL

Tanggal: 6 Desember 2026
Proyek: `siperfa-pnl` (`~/Documents/siperfa-pnl`)

---

## 1. Kondisi Awal

Pada awal audit (memeriksa perubahan lokal yang belum di-commit di atas `HEAD` commit `08e1e2e`), arsitektur penyimpanan media pengaduan berada pada tahap transisi dari Vercel Blob ke Supabase Storage:

1. **Jalur upload baru** (`POST /api/pengaduan` dan `POST /api/pengaduan/[id]/dokumentasi`) sudah mengunggah media foto (`<= 4 MB`, JPG/PNG/WEBP) dan video (`<= 20 MB`, MP4/MOV/WEBM) ke Supabase Storage bucket privat `pengaduan-media` (`SUPABASE_STORAGE_BUCKET` dengan default `"pengaduan-media"`), serta menyimpan metadata ke tabel `Complaint` (`photoUrl`, `videoUrl`) dan `ComplaintMedia` (`BEFORE`/`AFTER`, `checksum`, `sizeBytes`).
2. **Jalur baca privat** (`GET /api/pengaduan/foto` dan `GET /api/pengaduan/video`) memeriksa Supabase Storage terlebih dahulu, lalu melakukan fallback ke `@vercel/blob` (`get(pathname, { access: "private" })`) apabila objek tidak ditemukan di Supabase.
3. **Jalur migrasi lama** (`src/lib/complaint-photo-migration.ts` dan `src/app/api/admin/migrate-photos/route.ts`) hanya mendukung unggah manual foto dari `/uploads/<uuid>.<ext>` ke Supabase Storage dengan pembaruan kolom `Complaint.photoUrl`.
4. **Lingkungan & konfigurasi**: Tidak ada migrasi produksi yang telah terbukti memindahkan seluruh media lama dari Vercel Blob ke Supabase Storage.

---

## 2. Temuan Audit (Tahap A)

### 2.1 Jalur Upload, Penamaan, dan Penyimpanan File
- `POST /api/pengaduan` (`src/app/api/pengaduan/route.ts`) dan `POST /api/pengaduan/[id]/dokumentasi` (`src/app/api/pengaduan/[id]/dokumentasi/route.ts`) telah menggunakan canonical UUID path (`pengaduan/<uuid>.<ext>` dan `pengaduan/after/<uuid>.<ext>`), validasi ekstensi, MIME, magic-byte signature (`src/lib/complaint-media.ts`), serta cleanup apabila transaksi gagal.
- **Temuan 1**: `uploadComplaintMedia` di `src/lib/supabase/storage.ts` tidak memverifikasi ulang keberadaan dan ukuran objek di Supabase Storage setelah `.upload()` selesai.
- **Temuan 2**: `originalName` yang disimpan ke `ComplaintMedia` belum disanitasi dari segmen path (`/`, `\`) atau karakter kontrol (`\0`, `\r`, `\n`).
- **Temuan 3 (Bug Kontrak UI ↔ API Teknisi)**: `POST` & `DELETE /api/pengaduan/[id]/dokumentasi` serta `PATCH /api/pengaduan` mengembalikan payload JSON `{ message, data }`, sedangkan `src/app/(dashboard)/teknisi/tugas/technician-task-manager.tsx` membaca `payload?.error`, `payload?.afterMedia`, dan `payload?.complaint`. Akibatnya pembaruan state lokal setelah unggah/hapus dokumentasi tidak sinkron dan pesan error server tidak tertampil.

### 2.2 Jalur Pembacaan, Fallback, dan Video Range Streaming
- **Temuan 4 (Kompatibilitas Path Migrasi Lama di Vercel Blob)**: Riwayat kode (`HEAD:src/app/api/admin/migrate-photos/route.ts`) pernah memindahkan foto lokal ke Vercel Blob dengan format pathname `pengaduan/<uuid>-<uuid>.<ext>`, dan commit sebelumnya (`1348871`) sempat memakai prefix `pengaduan-video/<uuid>.<ext>`. Fungsi `isValidComplaintMediaPath` hanya menerima `pengaduan/(before|after/)?<uuid>.<ext>` sehingga path lama tersebut akan ditolak dengan HTTP `400` sebelum sempat fallback ke Vercel Blob.
- **Temuan 5 (Penyamaran Error Supabase menjadi 404)**: `downloadComplaintMedia` mengembalikan `null` untuk seluruh error Supabase (termasuk gangguan layanan atau kegagalan otentikasi), sehingga kegagalan backend Supabase dapat jatuh ke 404 alih-alih 500.
- **Temuan 6 (Bug HTTP Range & 416 pada Streaming Video)**:
  - Pada fallback lokal `streamComplaintMedia` (`src/lib/supabase/storage.ts`), header `Range` yang malformed (mis. `bytes=abc`, `bytes=-`, `bytes=-0`, multi-range `bytes=0-1,2-3`) diabaikan dan mengembalikan HTTP `200` alih-alih `416 Range Not Satisfiable`.
  - Respons `416` dari signed URL upstream meneruskan body error mentah upstream.
  - Apabila signed URL mengembalikan `404`/`400` karena objek tidak ada, `streamComplaintMedia` tetap memanggil `downloadComplaintMedia` (roundtrip berulang).
  - **Fallback Vercel Blob pada `GET /api/pengaduan/video` tidak mendukung Range Request sama sekali**: `get(pathname, { access: "private" })` dipanggil tanpa header `Range`, tanpa `Accept-Ranges: bytes`, tanpa `Content-Range`, dan SDK `@vercel/blob` v2.9.0 mengembalikan `statusCode: 200` bahkan ketika respons upstream adalah `206`, serta melempar `BlobError` pada `416`.
- **Temuan 7 (Validasi Bucket & Fallback URL)**: `foto/route.ts` dan `video/route.ts` belum menyeleksi/memvalidasi `mediaRecord.bucket` terhadap `COMPLAINT_MEDIA_BUCKET`, dan query fallback `Complaint.photoUrl`/`videoUrl` hanya mencocokkan bentuk URL ter-encode.

### 2.3 Keamanan Migrasi Foto & Video Lama
- **Temuan 8**: `migrateLegacyPhoto` (`src/lib/complaint-photo-migration.ts`) hanya mengunggah dan memanggil `updatePhotoUrl`, **tanpa**:
  - verifikasi keberadaan objek tujuan di Supabase,
  - pencocokan ukuran file dan checksum SHA-256,
  - uji pembacaan melalui akses privat,
  - sinkronisasi metadata `ComplaintMedia`,
  - penamaan path deterministik untuk mencegah duplikasi objek bila terjadi kegagalan parsial setelah upload.
- **Temuan 9**: Belum tersedia mekanisme migrasi server-to-server untuk media lama (foto maupun video) yang saat ini masih tersimpan di **Vercel Blob** (`/api/pengaduan/foto?pathname=...` dan `/api/pengaduan/video?pathname=...`), serta belum ada laporan status migrasi terstruktur.

### 2.4 Penghapusan Media & Risiko Kehilangan Data
- **Temuan 10**: `DELETE /api/pengaduan/[id]/dokumentasi` memeriksa kepemilikan/status pengaduan di luar transaksi database sebelum memanggil `prisma.complaintMedia.delete` (celah TOCTOU bila status berubah menjadi `SELESAI` atau penugasan berubah bersamaan), serta belum memverifikasi bahwa `storagePath` tidak dirujuk oleh record lain sebelum memanggil `deleteComplaintMedia`.

---

## 3. Masalah yang Diperbaiki

1. **Hardening Validasi & Helper Media (`src/lib/complaint-media.ts`)**:
   - Mempertahankan validasi ketat canonical UUID path (`isValidComplaintMediaPath`) untuk seluruh upload baru.
   - Menambahkan validasi path baca aman (`isValidReadableComplaintMediaPath`, `isValidLegacyBlobMediaPath`, `getReadableComplaintMediaContentType`) agar media lama (`pengaduan/<uuid>-<uuid>.<ext>` dan `pengaduan-video/<uuid>.<ext>`) tetap dapat dibaca/dimigrasikan tanpa membuka celah path traversal (`..`, `\`, `\0`, `%`, non-UUID).
   - Menambahkan `parseHttpRangeSyntax` dan `parseHttpRangeHeader` sesuai semantik HTTP Range (`206` dan `416`).
   - Menambahkan `buildDeterministicMigrationPath` (UUID deterministik berbasis SHA-256) untuk migrasi idempoten tanpa duplikasi objek.
   - Menambahkan `validateStorageBucketName`, `validateLegacyMediaBuffer`, `extractComplaintMediaPathname`, `extractLegacyUploadFileName`, dan `sanitizeOriginalMediaName`.

2. **Hardening Supabase Storage Adapter (`src/lib/supabase/storage.ts`)**:
   - Memvalidasi nama bucket (`COMPLAINT_MEDIA_BUCKET`) dan `resolveComplaintMediaBucket`.
   - Membedakan objek tidak ditemukan (`isSupabaseObjectNotFoundError` → `null` agar fallback Vercel Blob berjalan) dengan error layanan/konfigurasi (`StorageServiceError` → HTTP `500`) dan konflik objek (`StorageConflictError`).
   - Menambahkan `getComplaintMediaInfo` (`.info(path)`) dan verifikasi pasca-upload di `uploadComplaintMedia` (dengan cleanup aman bila verifikasi gagal).
   - Memperbaiki `streamComplaintMedia` untuk validasi `Range`, mencegah body bocor pada `416`, dan menghindari download ganda saat `404`.
   - Menambahkan `verifyComplaintMediaRead` yang memverifikasi akses baca privat sekaligus mencocokkan jumlah byte dan checksum SHA-256 secara streaming.

3. **Dukungan Range Request & Streaming Terukur untuk Fallback Vercel Blob (`src/lib/vercel-blob-media.ts`)**:
   - Menambahkan `fetchVercelBlobVideoStream` yang meneruskan header `Range`, menangani status `200`, `206` (memanfaatkan `content-range` upstream maupun fallback slice tervalidasi), serta `416` (dengan `head()` untuk `Content-Range: bytes */<size>`).
   - Menambahkan `getVercelBlobInfo` dan `downloadVercelBlobBounded` dengan pembatasan ukuran stream (`MAX_PHOTO_BYTES` / `MAX_VIDEO_BYTES`) untuk migrasi yang aman memori.

4. **Penyempurnaan Endpoint Media & Penghapusan (`src/lib/complaint-media-handler.ts`, `foto/route.ts`, `video/route.ts`, `[id]/dokumentasi/route.ts`, `pengaduan/route.ts`, `technician-task-manager.tsx`)**:
   - Memusatkan alur autentikasi (`401`), validasi path (`400`), pengecekan kepemilikan/otorisasi (`403`) sebelum akses storage, validasi bucket, primary Supabase Storage, dan fallback Vercel Blob ke helper bersama `handleComplaintPhotoGet` & `handleComplaintVideoGet`.
   - Menjaga seluruh header keamanan privat (`Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`).
   - Membungkus otorisasi, pengecekan referensi ulang, dan penghapusan record pada `DELETE /api/pengaduan/[id]/dokumentasi` ke dalam `prisma.$transaction`, dan hanya menghapus objek storage bila tidak ada referensi lain.
   - Memperbaiki pembacaan respons JSON (`payload?.data ?? payload?.afterMedia`, `payload?.message ?? payload?.error`, `payload?.data ?? payload?.complaint`) pada `technician-task-manager.tsx`.

5. **Perbaikan Migrasi Foto & Penambahan Migrasi Video Lama (`src/lib/complaint-photo-migration.ts`, `src/lib/complaint-media-migration.ts`, `src/app/api/admin/migrate-photos/route.ts`)**:
   - Memperkuat `migrateLegacyPhoto` dengan verifikasi objek (`verifyObject`), verifikasi baca privat & checksum (`verifyPrivateRead`), idempotensi (`checkAlreadyMigrated`), serta sinkronisasi `ComplaintMedia` + `Complaint.photoUrl` dalam transaksi DB (`updatePhotoMetadata`).
   - Mengimplementasikan mesin migrasi & audit server-side untuk foto dan video lama (`src/lib/complaint-media-migration.ts`) dengan:
     - 8 tahap pemeriksaan wajib (identifikasi sumber, validasi tipe/ukuran/signature, unduh terbatas ukuran dari Vercel Blob, unggah ke Supabase dengan `upsert: false`, verifikasi ketersediaan & ukuran via `info`, verifikasi checksum SHA-256 & pembacaan privat, pembaruan metadata DB atomik, tanpa menghapus sumber asli Vercel Blob atau file lokal).
     - Pagination berbasis `cursor`, `limit`, serta batas byte per batch (`maxBatchBytes`) untuk menangani video hingga 20 MB dengan aman.
     - Pelaporan terstruktur lengkap (`totalFound`, `migrated`, `alreadyInSupabase`, `failed`, `skipped`, `stillDependentOnVercelBlob`, `photosFound`, `photosMigrated`, `videosFound`, `videosMigrated`, `nextCursor`, `hasMore`, serta detail error per item).
   - Memperluas `/api/admin/migrate-photos` dengan `GET` (audit non-destruktif), `POST` JSON (audit/migrasi batch foto & video dari Vercel Blob), serta mempertahankan `POST` multipart/form-data (migrasi unggah manual `/uploads/`) lengkap dengan `Cache-Control: no-store`.

---

## 4. File yang Diubah dan Ditambahkan

### File Diubah
- [src/lib/complaint-media.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/complaint-media.ts)
- [src/lib/supabase/storage.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/supabase/storage.ts)
- [src/lib/complaint-photo-migration.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/complaint-photo-migration.ts)
- [src/app/api/pengaduan/foto/route.ts](file:///home/raihan/Documents/siperfa-pnl/src/app/api/pengaduan/foto/route.ts)
- [src/app/api/pengaduan/video/route.ts](file:///home/raihan/Documents/siperfa-pnl/src/app/api/pengaduan/video/route.ts)
- [src/app/api/pengaduan/route.ts](file:///home/raihan/Documents/siperfa-pnl/src/app/api/pengaduan/route.ts)
- [src/app/api/pengaduan/[id]/dokumentasi/route.ts](file:///home/raihan/Documents/siperfa-pnl/src/app/api/pengaduan/[id]/dokumentasi/route.ts)
- [src/app/api/admin/migrate-photos/route.ts](file:///home/raihan/Documents/siperfa-pnl/src/app/api/admin/migrate-photos/route.ts)
- [src/app/(dashboard)/teknisi/tugas/technician-task-manager.tsx](file:///home/raihan/Documents/siperfa-pnl/src/app/(dashboard)/teknisi/tugas/technician-task-manager.tsx)

### File Baru
- [src/lib/vercel-blob-media.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/vercel-blob-media.ts)
- [src/lib/complaint-media-handler.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/complaint-media-handler.ts)
- [src/lib/complaint-media-route-deps.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/complaint-media-route-deps.ts)
- [src/lib/complaint-media-migration.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/complaint-media-migration.ts)
- [scripts/test-media-storage-hardening.ts](file:///home/raihan/Documents/siperfa-pnl/scripts/test-media-storage-hardening.ts)
- [docs/storage-hardening-migration-report.md](file:///home/raihan/Documents/siperfa-pnl/docs/storage-hardening-migration-report.md)

---

## 5. Perubahan Arsitektur

```
[Client Upload: Mahasiswa/Dosen/Teknisi]
   │  (Validasi ekstensi, MIME, signature, max 4MB foto / 20MB video)
   ▼
[API Routes: POST /api/pengaduan & POST /api/pengaduan/[id]/dokumentasi]
   │  (Canonical UUID path: pengaduan/<uuid>.<ext> / pengaduan/after/<uuid>.<ext>)
   ▼
[Supabase Storage (Bucket Private: pengaduan-media)] ──► Verifikasi .info() pasca upload
   │                                                          │
   │                                                          ▼
   │                                              [PostgreSQL: Complaint + ComplaintMedia]
   │
[Client Read: GET /api/pengaduan/foto & GET /api/pengaduan/video]
   │  1. Auth (401) → Path Validation (400) → DB Lookup (404) → Role & Ownership Policy (403)
   ▼
[Supabase Storage Primary] ──(jika 404/belum termigrasi)──► [Vercel Blob Private Fallback]
   │  (Video: Range 200/206/416 via Signed URL / Slice)       (Video: Range 200/206/416)
   ▼
[Response Privat: Cache-Control: private, no-store, X-Content-Type-Options: nosniff]

[Migrasi Terukur & Resumable: GET/POST /api/admin/migrate-photos]
   │  Audit / Batch (cursor + limit + maxBatchBytes)
   ▼
[Vercel Blob Source (Read-Only, Tidak Dihapus)] ──► Validasi + Upload (upsert: false)
   ──► Verifikasi .info() + Verifikasi Baca Privat & SHA-256 ──► Update DB Transaksional
```

---

## 6. Keamanan Storage

- **Private Bucket**: Bucket `pengaduan-media` tetap privat; tidak ada panggilan `getPublicUrl()` untuk media pengaduan.
- **Secret Isolation**: `SUPABASE_SECRET_KEY` hanya diakses di `src/lib/supabase/admin.ts` (`import "server-only"`) dan script CLI admin, tidak pernah dikirim ke client.
- **Path Traversal & Injection Protection**: Menolak `..`, `\`, `\0`, `%`, double extension, bucket tidak valid, dan non-UUID path. Path upload baru wajib canonical UUID (`pengaduan/(before|after/)?<uuid>.<ext>`).
- **Content Verification**: Memeriksa magic bytes (JPEG, PNG, WEBP, MP4, MOV, WEBM), kecocokan MIME deklarasi & ekstensi, serta batas ukuran (`4 MB` foto, `20 MB` video).
- **Authorization Matrix (Tetap Dipertahankan)**:
  - `ADMIN`: akses seluruh media pengaduan.
  - `DOSEN`: akses seluruh media pengaduan.
  - `MAHASISWA`: hanya media pengaduan milik sendiri (`reporterId === user.id`).
  - `TEKNISI`: hanya media pengaduan yang ditugaskan kepadanya (`technicianId === user.id`); hanya boleh menghapus dokumentasi `AFTER` miliknya sendiri sebelum status `SELESAI`/`DITOLAK`.
- **Cache Isolation**: Seluruh endpoint media mengembalikan `Cache-Control: private, no-store` dan `X-Content-Type-Options: nosniff`.

---

## 7. Status Migrasi Foto

- **Mekanisme tersedia (siap dijalankan oleh Admin saat siap)**:
  1. **Foto lama di Vercel Blob** (`/api/pengaduan/foto?pathname=...` baik canonical maupun legacy `pengaduan/<uuid>-<uuid>.<ext>`): dimigrasikan secara batch, terukur, idempoten, dengan verifikasi ukuran, checksum SHA-256, uji baca privat, dan sinkronisasi `ComplaintMedia` + `Complaint.photoUrl` via `POST /api/admin/migrate-photos` (`Content-Type: application/json`, `mode: "migrate"`).
  2. **Foto lama lokal (`/uploads/<uuid>.<ext>`)**: tetap didukung melalui unggah manual admin (`POST /api/admin/migrate-photos` multipart/form-data) dan kini terverifikasi penuh serta membuat record `ComplaintMedia`.
- **Status eksekusi pada produksi**: **Belum dijalankan** terhadap database produksi (sesuai larangan mutlak dalam instruksi tugas).

---

## 8. Status Migrasi Video

- **Mekanisme tersedia**: Migrasi video lama dari Vercel Blob (`/api/pengaduan/video?pathname=...`, termasuk format lama `pengaduan-video/<uuid>.<ext>` maupun canonical `pengaduan/<uuid>.<ext>`) kini tersedia di `src/lib/complaint-media-migration.ts` dan `POST /api/admin/migrate-photos` (`mediaType: "VIDEO"` atau `"ALL"`).
- **Penanganan ukuran & streaming**:
  - Memeriksa ukuran via `vercelBlobInfo` (`head()`) sebelum mengunduh agar video > 20 MB langsung ditolak tanpa membebani memori.
  - Membatasi pembacaan stream maksimal `MAX_VIDEO_BYTES` (20 MB) dan menegakkan anggaran byte per batch (`maxBatchBytes`, default 40 MB) dengan `cursor` & `hasMore` agar batch besar dapat dilanjutkan bertahap tanpa timeout serverless.
  - Verifikasi pembacaan kembali (`verifyComplaintMediaRead`) menghitung SHA-256 dan jumlah byte secara streaming melalui `streamComplaintMedia` (jalur baca privat yang sama dengan `/api/pengaduan/video`).
- **Status eksekusi pada produksi**: **Belum dijalankan** terhadap database produksi.

---

## 9. Hasil Pengujian

Seluruh pengujian dijalankan dengan penyimpanan mock/in-memory (tanpa menyentuh data atau bucket produksi):

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| TypeScript check | `npx tsc --noEmit` | Lulus (exit code `0`) |
| Test validasi media & migrasi foto | `npm run test:media` (`scripts/test-media-validation.ts`) | **17/17 lulus** |
| Test hardening storage, Range, fallback & migrasi foto/video | `npx tsx scripts/test-media-storage-hardening.ts` | **8/8 lulus** |
| Test otorisasi teknisi | `npm run test:teknisi` | **8/8 lulus** |
| Test kebijakan lintas role | `npm run test:roles` | **5/5 lulus** |
| Test regresi before/after media | `npm run test:before-after` | **4/4 lulus** |
| Test bootstrap role akun | `npm run test:account-bootstrap` | **5/5 lulus** |
| Validasi schema Prisma | `DATABASE_URL=... DIRECT_URL=... npx prisma validate` | Valid (`prisma/schema.prisma is valid`) — catatan: `npx prisma validate` tanpa env membutuhkan `DIRECT_URL` di environment karena proyek memakai `.env.local` bukan `.env` |
| Production build & type/lint check | `npm run build` (`prisma generate && next build`) | Lulus (`Compiled successfully`, `Linting and checking validity of types`, 6/6 static pages) |

Catatan: `npm run lint` (`next lint`) berhenti karena proyek belum memiliki konfigurasi `.eslintrc.*` sehingga memicu prompt interaktif, sementara validasi lint & type bawaan `next build` berjalan penuh dan lulus.

---

## 10. Status Environment Variable

Audit dilakukan tanpa membaca/mencetak isi `.env.local` dan tanpa mengubah environment variable apa pun:

| Variabel | Status | Penggunaan di Kode / SDK | Rekomendasi |
|---|---|---|---|
| `DATABASE_URL` | **Wajib** | `prisma/schema.prisma`, `src/app/api/db-prisma-test/route.ts` | Pertahankan di seluruh environment runtime & build. |
| `DIRECT_URL` | **Wajib** | `prisma/schema.prisma` (`directUrl`) untuk koneksi langsung Prisma CLI / migrasi | Pertahankan untuk migrasi schema, CI, dan `prisma validate`. |
| `NEXT_PUBLIC_SUPABASE_URL` | **Wajib** | `src/lib/supabase/client.ts`, `server.ts`, `admin.ts`, `src/middleware.ts`, `scripts/create-*.ts` | Pertahankan di client & server. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **Wajib** | `src/lib/supabase/client.ts`, `server.ts`, `src/middleware.ts` | Pertahankan; pastikan bucket `pengaduan-media` tetap private pada RLS Supabase. |
| `SUPABASE_SECRET_KEY` | **Wajib (Server-Only)** | `src/lib/supabase/admin.ts` (`server-only`), `scripts/create-*.ts` | Pertahankan strictly server-side; jangan pernah gunakan prefix `NEXT_PUBLIC_`. |
| `SUPABASE_STORAGE_BUCKET` | **Opsional (Direkomendasikan)** | `src/lib/supabase/storage.ts` (default `"pengaduan-media"`) | Pertahankan bernilai `pengaduan-media` agar konsisten dengan `ComplaintMedia.bucket`. |
| `BLOB_READ_WRITE_TOKEN` | **Legacy (Wajib selama transisi)** | Digunakan implisit oleh `@vercel/blob` (`get`, `head`) untuk fallback baca & migrasi media lama | **Jangan dihapus** sampai audit migrasi menunjukkan `stillDependentOnVercelBlob === 0`. |
| `BLOB_STORE_ID` | **Legacy (Digunakan tidak langsung oleh SDK)** | Dibaca internal oleh `@vercel/blob` (`resolveBlobAuth`) saat menggunakan autentikasi OIDC Vercel (`VERCEL_OIDC_TOKEN`) | **Jangan dihapus** selama fallback/migrasi `@vercel/blob` masih aktif di Vercel Deployment. |
| `BLOB_WEBHOOK_PUBLIC_KEY` | **Tidak digunakan** | Hanya dipakai `@vercel/blob/client` untuk verifikasi webhook client upload (`onUploadCompleted`), yang tidak dipakai di proyek ini | Biarkan saat ini; aman dihapus nanti bersamaan dengan penonaktifan integrasi Vercel Blob. |
| `JWT_SECRET` | **Tidak digunakan / Legacy** | Tidak dirujuk di codebase aktif; dulunya dipakai oleh `src/lib/auth.ts` (sebelum migrasi ke Supabase Auth) | Biarkan saat ini; dapat dihapus terpisah setelah dipastikan tidak ada rencana rollback ke auth JWT lama. |

---

## 11. Risiko yang Masih Tersisa

1. **Batas Request Body Serverless Vercel (~4.5 MB)**: Jalur upload baru `POST /api/pengaduan` dan `POST /api/pengaduan/[id]/dokumentasi` melewati Next.js API Route `FormData`. Pada deployment Vercel Serverless, unggahan video di atas ~4.5 MB melalui request API Route berpotensi terkena limit body platform `413` sebelum mencapai kode aplikasi (kecuali memakai signed upload URL langsung ke Supabase pada iterasi berikutnya).
2. **Media Lama di Vercel Blob & `/uploads/` Belum Diaudit/Dimigrasikan di Produksi**: Karena migrasi massal produksi tidak dijalankan pada pekerjaan ini, sebagian media lama kemungkinan masih bergantung pada Vercel Blob (atau `/uploads/` lokal bila pernah diunggah sebelum Vercel Blob).
3. **File Lokal `/uploads/`**: Apabila ada record lama dengan `photoUrl = /uploads/<uuid>.jpg` yang belum pernah diunggah ke Blob maupun Supabase, file tersebut hanya bisa dipulihkan bila salinan fisiknya masih tersedia untuk diunggah admin melalui `/admin/migrasi-foto`.
4. **Database Connection Diagnostic Routes Lama**: Route diagnostik admin lama (`db-prisma-test`, `db-network-test`, `db-tcp-test`) masih merujuk string/host TiDB Cloud lama; tidak tersentuh karena di luar cakupan media storage.

---

## 12. Langkah Manual Sebelum Deployment & Penonaktifan Vercel Blob

1. **Verifikasi Bucket & Policy di Supabase Dashboard**:
   - Pastikan bucket `pengaduan-media` ada dan berstatus **Private** (`public = false`).
   - Pastikan tidak ada Storage RLS policy anon/public yang mengizinkan read/list/write ke `pengaduan-media`.
2. **Verifikasi Environment Variable di Vercel**:
   - Pastikan `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET=pengaduan-media`, serta `BLOB_READ_WRITE_TOKEN` dan `BLOB_STORE_ID` tersedia selama masa transisi.
3. **Jalankan Audit Media Produksi (Read-Only)**:
   - Login sebagai `ADMIN`, lalu panggil `GET /api/admin/migrate-photos?limit=100` (atau `POST` JSON `{ "mode": "audit", "limit": 100 }`) untuk melihat `totalFound`, `alreadyInSupabase`, `stillDependentOnVercelBlob`, dan `skipped`.
4. **Jalankan Migrasi Bertahap & Resumable**:
   - Panggil `POST /api/admin/migrate-photos` dengan `{ "mode": "migrate", "mediaType": "ALL", "limit": 10 }` dan ulangi menggunakan `cursor: nextCursor` selama `hasMore === true`.
   - Jika ada item `skipped` bertipe `/uploads/...`, unggah file fisiknya melalui halaman `/admin/migrasi-foto`.
5. **Validasi Pasca-Migrasi Sebelum Menonaktifkan Vercel Blob**:
   - Pastikan audit ulang (`GET /api/admin/migrate-photos`) menghasilkan `stillDependentOnVercelBlob === 0` dan `failed === 0`.
   - Uji pembacaan foto dan pemutaran video (termasuk seek / Range Request `206`) pada beberapa pengaduan lama di production/staging.
   - Baru setelah seluruh media lama terbukti terbaca dari Supabase Storage, nonaktifkan/cabut fallback Vercel Blob dan variabel `BLOB_*` secara terpisah.
