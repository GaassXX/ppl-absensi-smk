# Pekerjaan yang Belum Selesai

Semua pekerjaan yang belum selesai ada di sini. Pekerjaan yang sudah selesai dipindah ke folder `arsip/`.

**Status per 3 Desember 2026.** Pekerjaan berikut sudah selesai dan sudah digabung ke `main` (PR #1 sampai #17):
- Sprint 0 sampai 3
- Masukan dosen MD-01 sampai MD-10
- Perbaikan hasil uji PU-01 sampai PU-15
- Iterasi 4 langkah 1 (I4-01 sampai I4-12)

Tanda status: `[ ]` belum dikerjakan, `[~]` sedang dikerjakan, `[x]` selesai dan sudah digabung ke `main`. Prioritas: **M** wajib, **S** sebaiknya, **C** boleh dilewati. Arti kode ada di `README.md` di folder ini.

## 1. Daftar Pekerjaan

| Kode | Pekerjaan | Bergantung pada | Prioritas | PIC | Status |
|---|---|---|---|---|---|
| **Sebelum demo** | | | | | |
| PU-18 | Jalankan butir uji yang belum diuji (rincian 2.1) | | M | | [ ] |
| T-01 | Uji menyeluruh setiap peran dengan 19 skenario di `1-rencana.md` bagian 5 | | M | | [ ] |
| T-02 | Uji di beberapa HP (Android dan iPhone) dan browser | | M | | [ ] |
| T-03 | Perbaiki bug prioritas tinggi dari hasil uji | T-01, T-02 | M | | [ ] |
| T-04 | Pasang aplikasi di hosting dengan HTTPS dan database produksi | D-13 | M | | [ ] |
| T-05 | Cocokkan ulang daftar kebutuhan di SRS (lampiran) dengan fitur yang sudah jadi | | M | | [ ] |
| T-06 | Siapkan akun dan data demo untuk presentasi | T-04 | M | | [ ] |
| MD-11 | Perbarui dokumen SRS. Usulan revisinya ada di `1-rencana.md` bagian 6 | D-14 | M | | [~] |
| S0-07 | Pastikan semua anggota tim bisa menjalankan project dari nol | | M | | [ ] |
| **Sisa iterasi 4 langkah 1** | | | | | |
| I4-11 | Cek tampilan di HP Android sungguhan dengan ukuran huruf sistem besar (panduan uji butir 7.9). Sejauh ini baru dicek lewat tes otomatis | | S | | [~] |
| I4-12 | Panduan uji yang baru dijalankan oleh orang selain pembuatnya | | M | | [~] |
| | Setiap anggota tim mereset database lokalnya (perintah di bagian 3) | | M | | [ ] |
| **Iterasi 4 langkah 2 sampai 6** | | | | | |
| I4-13 | Halaman Aturan sekolah | | S | | [ ] |
| I4-14 | Rekap rapor per semester | | M | | [ ] |
| I4-15 | Kunci rekap semester | I4-14 | S | | [ ] |
| I4-16 | Lampiran surat izin dan surat dokter | | S | | [~] |
| I4-17 | Satu siswa bisa punya lebih dari satu orang tua | | S | | [ ] |
| I4-18 | Orang tua bisa mengajukan izin | I4-17 | S | | [ ] |
| I4-19 | Ringkasan alpa dan terlambat untuk orang tua | | S | | [ ] |
| I4-20 | Persetujuan orang tua dan masa simpan GPS | D-10, I4-15 | S | | [ ] |
| I4-21 | QR yang berganti setiap 30 detik | | S | | [~] |
| I4-22 | Dispensasi hanya dari wali kelas dan Admin TU | D-01 revisi | S | | [~] |

**Presentasi (pertemuan 14):**
- [ ] Skenario demo disusun dan dilatih
- [ ] Slide presentasi selesai
- [ ] Cadangan jika koneksi bermasalah (rekaman layar demo)

**PIC** belum dibagi. Isi kolom PIC saat rapat perencanaan.

## 2. Rincian: Sebelum Demo

### 2.1 PU-18 Butir uji yang belum dijalankan

Butir berikut masih kosong di file hasil uji `pengujian/hasil/2026-12-03/`. Nomor butir mengikuti `pengujian/panduan-uji.md`.

| Butir | Isi | PIC | Status |
|---|---|---|---|
| 2.1.6 | Admin mencatat absen manual dari daftar hadir di dashboard | | [ ] |
| 3.2.6 | Guru membuka sesi lagi setelah ditutup | | [ ] |
| 3.2.7 | Daftar hadir sesi kemarin tidak punya tombol Absen manual | | [ ] |
| 5.1 sampai 5.4 | Orang Tua | | [ ] |
| 6.1 sampai 6.8 | Guru BK | | [ ] |
| 7.1 sampai 7.9 | HP sungguhan (Android dan iPhone) | | [ ] |
| 8.1 sampai 8.11 | Angka di dashboard cocok dengan data | | [ ] |

### 2.2 Pertanyaan untuk penguji

Tanyakan ke penguji yang menulis catatannya:

1. **`2-admin-tu.txt` butir 2.6.1** menulis "jam jadwal pelajaran tidak bisa bentrok berlaku ke semua guru". Ini hanya keterangan bahwa uji lolos, atau ada perilaku yang dianggap salah?
2. **`3-guru.txt` butir 3.4.4** menulis "masih membingungkan untuk tampilannya". Bagian layar mana yang membingungkan? Dugaan sementara: guru mapel tidak melihat izin siswa di beranda. Ini sudah diperbaiki di PU-07.
3. **`1-login-keamanan.txt` butir 1.4 (PU-02):** apa langkah persisnya saat tombol Masuk macet di "Memproses..."? Apakah logout dulu, atau langsung membuka `/login` saat masih login? Akun apa saja, dan berapa tab? Masalah ini belum bisa diulang oleh tim. Berganti akun belasan kali di mode dev dan mode production selalu berhasil. Dugaan sementara: halaman yang pertama kali dibuka di mode dev memang lambat.

## 3. Rincian: Iterasi 4 Langkah 2 sampai 6

**Cara kerja.** Setiap langkah dikerjakan di branch sendiri, dibuat dari `main`. Setiap langkah yang mengubah database membawa migrasi, dan migrasinya diumumkan ke tim.

**Setelah mengambil (pull) perubahan yang membawa migrasi besar**, setiap anggota tim menjalankan:

```bash
npm install
npm run db:reset   # menghapus data lokal, lalu menjalankan semua migrasi dan mengisi data contoh
```

Untuk migrasi kecil, cukup `npm run db:migrate`. Cara membuat migrasi baru ada di `README.md` bagian "Mengubah Struktur Database".

**Aturan untuk semua pengaturan di halaman Aturan sekolah:**
- Setiap isian menjelaskan artinya dengan contoh nyata, misalnya "Sesi dibuka 07.00 → tepat waktu sampai 07.05".
- Setiap perubahan dicatat di audit log, lengkap dengan nilai lama dan nilai baru.
- Perubahan hanya berlaku ke depan. Status yang sudah tercatat, misalnya Terlambat, tidak dihitung ulang. Kalimat ini ditulis di layar.

### Langkah 2: Aturan Sekolah

#### I4-13 Halaman Aturan sekolah (S)

- Halaman Pengaturan mendapat bagian **Aturan sekolah**, berisi:
  - batas terlambat dalam menit (sekarang masih di file environment `LATE_AFTER_MINUTES`);
  - batas menyusulkan izin dalam hari (sekarang masih tertulis di kode, `LEAVE_MAX_BACKDATE_DAYS`);
  - batas "siswa perlu perhatian", yang sudah ada.
- `LATE_AFTER_MINUTES` hanya dipakai sebagai nilai awal, sebelum Admin pernah menyimpan pengaturan.
- Saat angka diubah, contoh di bawah isian ikut berubah, misalnya "Sesi dibuka 07.00 → tepat waktu sampai 07.05".
- Pengaturan lain di `3-keputusan.md` bagian 2 ditambahkan ke bagian yang sama oleh tiket fiturnya masing-masing.

### Langkah 3: Rekap Rapor

#### I4-14 Rekap rapor per semester (M)

- Rekap per kelas per semester dengan kolom:
  - NISN, NIS, Nama, Hari sekolah;
  - Hadir, Sakit, Izin, dan Tanpa Keterangan, dalam hari;
  - Kehadiran %.
- Nama kolom sama dengan e-Rapor. Contohnya "Tanpa Keterangan", bukan "Alpa".
- Cara mengubah hitungan per pelajaran menjadi hitungan per hari ada di `4-riset-sekolah.md` bagian 5.3. Pertanyaan sekolah nomor 5 sampai 7 (`3-keputusan.md` bagian 2) menjadi pengaturan.
- **Tempat dan unduhan:**
  - Wali kelas membukanya di Kelas Saya, Admin di Laporan.
  - Tombol **Salin tabel** (siap ditempel ke Excel atau e-Rapor) dan **Unduh Excel**.
- **Mengecek angka:** angka bisa diklik untuk melihat daftar tanggalnya. Dengan begitu wali kelas bisa mencocokkan dengan buku atau WhatsApp sebelum mengisi rapor.
- Jika minimal kehadiran diisi, siswa di bawah batas ditandai dengan teks, bukan hanya warna.

#### I4-15 Kunci rekap semester (S)

- Tabel baru `semester_attendance_summaries` (DB-03), dengan migrasi kecil.
- Wali kelas atau Admin mengunci rekap kelas setelah melihat pratinjaunya. Setelah dikunci, rapor memakai angka yang tersimpan.
- **Setelah rekap dikunci:**
  - Izin atau absen manual yang mengubah tanggal di semester itu hanya bisa dilakukan Admin.
  - Jika angka terkini berbeda dari angka yang dikunci, halaman rekap memberi tahu, beserta tombol **Buka kunci** untuk Admin.

### Langkah 4: Alur Izin

#### I4-16 Lampiran surat izin dan surat dokter (S)

Melanjutkan PU-16. Sudah dibuat, menunggu ditinjau. Tempat menyimpan file sudah diputuskan di D-05: folder di server.

- **Isian lampiran selalu tampil** di form izin dan sakit sejak awal, dengan label "(opsional)". Untuk izin, lampirannya surat dari orang tua. Untuk sakit, lampirannya surat dokter.
- **Wajib untuk sakit 5 hari sekolah atau lebih** (keputusan 3 Desember 2026). Angka 5 diatur Admin di halaman Pengaturan, bagian "Lampiran surat izin dan surat dokter" (pindah ke Aturan sekolah jika I4-13 sudah dibuat). Jika sekolah masuk 6 hari seminggu, Admin mengubahnya menjadi 6.
  - **Hari sekolah** dihitung dengan aturan yang sama dengan rekap rapor (`isSchoolDay` di `src/lib/attendance/report-rules.ts`): hari yang ada jadwal untuk kelas siswa, dikurangi hari libur di kalender sekolah. Sabtu, Minggu, dan tanggal merah tidak dihitung.
  - **Sakit yang diperpanjang ikut dihitung**, asalkan bersambung, yaitu pengajuan baru dimulai pada hari sekolah berikutnya setelah pengajuan lama selesai.
  - Contoh:

    | Sakit | Hari sekolah | Surat dokter |
    |---|---|---|
    | Senin sampai Jumat | 5 | Wajib |
    | Rabu sampai Selasa minggu depan | 5 | Wajib |
    | Senin sampai Kamis | 4 | Opsional |
    | Senin sampai Rabu, lalu diperpanjang Kamis sampai Jumat | 3 + 2 = 5 | Wajib untuk pengajuan kedua |
    | Jumat, lalu diperpanjang Senin | Bersambung | Dihitung bersama |

  - Teks bantuan di bawah isian: "Wajib jika sakit 5 hari sekolah atau lebih, misalnya Senin sampai Jumat. Sabtu, Minggu, dan hari libur tidak dihitung."
  - Jika wajib tetapi kosong, form menolak dengan pesan "Sakit 5 hari sekolah atau lebih wajib melampirkan surat dokter."
  - Pemeriksaan ini dilakukan di server, bukan hanya di form.
- **Lampiran bisa disusulkan.** Selama pengajuan belum dikonfirmasi, siswa bisa menambah atau mengganti lampiran lewat tombol **Tambah lampiran** atau **Ganti lampiran** di daftar pengajuannya, karena surat dokter sering baru didapat belakangan (`4-riset-sekolah.md` bagian 2.3). Orang tua menyusul setelah I4-18.
- **Saat melampirkan:**
  - Foto bisa diambil langsung dari kamera HP atau dipilih dari galeri.
  - Gambar dikecilkan di HP sebelum diunggah (sisi terpanjang 1600 piksel), supaya hemat kuota. Ada pratinjau dan tombol **Hapus pilihan** sebelum dikirim.
  - Jenis file JPG, PNG, atau PDF, maksimal 2 MB. Server memeriksa isi file, bukan hanya namanya. File yang rusak atau tidak lengkap ditolak.
  - Data tersembunyi di foto dibuang sebelum disimpan: lokasi GPS, jenis HP, komentar, dan sejenisnya, termasuk di foto yang ada di dalam PDF. Arah putar foto tetap disimpan.
  - PDF yang berisi script atau file sisipan ditolak. Surat biasa tidak pernah membutuhkannya. Script yang disembunyikan di balik komentar PDF (`%`) juga ditemukan, karena PDF dibaca dengan cara yang sama seperti pembaca PDF (celah ini ditemukan saat uji coba 10 Desember 2026).
- **Wali kelas** melihat lampiran langsung di halaman konfirmasi izin, bisa diperbesar, tanpa perlu mengunduh. Pengajuan tanpa lampiran tetap bisa dikonfirmasi selama lampirannya tidak wajib.
- **Yang boleh membuka file:** siswa yang bersangkutan, orang tuanya, wali kelasnya (kelas hari ini atau kelas pada tanggal izin), Admin TU, dan Guru BK. Orang lain mendapat "tidak ditemukan". File disajikan lewat `/lampiran/[id]` yang memeriksa hak akses, bukan dari folder `static/`.
- **Penyimpanan (D-05):** folder `uploads/` di server (bisa diganti lewat `UPLOAD_DIR`), dengan nama file acak. Semua akses file lewat `src/lib/server/attachments.ts`, supaya nanti bisa dipindah ke penyimpanan awan tanpa mengubah halaman.
- **Kapan file dihapus:**
  - Lampiran diganti: file lama langsung dihapus.
  - Pengajuan dibatalkan: lampirannya langsung dihapus.
  - **Masa simpan berakhir:** lampiran disimpan sampai akhir semester berikutnya setelah semester tanggal izin (angka 1 semester bisa diubah Admin di Pengaturan). Setelah itu filenya dihapus, tetapi data izinnya tetap ada dengan tulisan "Lampiran sudah dihapus karena masa simpan berakhir.". Jika semester berikutnya belum dibuat Admin, file tetap disimpan.
  - File tanpa data izin (misalnya simpan ke database gagal) ikut dibersihkan.
  - Pembersihan berjalan otomatis sekali sehari dan bisa dijalankan Admin lewat tombol **Bersihkan sekarang** di Pengaturan. Di sana juga tampil jumlah dan ukuran lampiran yang tersimpan.
  - Backup (`scripts/backup-db.sh`) ikut menyimpan folder lampiran. Backup lama masih berisi file yang sudah dihapus sampai backup itu terhapus oleh rotasi.

#### I4-17 Lebih dari satu orang tua per siswa (S)

- Tabel `student_guardians` (siswa, orang tua, hubungan: Ayah, Ibu, atau Wali) dan kolom `parents.phone`.
- Migrasi kecil memindahkan isi `students.parent_id` ke tabel baru, lalu menghapus kolom lamanya.
- Form siswa bisa menautkan lebih dari satu orang tua. Form orang tua mendapat isian **Nomor WhatsApp**.

#### I4-18 Orang tua bisa mengajukan izin (S)

- Orang tua bisa mengajukan izin atau sakit untuk anaknya, dengan form yang sama dengan form siswa. Jika anaknya lebih dari satu, orang tua memilih anak lebih dulu.
- **Pengaturan "Izin dari siswa perlu dikonfirmasi orang tua"** (awalnya mati, menunggu jawaban sekolah nomor 4):
  - Jika aktif dan siswa punya akun orang tua, izin dari siswa berstatus **Menunggu orang tua** sebelum sampai ke wali kelas.
  - Siswa tanpa akun orang tua tetap langsung ke wali kelas.
- Wali kelas melihat siapa yang mengajukan: siswa atau orang tua, beserta namanya.
- Di laporan, status baru ini dihitung sama dengan "Izin menunggu".

#### I4-19 Ringkasan alpa dan terlambat untuk orang tua (S)

- Beranda orang tua menampilkan satu kartu per anak, misalnya "Minggu ini: 1 tanpa keterangan, 2 terlambat", beserta tanggal dan mapelnya. Kejadian terbaru di atas.
- Tampilannya berupa daftar dengan huruf besar, tanpa tabel lebar yang harus digeser.
- Notifikasi WhatsApp otomatis belum termasuk.

#### I4-22 Dispensasi hanya dari wali kelas dan Admin TU (S)

Dari hasil uji 3 Desember: guru yang bukan wali kelas siswa bisa membuat dispensasi untuknya. Keputusannya di `3-keputusan.md` bagian 1.1 (pilihan f).

- **Sudah dikerjakan (6 Desember 2026, belum di-merge):**
  - Server menolak dispensasi dari guru untuk siswa yang hari ini tidak terdaftar di kelas walinya, juga jika kiriman form diubah di browser. Penolakan dicatat di audit log (`DISPENSATION_REJECTED`). Admin TU tetap bisa untuk siswa kelas mana pun.
  - Menu Dispensasi hanya tampil untuk wali kelas. Guru lain yang membuka alamatnya mendapat penjelasan "Dispensasi dibuat oleh wali kelas siswa atau Admin TU".
  - Wali kelas hanya bisa memilih kelas walinya. Jika hanya satu kelas, kelasnya langsung terpilih.
  - Dispensasi lama yang dibuat guru sebelum aturan ini tetap bisa dibatalkan pembuatnya atau Admin TU.
  - Tes E2E: D-01, D-03, D-04, W-04 di `e2e/15-masukan-dosen.spec.ts`, dan PU-15 di `e2e/18-hasil-uji-iterasi-3.spec.ts`.
- **Belum:** isian **Nomor surat** di form dispensasi Admin (kolom baru `leave_requests.letter_number`, ikut migrasi langkah 4). Opsional.
- **Uji ulang:** butir 2.10.3 (`2-admin-tu.txt`) dan 3.3.1 sampai 3.3.5 (`3-guru.txt`).

### Langkah 5: Privasi

#### I4-20 Persetujuan orang tua dan masa simpan GPS (S)

Bergantung pada D-10.

- Tabel `guardian_consents` (orang tua, siswa, versi kebijakan, waktu setuju).
- Halaman kebijakan privasi singkat dalam bahasa sehari-hari: data apa yang disimpan, untuk apa, siapa yang bisa melihat, dan berapa lama.
- Orang tua diminta menyetujui saat login pertama, dalam satu layar dengan satu tombol. Kebijakannya bisa dibaca lagi dari menu.
- Admin melihat daftar siswa yang orang tuanya belum menyetujui, dan bisa mencatat persetujuan yang diterima lewat kertas.
- **Masa simpan:**
  - Koordinat GPS dihapus setelah rekap semester dikunci (I4-15), ditambah sejumlah hari. Jumlah harinya diatur di Aturan sekolah.
  - Hasil pemeriksaan lokasi (di dalam radius atau tidak, dan jaraknya) tetap disimpan.

### Langkah 6: Keamanan QR

#### I4-21 QR yang berganti setiap 30 detik (S)

Tujuannya agar foto QR yang dikirim lewat WhatsApp tidak bisa dipakai teman yang belum datang. Uji coba 10 Desember 2026 membuktikan celah ini: dengan foto QR dan GPS palsu, siswa bisa absen **Hadir** dari jarak 7,7 km. Sudah dibuat, menunggu ditinjau.

- **QR berganti setiap 30 detik.** QR sebelumnya masih diterima 10 detik, untuk menutupi jeda saat memindai dan mengambil lokasi. Isi QR dibuat server dari kode rahasia sesi, jadi tidak bisa ditebak dari QR sebelumnya (`src/lib/server/attendance/qr-code.ts`).
- **Layar guru:**
  - QR berganti sendiri tepat saat waktunya habis, tanpa memuat ulang halaman. Di bawahnya ada tulisan kecil "QR berganti setiap 30 detik · N detik lagi".
  - Jika QR tidak bisa diperbarui (misalnya internet laptop putus), QR memudar dan muncul "QR belum diperbarui dan tidak bisa dipakai. Periksa koneksi internet perangkat ini."
- **Siswa yang memindai QR lama** melihat pesan "QR Code sudah berganti. Pindai lagi QR yang sedang tampil di layar guru, jangan dari foto." Lokasi yang sudah didapat dipakai lagi saat siswa memindai ulang, jadi tidak perlu menunggu GPS lagi. Penolakan ini dicatat di log audit.
- **Absen selesai:** setelah memindai, tombol **Ya, absen selesai** berlaku 2 menit, walaupun QR di layar sudah berganti. Tombol itu hanya berlaku untuk siswa yang memindai.
- **Kiriman yang gagal karena internet putus** (NFR-04) hanya bisa dikirim ulang selama QR-nya masih berlaku. Setelah itu siswa diminta memindai QR lagi.
- **Tanda "Lokasi perlu dicek" di daftar hadir** (guru dan Admin TU). QR yang berganti tidak menahan siswa yang memalsukan GPS di dalam kelas temannya lewat video call, jadi absen dengan data GPS yang tidak wajar ditandai:
  - akurasi GPS di bawah 1 m (GPS HP yang asli selalu meleset beberapa meter);
  - titik yang tepat di pusat lokasi absen (kurang dari 0,5 m);
  - koordinat yang sama persis dengan siswa lain di sesi yang sama.

  Absen tetap diterima, karena ini hanya dugaan. Guru memastikan siswanya ada di kelas. Koordinat siswa tidak ditampilkan. Aturannya di `locationFlags` (`src/lib/attendance/geo.ts`).
- **Belum:**
  - Mode layar penuh untuk proyektor, dengan ukuran QR mengikuti layar.
  - Guru belum bisa membatalkan absen QR yang ternyata palsu. Sekarang hanya absen manual yang bisa dibatalkan.

## 4. Usulan Sprint 4: Aplikasi Android untuk Siswa dan Orang Tua

> **Masih usulan** (D-15). Perlu disetujui tim dan dosen, karena SRS menyebut aplikasi berbasis web (NFR-08).

**Masalah yang mau diselesaikan.** Aplikasi web tidak bisa membaca lokasi saat HP terkunci. Karena itu, pemantauan keluar area diganti dengan absen selesai. Kelemahannya, siswa yang pergi sebentar di antara absen masuk dan absen selesai tidak ketahuan. Aplikasi Android bisa memakai **geofencing** bawaan HP: HP sendiri yang memberi tahu aplikasi saat siswa keluar atau masuk area sekolah. Lokasi tidak perlu dikirim tiap menit, jadi hemat baterai.

**Tujuan sprint:** siswa memakai aplikasi Android untuk absen, dan sistem mencatat jika siswa keluar area sekolah selama pelajaran. Orang tua menerima notifikasi kehadiran anak.

**Usulan cara:**
- **Hanya untuk Siswa dan Orang Tua.** Guru dan Admin TU tetap memakai web.
- **Capacitor** membungkus aplikasi web yang sudah ada, jadi tampilan dan server tidak dibuat dua kali.
- **Android saja.** Aplikasi iPhone butuh Mac dan akun Apple Developer berbayar.
- **Absen selesai tetap ada.** Geofencing hanya tambahan. Siswa yang menolak izin lokasi, atau yang memakai web, tetap memakai alur sekarang.
- Pemantauan lokasi hanya aktif **selama pelajaran yang sedang diikuti**, tidak di luar jam sekolah.

| Kode | Pekerjaan | Kebutuhan SRS | Prioritas | Status |
|---|---|---|---|---|
| S4-01 | Percobaan awal: uji geofencing di HP Android nyata (keluar dan masuk area saat layar terkunci, pengaruh penghemat baterai) | FR-10 | M | [ ] |
| S4-02 | Siapkan project Capacitor (Android) yang memuat aplikasi yang sudah dipasang di hosting | NFR-08 | M | [ ] |
| S4-03 | Login di aplikasi, dan token perangkat untuk kiriman data dari latar belakang | FR-01, NFR-02 | M | [ ] |
| S4-04 | Kamera dan GPS bawaan HP untuk absen masuk dan absen selesai | FR-05, FR-09 | M | [ ] |
| S4-05 | Alur meminta izin lokasi: penjelasan ke siswa, izin "Selalu", dan tetap berjalan jika ditolak | FR-10 | M | [ ] |
| S4-06 | Pasang geofence saat absen masuk, lepas saat absen selesai atau pelajaran berakhir | FR-10 | M | [ ] |
| S4-07 | Server menerima kejadian keluar dan masuk area, dicocokkan dengan sesi aktif dan jam server | FR-10, NFR-03 | M | [ ] |
| S4-08 | Tanda "Keluar area" (beserta lamanya) di daftar hadir guru, dashboard, laporan, Excel, dan halaman orang tua | FR-10, FR-13, FR-16 | M | [ ] |
| S4-09 | Notifikasi untuk orang tua: anak hadir, terlambat, keluar area, tidak absen selesai | FR-14 | S | [ ] |
| S4-10 | Pengingat absen selesai untuk siswa | FR-09 | S | [ ] |
| S4-11 | Hapus koordinat lama secara berkala. Status kehadiran tetap disimpan | NFR-07 | M | [ ] |
| S4-12 | Buat file APK resmi dan panduan memasangnya untuk siswa dan orang tua | | M | [ ] |
| S4-13 | Uji di beberapa HP Android, termasuk merek dengan penghemat baterai ketat (Xiaomi, Oppo, Vivo) | EI-02, EI-03 | M | [ ] |

**Selesai jika:** APK terpasang di HP siswa, absen masuk dan absen selesai berjalan dari aplikasi, keluar area saat layar terkunci tercatat di server dan tampil di daftar hadir guru, dan siswa yang memakai web tetap bisa absen seperti biasa.

**Hasil S4-01 menentukan kelanjutannya.** Jika geofencing tidak andal di HP uji (terlambat lebih dari beberapa menit, atau mati karena penghemat baterai), S4-06 sampai S4-08 dibatalkan. Aplikasi cukup memberi kamera dan GPS bawaan HP, pengingat, dan notifikasi.

## 5. Ditunda atau di Luar Lingkup

**Ide yang belum dijadwalkan** (boleh dikerjakan jika waktu cukup):
- S3-10: grafik ringkasan di dashboard.
- S3-11: dashboard diperbarui langsung tanpa menunggu 5–10 detik (Server-Sent Events).
- Pilihan jam pelajaran ke-1, ke-2, dan seterusnya di form jadwal, lengkap dengan jam istirahat (sisa PU-13).
- Tampilan jadwal per kelas berbentuk tabel hari × jam, seperti jadwal di papan kelas (sisa I4-07).
- Notifikasi WhatsApp otomatis untuk orang tua (sisa I4-19).

**Di luar lingkup iterasi 4:**
- guru piket dan izin keluar saat jam pelajaran (PS-07, DB-17);
- surat peringatan dan sistem poin pelanggaran (PS-08);
- absensi PKL (PS-11);
- satu akun dengan banyak peran (DB-12);
- pengelompokan dispensasi per kegiatan (DB-15).
