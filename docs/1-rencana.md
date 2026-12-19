# Rencana Proyek

Sistem Absensi Digital Siswa SMK Putra Perdana Indonesia, Kelompok 7. Proyek ini memakai metode **Agile Scrum**, yaitu pekerjaan dibagi ke dalam putaran pendek (sprint), dan setiap putaran ditutup dengan demo. Jadwalnya mengikuti SRS bagian 2.6 (pertemuan 8 sampai 14).

## 1. Tujuan dan Lingkup

Membuat aplikasi web untuk absensi siswa. Siswa memindai QR Code di layar guru, lalu sistem memeriksa lokasi HP siswa (GPS) untuk memastikan siswa berada di sekolah. Aplikasi dipakai oleh Admin TU, Guru, Siswa, dan Orang Tua, ditambah Guru BK dan wali kelas dari masukan dosen.

Acuan kebutuhan adalah SRS: 18 kebutuhan fungsional (FR-01 sampai FR-18) dan 8 kebutuhan non-fungsional (NFR-01 sampai NFR-08).

**Pilihan dasar:**
- Aplikasi web untuk semua peran, tanpa aplikasi HP (sesuai NFR-08). Aplikasi Android diusulkan ulang di Sprint 4 (`2-pekerjaan.md` bagian 3).
- Satu kode program untuk tampilan dan server (SvelteKit, TypeScript), dengan database PostgreSQL dan Drizzle. Sampai Desember 2026 aplikasi memakai Next.js dan Prisma; alasan pindahnya ada di D-16 (`3-keputusan.md`).
- Pemantauan keluar area (FR-10) diganti **absen selesai**: siswa memindai QR lagi menjelang akhir pelajaran. Di SRS, FR-10 sudah diganti menjadi absen masuk dan absen pulang (D-23). Alasannya ada di `3-keputusan.md` bagian 3.1.

**Di luar lingkup:** penilaian akademik, penggajian, absen di tempat PKL, dan aplikasi HP (kecuali Sprint 4 disetujui). Tanggal dan tempat PKL tetap dicatat Admin TU supaya siswa PKL tidak dihitung alpa (D-27).

## 2. Jadwal dan Status

| Fase | Pertemuan | Fokus | Hasil yang bisa didemokan | Status |
|---|---|---|---|---|
| Persiapan (Sprint 0) | sebelum 8 | Repo, lingkungan kerja, database | Project berjalan di semua laptop | Selesai, kecuali S0-07 |
| Sprint 1 | 8–9 | Akun, login, data master | Admin bisa login dan mengelola data | Selesai |
| Sprint 2 | 10–11 | Absensi QR Code dan GPS | Siswa bisa absen, guru melihat kehadiran | Selesai |
| Sprint 3 | 12–13 | Dashboard, rekap, absen selesai | Alur lengkap dari sesi sampai laporan | Selesai |
| Masukan dosen | setelah pengujian | Absen manual, wali kelas, Guru BK, dispensasi, kalender | MD-01 sampai MD-10 berjalan | Selesai |
| Perbaikan hasil uji | Desember 2026 | Bug dan saran dari penguji | PU-01 sampai PU-17 | Selesai. PU-18 belum |
| Migrasi ke SvelteKit | 5–6 Desember 2026 | Pindah dari Next.js + Prisma ke SvelteKit + Drizzle (D-16) | Fitur dan tampilan sama, semua tes lulus | Selesai. Pengukuran MG-19 belum |
| Uji "pengguna nakal" | 10–11 Desember 2026 | Mencari celah dengan sengaja | PU-19 | Selesai |
| Iterasi 4 | Desember 2026 | Data master, rekap rapor, alur izin | Langkah 1 sampai 6 | Langkah 1, I4-16, I4-21, dan I4-22 selesai. Sisanya ditunda karena lingkup dibekukan (D-21) |
| Pengujian akhir | 13 | Uji menyeluruh dan perbaikan bug | Tidak ada bug kritis | Selesai. Semua butir uji sudah dijalankan tanpa bug baru, tetapi hasilnya tidak dicatat |
| Sprint 4 (usulan) | menunggu persetujuan | Aplikasi Android Siswa dan Orang Tua | APK dengan geofencing dan notifikasi | Belum disetujui |
| Presentasi | 14 | Demo | Aplikasi terpasang di hosting dan berjalan | Belum |

**Fitur yang sudah jadi:** login dan hak akses, data master, absensi dengan QR dan GPS, QR yang berganti setiap 30 detik, absen selesai, izin dan sakit beserta lampiran surat, dashboard, laporan dan Excel, halaman orang tua, absen manual, wali kelas, Guru BK, dispensasi, kalender sekolah, ganti password, impor siswa per kelas, tahun ajaran dan semester, kelas dan riwayat kelas, kenaikan kelas, guru mapel menandai izin yang tidak jelas, waktu absen selesai yang diatur Admin TU, catatan PKL, absen harian wali kelas (absen pagi dan absen pulang) dengan rekap harian.

**Lingkup dibekukan sejak 11 Desember 2026** (D-21). Sampai demo, tim hanya mengerjakan pengujian, hosting, data demo, revisi SRS, dan perbaikan bug. Fitur baru ditunda.

Rincian pekerjaan yang belum selesai ada di `2-pekerjaan.md`. Pekerjaan yang sudah selesai ada di folder `arsip/`.

## 3. Cara Kerja Tim

### 3.1 Git

- `main` hanya berisi kode yang stabil. Tidak boleh ada perubahan yang langsung dikirim ke `main`.
- Satu fitur, satu branch, misalnya `feat/login`, `feat/scan-qr`, atau `fix/geofence-radius`.
- Perubahan digabung ke `main` lewat Pull Request, dengan minimal satu orang peninjau.
- Awalan pesan commit: `feat:` (fitur), `fix:` (perbaikan), `docs:` (dokumen), `chore:` (perawatan), `test:` (tes).
- Perubahan database dilakukan lewat migrasi Drizzle (`bun run db:generate`) dan diumumkan ke tim, karena memengaruhi database lokal semua anggota.

### 3.2 Ritme Scrum

- **Sprint Planning** (awal sprint): memilih pekerjaan dan menentukan PIC.
- **Check-in singkat** (setiap pertemuan): apa yang sudah dikerjakan, apa yang akan dikerjakan, dan apa kendalanya.
- **Sprint Review** (akhir sprint): demo hasil.
- **Retrospective** (akhir sprint): evaluasi cara kerja.

### 3.3 Kapan Sebuah Pekerjaan Dianggap Selesai

Berlaku untuk semua pekerjaan. Istilah resminya *Definition of Done*.

1. Kode sudah ditinjau dan digabung ke `main` lewat Pull Request.
2. Isian dari pengguna diperiksa di server, bukan hanya di browser.
3. `bun run lint`, `bun run build`, dan seluruh tes lulus.
4. Fitur sudah dicoba oleh orang selain pembuatnya. Butir uji ulang di panduan uji sudah dijalankan, dan hasilnya dicatat.
5. Perbaikan bug punya tes yang gagal sebelum perbaikan dan lulus sesudahnya.
6. Aturan hitungan yang baru (misalnya peserta sesi, hitungan hari rapor, kunci rekap) punya unit test.
7. Halaman yang diubah sudah dicek dengan daftar periksa tampilan di 3.4.
8. Perubahan database disertai migrasi Drizzle (folder `drizzle/`), sudah diumumkan ke tim, dan `5-database.md` diperbarui agar sama dengan `src/lib/server/schema.ts`.
9. `pengujian/panduan-uji.md` punya butir untuk fitur baru. Kotak "Masalah yang sudah diketahui" ikut diperbarui jika ada yang berubah.
10. Dokumen di folder `docs/` diperbarui jika ada perubahan cara pakai atau keputusan.
11. Jika pekerjaan ini menutup satu kelompok pekerjaan (misalnya satu langkah iterasi), rinciannya dipindah ke `arsip/`, dan status di `1-rencana.md` bagian 2 diperbarui. Isi yang masih berlaku (bug yang tersisa, keputusan yang belum diambil, aturan untuk programmer) dipindah dulu ke dokumen aktif. Aturannya ada di `README.md` di folder ini, bagian "Aturan Menulis Dokumen".

### 3.4 Daftar Periksa Tampilan

Pengguna aplikasi ini termasuk guru yang sudah berumur, guru yang memakai HP sambil mengajar, dan Admin TU yang mengisi data ratusan siswa di awal tahun. Setiap halaman dicek dengan daftar ini:

1. **Mudah dibaca.** Isi dan isian minimal 16px. Keterangan minimal 14px. Teks abu-abu tetap cukup kontras (minimal 4.5:1).
2. **Mudah disentuh.** Tombol dan isian di halaman HP (guru, siswa, orang tua) minimal 44px. Tombol berbahaya tidak diletakkan di sebelah tombol yang sering ditekan.
3. **Bahasa sekolah, bukan bahasa program.** Tulis "Semester Ganjil 2026/2027", "Pindah kelas", "Tanpa Keterangan". Hindari istilah seperti "enrollment", "record", "token", atau "ID".
4. **Memilih, bukan mengetik.** Kelas, mapel, jurusan, guru, dan semester dipilih dari daftar. Nilai awal sudah terisi dengan pilihan yang paling mungkin, misalnya semester berjalan atau tanggal hari ini.
5. **Konteks selalu terlihat.** Halaman menyebut semester dan kelas yang sedang ditampilkan, supaya pengguna tidak mengira sedang melihat data tahun lalu.
6. **Pesan berhasil menyebut apa yang terjadi.** Contoh: "Jadwal Basis Data XI RPL 1, Senin 07.00–08.30, disimpan", bukan hanya "Berhasil".
7. **Aksi yang sulit dibatalkan diberi pratinjau dan konfirmasi yang menyebut akibatnya.** Contoh: "30 siswa XI RPL 1 akan dipindah ke XII RPL 1 mulai 13 Juli 2027."
8. **Kesalahan mudah diperbaiki.** Isian tidak hilang saat ada error. Pesan error berada di dekat isiannya dan menyebut cara memperbaikinya, misalnya "Kelas 'XI RPL1' tidak ada. Mungkin maksud Anda XI RPL 1?"
9. **Halaman kosong menunjukkan langkah berikutnya.** Contoh: "Belum ada kelas untuk 2027/2028", diikuti tombol **Tambah kelas**.
10. **Tidak bergantung pada warna saja.** Status selalu punya teks atau ikon.
11. **Tidak bisa terkirim dua kali.** Tombol berubah menjadi "Menyimpan..." dan tidak bisa ditekan lagi.
12. **Pekerjaan harian tidak bertambah langkahnya.** Membuka sesi dan melihat siapa yang belum hadir tidak boleh menjadi lebih panjang karena fitur baru.

**Cara memeriksa:**
- Pembuat fitur mencobanya sendiri sebagai peran itu, dengan cara pakai yang nyata. Contohnya membuka sesi dari HP sambil berdiri, atau mengimpor satu kelas dari file Excel yang disimpan ulang sebagai CSV.
- Buka dengan zoom browser 200%, dan di Android dengan ukuran huruf sistem besar. Tidak boleh ada teks yang terpotong atau tombol yang tertutup.
- Isi form admin hanya dengan keyboard (Tab, Enter, panah).
- Jika memungkinkan, minta satu guru di SMK mencoba alur utama (buka sesi, lihat daftar hadir, konfirmasi izin), lalu catat di bagian mana mereka ragu.

## 4. Risiko

| Risiko | Akibatnya | Cara mencegah atau mengatasi |
|---|---|---|
| GPS kurang akurat di dalam gedung | Siswa yang hadir ditolak | Radius tidak terlalu ketat, batas akurasi bisa diatur, uji langsung di sekolah |
| Lokasi dipalsukan (fake GPS) | Siswa absen dari luar sekolah | QR berlaku per sesi, akurasi GPS diperiksa di server, semua tercatat di audit log. QR yang berganti setiap 30 detik (I4-21) |
| Internet sekolah tidak stabil | Absensi gagal terkirim | Pesan jelas dan tombol coba lagi. Aplikasi bisa dipasang di layar utama HP dan menyimpan kiriman yang gagal untuk dikirim ulang |
| Aplikasi web tidak bisa membaca lokasi saat HP terkunci | Pemantauan keluar area (FR-10) tidak bisa terus-menerus | Diganti absen selesai. Keterbatasan ini dijelaskan ke sekolah dan dosen |
| Kamera dan GPS tidak jalan tanpa HTTPS | Fitur utama tidak jalan | Wajib HTTPS saat uji dan di hosting |
| Perubahan database bentrok antar anggota | Migrasi gagal, waktu terbuang | Perubahan lewat Pull Request dan diumumkan |
| Waktu sempit | Fitur tidak selesai | Pekerjaan wajib (M) didahulukan. Pekerjaan "boleh dilewati" (C) dibuang tanpa ragu |
| Jawaban sekolah berbeda dari nilai sementara | Aturan di aplikasi tidak sesuai sekolah | Angka tata tertib bisa diubah Admin di halaman Pengaturan, tanpa mengubah kode (`3-keputusan.md` bagian 2) |
| Tanggal semester belum pasti | Rekap per semester salah | Data contoh memakai tanggal bawaan (Juli–Desember dan Januari–Juni). Admin mengubahnya di halaman Tahun Ajaran |
| Data siswa di bawah umur | Masalah privasi | Lokasi hanya diperiksa saat absen, data disimpan seminimal mungkin, koordinat dihapus setelah masa simpan (I4-20, ditunda: sampai itu dibuat, koordinat tetap tersimpan) |
| Geofencing tidak andal di HP tertentu (Sprint 4) | Keluar area tidak tercatat atau tercatat terlambat | Diuji dulu di awal sprint (S4-01). Absen selesai tetap berlaku sebagai cadangan |
| Siswa menolak izin lokasi latar belakang (Sprint 4) | Pemantauan tidak berjalan | Penjelasan yang jelas saat meminta izin. Absen selesai tetap berlaku |

## 5. Skenario Pengujian Utama

Dipakai untuk uji menyeluruh (T-01). Langkah uji yang lebih rinci ada di `pengujian/panduan-uji.md`.

| No | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Login dengan akun yang salah | Ditolak dengan pesan yang jelas |
| 2 | Siswa membuka halaman Admin | Ditolak |
| 3 | Guru membuka sesi di luar jadwal mengajarnya | Ditolak |
| 4 | Siswa memindai QR di dalam radius sekolah | Berhasil, status Hadir |
| 5 | Siswa memindai QR lebih dari 5 menit setelah jam mulai pelajaran | Status Terlambat |
| 6 | Siswa memindai QR di luar radius | Ditolak, dengan pesan soal lokasi |
| 7 | Siswa memindai QR dengan akurasi GPS buruk | Ditolak, diminta coba lagi |
| 8 | Siswa memindai QR yang sudah kedaluwarsa | Ditolak |
| 9 | Siswa memindai dua kali di sesi yang sama | Ditolak karena sudah tercatat |
| 10 | Jam di HP siswa diubah | Tidak berpengaruh, karena server memakai jamnya sendiri |
| 11 | Siswa mengajukan izin atau sakit | Status "menunggu", lalu berubah setelah dikonfirmasi |
| 12 | Orang tua mencoba melihat data anak orang lain | Tidak bisa, hanya anak yang terhubung |
| 13 | Siswa absen masuk tetapi tidak absen selesai | Tetap hadir, dengan tanda "Tidak absen selesai" di daftar hadir dan laporan |
| 14 | Admin mengunduh rekap per kelas | Angkanya sama dengan isi database |
| 15 | HP siswa mati, guru mencatat absen manual dengan alasan | Tercatat dengan tanda "Manual" di daftar hadir dan laporan, dan ada di audit log |
| 16 | Siswa mengajukan izin, wali kelasnya mengonfirmasi | Status berubah. Guru lain tidak bisa mengonfirmasi |
| 17 | Dispensasi dibuat untuk beberapa siswa yang ikut lomba | Siswa tidak dihitung alpa pada tanggal itu |
| 18 | Guru membuka sesi pelajaran pada hari libur di kalender | Ditolak |
| 19 | Guru BK membuka daftar siswa perlu perhatian | Berisi siswa yang alpa atau terlambat melewati batas. BK tidak bisa mengubah data absensi |

## 6. Kebutuhan SRS

### 6.1 Kebutuhan yang dicakup setiap tahap

| Tahap | Kebutuhan |
|---|---|
| Sprint 1 | FR-01, FR-02, FR-17, FR-18, NFR-01, NFR-02, NFR-07, NFR-08 |
| Sprint 2 | FR-03 sampai FR-09, FR-11, FR-12, FR-13, FR-17, NFR-03, NFR-04, NFR-06, EI-02 sampai EI-04 |
| Sprint 3 | FR-10, FR-14, FR-15, FR-16, NFR-04, NFR-05 |
| Masukan dosen | FR-02 (wali kelas, akun BK, kalender), FR-11 (konfirmasi oleh wali kelas, dispensasi), FR-13 (absen manual), FR-15, FR-16 (alpa, dispensasi, tanda manual), FR-18 (audit absen manual) |
| Perbaikan hasil uji dan iterasi 4 | FR-01 (ganti password), FR-02 (tahun ajaran, kelas, mapel, riwayat kelas, kenaikan kelas), FR-11 (lampiran surat), FR-16 (hitungan per hari untuk rapor) |

Kedelapan permintaan pihak sekolah di Lampiran SRS sudah tercakup.

### 6.2 Usulan revisi SRS (MD-11)

Dokumen SRS tidak disimpan di repository ini, jadi revisinya dikerjakan terpisah. Usulan perubahannya:

| Bagian SRS | Usulan |
|---|---|
| Kelas pengguna (2.3) | Tambah **Guru BK** (hanya melihat data kehadiran dan menulis catatan tindak lanjut) dan **wali kelas** (guru yang ditetapkan per kelas) |
| FR-01 Login | Pengguna bisa mengganti password sendiri. Siswa hasil impor wajib mengganti password saat login pertama |
| FR-02 Data master | Tambah tahun ajaran dan semester, jurusan, kelas dan wali kelas, mata pelajaran, riwayat kelas (pindah kelas, kenaikan kelas, lulus), akun Guru BK, kalender sekolah, dan batas siswa perlu perhatian |
| FR-09 Jam pulang | Jam pulang dicatat **per pelajaran** lewat absen selesai, bukan sekali sehari saat pulang sekolah |
| FR-10 Keluar area | Sudah diganti menjadi **absen masuk dan absen pulang** (D-23). Di aplikasi, absen pulang bernama absen selesai |
| FR-11 Izin dan sakit | Dikonfirmasi wali kelas, dengan Admin TU sebagai cadangan. Bisa melampirkan surat (wajib untuk sakit 5 hari sekolah atau lebih). Tambah **dispensasi** yang langsung berlaku. Siapa pembuatnya mengikuti D-01 di `3-keputusan.md` |
| FR-13 Daftar hadir | Guru bisa mencatat kehadiran secara manual, dengan alasan, pada hari yang sama, jika QR atau GPS bermasalah |
| FR-16 Rekap | Kolom Dispensasi, Izin menunggu, dan tanda Manual. Persentase = (Hadir + Terlambat + Dispensasi) / jumlah sesi. Hitungan per hari untuk rapor. Kehadiran kegiatan dipisah |
| FR-18 Audit log | Absen manual, pembatalannya, konfirmasi izin, dispensasi, dan perubahan pengaturan tercatat |
| Kebutuhan baru (usulan FR-19) | Kalender sekolah: sesi pelajaran tidak bisa dibuka di hari libur. Kegiatan bisa punya sesi absensi sendiri, dengan lokasi opsional |
| Kebutuhan baru (usulan FR-20) | Guru BK melihat daftar siswa yang alpa atau terlambat melebihi batas, dan mencatat tindak lanjut |
| NFR-04 Backup berkala | Backup memakai `bun run db:backup`. Supaya berkala, perintah ini dijadwalkan di hosting (T-04) |
| NFR-08 Berbasis web | Diubah hanya jika Sprint 4 (aplikasi Android) disetujui |
| Class diagram (3.4) | Tambahan tabel dan kolom ada di `5-database.md` bagian 2 |
| Teknologi (jika SRS menyebut Next.js atau Prisma) | Ganti menjadi SvelteKit dan Drizzle. Database tetap PostgreSQL (D-16) |

## 7. Tempat Aplikasi Dijalankan

| Lingkungan | Untuk apa | Catatan |
|---|---|---|
| Lokal | Pengembangan di laptop | `bun run dev` (alamat http://localhost:5173), database PostgreSQL lewat Docker Compose |
| Docker | Uji di HP, uji bersama, dan demo dari laptop | `docker compose up -d --build`: database, aplikasi production, dan alamat HTTPS sementara lewat Cloudflare quick tunnel (D-30). Alamatnya berganti setiap kali tunnel menyala |
| Demo/produksi | Uji di HP dan presentasi | Wajib HTTPS. Pilihan hosting masih menunggu keputusan (D-13) |

Di hosting, pengaturan rahasia (variabel environment) diisi lewat halaman pengaturan hosting. `AUTH_SECRET` harus dibuat baru, berbeda dari milik laptop.
