# Arsip: Sprint 0 sampai 3

> **Arsip.** Semua pekerjaan di sini sudah selesai (November 2026). Isinya dipertahankan sebagai catatan sejarah dan untuk laporan. Pekerjaan yang masih berjalan ada di `../2-pekerjaan.md`.

Prioritas: **M** wajib, **S** sebaiknya, **C** boleh dilewati. Status: `[x]` selesai, `[ ]` tidak dikerjakan. Kode kebutuhan (FR, NFR, EI) merujuk ke SRS.

## Sprint 0: Persiapan (sebelum pertemuan 8)

| Kode | Pekerjaan | Status |
|---|---|---|
| S0-01 | Buat repo GitHub, undang semua anggota, lindungi branch `main` | [x] |
| S0-02 | Siapkan Next.js, Prisma 7, Tailwind, shadcn/ui | [x] |
| S0-03 | `docker-compose.yml` untuk PostgreSQL, `.env.example`, README | [x] |
| S0-04 | Schema Prisma awal dan migrasi pertama | [x] |
| S0-05 | Data contoh untuk pengembangan (seed) | [x] |
| S0-06 | ESLint, format pesan commit, dan template Pull Request | [x] |
| S0-07 | Pastikan semua anggota bisa menjalankan project dari nol | [ ] (dipindah ke `../2-pekerjaan.md`) |

## Sprint 1: Akun, Login, dan Data Master (pertemuan 8–9)

**Tujuan sprint:** Admin bisa login dan mengelola semua data master, dan setiap peran masuk ke halamannya masing-masing.

| Kode | Pekerjaan | Kebutuhan | Prioritas | Status |
|---|---|---|---|---|
| S1-01 | Halaman login. Password disimpan sebagai hash argon2, sesi login disimpan di cookie `httpOnly` | FR-01, NFR-02 | M | [x] |
| S1-02 | Pembatasan akses per peran, diperiksa di server | FR-01, NFR-02 | M | [x] |
| S1-03 | Tampilan dan menu per peran: ramah HP untuk Siswa dan Guru, menu samping untuk Admin | NFR-01 | M | [x] |
| S1-04 | Kelola siswa, termasuk akun dan hubungan ke orang tua | FR-02 | M | [x] |
| S1-05 | Kelola guru dan akun guru | FR-02 | M | [x] |
| S1-06 | Kelola jadwal pelajaran (guru, kelas, hari, jam) | FR-02 | M | [x] |
| S1-07 | Kelola lokasi sekolah (koordinat dan radius) | FR-02 | M | [x] |
| S1-08 | Pemeriksaan isian dengan Zod dan pesan gagal yang jelas | FR-17 | M | [x] |
| S1-09 | Audit log: login, logout, perubahan data master | FR-18, NFR-07 | S | [x] |
| S1-10 | Akun dinonaktifkan, bukan dihapus | FR-02 | S | [x] |
| S1-11 | Impor siswa dari CSV | | C | [x] |

**Selesai jika:** login berfungsi untuk keempat peran, halaman terlindungi sesuai peran, data master bisa dikelola dengan pemeriksaan isian, dan semua kode sudah digabung ke `main` lewat Pull Request.

## Sprint 2: Absensi QR Code dan GPS (pertemuan 10–11)

**Tujuan sprint:** siswa bisa absen masuk dan absen selesai dengan memindai QR dan GPS, dan sistem menentukan Hadir atau Terlambat secara otomatis.

| Kode | Pekerjaan | Kebutuhan | Prioritas | Status |
|---|---|---|---|---|
| S2-01 | Guru memilih kelas dan jadwal, sistem mencocokkan dengan jadwal mengajarnya | FR-03 | M | [x] |
| S2-02 | Buat kode QR, simpan sesi aktif beserta masa berlakunya, tampilkan QR | FR-04 | M | [x] |
| S2-03 | Halaman pindai QR di HP siswa (kamera) | FR-05, EI-02 | M | [x] |
| S2-04 | Ambil koordinat GPS dan akurasinya dari browser, kirim ke server | FR-05 | M | [x] |
| S2-05 | Periksa radius (rumus Haversine) dan akurasi GPS di server | FR-06, NFR-06 | M | [x] |
| S2-06 | Periksa kode QR, jadwal, jam server, dan absen ganda | FR-07, NFR-03 | M | [x] |
| S2-07 | Simpan jam masuk, tentukan Hadir atau Terlambat (batas 5 menit) | FR-08 | M | [x] |
| S2-08 | Absen selesai dan simpan jam selesai | FR-09 | M | [x] |
| S2-09 | Pengajuan izin dan sakit oleh siswa, beserta alur konfirmasinya | FR-11 | M | [x] |
| S2-10 | Riwayat kehadiran siswa | FR-12 | M | [x] |
| S2-11 | Daftar hadir sesi yang dibuka guru | FR-13 | M | [x] |
| S2-12 | Pesan gagal yang sesuai untuk setiap alasan penolakan | FR-17 | M | [x] |
| S2-13 | Penanganan saat absen gagal terkirim (coba lagi, pesan jelas) | NFR-04 | S | [x] |
| S2-14 | Uji di HP sungguhan lewat HTTPS (kamera dan GPS) | EI-02, EI-03 | M | [x] |

**Selesai jika:** alur dari guru membuka sesi sampai siswa absen berjalan di HP sungguhan, semua penolakan (di luar radius, QR kedaluwarsa, absen ganda) sudah diuji, dan ada unit test untuk rumus Haversine dan penentuan status.

## Sprint 3: Dashboard, Rekap, dan Absen Selesai (pertemuan 12–13)

**Tujuan sprint:** sekolah dan orang tua bisa memantau kehadiran, dan sistem menandai siswa yang meninggalkan pelajaran sebelum selesai (tidak absen selesai).

| Kode | Pekerjaan | Kebutuhan | Prioritas | Status |
|---|---|---|---|---|
| S3-01 | Dashboard kehadiran yang diperbarui setiap 5–10 detik untuk Admin dan Guru | FR-15, NFR-05 | M | [x] |
| S3-02 | Rekap dan laporan per periode dan kelas | FR-16 | M | [x] |
| S3-03 | Unduh laporan ke Excel | FR-16 | S | [x] |
| S3-04 | Halaman orang tua: pilih anak dan periode, lihat riwayat | FR-14 | M | [x] |
| S3-05 | ~~Kirim lokasi berkala~~ diganti: absen selesai dibuka setelah 2/3 pelajaran, dengan pemeriksaan GPS | FR-09, FR-10 | M | [x] |
| S3-06 | Tanda "Tidak absen selesai" di daftar hadir, dashboard, laporan, dan Excel | FR-10, FR-16 | M | [x] |
| S3-07 | Waktu tambahan absen selesai (10 menit setelah pelajaran). Absen masuk ditutup saat pelajaran berakhir | FR-10 | S | [x] |
| S3-08 | Aplikasi bisa dipasang di layar utama HP, dan kiriman yang gagal diantrekan untuk dikirim ulang | NFR-04 | S | [x] |
| S3-09 | Cadangan database berkala | NFR-04 | S | [x] |
| S3-10 | Grafik ringkasan di dashboard | FR-15 | C | [ ] (ditunda) |
| S3-11 | Dashboard diperbarui langsung (Server-Sent Events) | NFR-05 | C | [ ] (ditunda) |

**Selesai jika:** dashboard menampilkan data terbaru tanpa dimuat ulang manual, laporan sama dengan isi database, dan aturan keluar area sudah disepakati serta diterapkan.

## Panduan Uji per Sprint

Langkah uji manual setiap sprint ada di `uji-sprint-1.md`, `uji-sprint-2.md`, dan `uji-sprint-3.md` di folder ini. Nomor ujinya (misalnya `L-01`) dipakai di nama tes otomatis.
