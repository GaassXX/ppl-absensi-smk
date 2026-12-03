# Arsip: Perbaikan Hasil Uji (PU-01 sampai PU-17)

> **Arsip.** Perbaikan dari hasil uji tim tanggal 3 Desember 2026. Iterasi 1 digabung lewat PR #12, iterasi 2 lewat PR #13, dan iterasi 3 lewat PR #14. PU-16 dan PU-17 dilanjutkan di iterasi 4 (I4-16 dan I4-03). Yang masih terbuka, yaitu **PU-18** (butir uji yang belum dijalankan) dan pertanyaan untuk penguji, sudah dipindah ke `../2-pekerjaan.md` bagian 2.

## 1. Sumber

| File hasil uji | Bagian yang diuji |
|---|---|
| `../pengujian/hasil/2026-12-03/1-login-keamanan.txt` | 1. Login dan keamanan |
| `../pengujian/hasil/2026-12-03/2-admin-tu.txt` | 2. Admin TU, ditambah 3 catatan bug di awal file |
| `../pengujian/hasil/2026-12-03/3-guru.txt` | 3. Guru |
| `../pengujian/hasil/2026-12-03/4-siswa.txt` | 4. Siswa |
| `../pengujian/panduan-uji.md` bagian 8 | Masalah yang sudah diketahui sebelum pengujian |

Hasil singkat: sebagian besar butir uji lolos. Ditemukan 2 bug login/logout, 5 masalah angka izin yang tidak sama di setiap halaman, beberapa saran tampilan, dan 4 hal yang perlu diputuskan tim. Bagian 5 (Orang Tua) sampai 8 (angka di dashboard) belum diuji.

Jenis tiket: **Bug** (perilaku salah), **UX** (perilaku benar tetapi membingungkan), **Fitur** (kemampuan baru), **Dok** (dokumen), **Uji** (pengujian yang belum dijalankan). **Uji ulang** adalah nomor butir di panduan uji yang harus dijalankan lagi setelah perbaikan.

## 2. Daftar Tiket

| Kode | Judul | Jenis | Prioritas | Iterasi | Status |
|---|---|---|---|---|---|
| PU-01 | Error saat Keluar atau menekan tombol setelah login berubah di tab lain | Bug | M | 1 | Selesai |
| PU-02 | Login macet di "Memproses..." saat berganti akun | Bug | M | 1 | Belum bisa diulang. Pertanyaan ke penguji ada di `../2-pekerjaan.md` |
| PU-03 | Ikon mata untuk melihat password | UX | S | 1 | Selesai |
| PU-04 | Tampilkan jam batas tepat waktu, bukan hanya "5 menit" | UX | S | 1 | Selesai |
| PU-05 | Pesan jika `?kelas=` di alamat bukan kelas wali | UX | C | 1 | Selesai |
| PU-06 | Rapikan panduan uji sesuai temuan | Dok | S | 1 | Selesai |
| PU-07 | Angka Izin/Sakit di dashboard admin dan beranda guru | Bug | M | 2 | Selesai |
| PU-08 | Beranda siswa menampilkan "Tidak hadir" walaupun izin disetujui | Bug | M | 2 | Selesai |
| PU-09 | Riwayat siswa menghitung pengajuan, bukan sesi | Bug | S | 2 | Selesai |
| PU-10 | Izin yang masih menunggu terhitung alpa di laporan | Bug | S | 2 | Selesai |
| PU-11 | Izin di hari tanpa sesi tampil 0 | Bug | S | 2 | Selesai |
| PU-12 | Ganti password sendiri | Fitur | S | 3 | Selesai |
| PU-13 | Isian jam jadwal yang lebih mudah | UX | S | 3 | Selesai |
| PU-14 | Impor siswa lebih mudah (per kelas, template, password awal) | Fitur | S | 3 | Selesai |
| PU-15 | Aturan pembuat dispensasi | UX | S | 3 | Selesai, tetapi diusulkan diubah (D-01) |
| PU-16 | Lampiran foto surat izin dan sakit | Fitur | C | 4 | Dilanjutkan di I4-16 |
| PU-17 | Kelola data kelas | Fitur | C | 4 | Selesai lewat I4-03 |
| PU-18 | Jalankan butir uji yang belum diuji | Uji | M | 1 | Belum, lihat `../2-pekerjaan.md` |

## 3. Rincian

### Iterasi 1: Bug dan Perbaikan Cepat

#### PU-01 Error saat Keluar atau menekan tombol setelah login berubah di tab lain (Bug, M)

- **Sumber:** `3-guru.txt`, bagian Kendala.
- **Masalahnya:** buka dua tab dengan akun yang sama. Tab A menekan **Keluar**, lalu tab B menekan **Keluar**. Muncul layar error *Runtime Error: An unexpected response was received from the server*. Hal yang sama terjadi pada semua tombol aksi, misalnya jika halaman dibiarkan terbuka sampai login habis (8 jam), atau jika tab lain sudah login dengan peran berbeda.
- **Penyebabnya:** tombol aksi dikirim ke server sebagai permintaan khusus. Pemeriksa login di `src/proxy.ts` tidak menemukan login, lalu mengalihkan permintaan itu ke halaman `/login`. Browser menerima halaman biasa, padahal yang ditunggu adalah jawaban aksi.
- **Yang dikerjakan:** `src/proxy.ts` tidak lagi mengalihkan permintaan aksi (ber-header `next-action`). Setiap aksi sudah memeriksa login sendiri lewat `requireRole`/`requireTeacher`. Tes otomatis: `e2e/16-hasil-uji-iterasi-1.spec.ts`.
- **Uji ulang:** 1.6, 1.7, 2.5.1, ditambah butir baru 1.10 dan 1.11.

#### PU-02 Login macet di "Memproses..." saat berganti akun (Bug, M)

- **Sumber:** `1-login-keamanan.txt` butir 1.4. Penguji melampirkan pesan *Error Type: Instant* di halaman `/guru`.
- **Yang ditemukan:**
  - Pesan "Instant" adalah peringatan yang hanya muncul di mode pengembangan (`npm run dev`). Peringatan ini muncul di **semua** 46 halaman peran, karena setiap halaman memeriksa login sebelum tampil. Peringatan ini menutupi layar, tetapi belum tentu penyebab login macet.
  - Peringatan dimatikan untuk halaman yang tidak memintanya, lewat `experimental.instantInsights.validationLevel: "manual-warning"` di `next.config.ts`. Ini tidak mengubah perilaku aplikasi di hosting.
  - **Login macet belum bisa diulang.** Di mode pengembangan, berganti akun 9 kali dengan Keluar, 9 kali tanpa Keluar, dengan form login lama di tab lain, dan dengan tombol Back, semuanya berhasil. Di mode production, tes otomatis berganti 5 akun juga lulus. Dugaan: halaman yang pertama kali dibuka di mode pengembangan memang lambat, atau layar tertutup peringatan "Instant".
- **Yang tersisa:** tanya penguji langkah persisnya (`../2-pekerjaan.md` bagian 2.2). Tes otomatis berganti akun 5 kali sudah ditambahkan.
- **Uji ulang:** 1.4, 1.6, ditambah butir baru 1.12.

#### PU-03 Ikon mata untuk melihat password (UX, S)

- **Sumber:** `2-admin-tu.txt` catatan bug nomor 3.
- **Yang dikerjakan:** komponen `src/components/form/password-input.tsx` dengan tombol tampilkan/sembunyikan, dipakai di form login dan semua isian password. Tombolnya bisa dipakai dengan keyboard dan punya label untuk pembaca layar. Password yang sedang terlihat disembunyikan lagi saat form dikirim.
- **Uji ulang:** 1.1 sampai 1.4, ditambah butir baru 1.9 dan 2.2.7.

#### PU-04 Tampilkan jam batas tepat waktu (UX, S)

- **Sumber:** `3-guru.txt` butir 3.1.3.
- **Masalahnya:** penguji mengira siswa yang absen pukul 21.27 seharusnya Hadir, karena absen selesai baru berakhir 21.30. Aturan sebenarnya: Terlambat jika absen masuk **lebih dari 5 menit setelah sesi dibuka**. Aplikasi sudah benar, tetapi layar tidak menyebut jam batasnya.
- **Yang dikerjakan:** jam batas tepat waktu tampil di halaman sesi guru, halaman sesi admin, beranda siswa, dan hasil pindai siswa yang Terlambat. Jamnya ditampilkan sampai detik (misalnya "21:05:12"), karena aturannya memang dihitung sampai detik. Angka di layar dan status yang tersimpan memakai rumus yang sama (`onTimeDeadline` di `src/lib/attendance/rules.ts`).
- **Temuan untuk tim:** di data uji, sesi Basis Data XI RPL 1 tanggal 2 Desember dibuka pukul 20:40:23, ditutup, lalu dibuka lagi pukul 20:48 dan 20:54. Jadwalnya juga diubah beberapa kali, terakhir menjadi 21:11–21:20. **Membuka sesi lagi tidak mengubah jam sesi pertama kali dibuka**, jadi batas Terlambat sesi itu tetap 20:45:23, dan siswa yang absen 21:18 tercatat Terlambat. Ini kemungkinan besar penjelasan temuan 3.1.3. Perlu tidaknya aturan ini diubah dicatat sebagai D-12 di `../3-keputusan.md`.
- **Uji ulang:** 3.1.3, 3.1.4, 4.2.1, 4.2.2, ditambah butir baru 4.1.6 dan 4.1.7.

#### PU-05 Pesan jika `?kelas=` di alamat bukan kelas wali (UX, C)

- **Sumber:** `3-guru.txt` butir 3.4.2.
- **Masalahnya:** penguji mengganti `?kelas=` di alamat halaman Kelas Saya, dan halaman diam-diam tetap menampilkan kelas walinya sendiri. Tidak ada data yang bocor, tetapi membingungkan.
- **Yang dikerjakan:** pemberitahuan "Anda bukan wali kelas X. Ditampilkan kelas wali Anda, Y." Data kelas X tetap tidak ditampilkan.
- **Uji ulang:** 3.4.2, ditambah butir baru 3.4.6.

#### PU-06 Rapikan panduan uji sesuai temuan (Dok, S)

- **Yang dikerjakan:**
  - Butir 3.4.2 diperjelas: alamat mana yang diubah, dan dipisah dari uji `?kelas=`.
  - Bagian aturan penting diberi contoh hitungan terlambat ("sesi dibuka 07.00, absen 07.06 = Terlambat").
  - Kotak "Masalah yang sudah diketahui" disesuaikan dengan tampilan terbaru.
  - Butir uji baru: 1.9 sampai 1.12, 2.2.7, 3.4.6, 4.1.6, dan 4.1.7. Butir 2.1.5, 3.2.1, dan 4.2.2 diperjelas.
  - File hasil uji dipindah ke subfolder per tanggal.

### Iterasi 2: Angka Izin yang Sama di Semua Halaman

Kelima tiket ini berasal dari kotak "Masalah yang sudah diketahui" di panduan uji bagian 8, ditambah temuan penguji guru ("izin seorang murid tidak muncul di guru yang sedang mengajar").

**Ringkasan yang dikerjakan:** cara menentukan status satu siswa di satu sesi sekarang hanya ada di satu tempat, `src/lib/attendance/report-rules.ts`. Daftar hadir, dashboard, beranda siswa, dan laporan memakai aturan yang sama: catatan hadir paling kuat, lalu izin yang disetujui, lalu izin yang masih menunggu. Izin yang ditolak diabaikan. Tes otomatis: `e2e/17-hasil-uji-iterasi-2.spec.ts` dan `report-rules.test.ts`.

#### PU-07 Angka Izin/Sakit di dashboard admin dan beranda guru (Bug, M)

- **Sumber:** panduan uji 8.2. `3-guru.txt` bagian 3.2, 3.4.4, dan 3.4.5.
- **Masalahnya:** dashboard admin dan kartu jadwal di beranda guru belum punya angka izin dan sakit. Siswa yang izin dihitung seolah tidak hadir. Guru mapel juga tidak tahu ada siswa yang izin di pelajarannya.
- **Yang dikerjakan:**
  - Di bawah "x/y hadir" ditambah keterangan "1 izin/sakit · 1 izin menunggu", sehingga angkanya sama dengan ringkasan daftar hadir.
  - Dashboard admin mendapat kartu **Izin/Sakit** dan **Dispensasi**.
  - Di beranda guru, kartu jadwal kelas yang bukan kelas walinya menampilkan "Izin/sakit kelas X dikonfirmasi oleh wali kelas, Nama".
- **Uji ulang:** 8.1, 8.2, 3.1.4, 3.4.4, ditambah butir baru 2.1.7 dan 3.1.6.

#### PU-08 Beranda siswa menampilkan "Tidak hadir" walaupun izin disetujui (Bug, M)

- **Sumber:** panduan uji 8.7.
- **Penyebabnya:** beranda siswa selalu menampilkan "Tidak hadir" untuk pelajaran tanpa catatan absen, tanpa melihat izin.
- **Yang dikerjakan:** kartu pelajaran dan kegiatan menampilkan Izin, Sakit, Dispensasi, atau Izin menunggu, termasuk untuk pelajaran yang sesinya belum dibuka. Petunjuk "Absen paling lambat pukul ..." disembunyikan untuk siswa yang sedang izin.
- **Uji ulang:** 8.7, 4.1.2, 4.3.3, ditambah butir baru 4.1.8 dan 4.1.9.

#### PU-09 Riwayat siswa menghitung pengajuan, bukan sesi (Bug, S)

- **Sumber:** panduan uji 8.8.
- **Penyebabnya:** riwayat siswa menghitung jumlah pengajuan, sedangkan halaman lain menghitung jumlah sesi. Satu pengajuan sakit 3 hari tercatat "1" di riwayat siswa, tetapi bisa "12" di laporan.
- **Yang dikerjakan:** riwayat siswa memakai hitungan dan tampilan yang sama dengan halaman orang tua, wali kelas, BK, dan laporan admin. Daftar pengajuan tetap tampil terpisah di bawah.
- **Uji ulang:** 8.8, 4.3.1.

#### PU-10 Izin yang masih menunggu terhitung alpa di laporan (Bug, S)

- **Masalahnya:** daftar hadir sudah menampilkan "Izin menunggu", tetapi laporan, Kelas Saya, BK, dan Excel menghitungnya sebagai alpa sampai izin disetujui. Siswa bisa masuk daftar Perlu Perhatian BK hanya karena wali kelas belum sempat mengonfirmasi.
- **Yang dikerjakan:** status baru **Izin menunggu**, dengan kolom sendiri di laporan, Kelas Saya, Rekap Kelas BK, dan Excel. Izin menunggu tidak dihitung alpa, jadi tidak ikut ke daftar Perlu Perhatian. Jika izin ditolak, sesinya menjadi alpa.
- **Uji ulang:** 8.3 sampai 8.5, 6.1, ditambah butir baru 2.11.6, 3.2.10, dan 8.10.

#### PU-11 Izin di hari tanpa sesi tampil 0 (Bug, S)

- **Masalahnya:** izin hanya terhitung jika pada tanggal itu ada sesi yang dibuka. Siswa yang sakit di hari guru lupa membuka sesi tampil 0 sakit.
- **Yang dikerjakan (D-04 pilihan c):**
  - Kolom **Hari izin** dan **Hari sakit** di laporan, Kelas Saya, Rekap Kelas BK, dan Excel. Ringkasan per siswa menampilkan "Untuk rapor (per hari): sakit n hari, izin n hari". Hitungan per sesi tetap dipakai untuk persentase kehadiran.
  - **Hari sekolah** = hari yang ada jadwal pelajaran kelas itu dan bukan hari libur, ditambah hari yang memang ada sesi pelajaran kelas itu dibuka. Hitungan dibatasi sampai hari ini.
  - Hari ketika siswa tetap hadir di salah satu pelajaran tidak dihitung sebagai hari izin. Dispensasi tidak dihitung per hari, karena dihitung hadir.
  - Belum dikerjakan: hari hadir dan hari alpa untuk rapor (dilanjutkan di I4-14).
- **Uji ulang:** 8.3 sampai 8.6, 5.2, ditambah butir baru 2.11.7 dan 8.11.

### Iterasi 3: Saran Penguji

**Ringkasan yang dikerjakan:** keempat tiket dikerjakan di satu branch, dengan satu migrasi (`users.must_change_password`). Tes otomatis: `e2e/18-hasil-uji-iterasi-3.spec.ts`, `account.test.ts`, `student-import.test.ts`, dan `schedule-time.test.ts`.

#### PU-12 Ganti password sendiri (Fitur, S)

- **Sumber:** `4-siswa.txt` bagian revisi nomor 1.
- **Yang dikerjakan:**
  - Halaman `/akun` untuk semua peran. Tautan **Ganti password** ada di header, di sebelah **Keluar**.
  - Aturan password baru: 8–100 karakter, berbeda dari password lama, tidak sama dengan username atau NIS, dan ulangan password harus sama.
  - Password lama yang salah 5 kali dalam 15 menit membuat fitur ini dikunci sementara, sama seperti kunci login. Tujuannya, orang yang memegang HP orang lain yang masih login tidak bisa menebak password lama tanpa batas.
  - Catatan: perangkat lain yang sudah login tetap masuk sampai login-nya habis (8 jam). Untuk mengeluarkan seseorang segera, Admin TU menonaktifkan akunnya.
- **Uji ulang:** 2.2.4, ditambah butir baru 1.13 sampai 1.16.

#### PU-13 Isian jam jadwal yang lebih mudah (UX, S)

- **Sumber:** `2-admin-tu.txt` catatan bug nomor 1. Isian jam bawaan browser tampil berbeda di setiap browser dan lambat diisi.
- **Yang dikerjakan (dipilih 3 Desember 2026):**
  - Jam mulai dan jam selesai dipilih dari dua daftar: jam (00–23) dan menit (per 5 menit).
  - Tombol **1 JP** sampai **4 JP** mengisi jam selesai. Mengubah jam mulai ikut menggeser jam selesai.
  - Lama 1 jam pelajaran diatur Admin TU di **Pengaturan → Jam pelajaran** (awalnya 45 menit).
  - Belum dikerjakan: pilihan jam pelajaran ke-1, ke-2, dan seterusnya dengan jam istirahat. Form kalender tetap memakai isian jam bawaan browser.
- **Uji ulang:** 2.6.1 sampai 2.6.4, ditambah butir baru 2.6.6 sampai 2.6.8 dan 2.12.2.

#### PU-14 Impor siswa lebih mudah (Fitur, S)

- **Sumber:** `2-admin-tu.txt` butir 2.3.1 sampai 2.3.3. Penguji meminta impor per kelas, tanpa mengisi password.
- **Yang dikerjakan (D-02 pilihan b):**
  - Form impor punya pilihan **Kelas**. Jika dipilih, file cukup berisi `nis,nama`. Jika tidak, file wajib punya kolom `kelas` (untuk impor banyak kelas sekaligus).
  - Tombol **Unduh template CSV** dan **Template banyak kelas**.
  - Pratinjau begitu file dipilih: jumlah siswa per kelas, 50 baris pertama, dan baris yang salah.
  - Password awal = NIS, dan siswa wajib menggantinya saat login pertama. Daftar siswa menampilkan tanda **Password awal** untuk siswa yang belum login pertama kali.
  - Risiko: NIS biasanya diketahui teman sekelas, jadi akun yang belum dipakai bisa diambil alih. Risikonya tidak lebih besar dari cara lama (satu password awal untuk semua). Tanda **Password awal** membantu wali kelas memastikan semua siswa sudah menggantinya.
- **Uji ulang:** 2.3.1 sampai 2.3.3, ditambah butir baru 2.3.4 sampai 2.3.10.

#### PU-15 Aturan pembuat dispensasi (UX, S)

- **Sumber:** `2-admin-tu.txt` butir 2.10.3 dan `3-guru.txt` bagian 3.3. Kedua penguji heran semua guru bisa membuat dispensasi untuk siswa kelas mana pun.
- **Yang dikerjakan (D-01 pilihan a):**
  - Semua guru tetap bisa membuat dispensasi untuk siswa kelas mana pun. Halaman dispensasi guru menjelaskan aturan ini.
  - Wali kelas melihat bagian **Dispensasi siswa kelas X** berisi semua dispensasi siswa kelasnya, termasuk buatan guru lain, beserta nama pembuatnya. Pembatalan tetap hanya oleh pembuat atau Admin TU.
- **Catatan berikutnya:** riset tambahan tidak menemukan dasar bahwa guru pembina menerbitkan dispensasi. D-01 diusulkan direvisi menjadi "Admin TU saja" (`../3-keputusan.md` bagian 1.1, pekerjaan I4-22).
- **Uji ulang:** 3.3.1 sampai 3.3.3, 2.10.3, ditambah butir baru 3.3.4.

### Iterasi 4: Perubahan Besar

Iterasi 4 diperluas menjadi rencana tersendiri (I4-01 sampai I4-22). Langkah 1 ada di `iterasi-4-langkah-1.md`. Langkah berikutnya ada di `../2-pekerjaan.md`.

#### PU-16 Lampiran foto surat izin dan sakit (Fitur, C)

- **Sumber:** `3-guru.txt` bagian Kendala.
- **Usulan awal:** kolom lampiran di pengajuan izin. File JPG, PNG, atau PDF, maksimal 2 MB. Hanya bisa dibuka siswa itu, orang tuanya, wali kelasnya, Admin TU, dan Guru BK. Wajib untuk sakit lebih dari N hari.
- **Dilanjutkan di I4-16**, dengan keputusan wajib untuk sakit 5 hari sekolah atau lebih.

#### PU-17 Kelola data kelas (Fitur, C)

- **Sumber:** `2-admin-tu.txt` catatan bug nomor 2 ("kelas masih hardcode").
- **Masalahnya:** kelas hanya berupa teks. Admin "membuat" kelas dengan mengetik namanya di form siswa atau jadwal, sehingga salah ketik membuat kelas baru tanpa disadari.
- **Selesai lewat I4-03** (D-03 pilihan b, kelas menjadi tabel sendiri).

## 4. Keputusan Saat Itu

Keputusan terbaru selalu ada di `../3-keputusan.md`. Tabel ini mencatat pilihan yang dibahas waktu itu.

| Kode | Pertanyaan | Pilihan | Keputusan |
|---|---|---|---|
| D-01 | Siapa yang boleh membuat dispensasi? | (a) Semua guru. (b) Hanya wali kelas untuk kelasnya, ditambah Admin TU. (c) Semua guru, tetapi disetujui wali kelas | (a), 3 Desember 2026. Kemudian diusulkan direvisi menjadi (d) Admin TU saja |
| D-02 | Password awal siswa hasil impor | (a) Diisi admin. (b) Sama dengan NIS, wajib diganti saat login pertama. (c) Dibuat acak, admin mengunduh daftarnya | (b) |
| D-03 | Model data kelas | (a) Tabel kelas hanya sebagai daftar pilihan. (b) Kelas menjadi tabel dan dirujuk semua data | (b) |
| D-04 | Izin dihitung per sesi atau per hari? | (a) Per sesi. (b) Per hari. (c) Keduanya, di kolom terpisah | (c) |
| D-05 | Tempat menyimpan file lampiran | (a) Folder di server. (b) Penyimpanan awan (S3/R2) | Belum, bergantung pada hosting |
