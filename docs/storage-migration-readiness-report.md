# Laporan Verifikasi Migrasi Storage & Audit Kesiapan Produksi SIPERFA-PNL

Tanggal: 6 Desember 2026
Proyek: `siperfa-pnl` (`~/Documents/siperfa-pnl`)
Acuan sebelumnya: [storage-hardening-migration-report.md](file:///home/raihan/Documents/siperfa-pnl/docs/storage-hardening-migration-report.md)

---

## 1. Ringkasan Keputusan

**Status Akhir: `NOT READY`**

Proyek **belum siap** untuk migrasi bertahap maupun peninjauan penonaktifan Vercel Blob karena temuan faktual berikut dari pemeriksaan read-only:

1. **Bucket target `pengaduan-media` belum ada di Supabase Storage** pada project yang terhubung via `.env.local` (`getBucket("pengaduan-media")` mengembalikan error `"Bucket not found"`). Bucket yang ada saat ini hanya `"siperfa vidio"` (limit 10 MB, 0 objek) dan `"siperfa galeri"` (limit 20 MB, 0 objek), yang keduanya tidak sesuai dengan nama bucket kode maupun batas video 20 MB.
2. **Inventory Vercel Blob live belum dapat diverifikasi dari workspace lokal** karena `BLOB_READ_WRITE_TOKEN` dan `BLOB_STORE_ID` tidak tersedia di environment lokal (`UNSET` di `.env.local` maupun `process.env`), serta Vercel CLI tidak terpasang.
3. **Database yang terhubung melalui `.env.local` masih kosong dari data pengaduan** (`4` user, `0` facility, `0` complaint, `0` `ComplaintMedia`), sehingga belum merepresentasikan database produksi apabila environment produksi Vercel memakai koneksi/store terpisah.
4. **Keterbatasan verifikasi pada `mode: "audit"`** (`GET /api/admin/migrate-photos`): mode audit saat ini hanya memeriksa `.info()` (`exists` + `size`) dan belum menguji pembacaan privat, SHA-256 checksum, kondisi `AVAILABLE_IN_BOTH`, maupun ketidaksinkronan `ComplaintMedia` ketika objek sudah berada di Supabase.

---

## 2. Kondisi Implementasi Aktual (Tahap A)

Audit kode dilakukan langsung terhadap implementasi aktual pada:
- [complaint-media-migration.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/complaint-media-migration.ts)
- [complaint-photo-migration.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/complaint-photo-migration.ts)
- [migrate-photos/route.ts](file:///home/raihan/Documents/siperfa-pnl/src/app/api/admin/migrate-photos/route.ts)
- [storage.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/supabase/storage.ts)
- [vercel-blob-media.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/vercel-blob-media.ts)
- [foto/route.ts](file:///home/raihan/Documents/siperfa-pnl/src/app/api/pengaduan/foto/route.ts) & [video/route.ts](file:///home/raihan/Documents/siperfa-pnl/src/app/api/pengaduan/video/route.ts)
- [complaint-media-handler.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/complaint-media-handler.ts) & [complaint-media.ts](file:///home/raihan/Documents/siperfa-pnl/src/lib/complaint-media.ts)
- [schema.prisma](file:///home/raihan/Documents/siperfa-pnl/prisma/schema.prisma)

| Aspek | Mekanisme Aktual di Kode | Catatan Audit |
|---|---|---|
| Penemuan media lama | `loadMediaCandidateRecords()` membaca `Complaint` yang memiliki `photoUrl`, `videoUrl`, atau `media` (`ComplaintMedia`), lalu `buildLegacyMediaCandidates()` mengurutkan kandidat berdasarkan `itemKey` (`complaintId:mediaType:stage:id`). | Tidak melakukan listing langsung terhadap bucket Supabase atau store Vercel Blob, sehingga **orphan storage objects** tanpa referensi DB tidak terdeteksi oleh endpoint migrasi. |
| Identifikasi URL Blob & Lokal | `extractComplaintMediaPathname()` membaca query `pathname` pada `/api/pengaduan/foto` & `/api/pengaduan/video` (mendukung path kanonik `pengaduan/(before\|after/)?<uuid>.<ext>` maupun path legacy `pengaduan/<uuid>-<uuid>.<ext>` dan `pengaduan-video/<uuid>.<ext>`). `extractLegacyUploadFileName()` mengenali `/uploads/<uuid>.<ext>`. | Path kanonik dipertahankan sebagai target; path legacy non-kanonik dipetakan deterministik ke `pengaduan/<sha256-uuid>.<ext>` melalui `buildDeterministicMigrationPath()`. |
| Identifikasi media Supabase | `getComplaintMediaInfo(targetPath)` memanggil `supabase.storage.from(bucket).info(path)`. | Di `mode: "audit"`, keberadaan di Supabase hanya dinilai dari `.info().exists` + kecocokan `size`, **bukan** verifikasi baca privat maupun SHA-256. |
| Lewati media termigrasi | Jika `sbInfo.exists` dan `size` cocok, `mode: "audit"` dan `mode: "migrate"` (bila `mediaRecordId`, `sourcePathname === targetPath`, dan `existingChecksum` terpenuhi) mengembalikan `already_in_supabase` tanpa re-upload. | Di `mode: "migrate"`, bila item sudah lengkap di `ComplaintMedia`, checksum tidak dihitung ulang setiap run; bila `needsMetadataSync` true di `mode: "audit"`, audit tetap melaporkan `already_in_supabase` tanpa menandai metadata DB belum sinkron. |
| Cursor, limit, `maxBatchBytes` | `cursor` menyaring `item.itemKey > cursor`. `limit` dibatasi `1..100` (GET) / `1..50` (POST JSON). `maxBatchBytes` (default 40 MB) hanya aktif pada `mode: "migrate"` dan mengecek `vbInfo.size` sebelum mengunduh item berikutnya. | Item pertama pada batch migrasi tetap diproses meski `vbInfo.size > maxBatchBytes` (tetapi dibatasi `<= 20 MB` untuk video / `<= 4 MB` untuk foto) agar video besar tidak mengalami starvation. |
| Pencatatan error per file | Setiap `MediaMigrationItemResult` mencatat `itemKey`, `complaintId`, `mediaType`, `stage`, `source`, `targetPath`, `outcome`, `status`, `sizeBytes`, `checksum`, dan `error`. | Log server (`console.error`) hanya mencetak label error non-sensitif tanpa token atau path rahasia. |
| Hitungan `stillDependentOnVercelBlob` | Menjumlahkan item pada batch dengan `dependsOnVercelBlob: true` ditambah item sisa (`remaining` setelah `lastProcessedKey`) yang `!sbInfo.exists`. | **Celah**: Untuk item `remaining` di luar halaman `limit`, fungsi hanya mengecek `!sbInfo.exists` tanpa mengecek `vercelBlobInfo`, dan item sebelum `cursor` tidak dihitung dalam batch berpaginasi. |
| Pemisahan GET audit vs POST | `GET /api/admin/migrate-photos` hanya memanggil `mode: "audit"` (read-only). `POST` JSON memisahkan `mode: "audit"` dan `mode: "migrate"` (default `"migrate"` jika `mode` tidak diisi), sedangkan `POST` multipart menjalankan `migrateLegacyPhoto`. | Perlu kehati-hatian pemanggil API agar tidak memanggil `POST` JSON tanpa `mode: "audit"` saat sekadar ingin mengecek status. |

---

## 3. Inventory Storage & Lokasi Media (Tahap B)

Pemeriksaan dilakukan secara read-only (`SELECT` Prisma, `supabase.storage.listBuckets()`, `getBucket()`, `list()`, dan pemeriksaan folder lokal `public/uploads`).

### 3.1 Ringkasan Inventory Lingkungan Terhubung (`.env.local`)

| Sumber / Storage | Status Akses | Total Objek | Foto | Video | Catatan |
|---|---|---:|---:|---:|---|
| Supabase Bucket target `pengaduan-media` | **Gagal (`Bucket not found`)** | 0 | 0 | 0 | Bucket target aplikasi belum dibuat di project Supabase yang terhubung. |
| Supabase Bucket `"siperfa vidio"` | Dapat diakses (Read-Only) | 0 | 0 | 0 | `public: false`, `file_size_limit: 10485760` (10 MB — lebih kecil dari batas 20 MB aplikasi), `allowed_mime_types: ["video/mp4","video/webm","video/quicktime"]`. |
| Supabase Bucket `"siperfa galeri"` | Dapat diakses (Read-Only) | 0 | 0 | 0 | `public: false`, `file_size_limit: 20971520` (20 MB), `allowed_mime_types: ["image/jpeg","image/png","image/webp"]`. |
| Vercel Blob Store | **Tidak tersedia secara lokal** (`UNAVAILABLE_NO_TOKEN_IN_ENV`) | Tidak diketahui | Tidak diketahui | Tidak diketahui | `BLOB_READ_WRITE_TOKEN` dan `BLOB_STORE_ID` tidak ada di `.env.local` maupun `process.env`; listing SDK `@vercel/blob` tidak dapat dilakukan. |
| Direktori lokal `public/uploads` | Tidak ada (`false`) | 0 | 0 | 0 | Tidak ada file unggahan lama di filesystem lokal. |

### 3.2 Klasifikasi Kategori Kesiapan Media (Tahap F)

Pada database yang terhubung melalui `.env.local` (`complaints: 0`, `complaintMedia: 0`):

| Kategori | Jumlah (DB `.env.local`) | Keterangan |
|---|---:|---|
| `VERIFIED_IN_SUPABASE` | 0 | Tidak ada objek terverifikasi karena bucket `pengaduan-media` belum ada dan DB berisi 0 pengaduan. |
| `STILL_IN_VERCEL_BLOB` | 0 (DB lokal) / **Belum diketahui (Produksi)** | Tidak ada referensi di DB `.env.local`; inventory Blob produksi belum dapat diakses dari lokal. |
| `AVAILABLE_IN_BOTH` | 0 | — |
| `MISSING_IN_BOTH` | 0 | — |
| `DATABASE_REFERENCE_MISMATCH` | 0 | — |
| `CHECKSUM_MISMATCH` | 0 | — |
| `ACCESS_VERIFICATION_FAILED` | 0 | — |
| `UNKNOWN_OR_UNVERIFIED` | **Tidak dapat dipastikan untuk store produksi** | Bucket target belum tersedia dan token Vercel Blob produksi tidak tersedia di environment audit lokal. |

---

## 4. Hasil Database Consistency Audit (Tahap C)

Seluruh query dijalankan hanya dengan `SELECT` (`prisma.*.count()` dan `prisma.complaint.findMany()`):

- **Jumlah baris tabel pada DB `.env.local`**:
  - `User`: `4`
  - `Facility`: `0`
  - `Complaint`: `0`
  - `ComplaintMedia`: `0`
  - `Notification`: `0`
  - `ComplaintActivity`: `0`

Evaluasi terhadap 8 kondisi konsistensi pada DB `.env.local`:

| Kondisi Pemeriksaan | Hasil pada DB `.env.local` | Catatan Infrastruktur |
|---|---|---|
| 1. DB menunjuk ke media Supabase yang tidak tersedia | 0 record | Namun jika ada upload baru saat ini, `pengaduan-media` tidak ditemukan (`Bucket not found`). |
| 2. DB masih menunjuk ke media Vercel Blob | 0 record | Store Blob produksi perlu diaudit memakai environment produksi Vercel. |
| 3. Media ada di Supabase tetapi metadata masih menunjuk ke Blob | 0 record | Mode `audit` saat ini tidak menandai kasus ini apabila `targetPath` sudah ada. |
| 4. Record media tanpa objek storage | 0 record | — |
| 5. Objek storage tanpa record media (orphan) | 0 objek | Seluruh bucket Supabase yang terdaftar (`siperfa vidio`, `siperfa galeri`) berisi 0 objek. |
| 6. Path duplikat (`ComplaintMedia.storagePath`) | 0 | Schema memiliki constraint `@unique` pada `ComplaintMedia.storagePath`. |
| 7. Path tidak valid | 0 | — |
| 8. Media dengan ukuran atau tipe tidak sesuai | 0 | — |

---

## 5. Hasil Media Access Verification (Tahap D)

Verifikasi endpoint privat `/api/pengaduan/foto` dan `/api/pengaduan/video` dilakukan melalui test unit handler non-destruktif (`scripts/test-media-storage-hardening.ts`) serta pemeriksaan alur kode aktual:

| Kondisi Pengujian | Status Code / Header | Hasil Verifikasi |
|---|---|---|
| Pengguna belum terautentikasi | `401` | Lulus (`Silakan login`), `storageReads === 0` (tidak menyentuh storage). |
| Pengguna tidak berhak (`MAHASISWA` pengaduan lain / `TEKNISI` tidak ditugaskan) | `403` | Lulus (`Akses ditolak`), diperiksa sebelum menyentuh storage. |
| Role berhak (`ADMIN`, `DOSEN`, `MAHASISWA` pemilik, `TEKNISI` ditugaskan) | `200` | Lulus untuk foto & video penuh. |
| Media tidak ditemukan di DB maupun storage | `404` | Lulus. |
| Path traversal / format path ilegal / mismatch `mediaType` | `400` | Lulus (`pengaduan/../...`, ekstensi terlarang, atau endpoint foto mengakses `VIDEO`). |
| Permintaan video dengan `Range` valid (`bytes=0-7`, `bytes=0-11` fallback Blob) | `206` | Lulus: `Accept-Ranges: bytes`, `Content-Range`, `Content-Length` sesuai slice. |
| Permintaan video dengan `Range` tidak valid / melewati ukuran (`bytes=999999-`, `bytes=-`, `bytes=-0`) | `416` | Lulus: body kosong (`null`) dan header `Content-Range: bytes */<size>`. |
| Cache & MIME security headers | `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` | Lulus pada seluruh respons foto, video, dan error. |
| **Kesiapan runtime pada environment `.env.local`** | **Risiko 500** | Bucket `pengaduan-media` belum ada pada Supabase project `.env.local`; pembacaan dan unggahan ke Supabase akan gagal hingga bucket dibuat. |

---

## 6. Hasil Migration Dry-Run (Tahap E)

Simulasi dry-run read-only dijalankan menggunakan fixture lokal terhadap `buildLegacyMediaCandidates` dan `runLegacyMediaMigrationBatch(..., { mode: "audit" }, ...)` (dengan assertion `writeOps === 0` dan `blobDownloads === 0`):

| # | Skenario Simulasi | Hasil `mode: "audit"` | Penilaian Keamanan / Temuan |
|---:|---|---|---|
| 1 | Media hanya ada di Blob (`cmp-01`) | `outcome: "pending_migration"`, `stillDependentOnVercelBlob` bertambah | Aman, tidak melakukan unduh maupun tulis. |
| 2 | Media sudah ada di Supabase (`cmp-02`) | `outcome: "already_in_supabase"` | Aman dari tulis, namun hanya cek `.info()` tanpa cek baca privat/checksum. |
| 3 | Media ada di kedua storage (`cmp-03`) | `outcome: "already_in_supabase"` | Tidak memverifikasi apakah salinan Blob identik dengan Supabase. |
| 4 | Media tidak ditemukan di kedua storage (`cmp-04`) | `outcome: "failed"` (`Objek tidak ditemukan di Supabase maupun Vercel Blob`) | Akurat saat diproses dalam batch; namun bila berada setelah `limit`, terhitung keliru sebagai `stillDependentOnVercelBlob`. |
| 5 | Upload sebelumnya meninggalkan objek di Supabase sementara DB masih legacy non-canonical (`cmp-05`) | `outcome: "already_in_supabase"` | Tidak memberi sinyal bahwa DB metadata (`Complaint.photoUrl` / `ComplaintMedia`) belum sinkron. |
| 6 | Verifikasi checksum gagal dengan ukuran byte sama (`cmp-06`) | `outcome: "already_in_supabase"` | **Gap dry-run**: `mode: "audit"` tidak mendeteksi korupsi isi jika panjang byte sama. |
| 7 | Metadata ukuran DB tidak cocok (`cmp-07`) | `outcome: "failed"` (`Ukuran objek Supabase tidak cocok dengan metadata`) | Terdeteksi dengan tepat. |
| 8 | Video sumber melebihi batas 20 MB (`cmp-08`) | `outcome: "failed"` (`Ukuran media sumber melebihi batas`) | Terdeteksi sebelum unduh; `maxBatchBytes` divalidasi terpisah pada batch migrasi (`test-media-storage-hardening.ts`). |
| 9 | Cursor ke item berikutnya (`limit: 3`) | `hasMore: true`, `nextCursor: "cmp-03:VIDEO:BEFORE:m-3"`, halaman 2 memproses 5 sisa item | Cursor berjalan deterministik, namun metrik `stillDependentOnVercelBlob` per halaman tidak identik dengan total global. |
| 10 | Audit dijalankan ulang | `deepEqual(fullAudit, rerunAudit)`, `writeOps === 0`, `blobDownloads === 0` | Deterministik dan sepenuhnya non-destruktif. |

---

## 7. Daftar Masalah yang Ditemukan

1. **[KRITIKAL — INFRASTRUKTUR]** Bucket `pengaduan-media` **tidak ada** di Supabase Storage pada project `.env.local` (`Bucket not found`). Dua bucket yang ada (`"siperfa vidio"` dengan limit 10 MB dan `"siperfa galeri"` dengan limit 20 MB) tidak cocok dengan `SUPABASE_STORAGE_BUCKET` default (`"pengaduan-media"`) dan tidak memenuhi seluruh jenis media atau batas 20 MB.
2. **[TINGGI — AKSES AUDIT]** Variabel `BLOB_READ_WRITE_TOKEN` dan `BLOB_STORE_ID` tidak tersedia di workspace lokal, dan database lokal hanya berisi data kosong (`0 complaints`), sehingga inventory media produksi di Vercel Blob dan PostgreSQL produksi **belum terverifikasi**.
3. **[SEDANG — IMPLEMENTASI AUDIT]** `mode: "audit"` di `src/lib/complaint-media-migration.ts` menganggap `.info().exists` + kecocokan `size` sudah cukup sebagai `"Sudah tersedia di Supabase"` tanpa memeriksa readability/checksum, tidak membedakan `AVAILABLE_IN_BOTH`, tidak menandai metadata `ComplaintMedia` yang belum sinkron, dan menghitung sisa item di luar halaman `limit` hanya berdasarkan `!sbInfo.exists`.
4. **[RENDAH — DIAGNOSTIK LEGACY]** Route diagnostik admin lama (`src/app/api/db-prisma-test/route.ts`, `db-network-test/route.ts`, `db-tcp-test/route.ts`) masih memuat label/host TiDB Cloud lama (tidak berdampak pada media storage).

---

## 8. Risiko yang Masih Tersisa

- **Kegagalan upload & read media baru** di lingkungan yang memakai konfigurasi Supabase `.env.local` saat ini hingga bucket privat `pengaduan-media` dibuat dengan batas ukuran minimal 20 MB.
- **Ketidaktahuan status migrasi produksi sesungguhnya** jika database produksi Vercel terpisah dari `.env.local` atau masih memiliki media di Vercel Blob yang belum pernah diaudit.
- **Potensi body limit ~4.5 MB pada Vercel Serverless** untuk unggahan video > 4.5 MB melalui `POST /api/pengaduan` / `POST /api/pengaduan/[id]/dokumentasi` (sementara migrasi server-to-server menangani video hingga 20 MB dengan `maxBatchBytes`).

---

## 9. Status Environment Variable (Section 10)

| Variabel | Status di `.env.local` | Klasifikasi | Bukti Penggunaan Kode / SDK |
|---|---|---|---|
| `BLOB_READ_WRITE_TOKEN` | `UNSET` | **Wajib untuk migrasi & runtime fallback** | Dibaca oleh `@vercel/blob` (`get`, `head`, `list`) saat fallback baca foto/video lama dan migrasi Blob → Supabase. |
| `BLOB_STORE_ID` | `UNSET` | **Digunakan SDK secara tidak langsung** (atau belum dapat dipastikan di Vercel) | Terbukti di `node_modules/@vercel/blob/dist/chunk-VIBDXTF6.js` (`resolveBlobAuth`) untuk membangun URL store bersama `VERCEL_OIDC_TOKEN` pada runtime Vercel. Keberadaan integrasinya di Vercel Dashboard belum dapat diverifikasi dari lokal. |
| `BLOB_WEBHOOK_PUBLIC_KEY` | `UNSET` | **Tidak digunakan** oleh aplikasi (status di Vercel belum dapat dipastikan) | Hanya dipakai `@vercel/blob/client` (`handleUpload` / `verifyCallbackSignature`), yang tidak diimpor di mana pun pada `src/` maupun `scripts/`. |
| `JWT_SECRET` | `UNSET` | **Tidak digunakan** (legacy) | Tidak ada referensi di `src/` atau `scripts/`; sebelumnya dipakai `src/lib/auth.ts` sebelum migrasi ke Supabase Auth. |
| `SUPABASE_STORAGE_BUCKET` | `UNSET` (default `"pengaduan-media"`) | **Wajib selaras dengan bucket nyata** | Dipakai di `src/lib/supabase/storage.ts`. Karena bucket `"pengaduan-media"` belum ada di Supabase Storage, perlu dibuat atau disesuaikan secara eksplisit. |

---

## 10. Hasil Pengujian Non-Destruktif (Section 11)

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| TypeScript check | `npx tsc --noEmit` | Lulus (`exit 0`) |
| Test validasi media | `npm run test:media` | **17/17 lulus** |
| Test hardening storage, Range, fallback & migrasi | `npx tsx scripts/test-media-storage-hardening.ts` | **8/8 lulus** |
| Test otorisasi teknisi | `npm run test:teknisi` | **8/8 lulus** |
| Test kebijakan lintas role | `npm run test:roles` | **5/5 lulus** |
| Test regresi before/after | `npm run test:before-after` | **4/4 lulus** |
| Test bootstrap role akun | `npm run test:account-bootstrap` | **5/5 lulus** |
| Validasi Prisma schema | `DATABASE_URL=... DIRECT_URL=... npx prisma validate` | Valid (`prisma/schema.prisma is valid`) |
| Production build | `npm run build` | Lulus (`Compiled successfully`, `Linting and checking validity of types`, 6/6 static pages) |
| Simulasi dry-run 10 skenario | `npx tsx .../scratch/dry-run-simulation.ts` | Lulus (`DRY-RUN WRITE OPS: 0`, `BLOB DOWNLOADS: 0`) |

---

## 11. Rekomendasi Langkah Berikutnya

1. **Buat bucket privat `pengaduan-media` di Supabase Storage** (`public = false`, `file_size_limit >= 20971520` / 20 MB, izinkan MIME `image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/quicktime`, `video/webm`), dan pastikan tidak ada bucket legacy kosong yang membingungkan (`"siperfa vidio"` / `"siperfa galeri"`) dipakai tanpa sengaja.
2. **Konfirmasikan koneksi & environment variable produksi di Vercel Dashboard**: pastikan apakah produksi memakai database yang berbeda dari `.env.local` serta pastikan `BLOB_READ_WRITE_TOKEN` (dan `BLOB_STORE_ID` bila memakai OIDC) aktif pada environment produksi selama masa transisi.
3. **Jalankan audit read-only pada environment produksi** (`GET /api/admin/migrate-photos?limit=100` sebagai `ADMIN`) setelah bucket `pengaduan-media` dibuat untuk memperoleh angka inventory riil dari database produksi dan Vercel Blob.
4. *(Opsional, setelah tahap audit ini disetujui)* Pertimbangkan menyempurnakan `mode: "audit"` agar juga menandai metadata DB yang belum sinkron (`needsMetadataSync`), mengecek keterbacaan/checksum opsional, dan tidak menghitung item `MISSING_IN_BOTH` sebagai `stillDependentOnVercelBlob` pada halaman `remaining`.
5. **Tunda penonaktifan Vercel Blob** hingga seluruh media yang direferensikan database produksi terbukti `VERIFIED_IN_SUPABASE` dan dapat dibaca melalui `/api/pengaduan/foto` serta `/api/pengaduan/video` (termasuk `206` Range).

---

## 12. Bukti Audit Tidak Melakukan Operasi Tulis

1. **Tidak ada file aplikasi, schema, konfigurasi, atau `.env.local` yang diubah** selama tahap audit ini (hanya menambahkan file laporan ini `docs/storage-migration-readiness-report.md`; skrip inspeksi read-only dijalankan dari direktori scratch terpisah).
2. **Database**: seluruh query yang dijalankan terhadap PostgreSQL hanya menggunakan operasi `SELECT` (`prisma.*.count()` dan `prisma.complaint.findMany()`). Tidak ada `CREATE`, `UPDATE`, `DELETE`, `prisma db push`, atau `prisma migrate`.
3. **Supabase Storage**: hanya menggunakan `listBuckets()`, `getBucket()`, `list()`, `createSignedUrl()`, dan HTTP `GET` read-only. Tidak ada `upload`, `update`, `move`, `copy`, `remove`, atau `createBucket`.
4. **Vercel Blob**: tidak ada `put`, `del`, `copy`, maupun `POST` migrasi yang dijalankan; listing Blob bahkan tidak dijalankan karena token tidak ada di environment lokal.
5. **Migration Dry-Run**: dijalankan murni di memori menggunakan mock/fixture (`writeOps === 0`, `blobDownloads === 0`).
