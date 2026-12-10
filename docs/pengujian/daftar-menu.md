# Daftar Menu dan Fitur untuk Uji di Browser

Daftar ini menjawab dua pertanyaan untuk setiap peran: **menu apa saja yang ada**, dan **di dalam menu itu kita bisa apa saja**. Pakai daftar ini sebagai peta saat menguji di browser, supaya tidak ada menu atau tombol yang terlewat.

**Cara memakai:**
1. Login dengan akun peran itu (daftar akun dan cara menjalankan aplikasi ada di [`panduan-uji.md`](panduan-uji.md) bagian 0).
2. Buka menu satu per satu, lalu coba setiap butir. Beri tanda `[x]` jika berjalan sesuai, `❌` jika tidak, atau `⏸️` jika belum bisa diuji. Tulis alasannya di baris **Catatan uji** di bawah butir itu.
3. Angka di akhir butir, misalnya **(2.2.3)**, adalah nomor butir di `panduan-uji.md`. Buka nomor itu jika ingin tahu langkah lengkap dan hasil yang seharusnya.
4. Masalah yang ditemukan dicatat di **Lembar Temuan**, `panduan-uji.md` bagian 9.

Password semua akun contoh: **`password123`**.

---

## 1. Halaman Login dan Bagian Atas (semua peran)

**Halaman Login** (`/login`)
- [x] Masuk dengan username dan password (1.4)
- [x] Pesan jika isian kosong atau password salah (1.1, 1.2, 1.3)
- [x] Akun dikunci 15 menit setelah 5 kali salah password (1.5)
- [x] Ikon mata untuk melihat dan menyembunyikan password (1.9)

**Bagian atas setiap halaman** (header)
- [x] Ikon kunci **Ganti password**: isi password lama, password baru, dan ulangi password baru (1.13 sampai 1.16)
  - **Catatan uji (7 Desember 2026):** Mengganti password berhasil, dan password lama langsung ditolak saat login. Pesan untuk password baru yang sama dengan password lama, kurang dari 8 karakter, dan ulangan yang berbeda juga muncul. Aturan "tidak boleh sama dengan NIS" diuji dengan siswa hasil impor (NIS 8 digit) dan berfungsi.
  - **Ralat (7 Desember 2026):** Butir ini sebelumnya ditandai ❌ karena isian **Password baru** dan **Ulangi password baru** terlihat ikut kosong saat password lama salah (1.14). Setelah dicek ulang, catatan itu keliru. Dengan mengetik biasa di Chrome sebagai `guru1`, lalu di tes otomatis sebagai `admin`, `guru1`, dan `2024001`, kedua isian tetap terisi setelah pesan "Password lama salah." muncul. Form juga tidak menghapus isian apa pun. Kemungkinan besar isian terlihat kosong karena cara alat uji mengisi form, bukan karena aplikasinya.
- [x] Tombol **Keluar** (1.6, 1.10)
- [x] Siswa dengan password awal langsung dibawa ke **Ganti password** dan belum bisa membuka menu lain (2.3.9, 2.3.10)

**Hak akses**
- [x] Setiap peran hanya bisa membuka halamannya sendiri. Alamat peran lain dikembalikan ke halaman awal peran itu (1.7, 1.8, 2.11.5, 6.8)

---

## 2. Admin TU (login `admin`)

Menu ada di samping kiri dan dikelompokkan menjadi tiga: **Kehadiran**, **Data Sekolah**, dan **Pengguna**, lalu **Pengaturan** di paling bawah (2.16.1). Di bagian atas setiap halaman tertulis semester yang sedang berjalan (2.1.10).

### Kelompok Kehadiran

**Dashboard**
- [x] Melihat angka kehadiran hari ini: sesi aktif, sesi hari ini, hadir, terlambat, izin/sakit, dispensasi, sudah dan tidak absen selesai (2.1.1)
- [x] Angka berubah sendiri tanpa refresh saat siswa absen (2.1.4)
  - **Catatan uji (7 Desember 2026):** Diuji dengan mengajukan sakit dari sesi siswa lain saat dashboard terbuka: "1 izin menunggu" di tabel sesi dan kartu Izin menunggu berubah sendiri dalam 13 detik, tanpa muat ulang.
- [x] Melihat tabel sesi hari ini, lalu klik nama sesi untuk membuka daftar hadirnya (2.1.5, 2.1.7)
- [x] Di daftar hadir sesi: **Absen manual** untuk siswa yang belum absen (wajib alasan), dan **Batalkan manual** (2.1.6)
- [x] Kartu data master (siswa aktif, guru aktif, jadwal, lokasi, izin menunggu), dan klik kartu untuk pindah ke halamannya (2.1.2, 2.1.3)
- [x] Kartu **Persiapan tahun ajaran**: tujuh langkah, tanda selesai, dan tombol ke halaman langkah yang belum selesai (2.1.8, 2.1.9)

**Izin & Sakit**
- [x] Melihat pengajuan izin dan sakit semua kelas, beserta nama wali kelasnya (2.10.1)
- [x] Menyaring per status: Menunggu, Disetujui, Ditolak (2.10.2)
- [x] **Setujui** atau **Tolak** pengajuan (2.10.2)
  - **Catatan uji (7 Desember 2026):** Berfungsi. Sama seperti di menu Izin guru, barisnya langsung hilang tanpa pesan berhasil.
- [x] Membuka lampiran surat (foto tampil besar, PDF di tab baru)
  - **Catatan uji (7 Desember 2026):** Foto tampil besar. Lampiran PDF tidak diuji.

**Dispensasi**
- [x] Melihat semua dispensasi beserta nama pembuatnya (2.10.3)
- [x] Membuat dispensasi: pilih kelas → **Tampilkan siswa**, centang siswa, isi tanggal dan kegiatan → **Simpan dispensasi** (3.3.4)
- [x] **Batalkan** dispensasi

**Laporan**
- [x] Pilih kelas dan periode → **Tampilkan**, muncul rekap per siswa dan baris Total (2.11.1, 2.11.2)
- [x] **Unduh Excel**, angkanya sama dengan di layar (2.11.3)
- [x] Klik nama siswa untuk melihat riwayat per pelajaran, izin, dan kegiatan sekolah (2.11.4)
- [x] Kolom Menunggu, Alpa, Hari izin, dan Hari sakit dihitung benar (2.11.6, 2.11.7)
  - **Catatan uji (7 Desember 2026):** Sakit 1 dan Hari sakit 1 untuk siswa yang sakit hari ini sudah benar. Kolom Menunggu tidak sempat dicek saat izinnya masih menunggu, dan skenario sakit 2 hari dengan sesi yang tidak dibuka (2.11.7) belum diuji.

### Kelompok Data Sekolah

**Tahun Ajaran**
- [x] Melihat daftar tahun ajaran dan kedua semesternya, dengan tanda **Berjalan** dan **Sedang berjalan** (2.13.1)
- [x] **Tambah tahun ajaran**: tanggal terisi otomatis dari tahun mulai (2.13.2, 2.13.3)
- [x] Ditolak jika tanggalnya bentrok dengan tahun ajaran lain (2.13.4)
- [x] **Ubah** tahun ajaran dan tanggal semester (2.13.5)
- [x] **Hapus tahun ajaran** yang belum punya kelas atau jadwal (2.13.6)
- [x] Tautan ke kelas dan jadwal tahun ajaran itu

**Kelas**
- [x] Melihat kelas per tingkat (X, XI, XII) beserta jurusan, wali kelas, dan jumlah siswa. Pilih tahun ajaran lain → **Tampilkan** (2.8.3)
- [x] Mengatur wali kelas langsung di baris kelas → **Simpan** (2.8.1, 2.8.2)
- [x] **Tambah kelas**: nama kelas terisi otomatis dari tingkat, jurusan, dan nomor rombel (2.8.4, 2.8.5)
- [x] **Tambah beberapa kelas** sekaligus (2.8.6)
- [x] **Ubah** kelas, dan **Hapus kelas** yang masih kosong (2.8.8)
- [x] Klik jumlah siswa untuk membuka daftar siswa kelas itu
- [x] **Salin kelas dari tahun ajaran sebelumnya** jika tahun ajaran yang dipilih belum punya kelas
  - **Catatan uji (7 Desember 2026):** Diuji dengan tahun ajaran 2027/2028: 7 kelas disalin, tanpa siswa dan wali kelas. Akibatnya langkah salin di Kenaikan kelas (2.15.1) tidak lagi muncul.
- [x] Sub-menu **Jurusan**: tambah, ubah, dan hapus jurusan yang belum dipakai kelas (2.8.7)
- [x] Sub-menu **Kenaikan kelas**: salin kelas ke tahun depan, proses kenaikan per kelas, tinggal kelas, lulus, dan batalkan kenaikan (2.15.1 sampai 2.15.7). Kerjakan paling akhir karena mengubah data tahun depan
  - **Catatan uji (7 Desember 2026):** 2.15.2 sampai 2.15.7 sesuai. Langkah salin (2.15.1) tidak muncul lagi karena kelas 2027/2028 sudah disalin dari menu Kelas (fungsinya sama). Kelas XII di data contoh kosong, jadi siswa uji 2024902 dipindah dulu ke XII RPL 1 untuk menguji Lulus: akunnya nonaktif, lalu aktif lagi setelah dibatalkan. Angka siswa XI RPL 2 di Kenaikan (3) berbeda dengan menu Kelas (4) karena 2024902 keluar kelas itu hari ini. Ini wajar, bukan kesalahan.

**Mapel**
- [x] Melihat daftar mapel dengan kelompok, status, dan jumlah jadwal
- [x] **Tambah mapel**, ditolak jika namanya sudah ada (2.14.1, 2.14.2)
- [x] **Ubah** mapel, termasuk menonaktifkan (2.14.3)
- [x] Hapus mapel yang belum dipakai jadwal. Mapel yang sudah dipakai hanya bisa dinonaktifkan (2.14.4)

**Jadwal**
- [x] Melihat jadwal per semester, dengan filter semester, kelas, dan guru → **Terapkan** (2.6.9, 2.6.10)
- [x] **Tambah jadwal**: pilih kelas, mapel, guru, hari, dan jam. Tombol **1 JP**, **2 JP**, dan seterusnya mengisi jam selesai (2.6.4, 2.6.6, 2.6.7)
- [x] Ditolak jika jam salah atau bentrok dengan jadwal guru atau kelas lain (2.6.1, 2.6.2, 2.6.3)
- [x] **Ubah** jadwal. Jadwal yang sudah dipakai sesi terkunci sebagian (2.6.8, 2.6.11)
  - **Catatan uji (7 Desember 2026):** Jadwal Matematika XI RPL 1 (dipakai 1 sesi): semester, kelas, dan mapel terkunci dengan alasan; guru, hari, jam bisa diubah; hanya ada **Nonaktifkan jadwal**. Untuk 2.6.8, jam 07:03 diisi sementara lewat database pada jadwal yang tidak terpakai, tampil apa adanya, lalu dikembalikan ke 07:00.
- [x] **Hapus jadwal** yang belum dipakai, atau **Nonaktifkan jadwal** dan **Aktifkan lagi** (2.6.4, 2.6.12)
- [x] **Salin dari semester lain**: lihat pratinjau, lalu salin (2.6.13, 2.6.14)

**Kalender**
- [x] Melihat libur dan kegiatan yang akan datang, atau semua termasuk yang sudah lewat
- [x] **Tambah** libur atau kegiatan, untuk semua kelas atau kelas tertentu (2.9.1, 2.9.6)
- [x] Kegiatan dengan guru penanggung jawab, jam, dan lokasi di luar sekolah (opsional) (2.9.2)
- [x] Ditolak jika jam atau rentang tanggal salah (2.9.3, 2.9.7)
- [x] **Ubah** dan **Hapus dari kalender** (2.9.4)
- [x] Melihat daftar hadir kegiatan yang sudah punya sesi (2.9.5)

**Lokasi Sekolah**
- [x] Melihat daftar lokasi, koordinat, radius, dan mana yang aktif
- [x] **Tambah lokasi**, ditolak jika koordinat atau radius salah (2.7.1)
- [x] **Jadikan lokasi aktif**, hanya satu yang boleh aktif (2.7.2)
- [x] **Ubah** lokasi, dan peringatan jika tidak ada lokasi aktif (2.7.4)
- [x] **Hapus lokasi** yang tidak dipakai (2.7.3)

### Kelompok Pengguna

**Siswa**
- [x] Mencari siswa (nama, NIS, NISN) dan menyaring per tahun ajaran, kelas, dan status (2.2.5)
- [x] **Tambah siswa**, ditolak jika isian salah atau NIS kembar (2.2.1, 2.2.2, 2.2.3)
- [x] **Ubah** data siswa, ganti password, dan hubungkan ke orang tua (2.2.4, 2.2.6)
- [x] Melihat **Riwayat kelas** siswa (2.2.8)
- [x] **Pindah kelas**, termasuk memperbaiki kelas yang salah input (2.2.9, 2.2.10)
  - **Catatan uji (7 Desember 2026):** Konfirmasi dan riwayat kelas (Sekarang, Akan datang) sesuai. Hal kecil yang sama seperti di menu Izin siswa: setelah pindah kelas berhasil, pesan hijau dari aksi sebelumnya ("Data ... disimpan. Password diganti.") tetap tampil di atas halaman, sedangkan pesan pindah kelas tampil di dalam form. Di layar jadi ada dua pesan, dan yang paling atas sudah tidak berlaku.
- [x] **Pindah sekolah, keluar, atau lulus**, lalu **Kembalikan status Aktif** (2.2.11, 2.2.12, 2.2.13)
- [x] **Nonaktifkan akun** dan **Aktifkan kembali** (2.5.1, 2.5.2, 2.5.4)
- [x] **Impor CSV**: unduh template, pilih kelas, lihat pratinjau, lalu impor (2.3.1 sampai 2.3.12)

**Guru**
- [x] Mencari guru (nama, NIP, username) dan melihat jumlah jadwalnya
- [x] **Tambah guru**, ditolak jika NIP atau username salah atau kembar (2.4.1, 2.4.2)
- [x] **Ubah** data guru dan ganti password
- [x] **Lihat jadwal** guru itu
- [x] **Nonaktifkan akun** dan **Aktifkan kembali** (2.5.3, 2.6.5)

**Konselor BK**
- [x] Melihat daftar Guru BK dan jumlah catatannya
- [x] **Tambah Guru BK** (2.4.4)
- [x] **Ubah** data dan ganti password (2.4.5)
- [x] **Nonaktifkan akun** dan **Aktifkan kembali** (2.5.3)

**Orang Tua**
- [x] Mencari orang tua (nama, username, nama anak)
- [x] **Tambah orang tua** (2.4.3)
- [x] **Ubah** data, ganti password, dan melihat anak yang terhubung
- [x] **Nonaktifkan akun** dan **Aktifkan kembali** (2.5.3)

### Pengaturan

- [x] **Siswa perlu perhatian**: batas alpa, batas terlambat, dan periode hari → **Simpan pengaturan** (2.12.1)
- [x] **Jam pelajaran**: lama 1 jam pelajaran → **Simpan jam pelajaran** (2.12.2)
- [x] **Lampiran surat izin dan surat dokter**: batas hari sakit yang wajib surat dokter, dan masa simpan lampiran → **Simpan aturan lampiran** (2.12.3)
- [x] **Penyimpanan lampiran**: melihat jumlah dan ukuran lampiran, lalu **Bersihkan sekarang** (2.12.4, 2.12.5)

### Untuk semua menu Admin

- [x] Pesan hijau setelah menyimpan menyebut apa yang terjadi, dan bisa ditutup dengan ✕ (2.16.2)
- [ ] ⏸️ Tampilan tetap rapi saat browser diperbesar 200% (2.16.3)
  - **Catatan uji (7 Desember 2026):** Belum diuji. Alat uji tidak bisa memperbesar browser dan tidak bisa mengambil gambar layar. Perlu dicoba manual.
- [ ] ⏸️ Form bisa diisi hanya dengan keyboard (2.16.4)
  - **Catatan uji (7 Desember 2026):** Belum diuji. Tombol keyboard dari alat uji tidak sampai ke halaman (fokus dan isian tidak berubah). Perlu dicoba manual.

---

## 3. Guru (login `guru1`, wali kelas XI RPL 1)

Menu ada di bagian bawah layar. **Kelas Saya**, **Izin**, dan **Dispensasi** hanya muncul untuk guru yang menjadi wali kelas (3.4.4).

**Beranda**
- [x] Melihat sapaan, **Jadwal hari ini**, dan jadwal mengajar minggu ini (3.1.1)
- [x] Keterangan kapan sesi bisa dibuka, atau bahwa jam pelajaran sudah selesai (3.1.2, 3.1.3)
  - **Catatan uji (7 Desember 2026):** "Sesi bisa dibuka mulai pukul 06:45." tampil. Keterangan "Jam pelajaran sudah selesai." belum terlihat, karena saat uji (pukul 01:00-an) belum ada jadwal yang jamnya sudah lewat.
- [x] **Buka sesi absensi** pada jadwal yang sedang berjalan (3.2.1)
- [x] **Buka sesi lagi** setelah sesi ditutup (3.2.6)
- [x] Ringkasan "x/y hadir" dan "x/y absen selesai" yang berubah sendiri (3.1.4)
- [x] **Lihat daftar hadir** sesi yang sudah selesai
- [x] Keterangan libur atau kegiatan sekolah hari ini, dan **Buka sesi kegiatan** untuk guru penanggung jawab (2.9.1, 2.9.2)
- [x] Wali kelas: pemberitahuan izin yang menunggu konfirmasi (3.1.5, 3.1.6)
  - **Catatan uji (7 Desember 2026):** Pemberitahuan "2 pengajuan izin/sakit ... menunggu konfirmasi" tampil dan menuju menu Izin. Butir 3.1.6 (guru bukan wali kelas melihat siapa yang mengonfirmasi) belum diuji, karena butuh jadwal `guru2` di XI RPL 1 pada hari uji.

**Halaman sesi** (setelah membuka sesi)
- [x] QR besar dan jam batas **Tepat waktu (Hadir)** (3.2.1)
- [x] Daftar siswa dan ringkasan yang berubah sendiri saat siswa absen (3.2.2, 3.2.10)
- [x] **Absen manual** dengan status dan alasan, lalu **Batalkan manual** (3.2.3, 3.2.4)
- [x] **Tutup sesi** (3.2.5)
- [ ] QR berganti sendiri setiap 30 detik, dengan hitung mundur di bawahnya, dan peringatan jika internet putus (3.2.11, 3.2.13)
- [ ] Badge **Lokasi perlu dicek** dan kotak peringatan untuk absen dengan GPS yang tidak wajar (3.2.12)

**Riwayat Sesi**
- [x] Melihat semua sesi yang pernah dibuka, lalu membuka daftar hadirnya (3.2.7, 3.2.9)
- [x] Tidak bisa membuka sesi milik guru lain (3.2.8)

**Kelas Saya** (wali kelas)
- [x] Rekap kehadiran per siswa di kelas wali, dengan pilihan periode → **Tampilkan** (3.4.1)
- [x] Klik nama siswa untuk melihat riwayatnya, termasuk catatan Guru BK (hanya baca) (3.4.2, 6.5)
- [x] Tidak bisa melihat kelas yang bukan kelas walinya (3.4.6)

**Izin** (wali kelas)
- [x] Melihat pengajuan izin dan sakit dari kelas wali saja (3.4.5)
- [x] **Setujui** atau **Tolak** (3.4.3)
  - **Catatan uji (7 Desember 2026):** Status berpindah ke tab Disetujui dan Ditolak, dan **Tolak** meminta konfirmasi. Hal kecil: setelah menekan tombol, barisnya langsung hilang tanpa pesan apa pun. Server sebenarnya mengirim "Pengajuan disetujui." atau "Pengajuan ditolak.", tetapi pesan itu tidak tampil karena ikut hilang bersama barisnya. Guru yang kurang yakin tidak mendapat tanda bahwa tombolnya berhasil.
- [x] Membuka lampiran surat (3.4.7, 3.4.8)

**Dispensasi** (wali kelas)
- [x] Centang siswa kelas wali, isi tanggal dan kegiatan → **Simpan dispensasi** (3.3.1, 3.3.2)
- [x] **Batalkan** dispensasi buatan sendiri (3.3.3)
- [x] Melihat dispensasi kelas wali yang dibuat Admin TU, tanpa tombol batalkan (3.3.4, 3.3.5)

---

## 4. Siswa (login `2024001`)

Menu ada di bagian bawah layar: **Beranda**, **Absen**, **Riwayat**, dan **Izin** (7.8).

**Beranda**
- [x] Nama, kelas, tombol **Scan QR untuk absen**, dan pelajaran hari ini (4.1.1)
- [x] Status setiap pelajaran: belum absen, Hadir, Terlambat, manual, Sakit, atau Izin menunggu (4.1.2, 4.1.3, 4.1.6 sampai 4.1.9)
  - **Catatan uji (7 Desember 2026):** Semua status terlihat. Absen manual diuji pada 2024903 setelah sesi ditutup: kartu bertuliskan "dicatat manual oleh guru", dengan jam masuk = jam guru mengisi (02:01), bukan jam pelajaran.
- [x] Keterangan libur dan kegiatan sekolah hari ini (4.1.4, 4.1.5)

**Absen**
- [x] Memindai QR dari guru dengan kamera, lalu absen masuk (4.2.1, 4.2.2)
  - **Catatan uji (7 Desember 2026):** Kamera tidak bisa diuji di alat uji ("Kamera tidak bisa dibuka"). Absen masuk diuji dengan membuka alamat QR (`/siswa/absen?t=...`) dan GPS buatan. Kamera perlu dicoba di HP (bagian 7).
- [x] Absen selesai setelah 2/3 pelajaran → **Ya, absen selesai** (4.2.3, 4.2.4, 4.2.13)
  - **Catatan uji (7 Desember 2026):** Sebelum pukul 02:00 muncul "Belum waktunya absen selesai" (4.2.3). Pukul 02:00 muncul konfirmasi **Ya, absen selesai**, lalu "Absen selesai berhasil" (4.2.4). 4.2.13 (terlambat absen selesai) tidak diuji karena harus menunggu 10 menit setelah pelajaran berakhir.
- [x] Pesan jika ditolak: di luar radius, GPS kurang akurat, izin lokasi ditolak, QR kelas lain, kode salah, sesi sudah ditutup (4.2.5 sampai 4.2.10)
  - **Catatan uji (7 Desember 2026):** Pesan di luar radius, kode QR tidak dikenali, dan "sudah ditutup atau kedaluwarsa" sesuai. Ada satu kejanggalan kecil: kode pendek yang bukan kode QR (misalnya `?t=asalasalan123`) tidak memunculkan pesan apa pun, halaman langsung menampilkan pemindai. Kode palsu yang panjang ditolak dengan benar.
- [ ] Foto QR yang sudah berganti ditolak, lalu **Scan ulang** dari layar guru langsung berhasil. **Ya, absen selesai** masih berlaku 2 menit setelah memindai (4.2.14, 4.2.15)
- [x] Tombol **Coba lagi**, **Scan ulang**, dan **Kembali ke beranda** (4.2.5, 4.2.9, 4.2.11)
  - **Catatan uji (7 Desember 2026):** Coba lagi diuji setelah ditolak karena di luar radius: lokasi dibetulkan lalu Coba lagi langsung berhasil. Scan ulang membuka pemindai lagi. 4.2.11 (internet putus saat mengirim) tidak diuji.

**Riwayat**
- [x] Pilih bulan → **Tampilkan**: ringkasan, hitungan per hari untuk rapor, riwayat per pelajaran, dan daftar izin (4.3.1)

**Izin**
- [x] Mengajukan izin atau sakit: jenis, tanggal, dan alasan (4.3.2, 4.3.3, 4.3.4)
- [x] Melampirkan foto atau PDF surat, dengan pratinjau dan **Hapus pilihan** (4.3.7 sampai 4.3.12)
  - **Catatan uji (7 Desember 2026):** Pratinjau foto, "sudah dikecilkan", **Hapus pilihan**, PDF di atas 2 MB, dan file teks bernama `.jpg` sesuai. Aturan surat dokter (4.3.11, 4.3.12) **belum bisa diuji dengan data contoh**: Sakit Senin sampai Jumat tanpa lampiran diterima, karena aplikasi menghitung hari sekolah dari hari yang punya jadwal, dan di data contoh XI RPL 2 hanya berjadwal hari Selasa (terhitung 1 hari). Ini sesuai desain. Untuk menguji butir ini, buat dulu jadwal Senin sampai Jumat untuk kelas siswa itu.
- [x] Melihat **Pengajuan saya** dan statusnya (4.3.6, 4.3.8)
- [x] **Batalkan** pengajuan yang masih menunggu (4.3.5)
- [x] **Tambah lampiran** atau **Ganti lampiran** pada pengajuan yang masih menunggu (4.3.13, 4.3.14)
  - **Catatan uji (7 Desember 2026):** "Lampiran ditambahkan." lalu "Lampiran diganti." muncul. Hal kecil: pesan error lama dari form pengajuan di atas (misalnya "Sudah ada pengajuan lain ...") tetap tampil setelah lampiran berhasil dikirim, sehingga di layar ada pesan merah dan pesan berhasil sekaligus. Butir 4.3.14 (tombol hilang setelah dikonfirmasi) dicek di menu Izin guru.

---

## 5. Orang Tua (login `ortu1`, punya 2 anak)

Hanya ada satu menu: **Beranda**.

**Beranda**
- [x] Tombol pilihan anak, jika punya lebih dari satu anak (5.1)
- [x] Pilih periode → **Tampilkan**: ringkasan, hitungan per hari untuk rapor, riwayat per pelajaran, dan daftar izin anak (5.2)
- [x] Membuka lampiran izin anak sendiri, tetapi tidak bisa membuka milik anak orang lain (5.5)
- [x] Tidak bisa melihat data siswa yang bukan anaknya (5.3)
- [x] Orang tua yang belum dihubungkan ke anak melihat pesan untuk menghubungi Admin TU (5.4)

---

## 6. Guru BK (login `bk1`)

Menu ada di samping kiri: **Perlu Perhatian**, **Rekap Kelas**, dan **Catatan BK**. Guru BK hanya melihat data dan menulis catatan, tidak bisa mengubah absensi.

**Perlu Perhatian**
- [x] Daftar siswa yang melewati batas alpa atau terlambat, beserta jumlahnya (6.1)
  - **Catatan uji (7 Desember 2026):** Di data contoh belum ada siswa yang melewati batas awal (alpa 3 atau terlambat 5), jadi batas terlambat sementara diubah menjadi 1 di Pengaturan. Setelah itu siswa yang terlambat 1 kali muncul beserta jumlahnya. Batasnya sudah dikembalikan ke 5.
- [x] Filter per kelas → **Terapkan** (6.2)
- [x] Klik nama siswa untuk melihat riwayatnya, lalu tulis catatan tindak lanjut → **Simpan catatan** (6.3)
- [x] **Tandai selesai** dan **Buka kembali** catatan (6.4)

**Rekap Kelas**
- [x] Rekap kehadiran semua kelas dengan pilihan kelas dan periode, tanpa tombol ubah data (6.6)

**Catatan BK**
- [x] Melihat semua catatan tindak lanjut, dengan filter status (6.7)
- [x] Klik nama siswa untuk membuka halaman siswa itu

---

## 7. Setelah Semua Menu Dicoba

- [ ] ⏸️ Uji di HP sungguhan: kamera, GPS, dan ukuran huruf besar (`panduan-uji.md` bagian 7)
  - **Catatan uji (7 Desember 2026):** Belum diuji. Pengujian ini dilakukan di browser laptop dengan GPS buatan. Kamera, GPS asli, dan ukuran huruf besar perlu dicoba di HP.
- [x] Cocokkan angka di dashboard, laporan, rekap, dan halaman orang tua (`panduan-uji.md` bagian 8)
  - **Catatan uji (7 Desember 2026):** Dicoba dengan sesi Matematika XI RPL 1 hari ini (Hadir 3, Terlambat 1, Sakit 1), bukan skenario persis bagian 8. Daftar hadir guru, kartu beranda guru, laporan admin, Excel, Kelas Saya, Rekap Kelas BK, halaman orang tua, dan riwayat siswa semuanya cocok. **Perlu diputuskan:** dashboard admin ikut menjumlahkan sesi kegiatan (Hadir 5, Izin/Sakit 2, Sesi hari ini 2), padahal halaman lain menyebut kegiatan "tidak masuk rekap pelajaran". Bisa membingungkan jika angka dashboard dibandingkan dengan laporan.
- [x] Isi ringkasan hasil di `panduan-uji.md` bagian 9
