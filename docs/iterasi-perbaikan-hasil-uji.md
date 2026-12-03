# Iterasi Perbaikan Hasil Uji

> **Status:** iterasi 1 (PU-01 sampai PU-06) di-merge lewat PR #12 dan iterasi 2 (PU-07 sampai PU-11) lewat PR #13. Uji ulang dan PU-18 masih berjalan. **Iterasi 3 sedang dikerjakan** di branch `feat/iterasi-3-hasil-uji` (PU-12 sampai PU-15 dalam satu branch, D-01 dan D-02 sudah diputuskan, ada migrasi). Iterasi 4 diperluas menjadi rencana tersendiri di `docs/rencana-iterasi-4.md` (branch `feat/iterasi-4-data-master`). Dibuat 3 Desember 2026 dari hasil uji `docs/testing/panduan-uji-semua-fitur.md`. PIC diisi saat Sprint Planning.

Dokumen ini berisi tiket perbaikan dari hasil uji tim. Sumbernya ada lima:

| Sumber | Bagian yang diuji |
|---|---|
| `docs/testing/hasil/2026-12-03/testing-1-login-keamanan.txt` | 1. Login dan Keamanan |
| `docs/testing/hasil/2026-12-03/TcAdminTu.txt` | 2. Admin TU, ditambah 3 catatan bug di awal file |
| `docs/testing/hasil/2026-12-03/Hasil Testing Guru.txt` | 3. Guru |
| `docs/testing/hasil/2026-12-03/testing siswa.txt` | 4. Siswa |
| `docs/testing/panduan-uji-semua-fitur.md` bagian 8 | Masalah yang sudah diketahui sebelum pengujian |

Hasil singkat: sebagian besar butir uji lolos. Ditemukan 2 bug login/logout, 5 masalah konsistensi angka izin, beberapa saran UI/UX, dan 4 hal yang perlu diputuskan tim. Bagian 5 (Orang Tua) sampai 8 (Angka Widget) belum diuji.

## 1. Cara Memakai

- Satu tiket dikerjakan di satu branch, misalnya `fix/pu-01-logout-tab-lain` atau `feat/pu-12-ganti-password`. Sebut ID tiket di judul Pull Request.
- Status: `[ ]` belum, `[~]` sedang dikerjakan, `[x]` selesai dan sudah di-merge.
- Jenis: **Bug** (perilaku salah), **UX** (perilaku benar tetapi membingungkan), **Fitur** (kemampuan baru), **Dok** (dokumen), **Uji** (pengujian yang belum jalan).
- Prioritas: **M** Must, **S** Should, **C** Could. Artinya sama dengan di `docs/planning.md`.
- Tiket yang bergantung pada keputusan (D-xx) jangan dikerjakan sebelum keputusannya disepakati.
- Setiap tiket punya **Uji ulang**: butir di panduan uji yang harus dijalankan lagi setelah perbaikan. Jalankan oleh orang selain pembuatnya.

## 2. Papan Tiket

| ID | Judul | Jenis | Prioritas | Iterasi | Bergantung | PIC | Status |
|---|---|---|---|---|---|---|---|
| PU-01 | Error saat Keluar atau menekan tombol setelah sesi berubah di tab lain | Bug | M | 1 | | | [~] |
| PU-02 | Login macet di "Memproses..." saat berganti akun | Bug | M | 1 | | | [~] |
| PU-03 | Ikon mata untuk melihat password | UX | S | 1 | | | [~] |
| PU-04 | Tampilkan jam batas tepat waktu, bukan hanya "5 menit" | UX | S | 1 | | | [~] |
| PU-05 | Pesan jika `?kelas=` bukan kelas wali | UX | C | 1 | | | [~] |
| PU-06 | Rapikan panduan uji sesuai temuan | Dok | S | 1 | | | [~] |
| PU-07 | Angka Izin/Sakit di dashboard admin dan beranda guru | Bug | M | 2 | | | [~] |
| PU-08 | Beranda siswa menampilkan "Tidak hadir" walaupun izin disetujui | Bug | M | 2 | | | [~] |
| PU-09 | Riwayat siswa menghitung pengajuan, bukan sesi | Bug | S | 2 | | | [~] |
| PU-10 | Izin yang masih menunggu terhitung Alpa di laporan | Bug | S | 2 | D-04 | | [~] |
| PU-11 | Izin di hari tanpa sesi tampil 0 | Bug | S | 2 | D-04 | | [~] |
| PU-12 | Ganti password sendiri | Fitur | S | 3 | | | [~] |
| PU-13 | Input jam jadwal yang lebih mudah | UX | S | 3 | | | [~] |
| PU-14 | Impor siswa lebih mudah (per kelas, template, password awal) | Fitur | S | 3 | D-02, PU-12 | | [~] |
| PU-15 | Aturan pembuat dispensasi | UX | S | 3 | D-01 | | [~] |
| PU-16 | Lampiran foto surat untuk izin/sakit (lanjut di I4-16) | Fitur | C | 4 | D-05 | | [ ] |
| PU-17 | Kelola data kelas (lanjut di I4-03) | Fitur | C | 4 | D-03 | | [ ] |
| PU-18 | Jalankan butir uji yang belum diuji | Uji | M | 1 | | | [ ] |

## 3. Iterasi

| Iterasi | Isi | Tujuan |
|---|---|---|
| 1 | PU-01 sampai PU-06, PU-18 | Bug login/logout beres, penjelasan di layar tidak membingungkan, semua bagian panduan sudah diuji |
| 2 | PU-07 sampai PU-11 | Angka izin sama di semua halaman (bagian 8 panduan uji lulus) |
| 3 | PU-12 sampai PU-15 | Saran penguji yang ukurannya sedang |
| 4 | PU-16, PU-17, diperluas menjadi I4-01 sampai I4-21 | Perubahan besar dengan migrasi. Rencananya di `docs/rencana-iterasi-4.md` |

Keputusan D-01 sampai D-05 (bagian 5) sebaiknya dibahas di awal iterasi 1. Dengan begitu, iterasi 2 sampai 4 tidak tertahan.

## 4. Rincian Tiket

### Iterasi 1: Bug dan Perbaikan Cepat

#### PU-01 Error saat Keluar atau menekan tombol setelah sesi berubah di tab lain (Bug, M)

- **Sumber:** `Hasil Testing Guru.txt`, bagian Kendala.
- **Yang terjadi:** buka dua tab dengan akun yang sama. Tab A klik **Keluar**. Lalu tab B klik **Keluar**, dan muncul *Runtime Error: An unexpected response was received from the server*.
- **Penyebab (sudah dicek):** tombol Keluar adalah server action, yang dikirim sebagai POST ke halaman yang sedang dibuka (`/guru`). Proxy di `src/proxy.ts` tidak menemukan cookie sesi, lalu mengalihkan request ke `/login`. Akibatnya Next.js menerima halaman HTML biasa, padahal yang ditunggu adalah balasan server action.
- **Dampak lebih luas:** semua tombol server action kena masalah yang sama. Contohnya:
  - Siswa membiarkan halaman terbuka sampai sesinya habis setelah 8 jam, lalu menekan tombol.
  - Tab lain sudah login dengan peran berbeda, sehingga proxy mengalihkan ke beranda peran itu.
- **Usulan:** proxy tidak mengalihkan request server action (request dengan header `next-action`). Pemeriksaan sesi untuk action sudah dilakukan `requireRole` di `src/lib/dal.ts`, dan `redirect()` di dalam action ditangani Next.js dengan benar. Logout sendiri tetap aman tanpa sesi.
- **Selesai jika:**
  - Skenario dua tab di atas berakhir di `/login` tanpa error.
  - Tab B (guru) menekan tombol aksi setelah tab A login sebagai siswa, dan diarahkan ke `/siswa` tanpa error.
  - Ada tes E2E untuk skenario dua tab.
- **Uji ulang:** 1.6, 1.7, 2.5.1, ditambah butir baru 1.10 dan 1.11.
- **Dikerjakan:** `src/proxy.ts` meloloskan request ber-header `next-action`. Sudah dicek bahwa semua Server Action selain `login` memanggil `requireRole`/`requireTeacher`. Tes E2E: `e2e/16-hasil-uji-iterasi-1.spec.ts` (PU-01).

#### PU-02 Login macet di "Memproses..." saat berganti akun (Bug, M)

- **Sumber:** `testing-1-login-keamanan.txt` butir 1.4.
- **Yang terjadi:** saat berganti-ganti akun di browser yang sama, tombol Masuk berhenti di "Memproses..." tanpa efek apa pun. Penguji melampirkan pesan *Error Type: Instant* di route `/guru`.
- **Yang sudah diketahui:**
  - Pesan "Instant" adalah peringatan validasi `cacheComponents` yang hanya muncul di mode dev (lihat `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/02-route-segment-config/instant.md`). Peringatan ini muncul sebagai overlay, tetapi belum tentu penyebab login macet.
  - Langkah persis untuk mereproduksi belum diketahui.
- **Langkah:**
  1. Tanyakan ke penguji langkahnya: apakah logout dulu, atau langsung membuka `/login` saat masih login? Akun apa saja, dan berapa tab?
  2. Coba reproduksi di `npm run dev` **dan** `npm run build && npm run start`. Jika hanya terjadi di dev, kemungkinan besar penyebabnya overlay peringatan.
  3. Hilangkan peringatan "Instant" di layout peran (`/guru`, `/admin`, dan lainnya) dengan `<Suspense>` yang tepat. Alternatifnya, beri `export const instant = false` pada layout yang memang harus memeriksa sesi.
  4. Jika ternyata berkaitan dengan proxy, gabungkan perbaikannya dengan PU-01.
- **Selesai jika:** berganti akun 5 kali berturut-turut (admin, guru, siswa, ortu, bk) di satu browser selalu berhasil, dan tidak ada overlay "Instant" di mode dev.
- **Uji ulang:** 1.4, 1.6, ditambah butir baru 1.12.
- **Hasil pemeriksaan (3 Desember 2026):**
  - Peringatan "Instant" muncul di **semua** 46 halaman peran, bukan hanya `/guru`. Penyebabnya, setiap page memanggil `requireRole` tanpa `<Suspense>` di antara layout dan page, jadi navigasi antarhalaman menunggu server. Stack-nya menunjuk ke layout karena `getCurrentUser` di-cache React dan pertama kali dipanggil dari layout.
  - `export const instant = false` di layout tidak berlaku untuk page di bawahnya (sudah dicoba). `loading.tsx` harus ada di setiap folder halaman agar peringatan hilang.
  - Dipilih: `experimental.instantInsights.validationLevel: "manual-warning"` di `next.config.ts`. Pemeriksaan hanya jalan untuk halaman yang memakai `export const instant`. Tidak mengubah perilaku production.
  - Login macet **belum bisa direproduksi**. Di `npm run dev`, berganti akun 9 kali dengan Keluar, 9 kali tanpa Keluar, dengan form login lama di tab lain, dan dengan tombol Back, semuanya berhasil. Di build production, tes E2E berganti 5 akun (dengan dan tanpa Keluar) juga lulus. Dugaan: kompilasi pertama halaman di mode dev yang lambat, atau overlay "Instant" yang menutupi layar. Langkah 1 (tanya penguji) masih perlu dilakukan. Tes E2E untuk berganti akun 5 kali sudah ditambahkan.

#### PU-03 Ikon mata untuk melihat password (UX, S)

- **Sumber:** `TcAdminTu.txt` catatan bug nomor 3.
- **Usulan:** buat satu komponen input password dengan tombol mata (tampilkan/sembunyikan), lalu pakai di:
  - halaman login (`src/app/login/login-form.tsx`);
  - form tambah/ubah password siswa, guru, orang tua, dan Guru BK;
  - form impor CSV;
  - form ganti password (PU-12).
- **Selesai jika:** tombolnya punya `aria-label` yang berganti ("Tampilkan password" / "Sembunyikan password"), bisa dipakai dengan keyboard, dan tidak mengganggu isi otomatis password manager.
- **Uji ulang:** 1.1 sampai 1.4, ditambah butir baru 1.9 dan 2.2.7.
- **Dikerjakan:** komponen `src/components/form/password-input.tsx`, dipakai di form login dan otomatis di semua `TextField type="password"`. Password yang sedang terlihat disembunyikan lagi saat form dikirim. Form ganti password (PU-12) tinggal memakai `TextField type="password"`.

#### PU-04 Tampilkan jam batas tepat waktu (UX, S)

- **Sumber:** `Hasil Testing Guru.txt` butir 3.1.3.
- **Yang terjadi:** penguji mengira siswa yang absen pukul 21.27 seharusnya Hadir, karena absen selesai baru berakhir pukul 21.30. Aturan sebenarnya: Terlambat jika absen masuk **lebih dari 5 menit setelah sesi dibuka** (`config.lateAfterMinutes`). Perilaku sistem sudah benar, tetapi layar tidak menyebut jam batasnya.
- **Usulan:**
  - Halaman sesi guru (`src/app/guru/sesi/[id]/page.tsx`): ganti kalimat "lebih dari 5 menit setelah sesi dibuka" dengan jam pasti, misalnya "Tepat waktu sampai pukul 21.05". Lakukan hal yang sama di halaman sesi admin.
  - Beranda siswa: saat sesi aktif dan siswa belum absen, tampilkan "Absen sebelum pukul 21.05 agar tidak terlambat".
  - Siswa yang berstatus Terlambat melihat "Sesi dibuka 21.00, batas tepat waktu 21.05".
- **Selesai jika:** jam batas tampil di halaman sesi guru, halaman sesi admin, dan beranda siswa, dan nilainya cocok dengan status yang tercatat.
- **Uji ulang:** 3.1.3, 3.1.4, 4.2.1, 4.2.2, ditambah butir baru 4.1.6 dan 4.1.7.
- **Dikerjakan:** jam batas ditampilkan sampai detik (misalnya "21:05:12"), karena aturannya memang dihitung sampai detik dari jam sesi dibuka. Jika hanya jam dan menit, siswa yang absen 21:05:40 dengan batas 21:05:12 akan melihat "21:05" dan bingung kenapa Terlambat. Helper `onTimeDeadline` di `src/lib/attendance/rules.ts` dipakai juga oleh `attendanceStatus`, jadi angka di layar dan status yang tersimpan berasal dari rumus yang sama. Jam batas juga muncul di hasil scan siswa yang Terlambat.
- **Catatan untuk tim (dari audit log data dev):** sesi Basis Data XI RPL 1 tanggal 2 Desember dibuka pukul 20:40:23, ditutup, lalu dibuka lagi pukul 20:48 dan 20:54. Jadwalnya juga diubah beberapa kali sesudah itu, terakhir menjadi 21:11 sampai 21:20. **Buka sesi lagi** tidak mengubah jam sesi dibuka, jadi batas Terlambat sesi itu tetap 20:45:23, dan siswa yang absen 21:18 tercatat Terlambat. Ini kemungkinan besar penjelasan temuan 3.1.3. Sistem berjalan sesuai aturan FR-08, tetapi tim perlu memutuskan apakah membuka sesi lagi atau mengubah jadwal seharusnya menggeser batas Terlambat. Jika ya, itu perubahan aturan dan perlu tiket terpisah.

#### PU-05 Pesan jika `?kelas=` bukan kelas wali (UX, C)

- **Sumber:** `Hasil Testing Guru.txt` butir 3.4.2.
- **Yang terjadi:** penguji mengganti `?kelas=` di alamat `/guru/kelas`, dan halaman diam-diam tetap menampilkan kelas walinya sendiri (`src/app/guru/kelas/page.tsx`). Tidak ada data yang bocor. Halaman riwayat siswa kelas lain (`/guru/kelas/siswa/[id]`) juga sudah benar menolak.
- **Usulan:** jika `kelas` diisi tetapi bukan kelas wali, tampilkan pemberitahuan "Anda bukan wali kelas X. Ditampilkan kelas Y." Alternatifnya, tampilkan "Halaman tidak ditemukan" agar sama dengan halaman riwayat siswa.
- **Uji ulang:** 3.4.2 (dengan kalimat baru dari PU-06), ditambah butir baru 3.4.6.
- **Dikerjakan:** pilihan pertama, pemberitahuan "Anda bukan wali kelas X. Ditampilkan kelas wali Anda, Y." Data kelas X tetap tidak ditampilkan.

#### PU-06 Rapikan panduan uji sesuai temuan (Dok, S)

- **Sumber:** semua file hasil uji.
- **Isi:**
  - Butir 3.4.2: tulis alamat yang harus diubah dengan jelas, misalnya "buka `/guru/kelas/siswa/<id>` untuk siswa kelas XI RPL 2", dan pisahkan dari uji `?kelas=`.
  - Bagian "Aturan penting": tambahkan contoh perhitungan terlambat, misalnya "sesi dibuka 07.00, absen 07.06 = Terlambat", supaya tidak tertukar dengan jam absen selesai.
  - Kotak "Masalah yang sudah diketahui" di bagian 8: kalimat "Di daftar hadir ia masuk 'Belum absen'" sudah tidak sesuai. Daftar hadir sekarang menampilkan badge **Izin menunggu** (`src/lib/attendance/roster.ts`). Cek ulang, lalu perbarui kotak itu setiap kali tiket iterasi 2 selesai.
  - Tambah butir uji untuk fitur baru dari tiket ini: ikon mata, ganti password, dan lainnya.
  - Pindahkan file `.txt` hasil uji ke subfolder, misalnya `docs/testing/hasil/2026-12-03/`, supaya hasil putaran berikutnya tidak bercampur.
- **Dikerjakan:** semua butir di atas. Butir uji baru: 1.9 sampai 1.12, 2.2.7, 3.4.6, 4.1.6, dan 4.1.7. Butir 2.1.5, 3.2.1, dan 4.2.2 diperjelas. Butir untuk ganti password ditambahkan bersama PU-12.

#### PU-18 Jalankan butir uji yang belum diuji (Uji, M)

Butir berikut masih kosong di file hasil uji:

| Butir | Isi | PIC | Status |
|---|---|---|---|
| 2.1.6 | Admin absen manual dari daftar hadir dashboard | | [ ] |
| 3.2.6 | Guru membuka sesi lagi setelah ditutup | | [ ] |
| 3.2.7 | Daftar hadir sesi kemarin tanpa tombol Absen manual | | [ ] |
| 5.1 sampai 5.4 | Orang Tua | | [ ] |
| 6.1 sampai 6.8 | Guru BK | | [ ] |
| 7.1 sampai 7.8 | HP sungguhan (Android dan iPhone) | | [ ] |
| 8.1 sampai 8.9 | Cek angka widget cocok dengan data | | [ ] |

Klarifikasi ke penguji:
- `TcAdminTu.txt` 2.6.1 menulis "jam jadwal pelajaran tidak bisa bentrok berlaku ke semua guru". Apakah ini hanya keterangan bahwa uji lolos, atau ada perilaku yang dianggap salah?
- `Hasil Testing Guru.txt` 3.4.4 menulis "masih membingungkan untuk tampilannya". Bagian layar mana yang membingungkan? Dugaan sementara: guru mapel tidak melihat izin siswa di beranda (lihat PU-07).

### Iterasi 2: Konsistensi Angka Izin

Kelima tiket ini berasal dari kotak "Masalah yang sudah diketahui" di bagian 8 panduan uji, ditambah temuan penguji guru di bagian 3.2 ("izin seorang murid tidak muncul di guru yang sedang mengajar"). Iterasi ini selesai jika semua butir 8.1 sampai 8.9 lulus.

Logika hitung laporan ada di `src/lib/attendance/report.ts` dan `src/lib/attendance/report-rules.ts`. Perbaiki di tempat itu, lalu pakai ulang di halaman lain, supaya angkanya tidak dihitung dengan cara yang berbeda-beda.

**Dikerjakan (ringkasan):** urutan status satu siswa di satu sesi sekarang hanya ada di `report-rules.ts`: `rosterStatus` (daftar hadir, dashboard, beranda siswa) dan `statusFor` (laporan). Keduanya memakai `leaveFor`, yang mendahulukan izin disetujui, lalu izin menunggu, dan mengabaikan yang ditolak. Tes E2E: `e2e/17-hasil-uji-iterasi-2.spec.ts`. Ekspektasi di `e2e/14-reports-parent.spec.ts` (kolom baru) dan `e2e/11-attendance.spec.ts` (riwayat siswa) ikut diperbarui. Unit test baru ada di `report-rules.test.ts`. Panduan uji diperbarui: aturan penting, 2.1.1, 2.1.7, 2.11.1, 2.11.6, 2.11.7, 3.1.4, 3.1.6, 3.2.10, 4.1.8, 4.1.9, 4.3.1, 5.2, 6.1, 8.2, 8.3, 8.10, 8.11, dan kotak masalah yang sudah diketahui.

#### PU-07 Angka Izin/Sakit di dashboard admin dan beranda guru (Bug, M)

- **Sumber:** panduan uji 8.2. `Hasil Testing Guru.txt` bagian 3.2 Keanehan, 3.4.4, dan 3.4.5.
- **Yang terjadi:**
  - Dashboard admin dan kartu jadwal di beranda guru belum punya angka Izin/Sakit. Siswa yang izin ikut dihitung di "x/y hadir" seolah tidak hadir.
  - Guru mapel tidak tahu ada siswa yang izin di pelajarannya, kecuali membuka daftar hadir. Persetujuan izin memang tugas wali kelas (lihat `docs/masukan-dosen.md` bagian 3.4), tetapi guru mapel tetap perlu melihat siapa yang izin.
- **Usulan:**
  - Tambah angka "Izin/Sakit" dan "Izin menunggu" di dashboard admin dan di kartu jadwal guru. Hitung dari ringkasan roster yang sama (`summary.izin`, `MENUNGGU_IZIN`).
  - Siswa yang izin dikeluarkan dari penyebut "x/y hadir", atau ditampilkan terpisah ("20/30 hadir · 2 izin").
  - Di beranda guru yang bukan wali kelas, tambahkan satu kalimat bahwa izin dikonfirmasi wali kelas, beserta nama wali kelasnya.
- **Uji ulang:** 8.1, 8.2, 3.1.4, 3.4.4, ditambah butir baru 2.1.7 dan 3.1.6.
- **Dikerjakan:**
  - `getTodayOverview` (`src/lib/attendance/dashboard.ts`) menghitung `izin` (izin + sakit disetujui), `dispensasi`, dan `menungguIzin` per sesi, hanya untuk siswa peserta sesi yang tidak punya catatan hadir.
  - Dipilih tampilan terpisah: penyebut "x/y hadir" tetap jumlah siswa kelas, lalu di bawahnya "1 izin/sakit · 1 izin menunggu" (komponen `LeaveNote`). Dengan begitu angkanya sama dengan ringkasan daftar hadir.
  - Dashboard admin mendapat kartu **Izin/Sakit** dan **Dispensasi**. Izin menunggu tidak dibuat kartu baru, karena kartu "Izin menunggu" di data master sudah ada (dipakai 8.9). Di tabel sesi, izin menunggu tampil per sesi.
  - Di beranda guru, kartu jadwal kelas yang bukan kelas walinya menampilkan "Izin/sakit kelas X dikonfirmasi oleh wali kelas, Nama" jika ada izin atau izin menunggu.

#### PU-08 Beranda siswa menampilkan "Tidak hadir" walaupun izin disetujui (Bug, M)

- **Sumber:** panduan uji 8.7.
- **Penyebab (sudah dicek):** `src/app/siswa/page.tsx` baris 108 dan 143 selalu memakai `<AttendanceBadge status="BELUM" ended />` untuk pelajaran tanpa catatan absen, tanpa melihat izin.
- **Usulan:** ambil izin/sakit/dispensasi siswa untuk hari itu, lalu tampilkan badge Izin, Sakit, Dispensasi, atau Izin menunggu. Pakai urutan prioritas yang sama dengan `roster.ts`: catatan hadir lebih kuat daripada izin.
- **Uji ulang:** 8.7, 4.1.2, 4.3.3, ditambah butir baru 4.1.8 dan 4.1.9.
- **Dikerjakan:** beranda siswa mengambil izin hari ini (disetujui atau menunggu) dan memakai `rosterStatus`, sehingga kartu pelajaran dan kegiatan menampilkan Izin, Sakit, Dispensasi, atau Izin menunggu. Ini berlaku juga untuk pelajaran yang sesinya belum dibuka. Di atas kartu ada keterangan izin hari ini. Petunjuk "Absen paling lambat pukul ..." disembunyikan untuk siswa yang sedang izin.

#### PU-09 Riwayat siswa menghitung pengajuan, bukan sesi (Bug, S)

- **Sumber:** panduan uji 8.8.
- **Penyebab (sudah dicek):** `src/app/siswa/riwayat/page.tsx` baris 78 menghitung jumlah **baris pengajuan** yang disetujui. Laporan admin, Kelas Saya, BK, dan halaman orang tua menghitung jumlah **sesi**. Satu pengajuan sakit 3 hari tercatat "1" di riwayat siswa, tetapi bisa tercatat "12" di laporan.
- **Usulan:** pakai `getStudentReport` (yang sudah dipakai wali kelas dan orang tua) untuk ringkasan riwayat siswa. Daftar pengajuan tetap ditampilkan terpisah. Satuannya mengikuti keputusan D-04.
- **Uji ulang:** 8.8, 4.3.1.
- **Dikerjakan:** `src/app/siswa/riwayat/page.tsx` memakai `getStudentReport` dan komponen `StudentHistory` yang sama dengan halaman orang tua, wali kelas, BK, dan detail laporan admin, dengan periode satu bulan. Daftar pengajuan tetap tampil terpisah di bagian bawah. Ringkasan lama (`history-summary`) dihapus.

#### PU-10 Izin yang masih menunggu terhitung Alpa di laporan (Bug, S)

- **Sumber:** panduan uji bagian 8, kotak masalah yang sudah diketahui.
- **Yang terjadi:** daftar hadir sudah menampilkan "Izin menunggu", tetapi laporan, Kelas Saya, BK, dan Excel menghitungnya sebagai **Alpa** sampai izin disetujui. Siswa bisa ikut masuk daftar "Perlu Perhatian" BK hanya karena wali kelas belum sempat mengonfirmasi.
- **Usulan (perlu D-04):** tambah kolom "Menunggu" di laporan dan Excel. Izin yang menunggu tidak dihitung Alpa dan tidak dihitung untuk daftar BK. Jika izin ditolak, sesi itu menjadi Alpa.
- **Uji ulang:** 8.3 sampai 8.5, 6.1, ditambah butir baru 2.11.6, 3.2.10, dan 8.10.
- **Dikerjakan:**
  - Status rekap baru `MENUNGGU` ("Izin menunggu"), dengan kolom **Menunggu** di laporan, Kelas Saya, Rekap Kelas BK, dan Excel (kolom "Izin menunggu"). Di ringkasan per siswa, kotak **Izin menunggu** hanya tampil jika ada, beserta penjelasannya.
  - `MENUNGGU` tidak dihitung Alpa, jadi tidak ikut ke daftar Perlu Perhatian BK. Angkanya tetap masuk jumlah sesi, sehingga persentase kehadiran tidak berubah saat izin disetujui atau ditolak. Izin yang ditolak diabaikan, sehingga sesinya menjadi Alpa.
  - Ringkasan daftar hadir sekarang punya "Izin menunggu: n". Siswa itu tidak lagi ikut di "Belum absen"/"Tidak hadir".

#### PU-11 Izin di hari tanpa sesi tampil 0 (Bug, S)

- **Sumber:** panduan uji bagian 8, kotak masalah yang sudah diketahui.
- **Yang terjadi:** izin hanya terhitung jika pada tanggal itu ada sesi yang dibuka. Siswa yang sakit di hari guru lupa membuka sesi tampil 0 sakit.
- **Usulan (perlu D-04):** jika tim memilih hitungan per hari (sesuai rapor, PS-01 di `docs/analisis-perbedaan-sistem.md`), tambah kolom "Hari izin/sakit" yang dihitung dari tanggal pengajuan dan kalender sekolah (dikurangi hari libur). Hitungan per sesi tetap dipakai untuk Kehadiran %.
- **Uji ulang:** 8.3 sampai 8.6, 5.2, ditambah butir baru 2.11.7 dan 8.11.
- **Dikerjakan (D-04 pilihan c):**
  - Kolom **Hari izin** dan **Hari sakit** di laporan, Kelas Saya, Rekap Kelas BK, dan Excel. Di ringkasan per siswa (orang tua, riwayat siswa, detail laporan) ada kalimat "Untuk rapor (per hari): sakit n hari, izin n hari". Hitungan per sesi tidak berubah dan tetap dipakai untuk Kehadiran %.
  - **Hari sekolah** kelas = hari yang ada jadwal pelajaran kelas itu dan bukan hari libur di kalender sekolah, ditambah hari yang memang ada sesi pelajaran kelas itu dibuka. Hitungan dibatasi sampai hari ini, karena izin untuk besok belum terjadi.
  - Hari ketika siswa tetap hadir di salah satu pelajaran tidak dihitung sebagai hari izin. Ini sama dengan aturan per sesi (catatan hadir lebih kuat daripada izin) dan baris "hadir di minimal satu sesi = 1 hari Hadir" di usulan PS-01. Dispensasi tidak dihitung per hari, karena di rapor terhitung hadir.
  - Belum dikerjakan (di luar tiket ini): hari hadir dan hari alpa untuk rapor (PS-01), dan jadwal per tanggal. Hari sekolah memakai jadwal kelas saat ini.

### Iterasi 3: Saran Penguji Ukuran Sedang

**Dikerjakan (ringkasan):** keempat tiket dikerjakan di satu branch. Ada satu migrasi (`users.must_change_password`) yang perlu diumumkan ke tim: jalankan `npx prisma migrate dev` setelah pull. Tes E2E baru ada di `e2e/18-hasil-uji-iterasi-3.spec.ts`. Ekspektasi di `e2e/06-schedules.spec.ts` (dropdown jam), `e2e/09-import.spec.ts` (tanpa isian password, login pertama ke `/akun`), dan `e2e/15-masukan-dosen.spec.ts` (nama pembuat dispensasi) ikut diperbarui. Unit test baru: `account.test.ts`, `student-import.test.ts`, dan `schedule-time.test.ts`. Panduan uji diperbarui: aturan penting, 1.13 sampai 1.16, 2.3, 2.6.1, 2.6.6 sampai 2.6.8, 2.10.3, 2.12.2, dan 3.3.4.

#### PU-12 Ganti password sendiri (Fitur, S)

- **Sumber:** `testing siswa.txt` bagian revisi nomor 1.
- **Usulan:**
  - Satu halaman untuk semua peran, misalnya `/akun`, dengan tautan dari menu pengguna (`src/components/layout/user-menu.tsx`). Halaman ini diperiksa dengan `getCurrentUser`, bukan `requireRole` per peran.
  - Tambahkan `/akun` ke `matcher` di `src/proxy.ts`.
  - Isian: password lama, password baru, ulangi password baru. Aturan panjang password sama dengan form admin. Catat di audit log (`PASSWORD_CHANGED`).
  - Catatan: sesi memakai JWT tanpa tabel sesi, jadi perangkat lain yang sudah login tetap masuk sampai token habis (8 jam). Ini bisa diterima untuk sekarang. Tuliskan di README.
- **Selesai jika:** siswa bisa mengganti password dan login dengan password baru. Password lama yang salah ditolak tanpa mengosongkan isian lain. Ada tes E2E.
- **Uji ulang:** 2.2.4, ditambah butir baru 1.13 sampai 1.16.
- **Dikerjakan:**
  - Halaman `/akun` (`src/app/akun/`) untuk semua peran, diperiksa dengan `requireUser` baru di `src/lib/dal.ts`. Layoutnya mengikuti peran pengguna (sidebar admin/BK, menu bawah guru/siswa/orang tua). Tautan **Ganti password** (ikon kunci di HP) ada di header, di sebelah **Keluar**. `/akun` masuk `matcher` proxy dan hanya butuh sesi, tanpa peran tertentu.
  - Aturan password baru sama dengan form admin (8-100 karakter), ditambah: harus berbeda dari password lama, tidak sama dengan username/NIS, dan ulangi password harus sama (`src/lib/validation/account.ts`, ada unit test).
  - Password lama yang salah dicatat `PASSWORD_CHANGE_FAILED`. Setelah 5 kali dalam 15 menit dikunci, dengan aturan yang sama seperti kunci login. Tujuannya, orang yang memegang HP orang lain yang masih login tidak bisa menebak password lama tanpa batas. Berhasil dicatat `PASSWORD_CHANGED`.
  - Catatan JWT ditulis di README bagian Aturan Bisnis. Untuk mengeluarkan seseorang segera, Admin TU menonaktifkan akunnya (akun nonaktif langsung ditolak di setiap halaman).
  - Tes E2E: `e2e/18-hasil-uji-iterasi-3.spec.ts` (PU-12).

#### PU-13 Input jam jadwal yang lebih mudah (UX, S)

- **Sumber:** `TcAdminTu.txt` catatan bug nomor 1.
- **Yang terjadi:** form jadwal (`src/app/admin/jadwal/schedule-form.tsx`) memakai `<input type="time">`. Tampilannya berbeda di tiap browser dan lambat diisi satu per satu.
- **Langkah:** tanyakan dulu ke penguji bagian mana yang menyulitkan. Usulan yang bisa dipilih:
  - Pilihan **jam pelajaran ke-1, ke-2, dan seterusnya**, yang otomatis mengisi jam mulai dan selesai. Daftar jam pelajaran diatur di Pengaturan, misalnya 1 JP = 45 menit mulai 07.00, dengan jam istirahat.
  - Paling ringan: dropdown jam per 5 menit, ditambah pilihan cepat durasi (1, 2, atau 3 JP) yang mengisi jam selesai.
- **Uji ulang:** 2.6.1 sampai 2.6.4, ditambah butir baru 2.6.6 sampai 2.6.8 dan 2.12.2.
- **Dikerjakan (dipilih 3 Desember 2026: dropdown dan durasi JP, tanpa menunggu jawaban penguji):**
  - Jam mulai dan jam selesai dipilih dari dua dropdown, jam (00-23) dan menit (per 5 menit) (`src/app/admin/jadwal/schedule-time-fields.tsx`). Jam 00-23 tetap lengkap karena uji sering dilakukan malam hari.
  - Tombol **1 JP** sampai **4 JP** mengisi jam selesai. Mengubah jam mulai ikut menggeser jam selesai, sehingga lama pelajaran tetap. Jam selesai tetap bisa diubah manual.
  - Lama 1 JP diatur Admin TU di **Pengaturan** → **Jam pelajaran** (default 45 menit, 20-90), disimpan di `app_settings` dengan key `lesson`. Tanpa migrasi.
  - Form tetap mengirim `startTime`/`endTime` "HH:MM", jadi validasi dan pengecekan bentrok tidak berubah. Jadwal lama yang menitnya bukan kelipatan 5 tetap terbaca di form ubah.
  - Belum dikerjakan: daftar jam pelajaran ke-1, ke-2, dan seterusnya dengan jam istirahat. Form kalender sekolah tetap memakai input jam bawaan browser.

#### PU-14 Impor siswa lebih mudah (Fitur, S)

- **Sumber:** `TcAdminTu.txt` butir 2.3.1 sampai 2.3.3.
- **Permintaan penguji:** impor CSV dengan filter kelas, dan tanpa mengisi password saat impor, supaya wali kelas lebih mudah merekap kelasnya.
- **Usulan (perlu D-02):**
  - Pilih kelas di form impor. File cukup berisi `nis,nama`. Kolom `kelas` tetap boleh ada untuk impor banyak kelas sekaligus.
  - Tombol **Unduh template CSV**.
  - Password awal mengikuti D-02. Jika password awal = NIS, tambah kolom `must_change_password` di `users` (migrasi), lalu arahkan siswa ke halaman ganti password (PU-12) saat login pertama.
  - Tampilkan pratinjau isi file sebelum disimpan.
- **Uji ulang:** 2.3.1 sampai 2.3.3, ditambah butir baru 2.3.4 sampai 2.3.10.
- **Dikerjakan (D-02 pilihan b):**
  - Form impor punya isian **Kelas**. Jika diisi, file cukup berisi `nis,nama`. Kolom `kelas` di file boleh ada, tetapi isinya harus sama dengan kelas yang dipilih (atau kosong), supaya file kelas lain tidak masuk ke kelas yang salah. Jika **Kelas** dikosongkan, kolom `kelas` di file wajib ada (impor banyak kelas sekaligus).
  - Tombol **Unduh template CSV** (`nis,nama`) dan **Template banyak kelas** (`nis,nama,kelas`) dari Route Handler `src/app/admin/siswa/impor/template/route.ts`. Template hanya berisi judul kolom, supaya contoh tidak ikut terimpor.
  - Pratinjau di browser begitu file dipilih: jumlah siswa per kelas, tabel 50 baris pertama, dan baris yang salah. Browser dan Server Action memakai fungsi yang sama (`parseStudentCsv` di `src/lib/validation/student-import.ts`, ada unit test). NIS yang sudah terdaftar baru diperiksa server saat impor.
  - Password awal = NIS. Kolom baru `users.must_change_password` (migrasi `20261202223921_hasil_uji_iterasi_3`) bernilai `true` untuk siswa hasil impor. Login dan `requireRole` mengarahkan pengguna itu ke `/akun` sampai password diganti. Halaman itu tampil tanpa menu.
  - Daftar siswa admin menampilkan badge **Password awal** untuk siswa yang belum login pertama kali. Tombol **Impor CSV** di daftar yang difilter kelas langsung mengisi kelas itu di form impor.
  - Hash argon2 dibuat per siswa (±35 ms per siswa, ±1 detik untuk satu kelas, ±20 detik untuk 1000 baris).
  - Catatan risiko: NIS biasanya diketahui teman sekelas, jadi akun yang belum login pertama kali bisa diambil alih orang lain. Risikonya tidak lebih besar daripada cara lama (satu password awal yang sama untuk semua siswa). Badge **Password awal** membantu wali kelas memastikan semua siswa sudah mengganti password. NIS yang kurang dari 8 digit tetap bisa dipakai login pertama, karena aturan panjang password hanya berlaku untuk password baru.

#### PU-15 Aturan pembuat dispensasi (UX, S)

- **Sumber:** `TcAdminTu.txt` butir 2.10.3 dan `Hasil Testing Guru.txt` bagian 3.3 Keanehan.
- **Yang terjadi:** semua guru bisa membuat dispensasi untuk siswa kelas mana pun (`src/app/guru/dispensasi/page.tsx` hanya memanggil `requireTeacher`). Ini memang sesuai rancangan, karena dispensasi biasanya dibuat guru pembina kegiatan (`docs/riset-birokrasi-absensi.md` bagian 2.5). Namun kedua penguji menganggapnya aneh.
- **Usulan:** kerjakan sesuai D-01. Apa pun pilihannya, wali kelas perlu bisa melihat daftar dispensasi untuk kelasnya beserta nama guru pembuatnya.
- **Uji ulang:** 3.3.1 sampai 3.3.3, 2.10.3, ditambah butir baru 3.3.4.
- **Dikerjakan (D-01 pilihan a):**
  - Semua guru tetap bisa membuat dispensasi untuk siswa kelas mana pun. Halaman dispensasi guru sekarang menjelaskan aturan ini.
  - Wali kelas melihat bagian **Dispensasi siswa kelas X** berisi semua dispensasi siswa kelasnya, termasuk buatan guru lain, beserta nama pembuatnya. Pembatalan tetap hanya oleh pembuat atau Admin TU, jadi di bagian ini wali kelas tidak punya tombol **Batalkan** untuk dispensasi buatan guru lain.
  - "Dibuat oleh" menampilkan nama guru/Admin TU (bukan username), di bawah teks kegiatan agar tetap terlihat di layar HP. Nama diambil lewat helper `userDisplayName` (`src/lib/user-name.ts`), yang juga dipakai `getCurrentUser`.

### Iterasi 4: Perubahan Besar

> Iterasi 4 diperluas dengan usulan dari `docs/analisis-database.md` dan `docs/analisis-perbedaan-sistem.md`. Rencana lengkap, tiket I4-xx, dan keputusan D-06 sampai D-10 ada di `docs/rencana-iterasi-4.md`. PU-16 dilanjutkan di I4-16, PU-17 di I4-03. Rincian di bawah dibiarkan sebagai catatan asal.

#### PU-16 Lampiran foto surat untuk izin/sakit (Fitur, C)

- **Sumber:** `Hasil Testing Guru.txt` bagian Kendala. Sudah tercatat sebagai PS-05 di `docs/analisis-perbedaan-sistem.md` dan DB-16 di `docs/analisis-database.md`.
- **Usulan:**
  - Kolom `attachment_path` di `leave_requests` (migrasi).
  - Jenis file JPG, PNG, atau PDF, maksimal 2 MB. Gambar dikecilkan di browser sebelum diunggah.
  - File hanya bisa dibuka oleh siswa yang bersangkutan, orang tuanya, wali kelasnya, Admin TU, dan Guru BK. Sajikan lewat Route Handler yang memeriksa hak akses, bukan dari folder `public/`.
  - Wajib dilampirkan untuk sakit lebih dari N hari, dengan N diatur Admin (ikut D-05).
- **Bergantung:** D-05 (tempat penyimpanan file).

#### PU-17 Kelola data kelas (Fitur, C)

- **Sumber:** `TcAdminTu.txt` catatan bug nomor 2 ("kelas masih hardcode"). Sudah tercatat sebagai DB-04 di `docs/analisis-database.md`.
- **Kondisi sekarang:** kelas hanya teks di `students.class_name`, `schedules.class_name`, `homerooms.class_name`, dan `school_events.class_names`. Admin "membuat" kelas dengan mengetik nama kelas di form siswa atau jadwal, sehingga salah ketik membuat kelas baru tanpa disadari.
- **Usulan (perlu D-03):** lihat pilihan di D-03. Ikuti "Paket 2: Refaktor data master" di `docs/analisis-database.md` bagian 9, karena perubahan ini menyentuh banyak halaman dan migrasinya perlu diumumkan ke tim.

## 5. Keputusan yang Perlu Disepakati

| ID | Pertanyaan | Pilihan | Usulan | Untuk tiket |
|---|---|---|---|---|
| D-01 | Siapa yang boleh membuat dispensasi? | (a) Semua guru, seperti sekarang. (b) Hanya wali kelas untuk kelasnya, ditambah Admin TU. (c) Semua guru, tetapi perlu disetujui wali kelas | **Disepakati 3 Desember 2026: (a)**, ditambah daftar dispensasi untuk wali kelas dan nama pembuat yang jelas. Guru pembina lomba/OSIS biasanya bukan wali kelas siswanya | PU-15 |
| D-02 | Password awal siswa hasil impor | (a) Diisi admin seperti sekarang. (b) Sama dengan NIS, wajib diganti saat login pertama. (c) Dibuat acak, lalu admin mengunduh daftarnya | **Disepakati 3 Desember 2026: (b)**. Paling mudah untuk admin, dan risikonya ditutup dengan wajib ganti. Perlu PU-12 lebih dulu | PU-14 |
| D-03 | Model data kelas | (a) Versi ringan: tabel `classes` sebagai daftar pilihan, sementara kolom teks tetap. (b) Versi lengkap: refaktor ke relasi `class_id` di semua tabel | **Disepakati 3 Desember 2026: (b)**. Database dev boleh direset, jadi versi lengkap dikerjakan sekalian bersama tahun ajaran (DB-07). Lihat `docs/rencana-iterasi-4.md` | PU-17 |
| D-04 | Izin dihitung per sesi atau per hari? | (a) Per sesi, seperti sekarang. (b) Per hari, seperti di rapor. (c) Keduanya, dengan kolom terpisah | **Disepakati 3 Desember 2026: (c)**. Kehadiran % tetap per sesi, dan rekap untuk rapor per hari (PS-01) | PU-09, PU-10, PU-11 |
| D-05 | Tempat menyimpan file lampiran | (a) Folder di server (volume Docker). (b) Object storage (S3/R2) | Bergantung pada hosting di `docs/planning.md` bagian 9. Jika hosting tidak punya disk permanen, pilih (b) | PU-16 |

## 6. Definition of Done Iterasi

Berlaku tambahan dari Definition of Done umum di `docs/planning.md` bagian 5:

1. Semua butir **Uji ulang** pada tiket sudah dijalankan lagi oleh orang selain pembuatnya, dan hasilnya dicatat di panduan uji.
2. Perbaikan bug punya tes E2E atau unit test yang gagal sebelum perbaikan dan lulus sesudahnya.
3. `npm run lint`, `npm run build`, dan seluruh tes lulus.
4. Kotak "Masalah yang sudah diketahui" di panduan uji diperbarui jika tiketnya menyentuh bagian 8.
5. Tiket yang mengubah schema menyertakan migrasi Prisma dan sudah diumumkan ke tim.
