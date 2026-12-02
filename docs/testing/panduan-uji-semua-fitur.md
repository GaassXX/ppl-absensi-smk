# Panduan Uji Semua Fitur

Satu panduan untuk mencoba **semua fitur** aplikasi Absensi SMK dari awal sampai akhir.

Cara memakai:
1. Ikuti bagian **Persiapan** satu kali.
2. Kerjakan bagian per peran secara berurutan: Admin, Guru, Siswa, Orang Tua, lalu Guru BK.
3. Setiap baris berisi **apa yang dicoba** dan **apa yang seharusnya terjadi**. Jika hasilnya sesuai, beri tanda ✅. Jika tidak, beri tanda ❌ lalu catat di **Lembar Temuan** di bagian akhir.

> Panduan per sprint yang lebih rinci (dengan nomor uji E2E) tetap ada di folder ini: `testing-sprint-1.md`, `testing-sprint-2.md`, `testing-sprint-3.md`, dan `testing-masukan-dosen.md`.
>
> Simpan hasil uji di folder per putaran, misalnya `hasil/2026-12-03/` (hasil putaran pertama), agar hasil putaran berikutnya tidak bercampur.

---

## 0. Persiapan

### Menjalankan aplikasi

```bash
npm install
docker compose up -d
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Buka **http://localhost:3000**.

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
- **Butuh jadwal yang sedang berjalan:** jadwal di data awal belum tentu jatuh pada hari dan jam saat Anda menguji. Login `admin` → **Jadwal** → **Tambah**, lalu buat jadwal untuk `guru1`, kelas `XI RPL 1`, **hari ini**, jam mulai 5 menit yang lalu dan jam selesai 1 jam lagi.
- **Memalsukan GPS di laptop:** di Chrome, buka DevTools (F12) → menu ⋮ → **More tools** → **Sensors** → **Location**. Isi latitude `-6.17511` dan longitude `106.865039` (lokasi sekolah di data awal). Untuk menguji "di luar area", ganti dengan koordinat lain yang jauh.
- **Scan QR tanpa HP:** pindai QR di layar guru memakai aplikasi pembaca QR di HP, salin link-nya, lalu buka link itu di browser laptop yang sudah login sebagai siswa.
- **Uji kamera dan GPS sungguhan di HP:** lihat bagian 7.

### Aturan penting yang perlu diingat

| Aturan | Nilai |
|---|---|
| Guru bisa membuka sesi | Mulai 15 menit sebelum jam pelajaran sampai jam selesai |
| Terlambat | Absen masuk lebih dari 5 menit setelah **sesi dibuka**, dihitung sampai detik. Contoh: sesi dibuka 07:00:20, absen 07:05:20 = Hadir, absen 07:05:21 = Terlambat. Patokannya jam sesi **pertama kali** dibuka (**Buka sesi lagi** tidak mengubahnya), **bukan** jam pelajaran dan bukan jam absen selesai. Jam batasnya tertulis di halaman sesi guru ("Tepat waktu sampai ...") dan di beranda siswa |
| Akurasi GPS | Maksimal 50 meter |
| Radius sekolah | Sesuai lokasi aktif (awalnya 100 meter) |
| Absen selesai | Dibuka setelah 2/3 jam pelajaran, ditutup 10 menit setelah pelajaran berakhir |
| Izin/sakit | Maksimal 14 hari per pengajuan. Bisa diajukan paling lambat 7 hari sesudah tanggalnya dan paling cepat 30 hari sebelumnya |
| Akun dikunci | Setelah 5 kali salah password, selama 15 menit. Di halaman **Ganti password**, 5 kali salah password lama juga dikunci 15 menit |
| Password awal siswa hasil impor | Sama dengan NIS. Saat login pertama siswa langsung dibawa ke halaman **Ganti password** dan tidak bisa membuka halaman lain sebelum menggantinya |
| Alpa | Tidak absen di sesi yang **sudah dibuka dan sudah berakhir**, tanpa izin/sakit/dispensasi |
| Izin menunggu | Izin yang belum dikonfirmasi wali kelas dihitung **Menunggu**, bukan Alpa. Jika ditolak, sesi itu menjadi Alpa. Persentase kehadiran tidak berubah saat izin disetujui atau ditolak |
| Hitungan izin | **Per pelajaran (sesi)** untuk Izin, Sakit, dan Kehadiran %. **Per hari** untuk kolom Hari izin dan Hari sakit (bahan rapor): hari sekolah kelas itu (ada jadwal, bukan libur, atau ada sesi dibuka) yang tertutup izin/sakit yang disetujui, sampai hari ini, kecuali hari siswa tetap hadir di salah satu pelajaran. Contoh: sakit Senin-Rabu, kelas berjadwal Senin dan Rabu, guru lupa membuka sesi hari Rabu = Sakit 1 (per sesi), Hari sakit 2 |
| Siswa perlu perhatian (BK) | Alpa ≥ 3 atau terlambat ≥ 5 dalam 30 hari |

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

---

## 2. Admin TU (login `admin`)

### 2.1 Dashboard

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.1.1 | Buka **Dashboard** | Ada "Kehadiran hari ini" (Sesi aktif, Sesi hari ini, Hadir, Terlambat, Izin/Sakit, Dispensasi, Sudah absen selesai, Tidak absen selesai), tabel sesi hari ini, dan kartu data master | |
| 2.1.2 | Cocokkan kartu data master dengan isi tiap menu | Jumlah siswa aktif, guru aktif, jadwal, lokasi aktif, dan izin menunggu **sama** dengan isi halamannya | |
| 2.1.3 | Klik salah satu kartu data master | Pindah ke halaman data tersebut | |
| 2.1.4 | Biarkan dashboard terbuka, lalu siswa absen dari browser lain | Angka berubah sendiri dalam ±10 detik tanpa refresh | |
| 2.1.5 | Klik nama sesi di tabel sesi hari ini | Terbuka daftar hadir sesi itu (tanpa QR), dengan jam sesi dibuka dan "tepat waktu sampai ..." di bawah judul | |
| 2.1.6 | Di daftar hadir tersebut, klik **Absen manual** pada siswa yang belum absen | Admin bisa mencatat kehadiran sebagai cadangan (wajib isi alasan) | |
| 2.1.7 | Ada siswa yang sakit (disetujui) dan siswa yang izinnya masih menunggu di kelas sesi hari ini | Di tabel sesi, di bawah "x/y hadir" tertulis misalnya "1 izin/sakit · 1 izin menunggu". Kartu **Izin/Sakit** ikut bertambah. Angka dijumlahkan per sesi | |

### 2.2 Data Siswa

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.2.1 | **Siswa** → **Tambah siswa**, kosongkan isian atau isi NIS dengan huruf | Ditolak dengan pesan di kolom yang salah. Isian lain tidak hilang | |
| 2.2.2 | Tambah siswa dengan NIS yang sudah dipakai | Ditolak: NIS sudah terdaftar | |
| 2.2.3 | Tambah siswa baru yang benar | Muncul di daftar. Siswa itu bisa login dengan NIS dan password yang dibuat | |
| 2.2.4 | Ubah nama/kelas siswa, lalu ganti password-nya | Data berubah. Siswa login dengan password baru | |
| 2.2.7 | Di form tambah/ubah siswa, guru, orang tua, Guru BK, dan impor CSV, klik ikon mata di kolom password | Password yang diketik terlihat, lalu tersembunyi lagi saat diklik ulang | |
| 2.2.5 | Cari siswa berdasarkan nama/NIS, lalu filter per kelas | Daftar tersaring sesuai | |
| 2.2.6 | Hubungkan siswa ke orang tua lewat kolom **Orang tua / wali** | Orang tua itu bisa melihat anak tersebut | |

### 2.3 Impor Siswa dari CSV

Buat file `siswa.csv` (atau isi template dari tombol **Unduh template CSV**):
```
nis,nama
99000001,Siswa Impor Satu
99000002,"Siswa, Impor Dua"
```

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.3.1 | **Siswa** → **Impor CSV**. Isi **Kelas** `X TKJ 1`, pilih file di atas | Muncul pratinjau "Pratinjau: 2 siswa ke kelas X TKJ 1" berisi tabel NIS, nama (nama berkoma tetap utuh), dan kelas. Tombol berubah menjadi **Impor 2 siswa** | |
| 2.3.2 | Klik **Impor 2 siswa** | Kembali ke daftar siswa yang tersaring kelas X TKJ 1. Kedua siswa tampil dengan badge **Password awal** | |
| 2.3.3 | Unggah file yang salah satu barisnya keliru (misalnya NIS berisi huruf, atau NIS kembar) | Baris yang salah sudah terlihat di pratinjau. Jika tetap diimpor: "Impor dibatalkan, tidak ada data yang disimpan." beserta nomor baris yang salah | |
| 2.3.4 | Kosongkan **Kelas**, lalu unggah file tanpa kolom `kelas`. Coba juga file tanpa kolom `nis` | "File tidak punya kolom kelas. Pilih kelas di atas, atau tambahkan kolom kelas di file." / "Baris pertama harus berisi judul kolom: nis, nama, kelas." | |
| 2.3.5 | Isi **Kelas** `X TKJ 1`, unggah file berkolom `nis,nama,kelas` yang salah satu barisnya berkelas lain (misalnya `X TKJ 2`) | Baris itu ditolak: "kelas X TKJ 2 berbeda dengan kelas yang dipilih (X TKJ 1)." | |
| 2.3.6 | Kosongkan **Kelas**, unggah file `nis,nama,kelas` berisi dua kelas berbeda | Pratinjau menyebut jumlah per kelas. Setelah impor, setiap siswa masuk kelas sesuai kolom `kelas` | |
| 2.3.7 | Klik **Unduh template CSV** dan **Template banyak kelas** | Terunduh file CSV berisi judul kolom `nis,nama` dan `nis,nama,kelas` | |
| 2.3.8 | Di daftar siswa yang difilter satu kelas, klik **Impor CSV** | Kolom **Kelas** di form impor sudah terisi kelas itu | |
| 2.3.9 | Login sebagai `99000001` dengan password `99000001` (NIS) | Langsung masuk halaman **Ganti Password** dengan pemberitahuan password awal, tanpa menu bawah. Membuka `/siswa` dikembalikan ke halaman ini | |
| 2.3.10 | Ganti password (password lama = NIS) | Langsung masuk beranda siswa. Badge **Password awal** di daftar siswa admin hilang. Login berikutnya memakai password baru | |

### 2.4 Guru, Orang Tua, dan Konselor BK

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.4.1 | **Guru** → tambah guru dengan NIP salah format, NIP kembar, atau username kembar | Ditolak dengan pesan yang jelas | |
| 2.4.2 | Tambah guru yang benar dengan username berhuruf besar | Username disimpan huruf kecil. Guru bisa login | |
| 2.4.3 | **Orang Tua** → tambah orang tua | Bisa login ke `/orang-tua` | |
| 2.4.4 | **Konselor BK** → **Tambah Guru BK** | Bisa login ke `/bk` | |
| 2.4.5 | Ubah data Guru BK yang sudah ada | Data tersimpan | |

### 2.5 Nonaktifkan Akun

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.5.1 | Login sebagai siswa di browser lain. Admin menonaktifkan siswa itu | Begitu siswa pindah halaman, dia langsung keluar dan tidak bisa login lagi | |
| 2.5.2 | Admin mengaktifkan kembali | Siswa bisa login lagi | |
| 2.5.3 | Ulangi untuk akun guru, orang tua, dan Guru BK | Hasilnya sama | |
| 2.5.4 | Lihat kartu "Siswa aktif" di dashboard | Angka berkurang saat dinonaktifkan dan bertambah saat diaktifkan | |

### 2.6 Jadwal Pelajaran

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.6.1 | Tambah jadwal dengan jam selesai sebelum jam mulai (jam dan menit dipilih dari dropdown) | Ditolak | |
| 2.6.2 | Tambah jadwal yang bentrok untuk guru yang sama | Ditolak: jadwal guru bentrok | |
| 2.6.3 | Tambah jadwal yang bentrok untuk kelas yang sama | Ditolak: jadwal kelas bentrok | |
| 2.6.4 | Tambah, ubah, lalu hapus jadwal yang benar | Semua berhasil | |
| 2.6.5 | Nonaktifkan seorang guru, lalu buka form jadwal | Guru itu tidak muncul di pilihan | |
| 2.6.6 | **Tambah jadwal**, pilih jam mulai `07` : `00`, lalu klik **2 JP** | Jam selesai terisi `08` : `30` (2 x 45 menit), tombol **2 JP** tersorot. Tombol JP tidak bisa diklik sebelum jam mulai dipilih | |
| 2.6.7 | Setelah 2.6.6, ubah jam mulai menjadi `08` : `00` | Jam selesai ikut bergeser menjadi `09` : `30`. Jam selesai tetap bisa diubah manual | |
| 2.6.8 | Buka **Ubah** pada jadwal yang menitnya bukan kelipatan 5 (misalnya hasil uji sebelumnya `21:11`) | Jam yang tersimpan tetap tampil apa adanya, tidak berubah sendiri | |

### 2.7 Lokasi Sekolah

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.7.1 | Tambah lokasi dengan latitude 200 atau radius 0 | Ditolak | |
| 2.7.2 | Tambah lokasi kedua lalu jadikan aktif | Hanya **satu** lokasi yang aktif | |
| 2.7.3 | Hapus lokasi yang tidak aktif | Berhasil. Lokasi aktif tidak punya tombol hapus | |
| 2.7.4 | Ubah lokasi aktif, hilangkan centang aktif, lalu simpan | Muncul peringatan "Belum ada lokasi aktif". **Aktifkan lagi** sesudahnya agar siswa bisa absen | |

### 2.8 Wali Kelas

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.8.1 | **Wali Kelas** → pilih guru untuk sebuah kelas → **Simpan** | Tersimpan. Guru itu mendapat menu **Kelas Saya** dan **Izin** | |
| 2.8.2 | Ganti wali kelas ke guru lain | Menu wali kelas pindah ke guru yang baru | |

### 2.9 Kalender Sekolah

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.9.1 | **Kalender** → **Tambah**, jenis **Libur** hari ini untuk satu kelas | Beranda guru dan siswa kelas itu menampilkan "Libur: ...". Sesi pelajaran kelas itu tidak bisa dibuka. Kelas lain tetap bisa | |
| 2.9.2 | Tambah **Kegiatan** hari ini dengan guru penanggung jawab dan jam yang sedang berjalan | Guru penanggung jawab melihat tombol **Buka sesi kegiatan** | |
| 2.9.3 | Isi jam selesai sebelum jam mulai, atau rentang tanggal lebih dari 62 hari | Ditolak | |
| 2.9.4 | Ubah lalu hapus libur yang belum dipakai | Berhasil | |
| 2.9.5 | Buka kegiatan yang sudah punya sesi | Tampil daftar kehadiran kegiatan. Tidak ada tombol hapus | |

### 2.10 Izin & Sakit, dan Dispensasi

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.10.1 | **Izin & Sakit** setelah ada siswa yang mengajukan | Pengajuan tampil di tab **Menunggu** beserta nama wali kelasnya | |
| 2.10.2 | Klik **Setujui** pada satu pengajuan dan **Tolak** pada yang lain | Pindah ke tab Disetujui/Ditolak. Siswa melihat status yang sama | |
| 2.10.3 | **Dispensasi** | Tampil semua dispensasi dengan "Dibuat oleh" berisi **nama** guru pembuatnya (bukan username). Dispensasi tidak ikut di antrean Izin & Sakit | |

### 2.11 Laporan dan Excel

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.11.1 | **Laporan** → pilih kelas dan periode → **Tampilkan** | Tabel per siswa: Hadir, Terlambat, Izin, Sakit, Dispensasi, Menunggu, Alpa, Tidak selesai, Manual, Kehadiran %, Hari izin, Hari sakit, dan baris Total | |
| 2.11.2 | Bandingkan angkanya dengan daftar hadir tiap sesi di periode itu | Angkanya cocok | |
| 2.11.3 | Klik **Unduh Excel** lalu buka filenya | Angka di Excel sama dengan di layar | |
| 2.11.4 | Klik nama siswa | Riwayat per pelajaran siswa itu, termasuk izin dan kegiatan sekolah | |
| 2.11.5 | Login sebagai guru, buka `/admin/laporan` | Ditolak (dikembalikan ke `/guru`) | |
| 2.11.6 | Siswa mengajukan izin untuk hari yang ada sesinya, tetapi belum dikonfirmasi. Buka laporan periode itu | Kolom **Menunggu** bertambah 1, **Alpa** tidak. Setelah izin **ditolak**, sesi itu pindah ke Alpa | |
| 2.11.7 | Siswa sakit 2 hari (disetujui). Guru hanya membuka sesi di hari pertama, padahal kelas itu juga berjadwal di hari kedua | **Sakit** 1 (per sesi), **Hari sakit** 2 (per hari). Hari libur di kalender sekolah tidak ikut dihitung | |

### 2.12 Pengaturan

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 2.12.1 | Ubah **Batas alpa**, **Batas terlambat**, dan **Periode (hari)** → **Simpan pengaturan** | "Pengaturan disimpan." Daftar di halaman Guru BK menyesuaikan | |
| 2.12.2 | Ubah **Lama 1 jam pelajaran** menjadi `40` → **Simpan jam pelajaran**. Buka **Tambah jadwal**, pilih jam mulai `07:00`, klik **2 JP**. Kembalikan ke `45` setelah uji | "Lama jam pelajaran disimpan." Jam selesai terisi `08:20`. Jadwal yang sudah ada tidak berubah | |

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
| 3.2.1 | Klik **Buka sesi absensi** | QR besar tampil, semua siswa kelas berstatus "Belum absen". Di atas jam absen masuk ada kotak **Tepat waktu (Hadir) sampai ...**, yaitu 5 menit setelah jam sesi dibuka | |
| 3.2.2 | Biarkan terbuka, siswa absen dari browser lain | Daftar dan ringkasan berubah sendiri dalam ±10 detik | |
| 3.2.3 | Klik **Absen manual** pada siswa, pilih status, isi alasan → **Simpan** | Siswa tercatat dengan badge **Manual** beserta alasannya. Tanpa alasan ditolak | |
| 3.2.4 | Klik **Batalkan manual** | Siswa kembali "Belum absen" | |
| 3.2.5 | Klik **Tutup sesi** | QR hilang. Siswa yang belum absen menjadi "Tidak hadir" | |
| 3.2.6 | Kembali ke beranda → **Buka sesi lagi** | Sesi aktif lagi dengan QR yang sama | |
| 3.2.7 | Buka daftar hadir sesi hari kemarin | Tidak ada tombol Absen manual | |
| 3.2.8 | Login `guru2`, buka alamat sesi milik `guru1` | "Halaman tidak ditemukan" | |
| 3.2.9 | Menu **Riwayat Sesi** | Daftar sesi yang pernah dibuka | |
| 3.2.10 | Ada siswa yang izinnya masih menunggu untuk hari ini | Barisnya berstatus **Izin menunggu**. Ringkasan punya "Izin menunggu: 1", dan siswa itu **tidak** ikut dihitung di "Belum absen"/"Tidak hadir" | |

### 3.3 Dispensasi

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 3.3.1 | **Dispensasi** → pilih kelas, centang beberapa siswa, isi tanggal dan kegiatan → **Simpan dispensasi** | "Dispensasi dibuat untuk N siswa". Di daftar hadir, siswa itu berstatus **Dispensasi** | |
| 3.3.2 | Buat dispensasi untuk siswa yang sudah punya izin di tanggal itu | Siswa itu dilewati dan namanya disebutkan | |
| 3.3.3 | Klik **Batalkan** pada dispensasi buatan sendiri | Dispensasi terhapus | |
| 3.3.4 | Login `guru2` (bukan wali kelas XI RPL 1), buat dispensasi untuk siswa XI RPL 1. Lalu login `guru1` (wali kelas XI RPL 1) → **Dispensasi** | Di bagian **Dispensasi siswa kelas XI RPL 1** tampil dispensasi itu dengan "Dibuat oleh Siti Rahmawati", tanpa tombol **Batalkan**. Halaman menjelaskan bahwa semua guru boleh membuat dispensasi | |

### 3.4 Wali Kelas

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 3.4.1 | **Kelas Saya** | Rekap per siswa kelas wali dengan filter periode. Klik nama membuka riwayat siswa | |
| 3.4.2 | Klik nama seorang siswa di **Kelas Saya**. Di alamat `/guru/kelas/siswa/<id>`, ganti `<id>` dengan ID siswa kelas XI RPL 2 (kelas `guru2`). ID bisa dilihat dari alamat halaman siswa itu di menu admin **Siswa** | "Halaman tidak ditemukan" | |
| 3.4.6 | Buka alamat `/guru/kelas?kelas=XI RPL 2` (kelas yang bukan kelas wali `guru1`) | Muncul pemberitahuan "Anda bukan wali kelas XI RPL 2. Ditampilkan kelas wali Anda, XI RPL 1." Data kelas XI RPL 2 tidak tampil | |
| 3.4.3 | **Izin** → **Setujui** satu pengajuan, **Tolak** yang lain | Status berubah. Siswa melihat hasilnya | |
| 3.4.4 | Login sebagai guru yang **bukan** wali kelas | Menu **Kelas Saya** dan **Izin** tidak ada | |
| 3.4.5 | Login `guru1`, buka menu **Izin** | Pengajuan dari kelas XI RPL 2 (kelas `guru2`) tidak terlihat | |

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
| 4.2.1 | Scan QR dari dalam radius, dalam 5 menit sejak sesi dibuka | "Absen masuk berhasil", status **Hadir** | |
| 4.2.2 | Scan lebih dari 5 menit setelah sesi dibuka (siswa lain) | Status **Terlambat**, beserta "Batas tepat waktu sesi ini pukul ..." | |
| 4.2.3 | Scan lagi sebelum 2/3 pelajaran | "Belum waktunya absen selesai ... mulai pukul ..." | |
| 4.2.4 | Scan setelah 2/3 pelajaran → **Ya, absen selesai** | Jam selesai tercatat | |
| 4.2.5 | Scan dari luar radius | Ditolak, disebutkan jaraknya. Ada tombol **Coba lagi** | |
| 4.2.6 | Scan dengan akurasi GPS buruk (di DevTools, isi accuracy 200) | Ditolak "Sinyal GPS kurang akurat" | |
| 4.2.7 | Tolak izin lokasi di browser | Muncul petunjuk cara mengizinkan lokasi | |
| 4.2.8 | Siswa kelas lain scan QR ini | Ditolak "QR Code ini untuk kelas ..." | |
| 4.2.9 | Buka link absen dengan kode asal-asalan | Ditolak, ada tombol Scan ulang | |
| 4.2.10 | Scan setelah guru menutup sesi | Ditolak "sudah ditutup atau kedaluwarsa" | |
| 4.2.11 | Matikan internet tepat sebelum absen terkirim, lalu nyalakan | Pesan "gagal terkirim". Setelah online, **Coba lagi** berhasil | |
| 4.2.12 | Ubah jam di laptop/HP, lalu absen | Jam yang tercatat tetap jam server | |
| 4.2.13 | Tidak absen selesai sampai 10 menit setelah pelajaran berakhir | Ditolak "Waktu absen selesai sudah lewat". Guru melihat badge **Tidak absen selesai** | |

### 4.3 Riwayat dan Izin

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 4.3.1 | **Riwayat** → pilih bulan | Ringkasan (Hadir, Terlambat, Izin, Sakit, Dispensasi, Alpa, Kehadiran %), hitungan per hari untuk rapor, riwayat per pelajaran, dan daftar izin. Tampilan dan angkanya sama dengan yang dilihat orang tua untuk periode yang sama | |
| 4.3.2 | **Izin** → kirim alasan kurang dari 10 karakter, atau tanggal selesai sebelum tanggal mulai | Ditolak, isian tidak hilang | |
| 4.3.3 | Kirim pengajuan **Sakit** untuk hari ini | "Pengajuan terkirim dan menunggu konfirmasi wali kelas (nama)" | |
| 4.3.4 | Kirim pengajuan lain di tanggal yang sama | Ditolak: sudah ada pengajuan lain | |
| 4.3.5 | **Batalkan** pengajuan yang masih menunggu | Pengajuan hilang | |
| 4.3.6 | Lihat dispensasi dari guru | Berstatus Disetujui, tanpa tombol Batalkan | |

---

## 5. Orang Tua

| No | Coba ini | Yang seharusnya terjadi | Hasil |
|---|---|---|---|
| 5.1 | Login `ortu1` | Ada tombol pilihan untuk 2 anak | |
| 5.2 | Pilih anak dan ubah periode → **Tampilkan** | Ringkasan (Hadir, Terlambat, Izin, Sakit, Dispensasi, Alpa, Kehadiran %), kalimat "Untuk rapor (per hari): sakit ... hari, izin ... hari", riwayat per pelajaran, dan daftar izin anak itu. Anak yang dipilih tetap sama | |
| 5.3 | Ubah angka `anak=` di alamat menjadi ID siswa lain | "Halaman tidak ditemukan" | |
| 5.4 | Login orang tua yang belum dihubungkan ke siswa | Pesan untuk menghubungi Admin TU | |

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
| 6.7 | Buka **Catatan BK** | Semua catatan tindak lanjut tampil | |
| 6.8 | Ketik alamat `/admin`, `/guru`, `/siswa`, `/orang-tua` | Selalu dikembalikan ke `/bk` | |

---

## 7. Uji di HP Sungguhan

Kamera dan GPS di HP hanya bisa dipakai lewat **HTTPS**. Alamat seperti `http://192.168.x.x:3000` tidak akan bisa membuka kamera.

1. Jalankan aplikasi: `npm run build && npm run start`
2. Di terminal lain jalankan `cloudflared tunnel --url http://localhost:3000`, lalu catat alamat `https://....trycloudflare.com`.
3. Login admin lewat alamat itu, lalu atur **Lokasi Sekolah** ke tempat Anda menguji (radius 100 m).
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

> **Masalah yang sudah diketahui (dicek ulang 3 Desember 2026).** Masalah angka izin yang ditemukan di putaran uji pertama (PU-07 sampai PU-11 di `docs/iterasi-perbaikan-hasil-uji.md`) sudah diperbaiki di iterasi 2. Batasan yang masih ada:
> - Angka di dashboard dijumlahkan **per sesi**: siswa yang sakit seharian dan kelasnya punya 3 sesi hari ini terhitung 3 di kartu Izin/Sakit, sama seperti cara kartu Hadir menghitung.
> - Hitungan per hari baru untuk **izin dan sakit**. Hari hadir dan hari alpa untuk rapor (PS-01 di `docs/analisis-perbedaan-sistem.md`) belum dihitung, karena aturannya masih perlu dikonfirmasi ke sekolah.
> - Hari sekolah ditentukan dari jadwal kelas **saat ini**. Jika jadwal kelas diubah di tengah semester, hitungan per hari untuk tanggal lama ikut memakai jadwal baru.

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

**Ringkasan hasil:**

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
