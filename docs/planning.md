# Perencanaan Pengembangan

Sistem Absensi Digital Siswa SMK Putra Perdana Indonesia, Kelompok 7. Perencanaan ini mengikuti metode **Agile Scrum** dan jadwal pada SRS bagian 2.6 (pertemuan 8 sampai 14).

## 1. Tujuan dan Lingkup

Membangun aplikasi web absensi berbasis QR Code dan validasi GPS untuk empat peran (Admin/TU, Guru, Siswa, Orang Tua) sesuai 18 kebutuhan fungsional (FR-01 sampai FR-18) dan 8 kebutuhan non-fungsional (NFR-01 sampai NFR-08) di SRS.

**Keputusan yang sudah diambil**
- Berbasis web untuk semua peran (tanpa aplikasi mobile native), sesuai NFR-08.
- Satu codebase full-stack TypeScript (Next.js) dengan PostgreSQL dan Prisma.
- Pemantauan lokasi (FR-10) memakai **absen selesai**: siswa scan QR lagi setelah 2/3 jam pelajaran, dengan validasi GPS. Menggantikan rencana awal heartbeat berkala (diputuskan 4 November 2026, lihat bagian 10).

**Di luar lingkup:** penilaian akademik, penggajian, dan aplikasi mobile native.

## 2. Ringkasan Jadwal

| Fase | Pertemuan | Fokus | Hasil yang Dapat Didemokan |
|---|---|---|---|
| Persiapan | sebelum 8 | Setup repo, environment, database, schema | Project berjalan di semua laptop |
| Sprint 1 | 8-9 | Akun, login, data master | Admin bisa login dan mengelola data |
| Sprint 2 | 10-11 | Absensi QR Code dan GPS | Siswa bisa absen, guru melihat kehadiran |
| Sprint 3 | 12-13 | Dashboard, rekap, absen selesai | Alur lengkap dari sesi sampai laporan |
| Pengujian akhir | 13 | Perbaikan bug dan uji menyeluruh | Daftar bug kritis nol |
| Masukan dosen | setelah pengujian | Absen manual, wali kelas, Guru BK, dispensasi, kalender sekolah | Semua item MD-01 sampai MD-11 berjalan (lihat bagian 4) |
| Sprint 4 (usulan) | menunggu persetujuan | Aplikasi mobile Siswa dan Orang Tua | APK Android dengan geofencing dan notifikasi |
| Presentasi | 14 | Demo dan presentasi | Aplikasi ter-deploy dan berjalan |

Setiap sprint berlangsung dua pertemuan dan ditutup dengan **Sprint Review** (demo ke dosen/stakeholder) serta **Sprint Retrospective** (evaluasi cara kerja tim).

## 3. Persiapan (Sprint 0)

| ID | Tugas | PIC | Status |
|---|---|---|---|
| S0-01 | Buat repo GitHub, undang semua anggota, aktifkan proteksi branch `main` | | [x] |
| S0-02 | Setup Next.js, Prisma 7, Tailwind, shadcn/ui | | [x] |
| S0-03 | `docker-compose.yml` PostgreSQL, `.env.example`, README | | [x] |
| S0-04 | Schema Prisma awal dan migrasi pertama (lihat `docs/database.md`) | | [x] |
| S0-05 | Seed data pengembangan | | [x] |
| S0-06 | Konfigurasi ESLint, format commit, dan template Pull Request | | [x] |
| S0-07 | Pastikan semua anggota bisa menjalankan project dari nol | | [ ] |

## 4. Product Backlog per Sprint

Prioritas: **M** Must, **S** Should, **C** Could. PIC diisi saat Sprint Planning.

### Sprint 1: Akun, Login, dan Data Master (pertemuan 8-9)

**Sprint Goal:** Admin dapat login dan mengelola seluruh data master, dan setiap peran masuk ke halamannya masing-masing.

| ID | Tugas | Kebutuhan | Prioritas | PIC | Status |
|---|---|---|---|---|---|
| S1-01 | Halaman login, hash argon2, sesi JWT di cookie `httpOnly` | FR-01, NFR-02 | M | | [x] |
| S1-02 | Guard akses per peran (middleware + pengecekan di server) | FR-01, NFR-02 | M | | [x] |
| S1-03 | Layout dan navigasi per peran (mobile-first Siswa/Guru, sidebar Admin/TU) | NFR-01 | M | | [x] |
| S1-04 | CRUD siswa, termasuk pembuatan akun dan relasi ke orang tua | FR-02 | M | | [x] |
| S1-05 | CRUD guru dan akun guru | FR-02 | M | | [x] |
| S1-06 | CRUD jadwal pelajaran (guru, kelas, hari, jam) | FR-02 | M | | [x] |
| S1-07 | CRUD lokasi sekolah (koordinat dan radius) | FR-02 | M | | [x] |
| S1-08 | Validasi input dengan Zod dan pesan gagal yang jelas | FR-17 | M | | [x] |
| S1-09 | Audit log: login, logout, perubahan data master | FR-18, NFR-07 | S | | [x] |
| S1-10 | Nonaktifkan akun (bukan hapus) | FR-02 | S | | [x] |
| S1-11 | Impor siswa dari CSV | | C | | [x] |

**Definition of Done Sprint 1:** login berfungsi untuk keempat peran, rute terlindungi sesuai peran, CRUD data master berjalan dengan validasi, dan semua kode sudah di-merge ke `main` lewat Pull Request.

### Sprint 2: Absensi QR Code dan GPS (pertemuan 10-11)

**Sprint Goal:** Siswa dapat check-in dan check-out dengan scan QR dan GPS, dan sistem menentukan status Hadir atau Terlambat secara otomatis.

| ID | Tugas | Kebutuhan | Prioritas | PIC | Status |
|---|---|---|---|---|---|
| S2-01 | Guru memilih kelas dan jadwal, sistem mencocokkan dengan jadwal mengajar | FR-03 | M | | [x] |
| S2-02 | Generate token QR, simpan sesi aktif dengan masa berlaku, tampilkan QR Code | FR-04 | M | | [x] |
| S2-03 | Halaman scan QR di perangkat siswa (kamera) | FR-05, EI-02 | M | | [x] |
| S2-04 | Ambil koordinat GPS dan akurasi dari browser, kirim ke server | FR-05 | M | | [x] |
| S2-05 | Validasi geofencing (Haversine) dan akurasi GPS di server | FR-06, NFR-06 | M | | [x] |
| S2-06 | Validasi token QR, jadwal, waktu server, dan duplikasi | FR-07, NFR-03 | M | | [x] |
| S2-07 | Simpan jam masuk, tentukan Hadir/Terlambat (batas 5 menit) | FR-08 | M | | [x] |
| S2-08 | Check-out dan simpan jam pulang | FR-09 | M | | [x] |
| S2-09 | Pengajuan izin/sakit oleh siswa dan alur konfirmasi | FR-11 | M | | [x] |
| S2-10 | Riwayat kehadiran siswa | FR-12 | M | | [x] |
| S2-11 | Daftar kehadiran pada sesi yang dibuka guru | FR-13 | M | | [x] |
| S2-12 | Pesan gagal yang sesuai untuk semua kasus penolakan | FR-17 | M | | [x] |
| S2-13 | Penanganan saat absensi gagal terkirim (coba ulang, pesan jelas) | NFR-04 | S | | [x] |
| S2-14 | Pengujian di HP nyata lewat HTTPS (kamera dan GPS) | EI-02, EI-03 | M | | [x] |

**Definition of Done Sprint 2:** alur guru membuka sesi hingga siswa absen berjalan end-to-end di HP nyata, semua kasus penolakan (di luar radius, QR kedaluwarsa, duplikat) teruji, dan unit test untuk fungsi Haversine serta penentuan status tersedia.

### Sprint 3: Dashboard, Rekap, dan Absen Selesai (pertemuan 12-13)

**Sprint Goal:** Sekolah dan orang tua dapat memantau kehadiran, dan sistem menandai siswa yang meninggalkan pelajaran sebelum selesai (tidak absen selesai).

| ID | Tugas | Kebutuhan | Prioritas | PIC | Status |
|---|---|---|---|---|---|
| S3-01 | Dashboard kehadiran real-time (polling 5-10 detik) untuk Admin/TU dan Guru | FR-15, NFR-05 | M | | [x] |
| S3-02 | Rekap dan laporan per periode dan kelas | FR-16 | M | | [x] |
| S3-03 | Ekspor laporan ke Excel | FR-16 | S | | [x] |
| S3-04 | Halaman orang tua: pilih anak dan periode, lihat riwayat | FR-14 | M | | [x] |
| S3-05 | ~~Heartbeat lokasi~~ diganti: absen selesai dibuka setelah 2/3 pelajaran, divalidasi GPS | FR-09, FR-10 | M | | [x] |
| S3-06 | Tanda "Tidak absen selesai" di daftar hadir, dashboard, laporan, dan Excel | FR-10, FR-16 | M | | [x] |
| S3-07 | Waktu tambahan absen selesai (10 menit setelah pelajaran) dan absen masuk ditutup saat pelajaran berakhir | FR-10 | S | | [x] |
| S3-08 | PWA: install ke home screen dan antrean kirim ulang | NFR-04 | S | | [x] |
| S3-09 | Backup database berkala | NFR-04 | S | | [x] |
| S3-10 | Grafik ringkasan di dashboard | FR-15 | C | | [ ] |
| S3-11 | Upgrade polling ke Server-Sent Events | NFR-05 | C | | [ ] |

**Definition of Done Sprint 3:** dashboard menampilkan data terbaru tanpa muat ulang manual, laporan sesuai data di database, dan aturan keluar area sudah disepakati serta terimplementasi.

### Pengujian dan Perbaikan Akhir (pertemuan 13)

| ID | Tugas | PIC | Status |
|---|---|---|---|
| T-01 | Uji menyeluruh tiap peran memakai skenario di bagian 6 | | [ ] |
| T-02 | Uji di beberapa HP (Android dan iPhone) dan browser | | [ ] |
| T-03 | Perbaikan bug prioritas tinggi | | [ ] |
| T-04 | Deploy ke hosting dengan HTTPS dan database produksi | | [ ] |
| T-05 | Telusuri ulang matriks kebutuhan (SRS Lampiran) terhadap fitur yang jadi | | [ ] |
| T-06 | Siapkan akun dan data demo untuk presentasi | | [ ] |

### Presentasi (pertemuan 14)

- [ ] Skenario demo disusun dan dilatih
- [ ] Slide presentasi selesai
- [ ] Cadangan jika koneksi bermasalah (rekaman layar demo)

### Masukan Dosen setelah Pengujian

Rincian analisis dan alasan setiap usulan ada di `docs/masukan-dosen.md`. Dikerjakan di branch `feat/masukan-dosen` dengan opsi yang disarankan di dokumen tersebut; keputusan yang masih perlu disepakati tim ada di bagian 10.

**Sprint Goal:** absensi tetap tercatat saat QR bermasalah, wali kelas dan Guru BK bisa memantau siswa, dan acara sekolah tidak menghasilkan alpa palsu.

| ID | Tugas | Masukan | Prioritas | PIC | Status |
|---|---|---|---|---|---|
| MD-01 | Absen manual oleh guru di detail sesi, dengan alasan, tanda "Manual" di laporan, dan audit log | 2 | M | | [x] |
| MD-02 | Perhitungan alpa dari sesi yang sudah ditutup, dikurangi izin/sakit/dispensasi yang disetujui | 1, 4 | M | | [x] |
| MD-03 | Tabel `homerooms` dan pengaturan wali kelas di Admin | 4 | M | | [x] |
| MD-04 | Halaman rekap kelas untuk wali kelas | 4 | M | | [x] |
| MD-05 | Konfirmasi izin/sakit oleh wali kelas, Admin TU tetap bisa | 3 | M | | [x] |
| MD-06 | Dispensasi: dibuat guru/wali/Admin TU untuk satu atau banyak siswa | 5 | S | | [x] |
| MD-07 | Kalender sekolah (libur dan kegiatan), sesi pelajaran tidak bisa dibuka di hari libur | 5 | S | | [x] |
| MD-08 | Peran BK dan halaman "Siswa Perlu Perhatian" dengan batas yang bisa diatur | 1 | S | | [x] |
| MD-09 | Sesi kegiatan yang tidak terikat jadwal, dengan lokasi opsional per kegiatan | 5 | C | | [x] |
| MD-10 | Catatan tindak lanjut BK per siswa | 1 | C | | [x] |
| MD-11 | Perbarui SRS, `docs/database.md`, dan keputusan di bagian 10 | semua | M | | [~] SRS belum (dokumen di luar repo), usulan revisi ada di `docs/masukan-dosen.md` bagian 7 |

**Definition of Done:** semua skenario di `docs/testing/testing-masukan-dosen.md` lulus, termasuk `e2e/15-masukan-dosen.spec.ts`; tes lama tetap lulus; migrasi `masukan_dosen` sudah diumumkan ke tim.

### Perbaikan Hasil Uji (Desember 2026)

Tiket perbaikan dari hasil `docs/testing/panduan-uji-semua-fitur.md` (PU-01 sampai PU-18), dibagi dalam 4 iterasi, beserta keputusan yang perlu disepakati (D-01 sampai D-05). Papan tiket dan rinciannya ada di `docs/iterasi-perbaikan-hasil-uji.md`. Status dan PIC diperbarui di dokumen itu, bukan di sini.

### Sprint 4 (usulan): Aplikasi Mobile Siswa dan Orang Tua

> **Status: draf untuk didiskusikan tim dan dikonfirmasi ke dosen.** Aplikasi mobile native saat ini tercatat di luar lingkup dan NFR-08 menyebut berbasis web, sehingga SRS perlu direvisi jika usulan ini disetujui.

**Latar belakang:** aplikasi web tidak bisa membaca lokasi di latar belakang, sehingga FR-10 dipenuhi lewat absen selesai. Kelemahannya, siswa yang pergi sebentar di antara absen masuk dan absen selesai tidak terdeteksi. Aplikasi native bisa memakai **geofencing dari sistem operasi** (Android Geofencing API): HP sendiri yang memberi tahu aplikasi saat siswa keluar atau masuk radius sekolah, tanpa mengirim lokasi tiap menit, sehingga hemat baterai.

**Sprint Goal:** siswa memakai aplikasi Android untuk absen, dan sistem mencatat jika siswa keluar area sekolah selama jam pelajaran. Orang tua menerima notifikasi kehadiran anak.

**Keputusan yang diusulkan**
- **Hanya untuk Siswa dan Orang Tua.** Guru dan Admin/TU tetap memakai web, karena tidak membutuhkan fitur native.
- **Capacitor** untuk membungkus aplikasi web yang sudah ada. UI, backend, dan validasi dipakai ulang. Tidak memakai React Native/Flutter agar UI tidak dibangun dua kali.
- **Android saja (APK).** iOS butuh Mac dan akun Apple Developer berbayar.
- **Absen selesai tetap dipertahankan.** Geofencing menjadi tambahan. Siswa yang menolak izin lokasi latar belakang, atau memakai web, tetap mengikuti alur sekarang.
- Pemantauan lokasi hanya aktif **selama ada pelajaran yang sedang diikuti** (setelah absen masuk sampai absen selesai atau pelajaran berakhir), tidak di luar jam sekolah.

| ID | Tugas | Kebutuhan | Prioritas | PIC | Status |
|---|---|---|---|---|---|
| S4-01 | Spike: uji plugin geofencing Capacitor di HP Android nyata (keluar/masuk radius saat layar terkunci, perilaku penghemat baterai) | FR-10 | M | | [ ] |
| S4-02 | Setup project Capacitor (Android), memuat aplikasi yang sudah di-deploy lewat HTTPS | NFR-08 | M | | [ ] |
| S4-03 | Login di aplikasi dan token perangkat untuk request dari latar belakang (cookie WebView tidak terkirim dari proses native) | FR-01, NFR-02 | M | | [ ] |
| S4-04 | Scan QR dengan kamera native dan GPS native untuk absen masuk dan absen selesai | FR-05, FR-09 | M | | [ ] |
| S4-05 | Alur izin lokasi: penjelasan ke siswa, izin "Selalu", dan tetap berjalan jika ditolak | FR-10 | M | | [ ] |
| S4-06 | Daftarkan geofence saat absen masuk, hapus saat absen selesai atau pelajaran berakhir | FR-10 | M | | [ ] |
| S4-07 | Endpoint server untuk event keluar/masuk area, divalidasi terhadap sesi aktif dan waktu server | FR-10, NFR-03 | M | | [ ] |
| S4-08 | Tanda "Keluar area" (beserta durasi) di daftar hadir guru, dashboard, laporan, Excel, dan halaman orang tua | FR-10, FR-13, FR-16 | M | | [ ] |
| S4-09 | Notifikasi push untuk orang tua: anak hadir, terlambat, keluar area, tidak absen selesai | FR-14 | S | | [ ] |
| S4-10 | Pengingat absen selesai untuk siswa (notifikasi lokal saat jendela dibuka) | FR-09 | S | | [ ] |
| S4-11 | Retensi data lokasi: hapus koordinat lama secara berkala, status kehadiran tetap disimpan | NFR-07 | M | | [ ] |
| S4-12 | Build APK bertanda tangan dan panduan instalasi untuk siswa dan orang tua | | M | | [ ] |
| S4-13 | Uji di beberapa HP Android (termasuk merek dengan penghemat baterai agresif: Xiaomi, Oppo, Vivo) | EI-02, EI-03 | M | | [ ] |

**Definition of Done Sprint 4:** APK terpasang di HP siswa, absen masuk dan absen selesai berjalan dari aplikasi, keluar area saat layar terkunci tercatat di server dan tampil di daftar hadir guru, dan siswa yang memakai web tetap bisa absen seperti sebelumnya.

**Hasil spike S4-01 menentukan kelanjutan:** jika geofencing tidak andal di HP uji (terlambat lebih dari beberapa menit atau mati karena penghemat baterai), S4-06 sampai S4-08 dibatalkan dan aplikasi cukup memberi kamera/GPS native, pengingat, dan notifikasi push.

## 5. Aturan Kerja Tim

**Git**
- `main` hanya berisi kode stabil dan tidak boleh di-push langsung.
- Satu fitur satu branch: `feat/login`, `feat/scan-qr`, `fix/geofence-radius`.
- Gabungkan lewat Pull Request dengan minimal satu reviewer.
- Pesan commit: `feat:`, `fix:`, `docs:`, `chore:`, `test:`.
- Perubahan schema dilakukan lewat migrasi Prisma dan diberi tahu ke seluruh tim, karena memengaruhi database lokal semua anggota.

**Ritme Scrum**
- **Sprint Planning:** awal sprint, memilih item backlog dan menetapkan PIC.
- **Check-in singkat:** setiap pertemuan, tiga pertanyaan: apa yang sudah dikerjakan, apa yang akan dikerjakan, apa kendalanya.
- **Sprint Review:** akhir sprint, demo hasil.
- **Retrospective:** akhir sprint, evaluasi cara kerja dan masukan untuk sprint berikutnya.

**Definition of Done umum (berlaku untuk semua item)**
1. Kode sudah di-review dan di-merge ke `main`.
2. Validasi input dilakukan di server.
3. Tidak ada error pada `npm run lint` dan `npm run build`.
4. Fitur sudah dicoba oleh orang selain pembuatnya.
5. Dokumentasi (README atau `docs/`) diperbarui jika ada perubahan yang memengaruhi cara pakai.

## 6. Skenario Pengujian Utama

| No | Skenario | Hasil yang Diharapkan |
|---|---|---|
| 1 | Login dengan akun salah | Ditolak dengan pesan gagal |
| 2 | Siswa membuka halaman Admin | Akses ditolak |
| 3 | Guru membuka sesi di luar jadwal mengajarnya | Sesi ditolak |
| 4 | Siswa scan QR di dalam radius sekolah | Absensi berhasil, status Hadir |
| 5 | Siswa scan QR lebih dari 5 menit setelah sesi dibuka | Status Terlambat |
| 6 | Siswa scan QR di luar radius | Ditolak, pesan lokasi |
| 7 | Siswa scan QR dengan akurasi GPS buruk | Ditolak, minta coba lagi |
| 8 | Siswa scan QR yang sudah kedaluwarsa | Ditolak |
| 9 | Siswa scan dua kali pada sesi yang sama | Ditolak (duplikat) |
| 10 | Waktu perangkat siswa diubah | Tidak berpengaruh, server memakai waktu sendiri |
| 11 | Siswa mengajukan izin/sakit | Status PENDING, lalu berubah setelah dikonfirmasi |
| 12 | Orang tua melihat anak lain | Tidak bisa, hanya anak yang terhubung |
| 13 | Siswa absen masuk lalu tidak absen selesai | Tetap hadir, ditandai "Tidak absen selesai" di daftar hadir dan laporan |
| 14 | Admin mengunduh rekap per kelas | Data sesuai dengan database |
| 15 | HP siswa mati, guru menandai absen manual dengan alasan | Tercatat dengan tanda "Manual" di daftar hadir dan laporan, ada di audit log |
| 16 | Siswa mengajukan izin, wali kelasnya mengonfirmasi | Status berubah; guru lain tidak bisa mengonfirmasi |
| 17 | Pembina lomba membuat dispensasi untuk beberapa siswa | Siswa tidak dihitung alpa pada tanggal itu |
| 18 | Guru membuka sesi pelajaran pada hari libur di kalender | Ditolak |
| 19 | Guru BK membuka daftar siswa perlu perhatian | Berisi siswa yang alpa/terlambat melewati batas; BK tidak bisa mengubah data absensi |

## 7. Risiko dan Mitigasi

Mengacu pada SRS bagian 3.5, ditambah risiko pelaksanaan proyek.

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Akurasi GPS buruk di dalam gedung | Absensi sah ditolak | Radius tidak terlalu ketat, batas akurasi dikonfigurasi, uji langsung di sekolah |
| Pemalsuan lokasi (fake GPS) | Absen dari luar sekolah | QR kedaluwarsa per sesi, validasi akurasi di server, audit log |
| Koneksi internet sekolah tidak stabil | Absensi gagal terkirim | Pesan jelas dan coba ulang, PWA dengan antrean |
| Pemantauan background tidak mungkin di web | FR-10 tidak bisa real-time | Diganti absen selesai setelah 2/3 pelajaran dengan validasi GPS; keterbatasan dijelaskan ke sekolah dan dosen |
| Kamera/GPS diblokir tanpa HTTPS | Fitur inti tidak jalan | Wajib HTTPS saat uji dan deploy, tunnel HTTPS untuk development |
| Perubahan schema bentrok antar anggota | Migrasi gagal, waktu terbuang | Satu orang memegang schema di awal, perubahan lewat PR dan diumumkan |
| Jadwal sempit (enam pertemuan) | Fitur tidak selesai | Prioritas Must lebih dulu, item Could dibuang tanpa ragu |
| Geofencing tidak andal di HP tertentu (Sprint 4) | Keluar area tidak tercatat atau tercatat terlambat | Spike S4-01 di awal sprint, absen selesai tetap berlaku sebagai cadangan |
| Siswa menolak izin lokasi latar belakang (Sprint 4) | Pemantauan tidak berjalan | Penjelasan yang jelas saat meminta izin, alur absen selesai tetap berlaku |
| Data siswa di bawah umur | Isu privasi | Batasi pelacakan ke jam sekolah, simpan data seminimal mungkin, retensi data lokasi |

## 8. Pemetaan Kebutuhan ke Sprint

| Sprint | Kebutuhan yang Dicakup |
|---|---|
| Sprint 1 | FR-01, FR-02, FR-17, FR-18, NFR-01, NFR-02, NFR-07, NFR-08 |
| Sprint 2 | FR-03 sampai FR-09, FR-11, FR-12, FR-13, FR-17, NFR-03, NFR-04, NFR-06, EI-02 sampai EI-04 |
| Sprint 3 | FR-10, FR-14, FR-15, FR-16, NFR-04, NFR-05 |
| Masukan dosen | FR-02 (wali kelas, akun BK, kalender), FR-11 (konfirmasi oleh wali kelas, dispensasi), FR-13 (absen manual), FR-15, FR-16 (alpa, dispensasi, manual), FR-18 (audit absen manual). Usulan kebutuhan baru ada di `docs/masukan-dosen.md` bagian 7 |

Seluruh 8 permintaan stakeholder pada Lampiran SRS tercakup oleh pemetaan ini.

## 9. Lingkungan Deployment

| Lingkungan | Tujuan | Catatan |
|---|---|---|
| Lokal | Pengembangan | `npm run dev` + PostgreSQL via Docker Compose |
| Demo/Produksi | Uji di HP dan presentasi | Wajib HTTPS. Opsi mudah: Vercel + database terkelola (Neon/Supabase). Opsi mandiri: VPS dengan Docker dan reverse proxy |

Variabel environment di produksi diisi lewat pengaturan hosting, dengan `AUTH_SECRET` baru yang berbeda dari milik development.

## 10. Hal yang Perlu Diputuskan di Awal

- [ ] Pembagian PIC untuk enam anggota (diisi pada Sprint Planning).
- [ ] Pilihan hosting untuk demo.
- [x] Siapa yang mengonfirmasi izin/sakit: ~~**Admin TU** (diputuskan 4 November 2026)~~ diganti **wali kelas, dengan Admin TU sebagai cadangan** sesuai masukan dosen. Guru mata pelajaran lain tidak ikut mengonfirmasi. **Perlu disepakati tim.**
- [x] Aturan "keluar area": **diganti absen selesai** (diputuskan 4 November 2026). Siswa scan QR lagi setelah 2/3 durasi pelajaran (dihitung dari jam mulai jadwal) sampai 10 menit setelah pelajaran berakhir, dengan validasi GPS. Yang tidak absen selesai tetap dihitung hadir dengan tanda "Tidak absen selesai". Alasan: aplikasi web tidak bisa membaca lokasi di latar belakang, heartbeat boros baterai dan banyak menghasilkan status "tidak terpantau" palsu. **Perlu dikonfirmasi ke dosen** karena mengubah cara memenuhi FR-10 di SRS.
- [x] Masa berlaku QR: sampai 10 menit setelah jam pelajaran selesai (untuk absen selesai); guru bisa menutup lebih awal.
- [x] Batas akurasi GPS: 50 m (`MAX_GPS_ACCURACY_M`).
- [x] Check-out (absen selesai): scan QR yang sama dengan validasi lokasi, mulai 2/3 pelajaran sampai 10 menit setelah pelajaran berakhir. Absen masuk ditutup saat pelajaran berakhir.
- [ ] Revisi SRS untuk tambahan struktur database.

**Untuk masukan dosen** (sudah diimplementasikan dengan opsi yang disarankan, menunggu persetujuan tim)
- [x] Batas absen manual: **hari yang sama** dengan sesi (selama sesi aktif maupun setelah ditutup).
- [x] Wali kelas: **versi ringan** (tabel `homerooms`), tanpa refaktor ke model `Class`.
- [x] BK: **peran tersendiri** (`COUNSELOR`), hanya melihat data dan menulis catatan tindak lanjut.
- [x] Batas "siswa perlu perhatian": default **alpa ≥ 3 atau terlambat ≥ 5 dalam 30 hari**, bisa diubah Admin TU di menu Pengaturan.
- [x] Kehadiran kegiatan sekolah: **dicatat terpisah**, tidak memengaruhi rekap pelajaran.
- [x] Dispensasi dihitung **hadir** dalam persentase kehadiran (siswa menjalankan tugas sekolah).
- [x] PKL/Prakerin: **di luar lingkup**; cukup diberi dispensasi untuk periode PKL (maksimal 186 hari per dispensasi).

**Untuk Sprint 4 (usulan aplikasi mobile)**
- [ ] Persetujuan tim dan dosen untuk menambah aplikasi mobile (mengubah lingkup dan NFR-08).
- [ ] Akibat keluar area: hanya ditandai sebagai keterangan, atau mengubah status kehadiran?
- [ ] Berapa lama di luar area baru dicatat (misalnya lebih dari 5 menit), untuk menghindari tanda palsu akibat GPS meleset di tepi radius.
- [ ] Apakah izin lokasi latar belakang wajib bagi siswa, atau sukarela.
- [ ] Lama penyimpanan data lokasi (retensi), misalnya 30 hari.
- [ ] Layanan notifikasi push (misalnya Firebase Cloud Messaging).
- [ ] Hosting sudah ditetapkan dan aplikasi web sudah di-deploy (T-04), karena aplikasi mobile memuat versi yang di-deploy.