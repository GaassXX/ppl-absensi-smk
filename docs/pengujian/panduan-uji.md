# Panduan Uji Semua Fitur

Satu panduan untuk mencoba **semua fitur** aplikasi Absensi SMK dari awal sampai akhir. Tidak perlu bisa memrogram. Cukup bisa menjalankan aplikasi (bagian 0) dan membuka browser.

**Cara memakai:**
1. Kerjakan bagian **0. Persiapan** satu kali.
2. Kerjakan bagian per peran secara berurutan: Admin, Guru, Siswa, Orang Tua, lalu Guru BK.
3. Setiap baris berisi **apa yang dicoba** dan **apa yang seharusnya terjadi**. Jika hasilnya sesuai, beri tanda ✅. Jika tidak, beri tanda ❌ lalu catat di **Lembar Temuan** di bagian akhir.
4. Simpan hasil uji di folder per putaran, misalnya `hasil/2026-12-03/` untuk putaran pertama, supaya hasil putaran berikutnya tidak tercampur.

**Tentang nomor butir.** Nomor butir dipakai di file hasil uji dan di dokumen lain, jadi tidak pernah diubah. Butir yang ditambahkan belakangan diletakkan di tempat yang paling cocok, sehingga ada nomor yang tidak berurutan (misalnya 2.2.7 berada setelah 2.2.4).

> Panduan uji per sprint yang lama (dengan nomor uji seperti `L-01`) ada di folder `../arsip/`. Panduan itu hanya untuk catatan sejarah. Untuk menguji aplikasi sekarang, pakai panduan ini.

---

## 0. Persiapan

### Menjalankan aplikasi

Jalankan perintah ini di terminal, di folder project:

```bash
bun install
docker compose up -d db
bun run db:migrate
bun run db:seed
bun run dev
```

Lalu buka **http://localhost:5173** di browser.

> **Cukup menguji, tidak mengubah kode?** Lebih mudah semuanya di Docker: `bun run docker:up` (atau `docker compose up -d --build` lalu `./scripts/tunnel-url.sh`). Buka alamat `https://....trycloudflare.com` yang dicetak di akhir, di laptop dan di HP. Langkahnya ada di bagian 7.

> **Menguji lampiran izin di versi build (`bun run start`)?** Tambahkan `BODY_SIZE_LIMIT=3M` di `.env` (contohnya di `.env.example`). Tanpa itu, lampiran di atas 512 KB ditolak dengan halaman error.

> **Database lama, dibuat sebelum 6 Desember 2026?** `bun run db:migrate` akan gagal dengan pesan `type "AttendanceMethod" already exists`, karena database itu dibuat aplikasi versi lama. Jalankan `bun run db:reset`. Semua data lama di laptop Anda terhapus, lalu diisi ulang dengan data contoh.
>
> Data contoh berisi tahun ajaran yang memuat hari ini (1 Juli sampai 30 Juni), jurusan RPL dan TKJ, tujuh kelas (X RPL 1 sampai XII TKJ 1), tujuh mapel, dan tiga jadwal contoh di semester berjalan.

### Akun untuk uji

Password semua akun: **`password123`**

| Peran | Username | Keterangan |
|---|---|---|
| Admin TU | `admin` | |
| Guru | `guru1` | Budi Santoso, wali kelas **XI RPL 1** |
| Guru | `guru2` | Siti Rahmawati, wali kelas **XI RPL 2** |
| Guru BK | `bk1` | Rina Marlina |
| Orang tua | `ortu1` | Punya 2 anak (2024001, 2024002) |
| Orang tua | `ortu2` | Punya 1 anak (2024003) |
| Siswa | `2024001`, `2024003`, `2024004` | Kelas XI RPL 1 |
| Siswa | `2024002`, `2024005`, `2024006` | Kelas XI RPL 2 |

### Tips agar pengujian lancar

- **Dua peran sekaligus:** satu browser hanya bisa login satu akun. Pakai jendela penyamaran (incognito) atau browser lain untuk peran kedua, misalnya guru di Chrome dan siswa di Firefox.
- **Butuh jadwal yang sedang berjalan:** jadwal di data contoh belum tentu jatuh pada hari dan jam saat Anda menguji. Login `admin` → **Jadwal** → **Tambah jadwal**, lalu pilih kelas `XI RPL 1`, mapel apa saja, guru Budi Santoso (`guru1`), **hari ini**, jam mulai 5 menit yang lalu, dan jam selesai 1 jam lagi.
- **Memalsukan lokasi GPS di laptop:** di Chrome, tekan F12 → menu ⋮ → **More tools** → **Sensors** → **Location**. Isi latitude `-6.17515` dan longitude `106.86510` (sekitar 10 m dari titik sekolah di data contoh). Untuk menguji "di luar area", ganti dengan koordinat lain yang jauh. Koordinat yang persis sama dengan titik sekolah (`-6.17511`, `106.865039`) tetap diterima, tetapi di layar guru ditandai **Lokasi perlu dicek** (butir 3.2.12).
- **Memindai QR tanpa HP:** pindai QR di layar guru memakai aplikasi pembaca QR di HP, salin link-nya, lalu buka link itu di browser laptop yang sudah login sebagai siswa. QR berganti setiap 30 detik, dan link dari QR lama hanya diterima sampai 10 detik setelah QR berganti. Jadi buka link-nya segera.
- **Uji kamera dan GPS sungguhan di HP:** lihat bagian 7.

### Aturan yang perlu diingat saat menguji

| Aturan | Isinya |
|---|---|
| Kapan guru bisa membuka sesi | Mulai 15 menit sebelum jam pelajaran sampai jam selesai |
| Terlambat | Absen masuk **lebih dari 5 menit setelah jam mulai pelajaran** (D-24). Contoh: pelajaran 07:00, absen 07:05:00 = Hadir, absen 07:05:01 = Terlambat. Guru yang membuka sesi lebih awal tidak mengubahnya: siswa yang absen sebelum 07:00 tetap Hadir. Jika guru baru membuka sesi **setelah** pelajaran dimulai, patokannya jam sesi pertama kali dibuka, dihitung sampai detik (sesi dibuka 07:20:20, absen 07:25:21 = Terlambat). Menekan **Buka sesi lagi** tidak mengubahnya. Jam batasnya tertulis di halaman sesi guru ("Tepat waktu sampai ...") dan di beranda siswa |
| Akurasi GPS | Maksimal 50 meter |
| Radius sekolah | Sesuai lokasi aktif (awalnya 100 meter) |
| Absen selesai | Awalnya dibuka setelah 67% jam pelajaran, ditutup 10 menit setelah pelajaran berakhir. Kedua angka bisa diubah Admin TU di **Pengaturan** (D-26) |
| Izin dan sakit | Paling lama 14 hari per pengajuan. Bisa diajukan paling lambat 7 hari sesudah tanggalnya, dan paling cepat 30 hari sebelumnya |
| Akun dikunci | Setelah 5 kali salah password, selama 15 menit. Kunci ini tidak berlaku di browser yang pernah berhasil login dengan akun itu, supaya orang lain tidak bisa sengaja mengunci pemilik akun. Salah password di browser pemilik dihitung terpisah. Di halaman **Ganti password**, 5 kali salah password lama juga dikunci 15 menit |
| Keluar dan ganti password | **Keluar** hanya mengeluarkan browser itu. Ganti password mengeluarkan akun yang sama di browser lain. Browser yang dipakai untuk mengganti password tetap login |
| Password awal siswa hasil impor | Sama dengan NIS. Saat login pertama, siswa langsung dibawa ke halaman **Ganti password** dan tidak bisa membuka halaman lain sebelum menggantinya |
| Alpa | Tidak absen di sesi yang **sudah dibuka dan sudah berakhir**, tanpa izin, sakit, atau dispensasi |
| Izin menunggu | Izin dikonfirmasi wali kelas dari kelas siswa **hari ini**. Selama belum dikonfirmasi, dihitung **Menunggu**, bukan Alpa. Jika ditolak, menjadi Alpa. Persentase kehadiran tidak berubah saat izin disetujui atau ditolak |
| Dua cara menghitung izin | **Per pelajaran** untuk kolom Izin, Sakit, dan Kehadiran %. **Per hari** untuk kolom Hari izin dan Hari sakit (bahan rapor). Hari dihitung jika kelas itu punya jadwal hari itu (dan bukan hari libur) atau ada sesi yang dibuka, hanya sampai hari ini, dan siswa tidak hadir di pelajaran mana pun hari itu. Contoh: sakit Senin sampai Rabu, kelas berjadwal Senin dan Rabu, guru lupa membuka sesi hari Rabu. Hasilnya Sakit 1 (per pelajaran) dan Hari sakit 2 |
| Siswa perlu perhatian (BK) | Alpa 3 kali atau lebih, atau terlambat 5 kali atau lebih, dalam 30 hari |
| Tahun ajaran dan semester berjalan | Ditentukan otomatis dari tanggal hari ini, tanpa tombol "aktifkan". Semester berjalan tertulis di bagian atas halaman admin, misalnya "Semester Ganjil 2026/2027" |
| Sesi pelajaran | Hanya bisa dibuka untuk jadwal **aktif**, pada tanggal di dalam semester jadwal itu. Satu jadwal hanya punya satu sesi per hari |
| Kelas siswa | Dilihat dari **riwayat kelas** pada tanggal sesi. Siswa yang pindah kelas tidak alpa di kelas baru sebelum tanggal pindahnya, dan kehadirannya di kelas lama tetap tercatat di kelas lama |

---

## 1. Login dan Keamanan

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 1.1 | Klik **Masuk** dengan username dan password kosong | Muncul pesan wajib diisi di kedua kolom | |
| 1.2 | Login `admin` dengan password salah | "Username atau password salah." Username tidak hilang | |
| 1.3 | Login dengan username yang tidak ada | Pesannya sama persis dengan 1.2 | |
| 1.4 | Login dengan setiap akun di tabel akun | Masuk ke halaman masing-masing: `/admin`, `/guru`, `/siswa`, `/orang-tua`, `/bk` | |
| 1.5 | Salah password 5 kali untuk satu username, lalu coba password yang benar | Tetap ditolak: "Terlalu banyak percobaan ... Coba lagi dalam 15 menit." | |
| 1.6 | Klik **Keluar**, lalu buka `/admin` | Kembali ke halaman login | |
| 1.7 | Login sebagai siswa, lalu ketik alamat `/admin`, `/guru`, `/bk` | Selalu dikembalikan ke `/siswa` | |
| 1.8 | Tanpa login, buka `/admin/siswa` | Diarahkan ke halaman login | |
| 1.9 | Di halaman login, isi password lalu klik ikon mata di ujung kolom password. Klik lagi | Password terlihat, lalu tersembunyi lagi. Ikon mata juga bisa dipilih dengan Tab lalu Enter | |
| 1.10 | Login `guru1` di dua tab. Tab pertama klik **Keluar**, lalu tab kedua klik **Keluar** | Kedua tab kembali ke halaman login tanpa pesan error | |
| 1.11 | Login `guru1` di tab pertama dan buka **Dispensasi**. Di tab kedua login `2024001`. Kembali ke tab pertama, klik tombol apa saja (misalnya **Simpan dispensasi**) | Diarahkan ke `/siswa` tanpa pesan error | |
| 1.12 | Berganti akun 5 kali berturut-turut di satu browser: `admin`, `guru1`, `2024001`, `ortu1`, `bk1`. Coba sekali dengan **Keluar** dulu, sekali lagi dengan langsung membuka `/login` | Setiap login langsung masuk ke halaman perannya. Tombol **Masuk** tidak pernah berhenti di "Memproses..." | |
| 1.13 | Login `2024003`, klik ikon kunci (**Ganti password**) di header. Isi password lama `password123`, password baru, dan ulangi password baru → **Ganti password**. Keluar, lalu login dengan password lama dan password baru | "Password berhasil diganti." Password lama ditolak, password baru diterima. Kembalikan password ke `password123` setelah uji | |
| 1.14 | Di halaman **Ganti password**, isi password lama yang salah | "Password lama salah." Password baru dan ulangi password baru yang sudah diketik tidak hilang | |
| 1.15 | Isi password baru yang sama dengan password lama, sama dengan username/NIS, kurang dari 8 karakter, atau ulangi password yang berbeda | Ditolak dengan pesan di kolom yang salah | |
| 1.16 | Login sebagai `admin`, `guru1`, `ortu1`, dan `bk1`, lalu klik **Ganti password** | Halaman ganti password terbuka dengan menu peran masing-masing. Tanpa login, alamat `/akun` diarahkan ke halaman login | |
| 1.17 | Login `guru1` di browser biasa, lalu **Keluar**. Di jendela penyamaran, salah password `guru1` 5 kali. Kembali ke browser biasa, login `guru1` dengan password yang benar | Jendela penyamaran terkunci ("Terlalu banyak percobaan..."), tetapi browser biasa tetap bisa masuk | |
| 1.18 | Login `2024003` di Chrome dan di jendela penyamaran. Di Chrome, ganti password. Di jendela penyamaran, klik menu apa saja | Chrome: "Password berhasil diganti. Akun Anda di perangkat lain sudah dikeluarkan." dan tetap login. Jendela penyamaran dibawa ke halaman login. Kembalikan password ke `password123` setelah uji | |
| 1.19 | Login sebagai siswa, buka **Riwayat**, lalu **Keluar**. Tekan tombol **Back** di browser | Halaman Riwayat tidak tampil lagi dari cache. Yang tampil halaman login | |
| 1.20 | Login `admin`, lalu buka alamat `/admin/siswa?q=a%00b` | Halaman "Alamat halaman tidak valid", bukan "Internal Error" | |

---

## 2. Admin TU (login `admin`)

> Nomor butir dari putaran uji pertama dipertahankan agar hasilnya bisa dibandingkan. Butir baru iterasi 4 diberi nomor lanjutan, dan bagian baru (2.13 sampai 2.16) ada di akhir bagian Admin. Kerjakan 2.15 (Kenaikan Kelas) paling akhir karena mengubah data kelas tahun depan.

### 2.1 Dashboard

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.1.1 | Buka **Dashboard** | Ada "Kehadiran hari ini" (Sesi aktif, Sesi hari ini, Hadir, Terlambat, Izin/Sakit, Dispensasi, Sudah absen selesai, Tidak absen selesai), tabel sesi hari ini, dan kartu data master | |
| 2.1.2 | Cocokkan kartu data master dengan isi tiap menu | Jumlah siswa aktif (status Aktif), guru aktif, jadwal semester ini, lokasi aktif, dan izin menunggu **sama** dengan isi halamannya | |
| 2.1.3 | Klik salah satu kartu data master | Pindah ke halaman data tersebut | |
| 2.1.4 | Biarkan dashboard terbuka, lalu siswa absen dari browser lain | Angka berubah sendiri dalam ±10 detik tanpa refresh | |
| 2.1.5 | Klik nama sesi di tabel sesi hari ini | Terbuka daftar hadir sesi itu (tanpa QR), dengan jam sesi dibuka dan "tepat waktu sampai ..." di bawah judul | |
| 2.1.6 | Di daftar hadir tersebut, klik **Absen manual** pada siswa yang belum absen | Admin bisa mencatat kehadiran sebagai cadangan (wajib isi alasan) | |
| 2.1.7 | Ada siswa yang sakit (disetujui) dan siswa yang izinnya masih menunggu di kelas sesi hari ini | Di tabel sesi, di bawah "x/y hadir" tertulis misalnya "1 izin/sakit · 1 izin menunggu". Kartu **Izin/Sakit** ikut bertambah. Angka dijumlahkan per sesi | |
| 2.1.8 | Lihat kartu **Persiapan tahun ajaran** (tampil selama data belum lengkap, misalnya ada kelas tanpa wali kelas atau tanpa jadwal) | Tujuh langkah berurutan: tahun ajaran, jurusan, kelas dan wali kelas, mapel, siswa, jadwal, lokasi. Langkah yang selesai bertanda centang dan tulisan **Selesai**. Langkah lain punya tombol menuju halamannya, dan ada tulisan "x dari 7 selesai" | |
| 2.1.9 | Klik tombol pada langkah yang belum selesai, misalnya **Atur wali kelas** | Terbuka halaman yang tepat, misalnya **Kelas** tahun ajaran berjalan | |
| 2.1.10 | Lihat header di setiap halaman admin | Tertulis semester berjalan, misalnya "Semester Ganjil 2026/2027" | |

### 2.2 Data Siswa

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.2.1 | **Siswa** → **Tambah siswa**, kosongkan isian atau isi NIS dengan huruf | Ditolak dengan pesan di kolom yang salah. Isian lain tidak hilang | |
| 2.2.2 | Tambah siswa dengan NIS yang sudah dipakai. Coba juga NISN yang bukan 10 digit angka | Ditolak dengan pesan di kolom yang salah | |
| 2.2.3 | Tambah siswa baru yang benar: pilih **Kelas** `XI TKJ 1` dari daftar, NISN boleh kosong | Kembali ke daftar kelas itu dengan pesan "<nama> (NIS ...) ditambahkan ke XI TKJ 1 mulai <tanggal>". Siswa itu bisa login dengan NIS dan password yang dibuat | |
| 2.2.4 | Buka **Ubah** siswa dari 2.2.3, ganti nama dan password-nya | Tetap di halaman siswa itu dengan pesan "Data <nama> disimpan. Password diganti." Siswa login dengan password baru | |
| 2.2.7 | Di form tambah/ubah siswa, guru, orang tua, Guru BK, dan impor CSV, klik ikon mata di kolom password | Password yang diketik terlihat, lalu tersembunyi lagi saat diklik ulang | |
| 2.2.5 | Cari siswa berdasarkan nama, NIS, atau NISN, lalu filter per kelas | Daftar tersaring sesuai. Kolom **NIS / NISN** menampilkan NISN, atau "NISN belum diisi" | |
| 2.2.6 | Hubungkan siswa ke orang tua lewat kolom **Orang tua / wali** | Orang tua itu bisa melihat anak tersebut | |
| 2.2.8 | Buka halaman siswa dari 2.2.3, lihat **Riwayat kelas** | Satu baris: XI TKJ 1, tahun ajaran berjalan, mulai hari ini, sampai "sekarang", bertanda **Sekarang** | |
| 2.2.9 | Di **Pindah kelas**, pilih **Kelas tujuan** `XI RPL 2` dengan **Mulai tanggal** hari ini (sama dengan tanggal masuk XI TKJ 1) → **Pindahkan kelas** | Konfirmasi: "Kelas <nama> diperbaiki: XI TKJ 1 diganti XI RPL 2 sejak <tanggal>. Pakai ini hanya jika kelas sebelumnya salah input." Setelah **Ya, lanjutkan**, riwayat tetap satu baris, kelasnya XI RPL 2 | |
| 2.2.10 | Pindahkan ke `XI TKJ 1` dengan **Mulai tanggal** besok | Konfirmasi: "Mulai <hari, tanggal besok>, <nama> terdaftar di XI TKJ 1. Kehadiran sebelum tanggal itu tetap tercatat di XI RPL 2." Setelah disimpan, XI RPL 2 berakhir hari ini dan masih bertanda **Sekarang**. XI TKJ 1 mulai besok, sampai "seterusnya", bertanda **Akan datang** | |
| 2.2.11 | Di **Pindah sekolah, keluar, atau lulus**, pilih **Status** `Pindah sekolah` dengan **Hari terakhir di sekolah** besok → **Simpan status** | Ditolak: "Tanggal tidak boleh setelah hari ini. ..." | |
| 2.2.12 | Ulangi dengan hari terakhir hari ini → **Simpan status** → **Ya, lanjutkan** | Konfirmasi menyebut "Riwayat kelas XI RPL 2 ditutup pada tanggal itu dan akun login dinonaktifkan." Halaman siswa menampilkan "Status: Pindah sekolah", dan baris XI TKJ 1 yang akan datang hilang dari riwayat. Siswa hilang dari daftar siswa, dan muncul lagi dengan filter status **Pindah sekolah** (badge berteks). Login siswa itu ditolak: "Akun Anda dinonaktifkan. Hubungi Admin TU." | |
| 2.2.13 | Di halaman siswa itu, **Kembalikan status Aktif** → **Ya, lanjutkan** | "<nama> kembali berstatus Aktif dan bisa login. Daftarkan lagi ke kelasnya lewat form kelas di halaman ini." Siswa bisa login lagi | |

### 2.3 Impor Siswa dari CSV

Buat file `siswa.csv` (atau isi template dari tombol **Unduh template CSV**). Kolom `nisn` dan `jk` (L/P) boleh ditambahkan atau dikosongkan:
```
nis,nama
99000001,Siswa Impor Satu
99000002,"Siswa, Impor Dua"
```

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.3.1 | **Siswa** → **Impor CSV**. Pilih **Kelas** `X TKJ 1` dari daftar, lalu pilih file di atas | Muncul pratinjau "Pratinjau: 2 siswa ke kelas X TKJ 1" berisi tabel NIS, nama (nama berkoma tetap utuh), dan kelas. Tombol berubah menjadi **Impor 2 siswa** | |
| 2.3.2 | Klik **Impor 2 siswa** | Kembali ke daftar siswa yang tersaring kelas X TKJ 1. Kedua siswa tampil dengan badge **Password awal** | |
| 2.3.3 | Unggah file yang salah satu barisnya keliru (misalnya NIS berisi huruf, atau NIS kembar) | Baris yang salah sudah terlihat di pratinjau. Jika tetap diimpor: "Impor dibatalkan, tidak ada data yang disimpan." beserta nomor baris yang salah | |
| 2.3.4 | Pilih **Kelas** "Banyak kelas (sesuai kolom kelas di file)", lalu unggah file tanpa kolom `kelas`. Coba juga file tanpa kolom `nis` | "File tidak punya kolom kelas. Pilih kelas di atas, atau tambahkan kolom kelas di file." / "Baris pertama harus berisi judul kolom: nis, nama, kelas." | |
| 2.3.5 | Pilih **Kelas** `X TKJ 1`, unggah file berkolom `nis,nama,kelas` yang salah satu barisnya berkelas lain (misalnya `X TKJ 2`) | Baris itu ditolak: "kelas X TKJ 2 berbeda dengan kelas yang dipilih (X TKJ 1)." | |
| 2.3.6 | Pilih "Banyak kelas", unggah file `nis,nama,kelas` berisi dua kelas berbeda. Tulis salah satunya `x tkj1` (huruf kecil, tanpa spasi) | `x tkj1` tetap dikenali sebagai X TKJ 1. Pratinjau menyebut jumlah per kelas. Setelah impor, setiap siswa masuk kelas sesuai kolom `kelas` | |
| 2.3.7 | Klik **Unduh template CSV** dan **Template banyak kelas** | Terunduh file CSV berisi judul kolom `nis,nama,nisn,jk` dan `nis,nama,kelas,nisn,jk` | |
| 2.3.8 | Di daftar siswa yang difilter satu kelas, klik **Impor CSV** | Kolom **Kelas** di form impor sudah terisi kelas itu | |
| 2.3.9 | Login sebagai `99000001` dengan password `99000001` (NIS) | Langsung masuk halaman **Ganti Password** dengan pemberitahuan password awal, tanpa menu bawah. Membuka `/siswa` dikembalikan ke halaman ini | |
| 2.3.10 | Ganti password (password lama = NIS) | Langsung masuk beranda siswa. Badge **Password awal** di daftar siswa admin hilang. Login berikutnya memakai password baru | |
| 2.3.11 | Pilih "Banyak kelas", unggah file yang kolom `kelas`-nya berisi kelas yang tidak ada, misalnya `XIV RPL 9` | Pratinjau langsung menulis 'Baris 2: kelas "XIV RPL 9" tidak ada. Kelas yang tersedia: ...' beserta daftar kelasnya. Jika tetap diimpor, seluruh impor dibatalkan | |
| 2.3.12 | Unggah file berkolom `nisn` dan `jk`, satu baris dengan NISN 9 digit | Pratinjau menulis "1 baris salah" dan "Baris 2: NISN harus 10 digit angka. Kosongkan jika belum ada." Setelah file diperbaiki dan dipilih ulang, kolom NISN dan JK terisi di pratinjau. Setelah diimpor, NISN tampil di daftar siswa dan jenis kelamin di halaman siswa | |

### 2.4 Guru, Orang Tua, dan Konselor BK

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.4.1 | **Guru** → tambah guru dengan NIP salah format, NIP kembar, atau username kembar | Ditolak dengan pesan yang jelas | |
| 2.4.2 | Tambah guru yang benar dengan username berhuruf besar | Pesan "Guru <nama> ditambahkan dan bisa login dengan username <username huruf kecil>. Atur jadwal mengajarnya di menu Jadwal, dan wali kelas di menu Kelas." Guru bisa login | |
| 2.4.3 | **Orang Tua** → tambah orang tua | Pesan menyebut username-nya dan cara menghubungkan ke anak (halaman siswa, isian **Orang tua / wali**). Bisa login ke `/orang-tua` | |
| 2.4.4 | **Konselor BK** → **Tambah Guru BK** | Bisa login ke `/bk` | |
| 2.4.5 | Ubah data Guru BK yang sudah ada, isi juga password baru | "Data <nama> disimpan. Password diganti." | |

### 2.5 Nonaktifkan Akun

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.5.1 | Login sebagai siswa di browser lain. Admin menonaktifkan siswa itu | Begitu siswa pindah halaman, dia langsung keluar dan tidak bisa login lagi | |
| 2.5.2 | Admin mengaktifkan kembali | Siswa bisa login lagi | |
| 2.5.3 | Ulangi untuk akun guru, orang tua, dan Guru BK | Hasilnya sama | |
| 2.5.4 | Lihat kartu "Siswa aktif" di dashboard saat **akun** siswa dinonaktifkan | Angka **tidak** berubah, karena siswa itu masih bersekolah. Angka baru berkurang saat status siswa diubah menjadi Pindah sekolah, Keluar, atau Lulus (2.2.12), dan bertambah lagi saat dikembalikan Aktif | |

### 2.6 Jadwal Pelajaran

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.6.1 | Tambah jadwal dengan jam selesai sebelum jam mulai (jam dan menit dipilih dari dropdown) | Ditolak | |
| 2.6.2 | Tambah jadwal yang bentrok untuk guru yang sama | Ditolak: jadwal guru bentrok | |
| 2.6.3 | Tambah jadwal yang bentrok untuk kelas yang sama | Ditolak: jadwal kelas bentrok | |
| 2.6.4 | Tambah, ubah, lalu hapus jadwal yang benar. Kelas, mapel, dan guru dipilih dari daftar | Semua berhasil, dengan pesan yang menyebut mapel, kelas, hari, dan jamnya. Jadwal yang belum pernah dipakai sesi boleh dihapus | |
| 2.6.5 | Nonaktifkan seorang guru, lalu buka form jadwal | Guru itu tidak muncul di pilihan | |
| 2.6.6 | **Tambah jadwal**, pilih jam mulai `07` : `00`, lalu klik **2 JP** | Jam selesai terisi `08` : `30` (2 x 45 menit), tombol **2 JP** tersorot. Tombol JP tidak bisa diklik sebelum jam mulai dipilih | |
| 2.6.7 | Setelah 2.6.6, ubah jam mulai menjadi `08` : `00` | Jam selesai ikut bergeser menjadi `09` : `30`. Jam selesai tetap bisa diubah manual | |
| 2.6.8 | Buka **Ubah** pada jadwal yang menitnya bukan kelipatan 5 (misalnya hasil uji sebelumnya `21:11`) | Jam yang tersimpan tetap tampil apa adanya, tidak berubah sendiri | |
| 2.6.9 | Buka **Jadwal** | Judul menyebut semester yang ditampilkan, misalnya "Semester Ganjil 2026/2027 (berjalan)" beserta tanggalnya. Ada pilihan semester, kelas, dan guru di atas tabel | |
| 2.6.10 | Filter **Guru** ke guru yang belum punya jadwal, lalu filter **Kelas** ke kelas yang belum punya jadwal (misalnya X RPL 1) | "<nama guru> belum punya jadwal di Semester ..." dan "<kelas> belum punya jadwal di Semester ..." dengan tautan **Tambah jadwal** | |
| 2.6.11 | Buka **Ubah** pada jadwal yang sudah pernah dipakai sesi (misalnya jadwal `guru1` setelah bagian 3) | Semester, kelas, dan mapel terkunci dengan keterangan alasannya. Guru, hari, dan jam tetap bisa diubah. Tombol **Hapus jadwal** tidak ada, hanya **Nonaktifkan jadwal** | |
| 2.6.12 | **Nonaktifkan jadwal** → **Ya, lanjutkan** | Kembali ke daftar jadwal dengan pesan "Jadwal ... dinonaktifkan. ...". Barisnya bertanda **Nonaktif** dan jadwal itu hilang dari beranda guru dan siswa. **Aktifkan lagi** di halaman ubah mengembalikannya (ditolak jika sekarang bentrok) | |
| 2.6.13 | **Salin dari semester lain**: **Salin dari** semester berjalan, **Ke** semester berikutnya → **Lihat pratinjau** | Setiap jadwal tampil dengan hasil **Akan disalin** atau **Tidak disalin** beserta alasannya | |
| 2.6.14 | Klik **Salin N jadwal** → **Ya, lanjutkan**. Buka lagi pratinjau yang sama | "N jadwal disalin dari ... ke ...", lalu daftar jadwal semester tujuan terbuka. Pratinjau kedua menulis "Tidak disalin: Sudah ada di semester tujuan.", jadi jadwal tidak tergandakan | |

### 2.7 Lokasi Sekolah

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.7.1 | Tambah lokasi dengan latitude 200 atau radius 0 | Ditolak | |
| 2.7.2 | Tambah lokasi kedua lalu jadikan aktif | Hanya **satu** lokasi yang aktif. Pesannya menyebut radius lokasi baru dan "<lokasi lama> tidak dipakai lagi." | |
| 2.7.3 | Hapus lokasi yang tidak aktif | Berhasil. Lokasi aktif tidak punya tombol hapus | |
| 2.7.4 | Ubah lokasi aktif, hilangkan centang aktif, lalu simpan | Muncul peringatan "Belum ada lokasi aktif". **Aktifkan lagi** sesudahnya agar siswa bisa absen | |

### 2.8 Kelas, Jurusan, dan Wali Kelas

Menu **Wali Kelas** sudah digabung ke menu **Kelas** (iterasi 4).

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.8.1 | **Kelas** → pada baris sebuah kelas, pilih guru di kolom wali kelas → **Simpan** | "Wali kelas <kelas> disimpan: <nama guru>." Jika guru itu sudah mewalikan kelas lain, pesannya menyebut kelas itu. Guru itu mendapat menu **Kelas Saya** dan **Izin** | |
| 2.8.2 | Ganti wali kelas ke guru lain | Menu wali kelas pindah ke guru yang baru | |
| 2.8.3 | **Kelas** | Kelas tahun ajaran berjalan dikelompokkan per tingkat (X, XI, XII) dengan jurusan, wali kelas, dan jumlah siswa. Tahun ajaran lain bisa dipilih | |
| 2.8.4 | **Tambah kelas**: pilih **Tingkat** `XII`, **Jurusan** `TKJ`, isi **Nomor rombel** `2` | **Nama kelas** terisi otomatis "XII TKJ 2" dan tetap bisa diubah. Setelah disimpan: "Kelas XII TKJ 2 (tahun ajaran ...) ditambahkan, belum ada wali kelas." | |
| 2.8.5 | Tambah kelas yang sama sekali lagi | Ditolak: "Kelas XII TKJ 2 sudah ada di tahun ajaran .... Nomor rombel berikutnya yang belum dipakai: 3 (XII TKJ 3)." Isian tidak hilang | |
| 2.8.6 | **Tambah beberapa kelas**: tingkat `X`, jurusan `RPL`, jumlah rombel `3` | X RPL 2 dan X RPL 3 ditambahkan. Pesan menyebut X RPL 1 sudah ada sehingga dilewati | |
| 2.8.7 | **Jurusan** → tambah jurusan dengan kode yang sudah ada (misalnya `rpl`) | Ditolak: "Kode jurusan RPL sudah dipakai." Kode jurusan selalu disimpan huruf besar | |
| 2.8.8 | Buka **Ubah** pada kelas yang sudah punya siswa (misalnya XI RPL 1). Lalu buka **Ubah** pada XII TKJ 2 dari 2.8.4 | XI RPL 1 tidak punya tombol hapus, dengan keterangan "Kelas ini sudah punya N riwayat siswa, N jadwal, dan N kegiatan kalender, jadi tidak bisa dihapus." Pilihan tahun ajarannya terkunci. XII TKJ 2 yang masih kosong bisa dihapus lewat **Hapus kelas** → **Ya, lanjutkan** | |

### 2.9 Kalender Sekolah

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.9.1 | **Kalender** → **Tambah**, jenis **Libur** hari ini, centang satu kelas di **Kelas yang terdampak** | Ringkasan di atas centang berbunyi "Berlaku untuk 1 kelas: ...". Setelah disimpan, beranda guru dan siswa kelas itu menampilkan "Libur: ...". Sesi pelajaran kelas itu tidak bisa dibuka. Kelas lain tetap bisa | |
| 2.9.2 | Tambah **Kegiatan** hari ini dengan guru penanggung jawab dan jam yang sedang berjalan | Guru penanggung jawab melihat tombol **Buka sesi kegiatan** | |
| 2.9.3 | Isi jam selesai sebelum jam mulai, atau rentang tanggal lebih dari 62 hari | Ditolak | |
| 2.9.4 | Ubah lalu hapus libur yang belum dipakai | Berhasil | |
| 2.9.5 | Buka kegiatan yang sudah punya sesi | Tampil daftar kehadiran kegiatan. Tidak ada tombol hapus | |
| 2.9.6 | Di form kalender, klik **Semua kelas XI**, lalu **Semua kelas** | Semua kelas XI tercentang dan ringkasannya menyebut jumlah dan nama kelasnya. Tombolnya berubah menjadi **Lepas kelas XI**. **Semua kelas** melepas semua centang, dan ringkasannya kembali "Berlaku untuk semua kelas" | |
| 2.9.7 | Centang beberapa kelas, lalu isi **Sampai tanggal** setelah akhir tahun ajaran (setelah 30 Juni) | Ditolak: "... Pisahkan menjadi dua entri." Centang kelas tidak hilang | |

### 2.10 Izin & Sakit, Dispensasi, PKL, dan Absen Harian

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.10.1 | **Izin & Sakit** setelah ada siswa yang mengajukan | Pengajuan tampil di tab **Menunggu** beserta nama wali kelasnya | |
| 2.10.2 | Klik **Setujui** pada satu pengajuan dan **Tolak** pada yang lain | Pindah ke tab Disetujui/Ditolak. Siswa melihat status yang sama | |
| 2.10.3 | **Dispensasi** | Tampil semua dispensasi dengan "Dibuat oleh" berisi **nama** pembuatnya (bukan username). Semua kelas bisa dipilih. Dispensasi tidak ikut di antrean Izin & Sakit | |
| 2.10.4 | **PKL** → pilih kelas XI RPL 1 → **Tampilkan siswa** → **Pilih semua**, hapus centang satu siswa. Isi **Mulai PKL** hari ini, **Selesai PKL** 3 bulan lagi, dan **Tempat PKL** → **Simpan PKL** | "PKL dicatat untuk N siswa." Di daftar bawah tampil siswa itu dengan tanggal, badge **Sedang PKL**, dan tempatnya. Siswa yang sudah punya izin, sakit, atau dispensasi di rentang itu dilewati dan disebut namanya. Data PKL tidak ikut di antrean Izin & Sakit | |
| 2.10.5 | Guru membuka sesi XI RPL 1 hari ini. Lihat daftar hadirnya. Setelah sesi berakhir, buka **Laporan** kelas itu | Siswa PKL berstatus **PKL** dengan "Tempat PKL: ...", bukan Tidak hadir, dan tanpa tombol **Izin tidak jelas?**. Ringkasan di atas ada "PKL: N". Di laporan muncul kolom **PKL**. Siswa yang PKL selama periode itu punya Kehadiran **-**, karena sesi PKL tidak dihitung | |
| 2.10.6 | Di daftar PKL, klik **Ubah tanggal selesai** → isi tanggal lain → **Simpan**. Ulangi dengan tanggal sebelum tanggal mulai. Lalu klik **Hapus** → **Ya, lanjutkan** | Tanggal selesai berubah. Tanggal sebelum tanggal mulai ditolak. Pertanyaan konfirmasi Hapus terbaca utuh di dalam tabel, tidak terpotong di kanan. Setelah dihapus, siswa itu kembali dihitung seperti biasa (bisa alpa) | |
| 2.10.7 | Login siswa yang sedang PKL. Lihat beranda, lalu coba ajukan izin untuk hari ini | Beranda: "Hari ini Anda tercatat PKL". Di **Pengajuan saya**, PKL berlabel **Tercatat** (bukan Disetujui) dengan "Tempat PKL: ...". Pengajuan izin ditolak: "Pada tanggal tersebut Anda tercatat sedang PKL, jadi tidak perlu mengajukan izin." | |
| 2.10.8 | **Absen Harian** (hari sekolah, setelah 15 menit sebelum jam masuk) | Tabel semua kelas: status (**Aktif**, **Selesai**, atau **Belum dibuka**), nama wali kelas, kehadiran, dan absen pulang. Di atas tertulis berapa kelas yang sudah membuka absen harian. Kelas tanpa wali kelas: "Atur wali kelas dulu di menu Kelas." | |
| 2.10.9 | Di baris kelas yang belum dibuka, klik **Buka** → **Ya, lanjutkan** | Pindah ke halaman absen harian kelas itu dengan QR dan daftar hadir. Sesinya tercatat milik wali kelas, jadi wali kelas bisa melanjutkannya dari Beranda | |

### 2.11 Laporan dan Excel

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.11.1 | **Laporan** → pilih kelas dan periode → **Tampilkan** | Tabel per siswa: Hadir, Terlambat, Izin, Sakit, Dispensasi, PKL (hanya jika ada siswa PKL), Menunggu, Alpa, Tidak selesai, Manual, Kehadiran %, Hari izin, Hari sakit, dan baris Total | |
| 2.11.2 | Bandingkan angkanya dengan daftar hadir tiap sesi di periode itu | Angkanya cocok | |
| 2.11.3 | Klik **Unduh Excel** lalu buka filenya | Angka di Excel sama dengan di layar | |
| 2.11.4 | Klik nama siswa | Riwayat per pelajaran siswa itu, termasuk izin dan kegiatan sekolah | |
| 2.11.5 | Login sebagai guru, buka `/admin/laporan` | Ditolak (dikembalikan ke `/guru`) | |
| 2.11.6 | Siswa mengajukan izin untuk hari yang ada sesinya, tetapi belum dikonfirmasi. Buka laporan periode itu | Kolom **Menunggu** bertambah 1, **Alpa** tidak. Setelah izin **ditolak**, sesi itu pindah ke Alpa | |
| 2.11.7 | Siswa sakit 2 hari (disetujui). Guru hanya membuka sesi di hari pertama, padahal kelas itu juga berjadwal di hari kedua | **Sakit** 1 (per sesi), **Hari sakit** 2 (per hari). Hari libur di kalender sekolah tidak ikut dihitung | |
| 2.11.8 | **Laporan** → klik tab **Harian** → pilih kelas dan periode → **Tampilkan**. Lalu **Unduh Excel** | Rekap absen harian: "N hari absen harian", kolom **Tidak absen pulang**, tanpa kolom Hari izin dan Hari sakit. Tab **Per pelajaran** tetap sama seperti sebelumnya. Excel berjudul "Rekap Absen Harian Siswa" | |
| 2.11.9 | Dari rekap harian, klik nama siswa | Riwayat siswa punya bagian **Absen harian (pagi dan pulang)**: hadir pagi berapa hari, terlambat berapa kali, dan tidak absen pulang berapa kali | |

### 2.12 Pengaturan

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.12.1 | Ubah **Batas alpa**, **Batas terlambat**, dan **Periode (hari)** → **Simpan pengaturan** | "Pengaturan disimpan." Daftar di halaman Guru BK menyesuaikan | |
| 2.12.2 | Ubah **Lama 1 jam pelajaran** menjadi `40` → **Simpan jam pelajaran**. Buka **Tambah jadwal**, pilih jam mulai `07:00`, klik **2 JP**. Kembalikan ke `45` setelah uji | "Lama jam pelajaran disimpan." Jam selesai terisi `08:20`. Jadwal yang sudah ada tidak berubah | |
| 2.12.3 | Bagian **Lampiran surat izin dan surat dokter**: ubah **Surat dokter wajib jika sakit** menjadi `6` → **Simpan aturan lampiran**. Kembalikan ke `5` setelah uji | Tersimpan. Teks bantuan di form izin siswa ikut menyebut 6 hari sekolah | |
| 2.12.4 | Bagian **Penyimpanan lampiran** setelah siswa mengirim beberapa lampiran | Tampil jumlah dan total ukuran lampiran, serta waktu pembersihan terakhir | |
| 2.12.5 | Klik **Bersihkan sekarang** → **Ya, lanjutkan** | "Pembersihan selesai: ... lampiran dihapus karena masa simpan berakhir." Lampiran izin semester ini **tidak** ikut terhapus | |
| 2.12.6 | Bagian **Absen selesai**: isi **Dibuka setelah** `50` dan **Ditutup setelah selesai** `5` → **Simpan aturan absen selesai**. Guru membuka sesi baru. Kembalikan ke `67` dan `10` setelah uji | "Aturan absen selesai disimpan." Contoh di bawahnya menjadi "Pelajaran 90 menit: absen selesai dibuka di menit ke-45". Di halaman sesi guru, jam absen selesai untuk pelajaran 60 menit dimulai 30 menit setelah jam mulai, dan berakhir 5 menit setelah pelajaran selesai | |
| 2.12.7 | Bagian **Absen harian**: isi **Jam masuk** `07:00`, **Jam pulang** `15:30`, **Absen pulang dibuka** `15` → **Simpan jam absen harian**. Lalu coba jam pulang sebelum jam masuk | "Jam absen harian disimpan." Contoh di bawahnya: dibuka mulai 06:45, terlambat setelah 07:05, absen pulang mulai 15:15. Jam pulang sebelum jam masuk ditolak | |

### 2.13 Tahun Ajaran dan Semester

Contoh tahun di bawah mengikuti uji pada semester Ganjil 2026/2027. Jika diuji di tahun ajaran lain, gunakan tahun ajaran berikutnya dari tahun berjalan.

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.13.1 | **Tahun Ajaran** | Daftar tahun ajaran beserta kedua semesternya. Tahun ajaran berjalan bertanda **Berjalan**, semester yang sedang berlangsung bertanda **Sedang berjalan** | |
| 2.13.2 | **Tambah tahun ajaran**, pilih **Tahun mulai** tahun depan. Ganti pilihan tahun mulai beberapa kali | Nama (misalnya 2027/2028) dan semua tanggal terisi otomatis: 1 Juli sampai 30 Juni, Ganjil Juli-Desember, Genap Januari-Juni. Tanggal ikut berganti saat tahun mulai diganti | |
| 2.13.3 | Simpan tahun ajaran dari 2.13.2 | "Tahun ajaran 2027/2028 ditambahkan. ... Langkah berikutnya: tambahkan kelas untuk tahun ajaran ini." Barisnya menampilkan **Belum ada kelas, tambahkan** | |
| 2.13.4 | Tambah tahun ajaran lain yang **Berlaku dari**-nya masuk rentang 2027/2028 (misalnya tahun mulai 2028, berlaku dari 1 Juni 2028) | Ditolak: "Bentrok dengan tahun ajaran 2027/2028 (...)" | |
| 2.13.5 | **Ubah** 2027/2028: buat semester Genap mulai sebelum semester Ganjil selesai, atau semester Genap selesai setelah tahun ajaran berakhir | Ditolak dengan pesan di kolom yang salah, misalnya "Semester Genap harus dimulai setelah semester Ganjil selesai (...)" atau "Semester Genap harus berada di dalam tahun ajaran, yang selesai ..." | |
| 2.13.6 | Buka **Ubah** tahun ajaran berjalan, lalu tahun ajaran dari 2.13.3 | Tahun ajaran berjalan tidak punya tombol hapus, dengan keterangan "Tahun ajaran yang sudah punya kelas atau jadwal tidak bisa dihapus, ...". Tahun ajaran 2.13.3 yang belum punya kelas punya tombol **Hapus tahun ajaran** (jangan dihapus, masih dipakai di 2.15) | |

### 2.14 Mata Pelajaran

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.14.1 | **Mapel** → **Tambah mapel** dengan nama `basis  DATA` (dua spasi, huruf besar) | Ditolak: 'Mapel "Basis Data" sudah ada.' | |
| 2.14.2 | Tambah mapel baru dengan **Kelompok** `Kejuruan` | "Mapel ... (Kejuruan) ditambahkan dan bisa dipilih di form jadwal." Mapel itu muncul di pilihan **Tambah jadwal** | |
| 2.14.3 | **Ubah** mapel itu, hilangkan centang **Aktif (bisa dipilih di form jadwal)** → simpan | Pesan menyebut mapel dinonaktifkan dan tidak muncul lagi di form jadwal; jadwal yang sudah ada tetap berjalan | |
| 2.14.4 | Buka **Ubah** pada mapel yang sudah dipakai jadwal (misalnya Pemrograman Web) | Tidak ada tombol hapus, dengan keterangan "Mapel ini dipakai N jadwal, jadi tidak bisa dihapus. Jika tidak diajarkan lagi, hilangkan centang Aktif ..." | |

### 2.15 Kenaikan Kelas dan Kelulusan

Butuh tahun ajaran berikutnya dari 2.13.3. Untuk menguji kelulusan, tambahkan dulu satu siswa baru di kelas `XII RPL 1` (seperti 2.2.3), karena kelas XII di data awal belum punya siswa.

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.15.1 | **Kelas** → **Kenaikan kelas** | "Tahun ajaran 2027/2028 belum punya kelas" dengan tombol **Salin N kelas dari 2026/2027**. Setelah **Ya, lanjutkan**: "N kelas disalin dari ... Sekarang naikkan siswa per kelas." Siswa dan wali kelas tidak ikut disalin | |
| 2.15.2 | Lihat tabel per tingkat | Setiap kelas asal punya usulan tujuan: XI RPL 1 → XII RPL 1, kelas XII → **Lulus**. Status **Belum diproses**, atau "Tidak ada siswa" untuk kelas kosong | |
| 2.15.3 | **Proses** XI RPL 1, lepas centang satu siswa | Siswa itu bertanda **Tinggal kelas** dengan pilihan kelas setingkat tahun depan (XI RPL 1). Ringkasan di bawah: "XI RPL 1 → XII RPL 1: 2 siswa naik, 1 tinggal kelas." | |
| 2.15.4 | **Simpan kenaikan XI RPL 1** → baca konfirmasi → **Ya, lanjutkan** | Konfirmasi menyebut jumlah yang naik, nama yang tinggal kelas, serta tanggal kelas lama berakhir (30 Juni) dan kelas baru dimulai (1 Juli). Setelah disimpan, statusnya **Selesai** dengan "2 naik · 1 tinggal kelas". Di halaman siswa, kelas tahun depan bertanda **Akan datang**. Laporan dan **Kelas Saya** tahun ini tidak berubah | |
| 2.15.5 | **Lihat** XI RPL 1 → **Batalkan kenaikan XI RPL 1** → **Ya, lanjutkan** | "Kenaikan XI RPL 1 dibatalkan. 3 siswa kembali tercatat di XI RPL 1 (2026/2027)." Kelas tahun depan siswa itu hilang dari riwayat kelasnya | |
| 2.15.6 | **Proses** XII RPL 1 | Kelas tujuan berisi **Lulus (tidak ada kelas tujuan)**. Konfirmasi menyebut "... siswa lulus. Akun login mereka dinonaktifkan." Setelah disimpan, siswa itu tidak bisa login dan berstatus **Lulus** | |
| 2.15.7 | **Lihat** XII RPL 1 → **Batalkan kenaikan XII RPL 1** | Siswa kembali berstatus Aktif dan bisa login lagi | |

### 2.16 Menu, Pesan, dan Ukuran Teks

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.16.1 | Lihat menu samping admin | Menu dikelompokkan: **Kehadiran** (Dashboard, Absen Harian, Izin & Sakit, Dispensasi, PKL, Laporan), **Data Sekolah** (Tahun Ajaran, Kelas, Mapel, Jadwal, Kalender, Lokasi Sekolah), **Pengguna** (Siswa, Guru, Konselor BK, Orang Tua), lalu **Pengaturan** | |
| 2.16.2 | Simpan data apa pun yang kembali ke halaman lain (tambah kelas, simpan siswa, salin jadwal) | Pesan hijau di halaman tujuan menyebut apa yang terjadi (nama, kelas, tanggal), bukan hanya "Berhasil". Pesan tetap terlihat sampai ditutup dengan tombol ✕ atau pindah halaman | |
| 2.16.3 | Perbesar browser ke 200% (Ctrl dan +), lalu buka form tambah siswa, form jadwal, dan halaman kenaikan kelas | Tidak ada teks terpotong atau tombol tertutup. Teks di dalam isian sama besar dengan teks biasa | |
| 2.16.4 | Isi form tambah kelas hanya dengan keyboard (Tab, panah, Enter) | Semua isian bisa dicapai dan dipilih, lalu form terkirim dengan Enter | |

---

## 3. Guru (login `guru1`)

Pastikan sudah ada jadwal `guru1` yang sedang berjalan hari ini (lihat Persiapan).

### 3.1 Beranda

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 3.1.1 | Buka **Beranda** | Sapaan, jumlah jadwal hari ini, kartu **Jadwal hari ini**, dan daftar **Jadwal mengajar minggu ini** | |
| 3.1.2 | Lihat kartu jadwal yang jamnya belum tiba (lebih dari 15 menit lagi) | Tertulis "Sesi bisa dibuka mulai pukul ..." | |
| 3.1.3 | Lihat kartu jadwal yang jamnya sudah lewat | Tertulis "Jam pelajaran sudah selesai." | |
| 3.1.4 | Saat sesi aktif, lihat kartu jadwalnya | Ada ringkasan "x/y hadir" dan "x/y absen selesai" dengan bilah progres yang berubah sendiri. Jika ada siswa izin, di bawahnya tertulis misalnya "1 izin/sakit · 1 izin menunggu" | |
| 3.1.5 | Sebagai wali kelas, saat ada izin yang menunggu | Muncul pemberitahuan "N pengajuan izin/sakit ... menunggu konfirmasi" | |
| 3.1.6 | Buat jadwal `guru2` untuk kelas XI RPL 1 hari ini (seperti di Persiapan). Saat ada siswa XI RPL 1 yang izin hari ini, login `guru2` dan buka sesinya | Kartu jadwal menampilkan jumlah izin, ditambah "Izin/sakit kelas XI RPL 1 dikonfirmasi oleh wali kelas, Budi Santoso." (`guru2` bukan wali kelas XI RPL 1) | |

### 3.2 Sesi Absensi

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 3.2.1 | Klik **Buka sesi absensi** | QR besar tampil, semua siswa kelas berstatus "Belum absen". Di atas jam absen masuk ada kotak **Tepat waktu (Hadir) sampai ...**, yaitu 5 menit setelah jam mulai pelajaran (atau setelah sesi dibuka, jika dibuka setelah pelajaran dimulai) | |
| 3.2.2 | Biarkan terbuka, siswa absen dari browser lain | Daftar dan ringkasan berubah sendiri dalam ±10 detik | |
| 3.2.3 | Klik **Absen manual** pada siswa, pilih status, isi alasan → **Simpan** | Siswa tercatat dengan badge **Manual** beserta alasannya. Tanpa alasan ditolak | |
| 3.2.4 | Klik **Batalkan manual** | Siswa kembali "Belum absen" | |
| 3.2.5 | Klik **Tutup sesi** | QR hilang. Siswa yang belum absen menjadi "Tidak hadir" | |
| 3.2.6 | Kembali ke beranda → **Buka sesi lagi** | Sesi yang sama aktif lagi, beserta daftar hadirnya | |
| 3.2.7 | Buka daftar hadir sesi hari kemarin | Tidak ada tombol Absen manual | |
| 3.2.8 | Login `guru2`, buka alamat sesi milik `guru1` | "Halaman tidak ditemukan" | |
| 3.2.9 | Menu **Riwayat Sesi** | Daftar sesi yang pernah dibuka, terbaru di atas, 10 sesi per halaman dengan tombol **Lebih baru** dan **Lebih lama** (D-31) | |
| 3.2.10 | Ada siswa yang izinnya masih menunggu untuk hari ini | Barisnya berstatus **Izin menunggu**. Ringkasan punya "Izin menunggu: 1", dan siswa itu **tidak** ikut dihitung di "Belum absen"/"Tidak hadir" | |
| 3.2.11 | Biarkan layar sesi terbuka, perhatikan tulisan di bawah QR | "QR berganti setiap 30 detik · N detik lagi". Saat hitungan habis, gambar QR berganti sendiri tanpa memuat ulang halaman | |
| 3.2.12 | Siswa absen dengan GPS buatan tepat di titik sekolah (latitude `-6.17511`, longitude `106.865039`) | Absen diterima. Di layar guru, barisnya punya badge **Lokasi perlu dicek** dengan alasan "Tepat di titik pusat lokasi absen", dan di atas tabel ada kotak "Lokasi absen 1 siswa perlu dicek". Siswa yang absen dengan koordinat wajar tidak ditandai | |
| 3.2.13 | Matikan internet laptop guru saat sesi terbuka, tunggu sekitar 40 detik | QR memudar dan muncul "QR belum diperbarui dan tidak bisa dipakai. Periksa koneksi internet perangkat ini." Setelah internet nyala, QR kembali normal dalam 10 detik | |
| 3.2.14 | Siswa yang sakitnya sudah disetujui wali kelas untuk hari ini tetap scan QR | Absen diterima. Di layar guru, barisnya Hadir/Terlambat dengan badge **Sakit disetujui** dan keterangan "Hari ini tercatat sakit, tetapi siswa absen sendiri..." | |
| 3.2.15 | Buka sesi 10 menit **sebelum** jam pelajaran. Siswa langsung scan | Siswa tercatat **Hadir**. Penjelasan di bawah QR menyebut "5 menit setelah pelajaran dimulai pukul ..." | |
| 3.2.16 | Login `guru2`, buka sesi Basis Data di XI RPL 1 pada hari ada siswa yang izinnya masih menunggu (berlampiran) | Baris siswa itu menampilkan alasan izin dan lampirannya, yang bisa dibuka. Tombol **Izin tidak jelas?** → tulis alasannya → **Kirim ke wali kelas**: catatan tampil di baris itu, dengan tombol **Ubah catatan** dan **Batalkan catatan**. Wali kelas (`guru1`) membuka sesinya sendiri: tidak ada tombol itu, tetapi ada petunjuk ke menu **Izin** | |

### 3.3 Dispensasi

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 3.3.1 | Login `guru1` (wali kelas XI RPL 1) → **Dispensasi** → centang beberapa siswa, isi tanggal dan kegiatan → **Simpan dispensasi** | Siswa XI RPL 1 langsung tampil tanpa perlu memilih kelas. "Dispensasi dibuat untuk N siswa". Di daftar hadir, siswa itu berstatus **Dispensasi** | |
| 3.3.2 | Buat dispensasi untuk siswa yang sudah punya izin di tanggal itu | Siswa itu dilewati dan namanya disebutkan | |
| 3.3.3 | Klik **Batalkan** pada dispensasi buatan sendiri | Dispensasi terhapus | |
| 3.3.4 | Login `admin`, buat dispensasi untuk siswa XI RPL 1. Lalu login `guru1` (wali kelas XI RPL 1) → **Dispensasi** | Di bagian **Dispensasi siswa kelas XI RPL 1** tampil dispensasi itu dengan "Dibuat oleh Admin TU", tanpa tombol **Batalkan** | |
| 3.3.5 | Login `guru2` (wali kelas XI RPL 2), buka alamat `/guru/dispensasi?kelas=XI RPL 1`. Lalu login guru yang bukan wali kelas | `guru2`: XI RPL 1 tidak ada di pilihan kelas dan form tidak tampil. Guru bukan wali kelas: menu **Dispensasi** tidak ada, dan alamatnya menampilkan "Dispensasi dibuat oleh wali kelas siswa atau Admin TU" | |
| 3.3.6 | Buka menu **Dispensasi** (wali kelas atau Admin TU) | Di atas form ada kotak **Aturan dispensasi**: untuk kegiatan resmi sekolah (siswa PKL memakai menu PKL), siapa yang membuat, langsung berlaku dan dihitung hadir, batas tanggal (60 hari sebelum, 7 hari sesudah, paling lama 186 hari), dan cara membatalkan | |

### 3.4 Wali Kelas

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 3.4.1 | **Kelas Saya** | Rekap per siswa kelas wali dengan filter periode. Klik nama membuka riwayat siswa | |
| 3.4.2 | Klik nama seorang siswa di **Kelas Saya**. Di alamat `/guru/kelas/siswa/<id>`, ganti `<id>` dengan ID siswa kelas XI RPL 2 (kelas `guru2`). ID bisa dilihat dari alamat halaman siswa itu di menu admin **Siswa** | "Halaman tidak ditemukan" | |
| 3.4.6 | Buka alamat `/guru/kelas?kelas=XI RPL 2` (kelas yang bukan kelas wali `guru1`) | Muncul pemberitahuan "Anda bukan wali kelas XI RPL 2. Ditampilkan kelas wali Anda, XI RPL 1." Data kelas XI RPL 2 tidak tampil | |
| 3.4.3 | **Izin** → **Setujui** satu pengajuan, **Tolak** yang lain | Status berubah. Siswa melihat hasilnya | |
| 3.4.4 | Login sebagai guru yang **bukan** wali kelas | Menu **Kelas Saya** dan **Izin** tidak ada | |
| 3.4.5 | Login `guru1`, buka menu **Izin** | Pengajuan dari kelas XI RPL 2 (kelas `guru2`) tidak terlihat | |
| 3.4.7 | Menu **Izin**, pengajuan yang berlampiran foto → klik gambar kecilnya | Foto tampil besar di halaman yang sama, dengan tombol **Tutup** dan **Buka di tab baru**. Lampiran PDF dibuka di tab baru | |
| 3.4.8 | Admin TU menonaktifkan jadwal `guru2` di XI RPL 1. Login `guru2`, buka alamat lampiran milik siswa XI RPL 1 (salin alamat dari 3.4.7, bentuknya `/lampiran/<angka>`). Setelah itu aktifkan lagi jadwalnya | "Halaman tidak ditemukan", karena `guru2` bukan wali kelasnya dan tidak mengajar kelas itu. Saat jadwalnya aktif dan tanggal izin ada di semester jadwal itu, lampirannya terbuka (D-25) | |
| 3.4.9 | Setelah 3.2.16, login `guru1` → **Izin** | Pengajuan itu menampilkan "Guru mapel Siti Rahmawati menandai tidak jelas: ...". Tombol **Setujui** dan **Tolak** tetap ada | |
| 3.4.10 | Login `guru1` (wali kelas XI RPL 1) di hari sekolah → **Beranda** → kartu **Absen harian · XI RPL 1** → **Buka absen harian** | Halaman QR dengan keterangan "absen harian". Kotak **Absen pagi** dan **Absen pulang** menunjukkan jamnya. Kembali ke Beranda: kartu bertanda **Sesi aktif** dan tombol **Tampilkan QR dan daftar hadir** | |
| 3.4.11 | Siswa XI RPL 1 scan QR absen harian sebelum jam masuk + 5 menit, lalu satu siswa lagi setelahnya | "Absen pagi berhasil" (Hadir) dan "Absen pagi berhasil (Terlambat)". Di daftar hadir kolomnya **Pagi** dan **Pulang** | |
| 3.4.12 | Siswa scan lagi sebelum absen pulang dibuka, lalu setelah dibuka | Sebelum: "Belum waktunya absen pulang" beserta jamnya. Sesudah: **Ya, absen pulang** → "Absen pulang berhasil" | |

---

## 4. Siswa (login `2024001`)

### 4.1 Beranda

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 4.1.1 | Buka **Beranda** | Nama, kelas, tombol **Scan QR untuk absen**, dan daftar pelajaran hari ini | |
| 4.1.2 | Setelah absen masuk | Kartu pelajaran menampilkan status Hadir/Terlambat, jam masuk, dan jam mulai absen selesai | |
| 4.1.6 | Saat sesi dibuka dan siswa belum absen | Kartu pelajaran bertuliskan "Absen paling lambat pukul ... agar tidak terlambat" | |
| 4.1.7 | Siswa yang tercatat Terlambat | Kartu pelajaran menyebutkan jam absen masuknya, jam batas tepat waktu, dan jam sesi dibuka | |
| 4.1.3 | Setelah diabsen manual oleh guru | Kartu menampilkan "dicatat manual oleh guru" | |
| 4.1.4 | Hari libur untuk kelas siswa | Ada keterangan "Libur: ..." | |
| 4.1.5 | Ada kegiatan sekolah dengan sesi | Bagian **Kegiatan hari ini** tampil dengan statusnya | |
| 4.1.8 | Siswa yang sakit hari ini (disetujui), setelah sesi ditutup tanpa ia absen | Kartu pelajaran berstatus **Sakit**, bukan "Tidak hadir". Di atas ada keterangan "Hari ini Anda tercatat Sakit" | |
| 4.1.9 | Siswa yang izinnya hari ini masih menunggu | Kartu pelajaran berstatus **Izin menunggu**, dengan keterangan bahwa pengajuannya masih menunggu konfirmasi wali kelas | |

### 4.2 Absen

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 4.2.1 | Scan QR dari dalam radius, sebelum batas tepat waktu (5 menit setelah jam mulai pelajaran) | "Absen masuk berhasil", status **Hadir** | |
| 4.2.2 | Scan setelah batas tepat waktu (siswa lain) | Status **Terlambat**, beserta "Batas tepat waktu sesi ini pukul ..." | |
| 4.2.3 | Scan lagi sebelum absen selesai dibuka (awalnya 67% pelajaran) | "Belum waktunya absen selesai ... mulai pukul ..." | |
| 4.2.4 | Scan setelah absen selesai dibuka → **Ya, absen selesai** | Jam selesai tercatat | |
| 4.2.5 | Scan dari luar radius | Ditolak, disebutkan jaraknya. Ada tombol **Coba lagi** | |
| 4.2.6 | Scan dengan akurasi GPS buruk (di DevTools, isi accuracy 200) | Ditolak "Sinyal GPS kurang akurat" | |
| 4.2.7 | Tolak izin lokasi di browser | Muncul petunjuk cara mengizinkan lokasi | |
| 4.2.8 | Siswa kelas lain scan QR ini | Ditolak "QR Code ini untuk kelas ..." | |
| 4.2.9 | Buka link absen dengan kode asal-asalan | Ditolak, ada tombol Scan ulang | |
| 4.2.10 | Scan setelah guru menutup sesi | Ditolak "sudah ditutup atau kedaluwarsa" | |
| 4.2.11 | Matikan internet tepat sebelum absen terkirim, lalu nyalakan | Pesan "gagal terkirim". Setelah online, **Coba lagi** berhasil | |
| 4.2.12 | Ubah jam di laptop/HP, lalu absen | Jam yang tercatat tetap jam server | |
| 4.2.13 | Tidak absen selesai sampai 10 menit setelah pelajaran berakhir | Ditolak "Waktu absen selesai sudah lewat". Guru melihat badge **Tidak absen selesai** | |
| 4.2.14 | Foto QR di layar guru dengan HP lain. Tunggu sekitar 1 menit, lalu pindai foto itu | Ditolak "QR Code sudah berganti. Pindai lagi QR yang sedang tampil di layar guru, jangan dari foto." Klik **Scan ulang** lalu pindai QR di layar: absen langsung terkirim tanpa menunggu lokasi lagi | |
| 4.2.15 | Setelah 2/3 pelajaran, scan QR, tunggu 1 menit (QR di layar sudah berganti), baru klik **Ya, absen selesai** | Tetap berhasil. Jika menunggu lebih dari 2 menit, diminta memindai QR lagi | |
| 4.2.16 | Matikan izin lokasi untuk situs ini, lalu buka alamat `/siswa/absen?t=abc` | Langsung "QR Code tidak dikenali", tanpa diminta izin lokasi dan tanpa pesan tentang GPS | |

### 4.3 Riwayat dan Izin

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 4.3.1 | **Riwayat** → pilih bulan | Ringkasan (Hadir, Terlambat, Izin, Sakit, Dispensasi, Alpa, Kehadiran %), hitungan per hari untuk rapor, riwayat per pelajaran, dan daftar izin. Tampilan dan angkanya sama dengan yang dilihat orang tua untuk periode yang sama | |
| 4.3.1a | Bulan yang punya lebih dari 5 hari sekolah dengan sesi. Gulir ke bawah riwayat per pelajaran → **Lebih lama**, lalu **Lebih baru** | Riwayat dikelompokkan per hari, terbaru di atas, 5 hari per halaman (D-31). Tertulis "Halaman 1 dari N". Setelah tombol ditekan, layar kembali ke awal daftar. Ringkasan di atas tetap menghitung seluruh bulan. Halaman yang sama berlaku untuk orang tua, wali kelas, Guru BK, dan detail siswa di laporan Admin TU | |
| 4.3.2 | **Izin** → kirim alasan kurang dari 10 karakter, atau tanggal selesai sebelum tanggal mulai | Ditolak, isian tidak hilang | |
| 4.3.3 | Kirim pengajuan **Sakit** untuk hari ini | "Pengajuan terkirim dan menunggu konfirmasi wali kelas (nama)" | |
| 4.3.4 | Kirim pengajuan lain di tanggal yang sama | Ditolak: sudah ada pengajuan lain | |
| 4.3.5 | **Batalkan** pengajuan yang masih menunggu | Pengajuan hilang | |
| 4.3.6 | Lihat dispensasi dari guru | Berstatus Disetujui, tanpa tombol Batalkan | |
| 4.3.7 | **Izin** → pilih foto surat di **Lampiran surat (opsional)** | Pratinjau foto tampil dengan ukurannya. Foto besar bertuliskan "sudah dikecilkan". **Hapus pilihan** mengosongkan isian | |
| 4.3.8 | Kirim pengajuan dengan foto itu | Di **Pengajuan saya** ada gambar kecil **Lihat lampiran** yang bisa diperbesar | |
| 4.3.9 | Pilih file PDF di atas 2 MB | Langsung ditolak dengan pesan ukuran file, sebelum dikirim | |
| 4.3.10 | Ganti nama file teks menjadi `surat.jpg`, lalu kirim | Ditolak "Lampiran harus berupa foto (JPG atau PNG) atau file PDF.", isian lain tidak hilang | |
| 4.3.11 | Kirim **Sakit** Senin sampai Jumat (minggu sekolah penuh) tanpa lampiran | Ditolak "Sakit 5 hari sekolah atau lebih wajib melampirkan surat dokter." | |
| 4.3.12 | Kirim **Sakit** Senin sampai Kamis tanpa lampiran, lalu kirim lagi **Sakit** hari Jumat tanpa lampiran | Yang pertama diterima. Yang kedua ditolak dengan pesan yang sama, karena bersambung menjadi 5 hari sekolah | |
| 4.3.13 | Pada pengajuan yang masih menunggu, klik **Tambah lampiran**, pilih file → **Kirim lampiran**. Ulangi dengan **Ganti lampiran** | "Lampiran ditambahkan." lalu "Lampiran diganti." Lampiran yang tampil adalah yang terbaru | |
| 4.3.14 | Setelah pengajuan dikonfirmasi wali kelas | Tombol **Tambah lampiran** atau **Ganti lampiran** tidak ada lagi | |
| 4.3.15 | Buka **Izin** di dua tab. Isi tanggal yang sama di kedua tab, lalu klik **Kirim** di kedua tab secepat mungkin | Hanya satu pengajuan tersimpan. Tab yang lain mendapat "Sudah ada pengajuan lain yang menunggu atau disetujui pada tanggal tersebut." | |

---

## 5. Orang Tua

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 5.1 | Login `ortu1` | Ada tombol pilihan untuk 2 anak | |
| 5.2 | Pilih anak dan ubah periode → **Tampilkan** | Ringkasan (Hadir, Terlambat, Izin, Sakit, Dispensasi, Alpa, Kehadiran %), kalimat "Untuk rapor (per hari): sakit ... hari, izin ... hari", riwayat per pelajaran, dan daftar izin anak itu. Anak yang dipilih tetap sama | |
| 5.3 | Ubah angka `anak=` di alamat menjadi ID siswa lain | "Halaman tidak ditemukan" | |
| 5.4 | Login orang tua yang belum dihubungkan ke siswa | Pesan untuk menghubungi Admin TU | |
| 5.5 | Anak yang izinnya berlampiran (4.3.8): lihat daftar izin | Lampiran bisa dibuka. Orang tua siswa lain yang membuka alamat lampiran itu mendapat "Halaman tidak ditemukan" | |

---

## 6. Guru BK (login `bk1`)

Agar ada siswa yang muncul, perlu ada siswa dengan minimal 3 alpa dalam 30 hari. Caranya: buka sesi lalu tutup tanpa siswa itu absen, sebanyak 3 kali di hari berbeda.

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 6.1 | Buka **Perlu Perhatian** | Daftar siswa yang melewati batas alpa/terlambat, beserta jumlahnya. Sesi yang tertutup izin yang masih menunggu tidak dihitung alpa | |
| 6.2 | Filter per kelas → **Terapkan** | Hanya siswa kelas itu yang tampil | |
| 6.3 | Klik nama siswa, tulis catatan → **Simpan catatan** | "Catatan disimpan." Kolom tindak lanjut menampilkan "1 dalam proses" | |
| 6.4 | Klik **Tandai selesai** | Status catatan menjadi Selesai | |
| 6.5 | Wali kelas siswa itu membuka riwayatnya dari **Kelas Saya** | Catatan BK terlihat (hanya baca) | |
| 6.6 | Buka **Rekap Kelas** | Rekap semua kelas, tanpa tombol ubah data | |
| 6.6a | Di **Rekap Kelas**, pilih kelas yang hari ini membuka absen harian → klik tab **Harian** | Tertulis "N hari absen harian". Ada kolom **Tidak absen pulang**, angkanya sama dengan rekap harian di Laporan admin. Klik **Tampilkan** setelah mengganti tanggal: tab Harian tetap terpilih | |
| 6.7 | Buka **Catatan BK** | Semua catatan tindak lanjut tampil | |
| 6.8 | Ketik alamat `/admin`, `/guru`, `/siswa`, `/orang-tua` | Selalu dikembalikan ke `/bk` | |

---

## 7. Uji di HP Sungguhan

Kamera dan GPS di HP hanya bisa dipakai lewat **HTTPS**. Alamat seperti `http://192.168.x.x:3000` tidak akan bisa membuka kamera.

1. Jalankan semuanya dengan Docker: `bun run docker:up`. Tanpa Bun: `docker compose up -d --build`, lalu `./scripts/tunnel-url.sh`. Catat alamat `https://....trycloudflare.com` yang dicetak di akhir. Alamat ini berganti setiap kali tunnel menyala, jadi cek lagi dengan `bun run docker:url` sebelum menguji. Tunnel tidak menyala sendiri setelah komputer restart; jalankan `bun run docker:up` lagi. Selesai menguji, matikan dengan `docker compose stop tunnel`.
2. Tanpa Docker (cara lama): jalankan `cloudflared tunnel --url http://localhost:3000` dan catat alamatnya. Lalu di terminal lain, `bun run build` dan `PORT=3000 ORIGIN=https://....trycloudflare.com bun run start`. Tanpa `ORIGIN` yang sama dengan alamat tunnel, semua form ditolak.
3. Login admin lewat alamat tunnel itu (juga di laptop, bukan `localhost`), lalu atur **Lokasi Sekolah** ke tempat Anda menguji (radius 100 m).
4. Guru membuka sesi di laptop. Siswa membuka alamat yang sama di HP.

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 7.1 | Android (Chrome): menu **Absen** | Diminta izin kamera, kamera belakang terbuka | |
| 7.2 | Arahkan ke QR di layar laptop | QR terbaca, diminta izin lokasi, absen berhasil | |
| 7.3 | Pindai QR dengan aplikasi kamera bawaan HP | Link terbuka di browser dan absen langsung diproses | |
| 7.4 | iPhone (Safari): ulangi 7.1 sampai 7.3 | Hasilnya sama | |
| 7.5 | Absen dari dalam ruang kelas | Catat akurasi GPS jika ditolak | |
| 7.6 | Absen masuk, kunci layar, buka lagi setelah 2/3 pelajaran, lalu scan | Absen selesai berhasil | |
| 7.7 | Menu ⋮ → **Instal aplikasi** | Ikon "Absensi SMK" muncul di layar utama dan bisa dipakai absen | |
| 7.8 | Semua halaman di layar HP | Tidak ada yang perlu digeser ke samping. Siswa punya navigasi bawah (Beranda, Absen, Riwayat, Izin) | |
| 7.10 | Siswa: **Izin** → **Lampiran surat** di HP | HP menawarkan kamera, galeri, atau file. Foto dari kamera langsung tampil di pratinjau, sudah dikecilkan, lalu bisa dikirim | |
| 7.9 | Android: **Setelan** → **Tampilan** → **Ukuran font** paling besar. Buka beranda guru, halaman sesi guru, beranda siswa, izin siswa, dan beranda orang tua | Tidak ada teks terpotong atau saling menimpa. Tombol tetap mudah disentuh (minimal seukuran ujung jari) | |

---

## 8. Cek Angka Widget Cocok dengan Data

Bagian ini memastikan angka di dashboard dan ringkasan **sama** di semua tempat. Pakai satu skenario: kelas XI RPL 1, satu sesi hari ini.

**Siapkan:**
- `2024001` absen tepat waktu (Hadir).
- `2024003` absen setelah 5 menit (Terlambat).
- `2024004` mengajukan **Sakit** hari ini, lalu disetujui `guru1` (wali kelas).
- Guru menutup sesi.

| No | Lihat di | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 8.1 | Daftar hadir guru | Hadir 1, Terlambat 1, Izin/Sakit 1, Tidak hadir 0 | |
| 8.2 | Dashboard admin dan beranda guru | Hadir 1, Terlambat 1, Izin/Sakit 1, Sesi hari ini 1. Tabel sesi dan kartu jadwal guru: "2/3 hadir (1 terlambat)" dan "1 izin/sakit" | |
| 8.3 | Laporan admin (periode hari ini) | Baris 2024004: Sakit 1, Menunggu 0, Alpa 0, Hari sakit 1 | |
| 8.4 | Kelas Saya (`guru1`) dan Rekap Kelas (`bk1`) | Angkanya sama dengan 8.3 | |
| 8.5 | Excel | Angkanya sama dengan 8.3 | |
| 8.6 | Halaman orang tua `ortu2` (anak 2024003) | Terlambat 1 | |
| 8.7 | Beranda siswa 2024004 | Kartu pelajaran **tidak** bertuliskan "Tidak hadir" | |
| 8.8 | Riwayat siswa 2024004 dibandingkan dengan halaman orang tua/laporan | Jumlah izin/sakitnya sama | |
| 8.9 | Kartu "Izin menunggu" di dashboard sebelum dan sesudah izin disetujui | 1 sebelum disetujui, 0 sesudahnya | |
| 8.10 | Sebelum izin 2024004 disetujui: daftar hadir guru, laporan admin, dan beranda siswa 2024004 | Daftar hadir: "Izin menunggu: 1", tidak ikut "Tidak hadir". Laporan: Menunggu 1, Alpa 0. Beranda siswa: **Izin menunggu** | |
| 8.11 | Sebagai 2024004, ajukan sakit untuk hari Senin terakhir (XI RPL 1 berjadwal Senin di data awal) yang tidak ada sesi dibuka, lalu setujui sebagai `guru1`. Buka laporan dari Senin itu sampai hari ini | Sakit tetap 1 (hanya sesi hari ini), **Hari sakit** 2. Riwayat siswa 2024004 untuk bulan itu: "sakit 2 hari" (jika Senin itu di bulan yang sama) | |

> **Masalah yang sudah diketahui (dicek ulang 3 Desember 2026).** Masalah angka izin yang ditemukan di putaran uji pertama (PU-07 sampai PU-11 di `../arsip/perbaikan-hasil-uji.md`) sudah diperbaiki di iterasi 2. Batasan yang masih ada:
> - Angka di dashboard dijumlahkan **per sesi**: siswa yang sakit seharian dan kelasnya punya 3 sesi hari ini terhitung 3 di kartu Izin/Sakit, sama seperti cara kartu Hadir menghitung.
> - Hitungan per hari baru untuk **izin dan sakit**. Hari hadir dan hari alpa untuk rapor (PS-01 di `../4-riset-sekolah.md`) belum dihitung, karena aturannya masih perlu dikonfirmasi ke sekolah.
> - Hari sekolah ditentukan dari jadwal kelas **per semester** (sejak iterasi 4). Jika hari sebuah jadwal diubah di tengah semester, hitungan per hari untuk tanggal lama di semester itu ikut memakai hari jadwal yang baru.

---

## 9. Lembar Temuan

Salin tabel ini untuk setiap masalah yang ditemukan.

| Isian | Contoh |
|---|---|
| Nomor uji | 4.2.5 |
| Akun yang dipakai | `2024001` |
| Langkah | Scan QR dari rumah (±3 km dari sekolah) |
| Yang terjadi | Absen berhasil |
| Yang seharusnya | Ditolak karena di luar radius |
| Perangkat/browser | Android 14, Chrome |
| Screenshot | (lampirkan) |
| Tanggal dan jam | 2 Desember 2026, 08:15 |

**Ringkasan hasil.** Simpan hasil setiap putaran uji di folder `hasil/<tanggal uji>/`, bukan di file ini, supaya panduan ini tetap bersih untuk penguji berikutnya. Contohnya `hasil/2026-12-07/daftar-menu.md`. Tabel ringkasannya:

| Bagian | Jumlah ✅ | Jumlah ❌ | Penguji | Tanggal |
|---|---|---|---|---|
| 1. Login dan Keamanan | | | | |
| 2. Admin TU | | | | |
| 3. Guru | | | | |
| 4. Siswa | | | | |
| 5. Orang Tua | | | | |
| 6. Guru BK | | | | |
| 7. HP Sungguhan | | | | |
| 8. Angka Widget | | | | |
