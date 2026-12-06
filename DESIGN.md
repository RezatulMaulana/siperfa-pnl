# DESIGN.md — SIPERFA-PNL

> **Dokumen arah desain dan standar implementasi**
> Produk: Sistem Informasi Pengaduan dan Pengelolaan Fasilitas — Politeknik Negeri Lhokseumawe
> Cakupan: landing page, autentikasi, dan aplikasi untuk ADMIN, MAHASISWA, DOSEN, serta TEKNISI
> Arah visual: identitas institusional editorial yang dipadukan dengan kejelasan aplikasi operasional modern
> Bahasa antarmuka utama: Bahasa Indonesia

---

## 1. Tujuan dan cara menggunakan dokumen

Dokumen ini menjadi sumber acuan desain bersama untuk SIPERFA-PNL. Tujuannya bukan membuat setiap halaman terlihat dekoratif, melainkan membangun produk yang terasa **kredibel sebagai layanan kampus, mudah dipahami, dan efisien digunakan**.

Gunakan dokumen ini bersama Agent Skills di `.github/skills/`:

- `designing-frontend-interfaces` untuk arah visual, komposisi, tipografi, warna, dan implementasi antarmuka.
- `designing-user-experience` untuk alur, formulir, validasi, feedback, serta kondisi loading dan kegagalan.
- `building-accessible-interfaces` untuk aksesibilitas, keyboard, screen reader, fokus, kontras, dan kontrol.
- `reviewing-interface-quality` untuk evaluasi akhir dan perbaikan kualitas visual maupun interaksi.

### Aturan prioritas

Jika terdapat konflik, ikuti urutan berikut:

1. Keamanan, privasi, dan otorisasi aplikasi.
2. Kebenaran data, status, dan perilaku backend.
3. Aksesibilitas dan kemampuan menyelesaikan tugas.
4. Konsistensi sistem desain SIPERFA-PNL.
5. Preferensi estetika.

Desain tidak boleh mengubah aturan bisnis, menyamarkan keterbatasan sistem, atau menampilkan informasi yang tidak benar.

## 2. Identitas produk dan pengguna

SIPERFA-PNL membantu sivitas kampus menyampaikan kendala fasilitas dan membantu petugas yang berwenang memantau serta menangani pengaduan.

### Peran pengguna

| Peran | Kebutuhan utama | Prinsip desain |
|---|---|---|
| ADMIN | Mengelola data dan memantau operasional | Ringkasan yang dapat ditindaklanjuti, tabel efisien, kontrol administratif yang jelas |
| MAHASISWA | Membuat dan memantau pengaduan sendiri | Alur sederhana, status mudah dipahami, unggah bukti yang jelas |
| DOSEN | Memantau pengaduan yang memang berada dalam cakupan izinnya | Informasi relevan, filter berguna, batas akses tidak ambigu |
| TEKNISI | Menangani tugas yang ditugaskan | Tampilan ringkas, informasi lokasi dan masalah mudah ditemukan, nyaman digunakan lewat ponsel |

Semua peran menggunakan bahasa visual yang sama, tetapi **tidak harus menggunakan dashboard, metrik, atau susunan halaman yang sama**. Navigasi dan data wajib mengikuti izin aktual dari server. Keberadaan menu dalam dokumen ini bukan pemberian izin akses.

## 3. Prinsip desain inti

1. **Institusional, bukan template korporat.** Identitas kampus harus terasa melalui konteks, fotografi, tipografi, dan bahasa yang autentik—bukan ornamen akademik yang ditempelkan.
2. **Fungsi mendahului dekorasi.** Setiap elemen harus membantu pengguna memahami informasi, memilih tindakan, atau menyelesaikan tugas.
3. **Editorial di halaman publik, operasional di dashboard.** Landing page boleh memiliki komposisi visual yang kuat; dashboard harus mengutamakan pemindaian informasi dan kecepatan kerja.
4. **Hierarki berdasarkan kepentingan.** Tampilkan hal yang paling perlu diketahui atau dilakukan terlebih dahulu.
5. **Satu sistem, kebutuhan berbeda.** Gunakan token dan komponen bersama, tetapi jangan memaksakan layout identik untuk semua peran.
6. **Jujur terhadap data.** Jangan mengarang angka, grafik, testimoni, aktivitas, status, foto fasilitas, atau janji layanan.
7. **Aksesibel sejak awal.** Jangan menjadikan aksesibilitas sebagai tahap kosmetik setelah UI selesai.
8. **Konsisten tanpa monoton.** Konsistensi berasal dari aturan yang sama, bukan mengulang komposisi kartu yang sama pada setiap halaman.
9. **Responsif berdasarkan tugas.** Perubahan layout harus mempertahankan kemampuan pengguna menyelesaikan tugas, bukan sekadar mengecilkan desktop.
10. **Tenang dan terukur.** Gunakan warna, animasi, bayangan, dan aksen hanya ketika memberi makna.

## 4. Arah seni dan karakter visual

### 4.1 Karakter yang ingin dicapai

SIPERFA-PNL harus terasa:

- Resmi dan dapat dipercaya, tanpa terlihat kaku atau seperti portal birokrasi lama.
- Akademis dan editorial pada halaman publik, tanpa meniru identitas universitas lain.
- Modern dan presisi pada area aplikasi, tanpa terlihat seperti template dashboard SaaS generik.
- Hangat dan manusiawi dalam bahasa, tanpa ilustrasi kartun yang tidak relevan.
- Praktis di ponsel, terutama untuk pengguna yang melaporkan masalah dan teknisi yang bekerja di lapangan.

### 4.2 Referensi Harvard: yang diadaptasi dan yang tidak

Screenshot Harvard University yang diberikan merupakan **referensi komposisi**, bukan referensi identitas merek.

Karakter komposisi yang boleh dipelajari:

- Fotografi kampus berukuran besar sebagai pembuka halaman.
- Navigasi sederhana dan tidak mendominasi.
- Headline serif dengan skala dan ruang yang terkontrol.
- Kontras teks yang kuat terhadap gambar.
- Peralihan yang jelas dari hero ke bagian konten terang.
- Garis pemisah tipis dan ritme whitespace yang disengaja.

Jangan menyalin logo, wordmark, slogan, copywriting, susunan halaman secara persis, atau aset milik Harvard. Gunakan identitas resmi PNL/SIPERFA-PNL dan materi visual yang memang diizinkan.

### 4.3 Ciri visual khas SIPERFA-PNL

Bangun kekhasan dari kombinasi berikut:

- Foto nyata lingkungan kampus PNL yang relevan dan memiliki izin penggunaan.
- Palet navy dan maroon yang dipakai secara hemat.
- Serif editorial untuk headline publik; sans-serif yang sangat terbaca untuk antarmuka.
- Garis, grid, dan pembagian ruang yang rapi.
- Bahasa Indonesia yang lugas dan spesifik pada layanan fasilitas kampus.
- Detail operasional yang autentik: lokasi fasilitas, kategori masalah, status, waktu pembaruan, dan langkah penanganan—hanya jika datanya tersedia.

Hindari penggunaan ikon gedung, toga, buku, atau ornamen akademik secara berlebihan sebagai jalan pintas untuk menciptakan kesan kampus.

## 5. Anti-AI-slop: standar kualitas wajib

Bagian ini merupakan standar eksplisit, bukan sekadar preferensi.

### 5.1 Larangan pola generik

Jangan otomatis membuat:

- Hero dengan gradient ungu/biru, glow, blur, dan bentuk abstrak tanpa alasan produk.
- Dashboard yang seluruh isinya berupa grid kartu putih dengan ikon besar dan angka raksasa.
- Setiap bagian menjadi card dengan radius besar dan shadow tebal.
- Badge berwarna untuk hampir setiap label.
- Grafik dekoratif yang tidak menjawab pertanyaan operasional.
- Ilustrasi 3D, blob, orb, glassmorphism, atau efek neon yang tidak berhubungan dengan identitas produk.
- Headline generik seperti “Solusi Cerdas untuk Masa Depan” atau “Revolusi Digital Kampus”.
- Copy yang berulang, terlalu promosi, atau penuh kata sifat tetapi tidak menjelaskan manfaat.
- Tombol, menu, filter, atau kontrol yang terlihat aktif tetapi tidak memiliki fungsi.
- Placeholder avatar, statistik, aktivitas, foto, atau nama yang seolah-olah merupakan data nyata.
- Layout yang sama persis untuk ADMIN, MAHASISWA, DOSEN, dan TEKNISI hanya dengan mengganti judul.

### 5.2 Standar sebelum menambahkan elemen

Sebelum membuat komponen, tanyakan:

1. Informasi atau tugas apa yang dibantu elemen ini?
2. Apakah elemen ini lebih jelas daripada teks atau struktur yang lebih sederhana?
3. Apakah sudah ada komponen yang melakukan fungsi sama?
4. Apakah visual ini sesuai dengan identitas SIPERFA-PNL?
5. Apakah elemen ini tetap berguna pada layar kecil dan dengan keyboard?
6. Apakah kontennya berasal dari data nyata atau jelas ditandai sebagai contoh?

Jika tidak ada jawaban yang kuat, jangan tambahkan elemen tersebut.

### 5.3 Gunakan variasi komposisi yang bermakna

Pilih pola berdasarkan jenis konten:

- Hero editorial untuk pengenalan layanan.
- Formulir fokus untuk autentikasi dan pembuatan pengaduan.
- Tabel untuk pekerjaan administratif yang membutuhkan perbandingan banyak entri.
- Daftar tugas untuk pekerjaan teknisi.
- Timeline untuk riwayat perubahan pengaduan.
- Detail dua kolom untuk menghubungkan informasi masalah dan tindak lanjut.
- Empty state informatif ketika belum ada data.
- Panel ringkasan hanya jika metrik membantu keputusan.

Jangan memaksakan semua konten masuk ke dalam kartu. Gunakan section, heading, divider, tabel, daftar, dan whitespace sebagai struktur utama.

### 5.4 Copywriting anti-slop

- Tulis seperti layanan kampus yang benar-benar digunakan, bukan iklan produk teknologi.
- Utamakan kata kerja konkret: `Buat Pengaduan`, `Lihat Detail`, `Simpan Perubahan`, `Perbarui Status`.
- Jelaskan apa yang terjadi dan apa langkah berikutnya.
- Hindari klaim “real-time”, “otomatis”, “terintegrasi penuh”, atau “paling cepat” jika implementasi tidak membuktikannya.
- Jangan membuat FAQ, testimoni, statistik, atau informasi layanan hanya untuk mengisi ruang.
- Gunakan istilah yang konsisten di seluruh halaman.

### 5.5 Pemeriksaan visual

Sebelum menyelesaikan pekerjaan UI, lakukan review terhadap:

- Apakah halaman memiliki satu fokus utama yang jelas?
- Apakah ada terlalu banyak kartu, badge, border, shadow, atau warna aksen?
- Apakah setiap jarak dan ukuran memiliki ritme yang konsisten?
- Apakah tipografi membentuk hierarki yang nyata?
- Apakah halaman terlihat khas SIPERFA-PNL, bukan hasil template yang belum disesuaikan?
- Apakah informasi penting tetap terbaca tanpa dekorasi?
- Apakah semua kontrol benar-benar berfungsi?

Jika halaman terlihat ramai tetapi tidak lebih informatif, sederhanakan.

## 6. Design tokens

Nilai di bawah adalah **baseline usulan**. Periksa implementasi yang sudah ada sebelum mengubah token. Jangan mengganti sistem styling atau font hanya demi mengikuti contoh ini. Jika token diterapkan, pusatkan dalam satu sumber desain yang konsisten.

### 6.1 Warna

| Token | Nilai awal | Penggunaan |
|---|---|---|
| `--color-navy-900` | `#17243A` | Navigasi, heading kuat, permukaan gelap |
| `--color-navy-800` | `#22334D` | Permukaan gelap sekunder |
| `--color-maroon-700` | `#7D2638` | Aksen institusional dan aksi utama |
| `--color-maroon-800` | `#64202F` | Hover/pressed untuk maroon |
| `--color-paper` | `#F4F4F1` | Latar editorial |
| `--color-surface` | `#FFFFFF` | Formulir dan area konten |
| `--color-ink` | `#242424` | Teks utama |
| `--color-muted` | `#626B75` | Teks sekunder |
| `--color-border` | `#D9DDE2` | Garis dan pemisah |
| `--color-success` | `#237A57` | Keberhasilan |
| `--color-warning` | `#A96512` | Perhatian |
| `--color-danger` | `#B42332` | Kesalahan dan kondisi berisiko |
| `--color-info` | `#28618A` | Informasi |

Aturan penggunaan:

- Navy dan maroon adalah aksen, bukan alasan untuk mewarnai semua permukaan.
- Gunakan latar terang untuk sebagian besar halaman aplikasi.
- Jangan menggunakan maroon sebagai warna semua tombol dan semua link sekaligus.
- Status wajib memiliki label teks atau ikon yang bermakna; warna tidak boleh menjadi satu-satunya pembeda.
- Verifikasi rasio kontras untuk kombinasi aktual. Jangan menganggap pasangan warna otomatis lolos WCAG hanya karena ada di tabel.
- Sediakan state hover, focus, active, disabled, dan error yang tetap terbaca.

### 6.2 Tipografi

Gunakan paling banyak dua keluarga font utama:

- **Display/editorial:** Source Serif 4 atau Literata sebagai kandidat serif.
- **UI/body:** Inter atau Source Sans 3 sebagai kandidat sans-serif.

Periksa font yang sudah digunakan di proyek sebelum menambahkan font baru atau mengubah pemuatan font. Utamakan mekanisme font yang sesuai dengan Next.js dan kondisi lisensi.

Aturan:

- Serif terutama untuk headline landing page dan judul editorial yang memang membutuhkan karakter.
- Gunakan sans-serif untuk navigasi, form, tabel, angka, metadata, dan dashboard.
- Jangan menggunakan serif untuk seluruh label atau tabel.
- Hindari paragraf panjang dengan ukuran terlalu kecil.
- Gunakan sentence case dalam UI Bahasa Indonesia; huruf kapital penuh hanya untuk eyebrow/metadata singkat bila memang membantu.
- Jangan menggunakan banyak variasi weight tanpa fungsi hierarki.

Skala awal, sesuaikan setelah diuji:

| Peran | Ukuran awal |
|---|---:|
| Hero heading | `clamp(2.5rem, 5vw, 4.75rem)` |
| Page heading | `1.75rem–2.25rem` |
| Section heading | `1.25rem–1.5rem` |
| Body | `0.9375rem–1rem` |
| Supporting text | `0.875rem` |
| Metadata | `0.75rem–0.8125rem` |

Metadata tidak boleh menjadi tempat menyembunyikan informasi penting.

### 6.3 Spacing dan grid

Gunakan skala dasar 4px: `4, 8, 12, 16, 24, 32, 48, 64, 80, 96`.

- Landing page: ruang vertikal lebih lega dan lebar teks terkontrol.
- Dashboard: lebih padat, tetapi kelompok informasi harus jelas.
- Formulir: jarak antar-field konsisten; label dan error dekat dengan input terkait.
- Jangan membuat whitespace besar hanya untuk meniru screenshot jika mengorbankan akses ke tindakan utama.
- Batasi panjang baris paragraf agar nyaman dibaca.
- Gunakan grid yang mengikuti kebutuhan konten, bukan jumlah kolom yang sama di semua halaman.

### 6.4 Border, radius, dan elevation

- Utamakan divider dan border tipis daripada shadow tebal.
- Radius kontrol: sekitar 6–8px.
- Radius panel/kartu: sekitar 10–14px.
- Radius besar hanya untuk media atau panel khusus bila komposisinya membutuhkan.
- Shadow dipakai seperlunya untuk menu mengambang, dialog, atau elemen yang benar-benar terangkat.
- Hindari efek glassmorphism sebagai gaya default.
- Tinggi kontrol interaktif umumnya 40–44px atau lebih, dengan target sentuh yang memadai.

## 7. Landing page

### 7.1 Tujuan

Landing page harus menjawab tiga hal dengan cepat:

1. Apa itu SIPERFA-PNL?
2. Masalah apa yang dapat dilaporkan dan bagaimana alurnya?
3. Bagaimana pengguna memulai atau masuk?

Jangan membuat landing page menjadi katalog fitur yang panjang jika pengguna hanya perlu memahami layanan dan memulai pengaduan.

### 7.2 Komposisi yang disarankan

1. **Header:** identitas SIPERFA-PNL, navigasi ringkas, dan tombol masuk.
2. **Hero:** foto kampus PNL yang disetujui, overlay secukupnya, headline editorial, penjelasan singkat, dan CTA utama.
3. **Penjelasan layanan:** ringkasan fungsi dengan bahasa yang konkret.
4. **Alur pengaduan:** tiga langkah sederhana, hanya sesuai proses yang benar-benar berjalan.
5. **Fitur inti:** pengiriman pengaduan, bukti foto/video, pelacakan, dan pembaruan penanganan—sesuaikan dengan implementasi aktif.
6. **Bantuan/FAQ:** hanya pertanyaan yang jawabannya sudah terverifikasi.
7. **Footer:** identitas dan tautan resmi yang telah diverifikasi.

Bagian yang tidak memiliki konten valid harus dihilangkan, bukan diisi konten rekaan.

### 7.3 Hero dan fotografi

- Gunakan foto asli kampus yang relevan, tajam, dan memiliki izin penggunaan.
- Pilih foto dengan ruang visual yang cukup untuk teks; jangan menutupi subjek utama secara tidak perlu.
- Overlay gelap hanya sebesar kebutuhan kontras.
- Pastikan teks tetap terbaca di berbagai ukuran layar.
- Jangan menggunakan foto stok seolah-olah itu kampus PNL.
- Jika foto resmi belum tersedia, gunakan komposisi fallback yang jujur—misalnya bidang warna dan tipografi—bukan gambar kampus palsu.
- Hindari carousel hero otomatis. Satu pesan utama yang kuat lebih baik daripada beberapa slide promosi.

### 7.4 Contoh copy awal

Teks berikut adalah draft yang harus ditinjau sebelum dipublikasikan:

- Eyebrow: `LAYANAN FASILITAS KAMPUS`
- Headline: `Fasilitas kampus lebih terawat, mulai dari satu laporan.`
- Deskripsi: `Sampaikan kendala fasilitas kampus dan pantau proses penanganannya melalui SIPERFA-PNL.`
- CTA utama: `Masuk ke SIPERFA`
- CTA sekunder: `Pelajari alur pengaduan`

Jangan menjanjikan waktu respons, hasil perbaikan, atau ketersediaan petugas yang tidak dijamin oleh kebijakan dan operasional sebenarnya.

## 8. Autentikasi

Login, registrasi, dan pemulihan kata sandi harus satu keluarga visual dengan landing page, tetapi mengutamakan penyelesaian tugas.

### Prinsip layout

- Desktop boleh menggunakan split layout jika panel visual tidak mengganggu fokus form.
- Mobile harus memprioritaskan form; gambar dekoratif boleh dipangkas atau dihilangkan.
- Form memiliki lebar yang nyaman dan tidak melebar memenuhi layar.
- Jangan menempatkan terlalu banyak tautan atau informasi promosi di sekitar form.
- Gunakan label permanen; placeholder bukan pengganti label.

### Kondisi yang harus dirancang

- Default.
- Input tidak valid.
- Sedang mengirim.
- Login gagal.
- Registrasi berhasil.
- Konfirmasi email diperlukan atau sedang menunggu.
- Pemulihan kata sandi.
- Sesi kedaluwarsa.
- Gangguan jaringan atau layanan.

### Perilaku

- Cegah submit berulang saat proses berlangsung.
- Pertahankan input yang aman ketika validasi gagal.
- Tampilkan error yang membantu tanpa membocorkan apakah akun tertentu terdaftar jika kebijakan keamanan tidak mengizinkannya.
- Jangan menampilkan token, secret, ID internal, stack trace, atau detail teknis.
- Jelaskan langkah berikutnya setelah registrasi atau reset kata sandi.
- Password visibility toggle harus memiliki accessible name dan state yang jelas.

## 9. Shell aplikasi dan navigasi

### 9.1 Desktop

Pola dasar:

- Sidebar untuk navigasi utama.
- Area header untuk judul konteks, breadcrumb bila berguna, dan kontrol akun/notifikasi yang benar-benar tersedia.
- Area konten utama dengan lebar yang sesuai jenis tugas.
- Primary action berada dekat dengan judul atau konteks yang membutuhkan tindakan.

Sidebar tidak boleh memuat semua kemungkinan menu. Tampilkan hanya rute yang tersedia dan diizinkan bagi peran tersebut.

### 9.2 Tablet

- Sidebar dapat menjadi drawer atau mode ringkas.
- Jangan memadatkan semua label menjadi ikon tanpa tooltip/accessible name.
- Tabel dapat memakai scroll horizontal yang terkontrol atau representasi daftar bila lebih mudah dipahami.
- Primary action tetap mudah dijangkau.

### 9.3 Mobile

- Gunakan header ringkas dan drawer atau bottom navigation hanya jika jumlah tujuan utama dan pola penggunaan mendukungnya.
- Jangan menampilkan sidebar desktop yang diperkecil begitu saja.
- Susun informasi berdasarkan prioritas tugas.
- Form harus mudah digunakan dengan keyboard virtual.
- Tabel padat dapat berubah menjadi list item yang mempertahankan label dan konteks.
- Hindari horizontal page overflow.

### 9.4 Peta navigasi konseptual

Daftar berikut merupakan kemungkinan struktur, bukan klaim bahwa seluruh fitur telah tersedia:

| Peran | Area navigasi yang mungkin |
|---|---|
| ADMIN | Ringkasan, Pengaduan, Fasilitas, Pengguna, Monitoring Teknisi, Laporan/Riwayat, Pengaturan |
| MAHASISWA | Ringkasan, Buat Pengaduan, Pengaduan Saya, Notifikasi, Profil |
| DOSEN | Ringkasan, Monitoring Pengaduan, Notifikasi, Profil |
| TEKNISI | Ringkasan, Tugas Saya, Detail Penanganan, Riwayat Tugas, Profil |

Sebelum menampilkan item, periksa rute, fitur, dan izin aktual. Jangan membuat halaman placeholder yang terlihat aktif tanpa fungsi.

## 10. Dashboard berdasarkan peran

### 10.1 ADMIN

**Tujuan:** memahami kondisi operasional dan mengambil tindakan administratif.

Prioritas tampilan:

1. Pengaduan yang membutuhkan perhatian atau tindakan.
2. Ringkasan status berdasarkan data nyata.
3. Daftar pengaduan terbaru atau yang berubah.
4. Akses ke pengelolaan fasilitas/pengguna sesuai fitur aktif.
5. Monitoring teknisi dan laporan bila data serta izin tersedia.

Standar:

- Metrik harus menjawab pertanyaan operasional, bukan hanya menghias halaman.
- Grafik hanya ditampilkan jika datanya cukup, rentang waktu jelas, dan pembacaannya membantu keputusan.
- Tabel harus mendukung pencarian/filter/sort/pagination hanya jika fitur tersebut benar-benar ada.
- Aksi destruktif perlu konfirmasi yang menjelaskan dampaknya.
- Jangan membuat semua metrik menjadi kartu besar dengan ikon dekoratif.

### 10.2 MAHASISWA

**Tujuan:** mengirim pengaduan dan memahami perkembangannya.

Prioritas tampilan:

1. Aksi `Buat Pengaduan`.
2. Status pengaduan milik pengguna.
3. Pengaduan terbaru dan pembaruan terakhir.
4. Detail laporan dengan riwayat kronologis.
5. Bukti foto/video melalui akses yang sah.

Standar:

- Jelaskan langkah pengisian dengan bahasa sederhana.
- Tampilkan status dan pembaruan terakhir tanpa mengharuskan pengguna memahami istilah internal.
- Beri konfirmasi setelah pengaduan benar-benar tersimpan.
- Jangan menampilkan data pengaduan pengguna lain.

### 10.3 DOSEN

**Tujuan:** memantau pengaduan yang berada dalam cakupan aksesnya.

Prioritas tampilan:

1. Pengaduan relevan yang dapat diakses.
2. Status dan perkembangan.
3. Filter yang benar-benar membantu pemantauan.
4. Detail dan kronologi penanganan sesuai izin.

Jangan mengasumsikan semua dosen dapat melihat semua pengaduan. Jangan menampilkan data personal atau detail pelapor tanpa dasar izin.

### 10.4 TEKNISI

**Tujuan:** menyelesaikan tugas penanganan secara jelas dan efisien.

Prioritas tampilan:

1. Tugas yang ditugaskan kepada teknisi.
2. Prioritas dan status tugas.
3. Lokasi fasilitas dan deskripsi masalah.
4. Aksi pembaruan progres yang diizinkan.
5. Catatan dan bukti penyelesaian jika didukung sistem.

Standar:

- Optimalkan untuk penggunaan ponsel di lingkungan kampus.
- Aksi utama harus jelas dan tidak mudah salah tekan.
- Informasi lokasi dan masalah tidak boleh tenggelam di antara metrik dekoratif.
- Tampilkan hanya transisi status yang diizinkan backend.

## 11. Pola halaman dan komponen bersama

Bangun atau gunakan kembali komponen berdasarkan kebutuhan nyata:

- **Aksi:** primary, secondary, tertiary/subtle, danger, loading, disabled.
- **Form:** text, email, password, textarea, select, upload.
- **Feedback:** inline error, alert, toast, success, confirmation.
- **Data:** status, priority, table, list, pagination, filter.
- **Struktur:** page header, section, sidebar, top bar, breadcrumb.
- **Overlay:** dialog, dropdown, drawer.
- **Media:** preview foto/video, progress, retry, remove.

### Aturan komponen

- Satu komponen harus memiliki tujuan dan API yang jelas.
- Jangan membuat abstraksi terlalu dini untuk satu penggunaan sederhana.
- Jangan menggandakan komponen yang sama hanya karena digunakan role berbeda.
- Hindari prop boolean yang terlalu banyak dan membuat perilaku komponen sulit dipahami.
- Gunakan variant yang terbatas dan konsisten.
- Icon-only button wajib memiliki nama aksesibel.
- Tombol harus menyatakan aksi yang benar-benar dilakukan.
- Komponen loading, empty, error, dan success harus sesuai konteks, bukan satu ilustrasi generik untuk semua halaman.

## 12. Pengaduan, status, dan prioritas

- Prisma schema, backend/API, dan aturan bisnis aktif adalah sumber kebenaran untuk enum/status.
- Jangan menambahkan status atau transisi hanya demi memperindah alur.
- Gunakan label Bahasa Indonesia yang konsisten.
- Status dan prioritas merupakan dua konsep berbeda dan harus ditampilkan terpisah.
- Setiap status memiliki teks; warna hanya memperkuat makna.
- Tampilkan waktu pembaruan dengan format yang konsisten dan zona waktu yang tepat.
- Timeline harus kronologis dan hanya memuat peristiwa yang benar-benar tercatat.
- Jangan menyamarkan status gagal, tertunda, atau belum ditangani sebagai status positif.

## 13. Upload media dan konten privat

Pengaduan dapat menggunakan beberapa foto dan video. Antarmuka harus mengikuti aturan server, bukan menjadi sumber aturan baru.

Ketentuan yang diketahui dalam arahan proyek:

- Batas ukuran video: **20 MB**.
- Foto dan video dapat ditambahkan lebih dari satu sesuai batas aktual backend.
- Batas jumlah, format MIME, ukuran foto, dan durasi video harus diverifikasi dari implementasi sebelum ditulis sebagai ketentuan UI.

### Pengalaman upload

- Jelaskan format dan batas ukuran sebelum pengguna memilih file.
- Tampilkan nama file, tipe, ukuran, dan preview bila aman.
- Tampilkan progress per file bila proses mendukung pelaporan progress.
- Bedakan status menunggu, mengunggah, berhasil, gagal, dan dibatalkan.
- Sediakan retry atau remove sesuai kemampuan implementasi.
- Jangan mengklaim berhasil sebelum server mengonfirmasi penyimpanan.
- Validasi client membantu pengalaman pengguna; validasi server tetap wajib.
- Cegah preview atau link publik yang membocorkan media privat.

### Privasi dan keamanan

- Jangan menaruh secret Supabase, service role key, atau kredensial di client bundle.
- Jangan mengekspos object path privat sebagai link publik.
- Gunakan mekanisme akses yang diotorisasi, seperti signed URL berumur pendek atau delivery melalui server yang memeriksa izin.
- Pastikan izin akses media mengikuti izin terhadap pengaduannya.
- Jangan menampilkan preview jika pengguna tidak berhak melihat media tersebut.

## 14. Interaksi, feedback, dan motion

- Interaksi harus memberi feedback yang jelas dan tepat waktu.
- Transisi singkat boleh digunakan untuk hover, focus, dropdown, drawer, dan dialog.
- Animasi tidak boleh menghambat penyelesaian tugas.
- Hindari parallax, autoplay, animasi looping, dan motion dekoratif yang tidak menambah pemahaman.
- Hormati `prefers-reduced-motion`.
- Jangan membuat elemen bergerak saat pengguna mencoba membaca atau menekan kontrol.
- Untuk tindakan berisiko, jelaskan konsekuensi dan minta konfirmasi.
- Untuk aksi yang dapat dibatalkan, pertimbangkan undo bila sesuai dengan aturan produk.

## 15. Responsive behavior

Uji setidaknya pada lebar berikut:

| Kategori | Lebar uji |
|---|---:|
| Mobile kecil | 320–375px |
| Mobile besar | 390–430px |
| Tablet | sekitar 768px |
| Laptop | 1280px |
| Desktop lebar | 1440px ke atas |

Kriteria:

- Tidak ada overflow horizontal yang tidak disengaja.
- Form tetap dapat diisi dengan keyboard virtual.
- Tombol utama tidak tertutup navigasi atau viewport.
- Dialog tetap dapat digunakan pada layar pendek.
- Tabel memiliki strategi mobile yang disengaja.
- Gambar hero tetap memiliki crop dan kontras yang baik.
- Dashboard tetap memiliki urutan informasi yang masuk akal ketika ditumpuk.
- Target sentuh memiliki ukuran dan jarak yang memadai.

## 16. Aksesibilitas

Target: WCAG 2.2 AA sejauh relevan dan dapat diterapkan.

- Gunakan landmark dan struktur heading semantik.
- Semua fungsi dapat diakses dengan keyboard.
- Fokus terlihat jelas dan tidak tertutup elemen sticky.
- Input memiliki label, instruksi, dan error yang terhubung secara programatis.
- Error tidak hanya ditandai dengan warna.
- Dialog mengelola fokus, mendukung Escape jika sesuai, dan mengembalikan fokus ke pemicu.
- Menu dan kontrol kustom memiliki pola keyboard yang benar.
- Gambar bermakna memiliki alt text; gambar dekoratif memakai alt kosong.
- Kontras teks dan komponen diperiksa, bukan diperkirakan.
- Hormati pengaturan reduced motion.
- Jangan menonaktifkan zoom browser.
- Status perubahan penting harus diumumkan kepada teknologi bantu bila sesuai.

## 17. Konten dan bahasa

- Bahasa utama: Bahasa Indonesia.
- Gunakan kalimat singkat, jelas, sopan, dan spesifik.
- Gunakan istilah yang sama untuk objek dan tindakan yang sama.
- Hindari jargon teknis untuk pengguna umum.
- Jangan menyalahkan pengguna dalam pesan error.
- Jelaskan penyebab yang diketahui dan tindakan berikutnya.
- Jangan mengarang statistik, testimoni, SLA, nomor kontak, alamat, nama pejabat, fasilitas, atau kebijakan.
- Konten contoh harus diberi label jelas sebagai contoh dan tidak boleh tampil di produksi seolah-olah data nyata.

Contoh label:

- `Buat Pengaduan`
- `Simpan Perubahan`
- `Lihat Detail`
- `Perbarui Status`
- `Coba Lagi`
- `Belum Ada Pengaduan`

## 18. Aturan teknis implementasi

Dokumen desain ini tidak memberi izin untuk mengubah arsitektur.

- Pertahankan Next.js App Router, React, TypeScript, Prisma, dan integrasi Supabase yang sudah ada kecuali ada permintaan terpisah.
- Periksa route, komponen, dependencies, dan pola styling sebelum mengubah UI.
- Gunakan komponen dan token yang sudah ada bila sesuai.
- Jangan menambahkan library hanya untuk efek visual kecil.
- Pisahkan komponen reusable dari komposisi halaman yang spesifik.
- Otorisasi dan pembatasan data harus ditegakkan di server; menyembunyikan menu bukan kontrol akses.
- Jangan pernah mengekspos secret/service key di client atau variabel `NEXT_PUBLIC_`.
- Jangan melonggarkan kebijakan Storage privat demi memudahkan preview.
- Jangan menjalankan migrasi destruktif atau mengubah data database sebagai bagian dari pekerjaan desain.
- Hindari rewrite luas jika perubahan lokal sudah cukup.
- Pertahankan kontrak API dan perilaku yang sudah berjalan.
- Jangan menghapus fitur untuk menyederhanakan tampilan.

## 19. Alur kerja wajib sebelum dan sesudah implementasi

### Sebelum coding

1. Baca `DESIGN.md` dan skill yang relevan.
2. Periksa halaman, route, komponen, token, dan perilaku yang sudah ada.
3. Identifikasi pengguna, tugas utama, data yang tersedia, dan izin.
4. Tentukan hierarchy konten dan state yang dibutuhkan.
5. Pilih pola layout paling sederhana yang memenuhi kebutuhan.
6. Catat asumsi dan hal yang belum diketahui; jangan mengisinya dengan data rekaan.

### Saat coding

1. Lakukan perubahan sekecil mungkin tetapi konsisten.
2. Gunakan komponen bersama bila memang mengurangi duplikasi.
3. Pertahankan semantik HTML dan aksesibilitas.
4. Pastikan setiap tombol, link, filter, dan kontrol mempunyai perilaku nyata.
5. Periksa loading, empty, error, success, disabled, dan permission state yang relevan.
6. Jangan mengubah aturan bisnis tanpa permintaan dan verifikasi.

### Sebelum menyatakan selesai

1. Jalankan lint, typecheck, test, atau build yang tersedia dan relevan.
2. Periksa desktop dan mobile.
3. Uji keyboard dan fokus.
4. Periksa kontras dan label aksesibel.
5. Review menggunakan `reviewing-interface-quality`.
6. Bandingkan hasil dengan bagian anti-AI-slop.
7. Laporkan file yang diubah, pemeriksaan yang dijalankan, hasilnya, dan hal yang belum dapat diverifikasi.

## 20. Checklist penerimaan desain

### Visual
- [ ] Identitas SIPERFA-PNL terasa konsisten dan tidak meniru merek lain.
- [ ] Komposisi memiliki fokus dan hierarki yang jelas.
- [ ] Warna, tipografi, spacing, border, dan radius konsisten.
- [ ] Tidak ada dekorasi generik yang tidak memiliki fungsi.
- [ ] Halaman tidak dipenuhi kartu, badge, gradient, atau shadow tanpa alasan.

### UX dan konten
- [ ] Tugas utama dapat ditemukan dengan cepat.
- [ ] Label dan pesan menggunakan Bahasa Indonesia yang jelas.
- [ ] Semua kontrol memiliki fungsi nyata.
- [ ] Loading, empty, error, success, dan permission state relevan ditangani.
- [ ] Tidak ada data, klaim, statistik, atau foto yang direkayasa.

### Aksesibilitas dan responsif
- [ ] Struktur semantik dan urutan heading benar.
- [ ] Keyboard, fokus, label, dan error dapat digunakan.
- [ ] Kontras diperiksa.
- [ ] Tampilan diuji pada mobile, tablet, dan desktop.
- [ ] Tidak ada overflow horizontal yang tidak disengaja.

### Keamanan dan integritas
- [ ] Data dan tindakan sesuai izin server.
- [ ] Media privat tidak terekspos.
- [ ] Tidak ada secret di client.
- [ ] Perilaku dan kontrak API yang ada tetap terjaga.
- [ ] Tidak ada perubahan data atau migrasi destruktif yang tidak diminta.

## 21. Referensi

Referensi berikut adalah sumber inspirasi untuk dipelajari, bukan template untuk disalin:

- Harvard University — https://www.harvard.edu/
  Referensi komposisi editorial dan penggunaan fotografi kampus.
- Linear — https://linear.app/
  Referensi kejelasan hierarki dan efisiensi aplikasi operasional.
- Atlassian Design System — https://atlassian.design/
  Referensi pola komponen dan interaksi.
- WCAG 2.2 — https://www.w3.org/TR/WCAG22/
  Referensi standar aksesibilitas.

## 22. Perubahan dokumen

Perbarui dokumen ini jika sistem desain berubah secara nyata, misalnya:

- Identitas visual atau token utama berubah.
- Pola navigasi atau layout lintas peran berubah.
- Standar upload atau privasi media berubah.
- Komponen bersama baru menjadi standar.
- Aturan aksesibilitas atau responsive behavior diperbarui.

Jangan memperbarui dokumen hanya untuk mencatat eksperimen visual yang belum disetujui.

---

## Prinsip penutup

**SIPERFA-PNL harus terlihat seperti layanan kampus yang nyata, bukan template AI yang diberi logo kampus.**

Setiap keputusan desain harus membantu pengguna memahami kondisi fasilitas, menyampaikan pengaduan, atau menyelesaikan penanganan dengan lebih jelas, aman, dan efisien.
