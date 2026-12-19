# Daftar Menu dan Fitur untuk Uji di Browser

Daftar ini menjawab dua pertanyaan untuk setiap peran: **menu apa saja yang ada**, dan **di dalam menu itu kita bisa apa saja**. Pakai daftar ini sebagai peta saat menguji di browser, supaya tidak ada menu atau tombol yang terlewat.

> **Jangan isi file ini langsung.** Salin dulu ke `hasil/<tanggal uji>/daftar-menu.md`, lalu isi salinannya. File ini tetap kosong untuk penguji berikutnya. Contoh salinan yang sudah diisi ada di `hasil/2026-12-07/`.

**Cara memakai:**
1. Login dengan akun peran itu (daftar akun dan cara menjalankan aplikasi ada di [`panduan-uji.md`](panduan-uji.md) bagian 0).
2. Buka menu satu per satu, lalu coba setiap butir. Beri tanda `[x]` jika berjalan sesuai, `❌` jika tidak, atau `⏸️` jika belum bisa diuji. Tulis alasannya di baris **Catatan uji** di bawah butir itu.
3. Angka di akhir butir, misalnya **(2.2.3)**, adalah nomor butir di `panduan-uji.md`. Buka nomor itu jika ingin tahu langkah lengkap dan hasil yang seharusnya.
4. Masalah yang ditemukan dicatat di **Lembar Temuan**, `panduan-uji.md` bagian 9.

Password semua akun contoh: **`password123`**.

---

## 1. Halaman Login dan Bagian Atas (semua peran)

**Halaman Login** (`/login`)
- [ ] Masuk dengan username dan password (1.4)
- [ ] Pesan jika isian kosong atau password salah (1.1, 1.2, 1.3)
- [ ] Akun dikunci 15 menit setelah 5 kali salah password (1.5)
- [ ] Ikon mata untuk melihat dan menyembunyikan password (1.9)
- [ ] Browser yang pernah berhasil login tidak ikut terkunci saat orang lain salah password berkali-kali (1.17)

**Bagian atas setiap halaman** (header)
- [ ] Ikon kunci **Ganti password**: isi password lama, password baru, dan ulangi password baru (1.13 sampai 1.16)
- [ ] Tombol **Keluar** (1.6, 1.10)
- [ ] Ganti password mengeluarkan akun di browser lain. Setelah **Keluar**, tombol Back tidak menampilkan halaman lama (1.18, 1.19)
- [ ] Alamat berisi karakter aneh (`%00`) memberi pesan "Alamat halaman tidak valid", bukan halaman error (1.20)
- [ ] Siswa dengan password awal langsung dibawa ke **Ganti password** dan belum bisa membuka menu lain (2.3.9, 2.3.10)

**Hak akses**
- [ ] Setiap peran hanya bisa membuka halamannya sendiri. Alamat peran lain dikembalikan ke halaman awal peran itu (1.7, 1.8, 2.11.5, 6.8)

---

## 2. Admin TU (login `admin`)

Menu ada di samping kiri dan dikelompokkan menjadi tiga: **Kehadiran**, **Data Sekolah**, dan **Pengguna**, lalu **Pengaturan** di paling bawah (2.16.1). Di bagian atas setiap halaman tertulis semester yang sedang berjalan (2.1.10).

### Kelompok Kehadiran

**Dashboard**
- [ ] Melihat angka kehadiran hari ini: sesi aktif, sesi hari ini, hadir, terlambat, izin/sakit, dispensasi, sudah dan tidak absen selesai (2.1.1)
- [ ] Angka berubah sendiri tanpa refresh saat siswa absen (2.1.4)
- [ ] Melihat tabel sesi hari ini, lalu klik nama sesi untuk membuka daftar hadirnya (2.1.5, 2.1.7)
- [ ] Di daftar hadir sesi: **Absen manual** untuk siswa yang belum absen (wajib alasan), dan **Batalkan manual** (2.1.6)
- [ ] Kartu data master (siswa aktif, guru aktif, jadwal, lokasi, izin menunggu), dan klik kartu untuk pindah ke halamannya (2.1.2, 2.1.3)
- [ ] Kartu **Persiapan tahun ajaran**: tujuh langkah, tanda selesai, dan tombol ke halaman langkah yang belum selesai (2.1.8, 2.1.9)

**Izin & Sakit**
- [ ] Melihat pengajuan izin dan sakit semua kelas, beserta nama wali kelasnya (2.10.1)
- [ ] Menyaring per status: Menunggu, Disetujui, Ditolak (2.10.2)
- [ ] **Setujui** atau **Tolak** pengajuan (2.10.2)
- [ ] Membuka lampiran surat (foto tampil besar, PDF di tab baru)

**Dispensasi**
- [ ] Melihat semua dispensasi beserta nama pembuatnya (2.10.3)
- [ ] Membuat dispensasi: pilih kelas → **Tampilkan siswa**, centang siswa, isi tanggal dan kegiatan → **Simpan dispensasi** (3.3.4)
- [ ] **Batalkan** dispensasi
- [ ] Kotak **Aturan dispensasi** di atas form (3.3.6)

**PKL**
- [ ] Mencatat PKL: pilih kelas → **Tampilkan siswa**, **Pilih semua** atau centang siswa, isi tanggal mulai, tanggal selesai, dan tempat → **Simpan PKL** (2.10.4)
- [ ] Siswa PKL berstatus **PKL** di daftar hadir guru, dan laporan punya kolom PKL (2.10.5)
- [ ] **Ubah tanggal selesai** dan **Hapus** catatan PKL (2.10.6)
- [ ] Siswa PKL melihat statusnya di beranda dan tidak bisa mengajukan izin di tanggal PKL (2.10.7)

**Absen Harian**
- [ ] Semua kelas dengan status absen harian hari ini dan nama wali kelasnya (2.10.8)
- [ ] **Buka** absen harian sebagai cadangan jika wali kelas berhalangan, lalu tampilkan QR (2.10.9)

**Laporan**
- [ ] Tab **Harian**: rekap absen harian dengan kolom **Tidak absen pulang**, dan Excel-nya (2.11.8)
- [ ] Riwayat siswa punya bagian absen harian (2.11.9)
- [ ] Pilih kelas dan periode → **Tampilkan**, muncul rekap per siswa dan baris Total (2.11.1, 2.11.2)
- [ ] **Unduh Excel**, angkanya sama dengan di layar (2.11.3)
- [ ] Klik nama siswa untuk melihat riwayat per pelajaran, izin, dan kegiatan sekolah (2.11.4)
- [ ] Kolom Menunggu, Alpa, Hari izin, dan Hari sakit dihitung benar (2.11.6, 2.11.7)

### Kelompok Data Sekolah

**Tahun Ajaran**
- [ ] Melihat daftar tahun ajaran dan kedua semesternya, dengan tanda **Berjalan** dan **Sedang berjalan** (2.13.1)
- [ ] **Tambah tahun ajaran**: tanggal terisi otomatis dari tahun mulai (2.13.2, 2.13.3)
- [ ] Ditolak jika tanggalnya bentrok dengan tahun ajaran lain (2.13.4)
- [ ] **Ubah** tahun ajaran dan tanggal semester (2.13.5)
- [ ] **Hapus tahun ajaran** yang belum punya kelas atau jadwal (2.13.6)
- [ ] Tautan ke kelas dan jadwal tahun ajaran itu

**Kelas**
- [ ] Melihat kelas per tingkat (X, XI, XII) beserta jurusan, wali kelas, dan jumlah siswa. Pilih tahun ajaran lain → **Tampilkan** (2.8.3)
- [ ] Mengatur wali kelas langsung di baris kelas → **Simpan** (2.8.1, 2.8.2)
- [ ] **Tambah kelas**: nama kelas terisi otomatis dari tingkat, jurusan, dan nomor rombel (2.8.4, 2.8.5)
- [ ] **Tambah beberapa kelas** sekaligus (2.8.6)
- [ ] **Ubah** kelas, dan **Hapus kelas** yang masih kosong (2.8.8)
- [ ] Klik jumlah siswa untuk membuka daftar siswa kelas itu
- [ ] **Salin kelas dari tahun ajaran sebelumnya** jika tahun ajaran yang dipilih belum punya kelas
- [ ] Sub-menu **Jurusan**: tambah, ubah, dan hapus jurusan yang belum dipakai kelas (2.8.7)
- [ ] Sub-menu **Kenaikan kelas**: salin kelas ke tahun depan, proses kenaikan per kelas, tinggal kelas, lulus, dan batalkan kenaikan (2.15.1 sampai 2.15.7). Kerjakan paling akhir karena mengubah data tahun depan

**Mapel**
- [ ] Melihat daftar mapel dengan kelompok, status, dan jumlah jadwal
- [ ] **Tambah mapel**, ditolak jika namanya sudah ada (2.14.1, 2.14.2)
- [ ] **Ubah** mapel, termasuk menonaktifkan (2.14.3)
- [ ] Hapus mapel yang belum dipakai jadwal. Mapel yang sudah dipakai hanya bisa dinonaktifkan (2.14.4)

**Jadwal**
- [ ] Melihat jadwal per semester, dengan filter semester, kelas, dan guru → **Terapkan** (2.6.9, 2.6.10)
- [ ] **Tambah jadwal**: pilih kelas, mapel, guru, hari, dan jam. Tombol **1 JP**, **2 JP**, dan seterusnya mengisi jam selesai (2.6.4, 2.6.6, 2.6.7)
- [ ] Ditolak jika jam salah atau bentrok dengan jadwal guru atau kelas lain (2.6.1, 2.6.2, 2.6.3)
- [ ] **Ubah** jadwal. Jadwal yang sudah dipakai sesi terkunci sebagian (2.6.8, 2.6.11)
- [ ] **Hapus jadwal** yang belum dipakai, atau **Nonaktifkan jadwal** dan **Aktifkan lagi** (2.6.4, 2.6.12)
- [ ] **Salin dari semester lain**: lihat pratinjau, lalu salin (2.6.13, 2.6.14)

**Kalender**
- [ ] Melihat libur dan kegiatan yang akan datang, atau semua termasuk yang sudah lewat
- [ ] **Tambah** libur atau kegiatan, untuk semua kelas atau kelas tertentu (2.9.1, 2.9.6)
- [ ] Kegiatan dengan guru penanggung jawab, jam, dan lokasi di luar sekolah (opsional) (2.9.2)
- [ ] Ditolak jika jam atau rentang tanggal salah (2.9.3, 2.9.7)
- [ ] **Ubah** dan **Hapus dari kalender** (2.9.4)
- [ ] Melihat daftar hadir kegiatan yang sudah punya sesi (2.9.5)

**Lokasi Sekolah**
- [ ] Melihat daftar lokasi, koordinat, radius, dan mana yang aktif
- [ ] **Tambah lokasi**, ditolak jika koordinat atau radius salah (2.7.1)
- [ ] **Jadikan lokasi aktif**, hanya satu yang boleh aktif (2.7.2)
- [ ] **Ubah** lokasi, dan peringatan jika tidak ada lokasi aktif (2.7.4)
- [ ] **Hapus lokasi** yang tidak dipakai (2.7.3)

### Kelompok Pengguna

**Siswa**
- [ ] Mencari siswa (nama, NIS, NISN) dan menyaring per tahun ajaran, kelas, dan status (2.2.5)
- [ ] **Tambah siswa**, ditolak jika isian salah atau NIS kembar (2.2.1, 2.2.2, 2.2.3)
- [ ] **Ubah** data siswa, ganti password, dan hubungkan ke orang tua (2.2.4, 2.2.6)
- [ ] Melihat **Riwayat kelas** siswa (2.2.8)
- [ ] **Pindah kelas**, termasuk memperbaiki kelas yang salah input (2.2.9, 2.2.10)
- [ ] **Pindah sekolah, keluar, atau lulus**, lalu **Kembalikan status Aktif** (2.2.11, 2.2.12, 2.2.13)
- [ ] **Nonaktifkan akun** dan **Aktifkan kembali** (2.5.1, 2.5.2, 2.5.4)
- [ ] **Impor CSV**: unduh template, pilih kelas, lihat pratinjau, lalu impor (2.3.1 sampai 2.3.12)

**Guru**
- [ ] Mencari guru (nama, NIP, username) dan melihat jumlah jadwalnya
- [ ] **Tambah guru**, ditolak jika NIP atau username salah atau kembar (2.4.1, 2.4.2)
- [ ] **Ubah** data guru dan ganti password
- [ ] **Lihat jadwal** guru itu
- [ ] **Nonaktifkan akun** dan **Aktifkan kembali** (2.5.3, 2.6.5)

**Konselor BK**
- [ ] Melihat daftar Guru BK dan jumlah catatannya
- [ ] **Tambah Guru BK** (2.4.4)
- [ ] **Ubah** data dan ganti password (2.4.5)
- [ ] **Nonaktifkan akun** dan **Aktifkan kembali** (2.5.3)

**Orang Tua**
- [ ] Mencari orang tua (nama, username, nama anak)
- [ ] **Tambah orang tua** (2.4.3)
- [ ] **Ubah** data, ganti password, dan melihat anak yang terhubung
- [ ] **Nonaktifkan akun** dan **Aktifkan kembali** (2.5.3)

### Pengaturan

- [ ] **Siswa perlu perhatian**: batas alpa, batas terlambat, dan periode hari → **Simpan pengaturan** (2.12.1)
- [ ] **Jam pelajaran**: lama 1 jam pelajaran → **Simpan jam pelajaran** (2.12.2)
- [ ] **Absen selesai**: dibuka setelah sekian persen pelajaran dan ditutup sekian menit setelah selesai → **Simpan aturan absen selesai** (2.12.6)
- [ ] **Absen harian**: jam masuk, jam pulang, dan kapan absen pulang dibuka → **Simpan jam absen harian** (2.12.7)
- [ ] **Lampiran surat izin dan surat dokter**: batas hari sakit yang wajib surat dokter, dan masa simpan lampiran → **Simpan aturan lampiran** (2.12.3)
- [ ] **Penyimpanan lampiran**: melihat jumlah dan ukuran lampiran, lalu **Bersihkan sekarang** (2.12.4, 2.12.5)

### Untuk semua menu Admin

- [ ] Pesan hijau setelah menyimpan menyebut apa yang terjadi, dan bisa ditutup dengan ✕ (2.16.2)
- [ ] Tampilan tetap rapi saat browser diperbesar 200% (2.16.3)
- [ ] Form bisa diisi hanya dengan keyboard (2.16.4)

---

## 3. Guru (login `guru1`, wali kelas XI RPL 1)

Menu ada di bagian bawah layar. **Kelas Saya**, **Izin**, dan **Dispensasi** hanya muncul untuk guru yang menjadi wali kelas (3.4.4).

**Beranda**
- [ ] Melihat sapaan, **Jadwal hari ini**, dan jadwal mengajar minggu ini (3.1.1)
- [ ] Keterangan kapan sesi bisa dibuka, atau bahwa jam pelajaran sudah selesai (3.1.2, 3.1.3)
- [ ] **Buka sesi absensi** pada jadwal yang sedang berjalan (3.2.1)
- [ ] **Buka sesi lagi** setelah sesi ditutup (3.2.6)
- [ ] Ringkasan "x/y hadir" dan "x/y absen selesai" yang berubah sendiri (3.1.4)
- [ ] **Lihat daftar hadir** sesi yang sudah selesai
- [ ] Keterangan libur atau kegiatan sekolah hari ini, dan **Buka sesi kegiatan** untuk guru penanggung jawab (2.9.1, 2.9.2)
- [ ] Wali kelas: pemberitahuan izin yang menunggu konfirmasi (3.1.5, 3.1.6)

**Halaman sesi** (setelah membuka sesi)
- [ ] QR besar dan jam batas **Tepat waktu (Hadir)** (3.2.1)
- [ ] Daftar siswa dan ringkasan yang berubah sendiri saat siswa absen (3.2.2, 3.2.10)
- [ ] **Absen manual** dengan status dan alasan, lalu **Batalkan manual** (3.2.3, 3.2.4)
- [ ] **Tutup sesi** (3.2.5)
- [ ] QR berganti sendiri setiap 30 detik, dengan hitung mundur di bawahnya, dan peringatan jika internet putus (3.2.11, 3.2.13)
- [ ] Badge **Lokasi perlu dicek** dan kotak peringatan untuk absen dengan GPS yang tidak wajar (3.2.12)
- [ ] Badge **Sakit disetujui** untuk siswa yang sakitnya sudah disetujui tetapi tetap scan QR (3.2.14)
- [ ] Sesi dibuka sebelum jam pelajaran: siswa yang langsung scan tetap Hadir (3.2.15)
- [ ] Guru mapel: alasan dan lampiran izin siswa, lalu **Izin tidak jelas?** → **Kirim ke wali kelas** (3.2.16)

**Riwayat Sesi**
- [ ] Melihat semua sesi yang pernah dibuka (10 per halaman, tombol **Lebih baru** dan **Lebih lama**), lalu membuka daftar hadirnya (3.2.7, 3.2.9)
- [ ] Tidak bisa membuka sesi milik guru lain (3.2.8)

**Absen harian** (wali kelas, di Beranda)
- [ ] **Buka absen harian** untuk kelas wali, lalu tampilkan QR (3.4.10)
- [ ] Siswa absen pagi (Hadir atau Terlambat) dan absen pulang (3.4.11, 3.4.12)

**Kelas Saya** (wali kelas)
- [ ] Rekap kehadiran per siswa di kelas wali, dengan pilihan periode → **Tampilkan** (3.4.1)
- [ ] Tab **Harian** untuk rekap absen harian (2.11.8)
- [ ] Klik nama siswa untuk melihat riwayatnya, termasuk catatan Guru BK (hanya baca) (3.4.2, 6.5)
- [ ] Tidak bisa melihat kelas yang bukan kelas walinya (3.4.6)

**Izin** (wali kelas)
- [ ] Melihat pengajuan izin dan sakit dari kelas wali saja (3.4.5)
- [ ] **Setujui** atau **Tolak** (3.4.3)
- [ ] Membuka lampiran surat (3.4.7, 3.4.8)
- [ ] Catatan "izin tidak jelas" dari guru mapel tampil di pengajuannya (3.4.9)

**Dispensasi** (wali kelas)
- [ ] Centang siswa kelas wali, isi tanggal dan kegiatan → **Simpan dispensasi** (3.3.1, 3.3.2)
- [ ] **Batalkan** dispensasi buatan sendiri (3.3.3)
- [ ] Melihat dispensasi kelas wali yang dibuat Admin TU, tanpa tombol batalkan (3.3.4, 3.3.5)
- [ ] Kotak **Aturan dispensasi** di atas form (3.3.6)

---

## 4. Siswa (login `2024001`)

Menu ada di bagian bawah layar: **Beranda**, **Absen**, **Riwayat**, dan **Izin** (7.8).

**Beranda**
- [ ] Nama, kelas, tombol **Scan QR untuk absen**, dan pelajaran hari ini (4.1.1)
- [ ] Kartu **Absen harian**: status absen pagi, jam absen pulang, dan nama wali kelas (3.4.11)
- [ ] Status setiap pelajaran: belum absen, Hadir, Terlambat, manual, Sakit, atau Izin menunggu (4.1.2, 4.1.3, 4.1.6 sampai 4.1.9)
- [ ] Keterangan libur dan kegiatan sekolah hari ini (4.1.4, 4.1.5)

**Absen**
- [ ] Memindai QR dari guru dengan kamera, lalu absen masuk (4.2.1, 4.2.2)
- [ ] Absen selesai setelah 2/3 pelajaran → **Ya, absen selesai** (4.2.3, 4.2.4, 4.2.13)
- [ ] Pesan jika ditolak: di luar radius, GPS kurang akurat, izin lokasi ditolak, QR kelas lain, kode salah, sesi sudah ditutup (4.2.5 sampai 4.2.10)
- [ ] Foto QR yang sudah berganti ditolak, lalu **Scan ulang** dari layar guru langsung berhasil. **Ya, absen selesai** masih berlaku 2 menit setelah memindai (4.2.14, 4.2.15)
- [ ] Link QR palsu langsung ditolak tanpa meminta izin lokasi (4.2.16)
- [ ] Tombol **Coba lagi**, **Scan ulang**, dan **Kembali ke beranda** (4.2.5, 4.2.9, 4.2.11)

**Riwayat**
- [ ] Pilih bulan → **Tampilkan**: ringkasan, hitungan per hari untuk rapor, riwayat per pelajaran, dan daftar izin (4.3.1)
- [ ] Riwayat per pelajaran dikelompokkan per hari, 5 hari per halaman, dengan tombol **Lebih baru** dan **Lebih lama** (4.3.1a)

**Izin**
- [ ] Mengajukan izin atau sakit: jenis, tanggal, dan alasan (4.3.2, 4.3.3, 4.3.4)
- [ ] Melampirkan foto atau PDF surat, dengan pratinjau dan **Hapus pilihan** (4.3.7 sampai 4.3.12)
- [ ] Melihat **Pengajuan saya** dan statusnya (4.3.6, 4.3.8)
- [ ] **Batalkan** pengajuan yang masih menunggu (4.3.5)
- [ ] Pengajuan yang dikirim dari dua tab untuk tanggal yang sama hanya tersimpan satu (4.3.15)
- [ ] **Tambah lampiran** atau **Ganti lampiran** pada pengajuan yang masih menunggu (4.3.13, 4.3.14)

---

## 5. Orang Tua (login `ortu1`, punya 2 anak)

Hanya ada satu menu: **Beranda**.

**Beranda**
- [ ] Tombol pilihan anak, jika punya lebih dari satu anak (5.1)
- [ ] Pilih periode → **Tampilkan**: ringkasan, hitungan per hari untuk rapor, riwayat per pelajaran, dan daftar izin anak (5.2)
- [ ] Riwayat per pelajaran 5 hari per halaman, tombol **Lebih baru** dan **Lebih lama** (4.3.1a)
- [ ] Membuka lampiran izin anak sendiri, tetapi tidak bisa membuka milik anak orang lain (5.5)
- [ ] Tidak bisa melihat data siswa yang bukan anaknya (5.3)
- [ ] Orang tua yang belum dihubungkan ke anak melihat pesan untuk menghubungi Admin TU (5.4)

---

## 6. Guru BK (login `bk1`)

Menu ada di samping kiri: **Perlu Perhatian**, **Rekap Kelas**, dan **Catatan BK**. Guru BK hanya melihat data dan menulis catatan, tidak bisa mengubah absensi.

**Perlu Perhatian**
- [ ] Daftar siswa yang melewati batas alpa atau terlambat, beserta jumlahnya (6.1)
- [ ] Filter per kelas → **Terapkan** (6.2)
- [ ] Klik nama siswa untuk melihat riwayatnya, lalu tulis catatan tindak lanjut → **Simpan catatan** (6.3)
- [ ] **Tandai selesai** dan **Buka kembali** catatan (6.4)

**Rekap Kelas**
- [ ] Rekap kehadiran semua kelas dengan pilihan kelas dan periode, tanpa tombol ubah data (6.6)
- [ ] Tab **Per pelajaran** dan **Harian** (rekap absen harian wali kelas) (6.6a)

**Catatan BK**
- [ ] Melihat semua catatan tindak lanjut, dengan filter status (6.7)
- [ ] Klik nama siswa untuk membuka halaman siswa itu

---

## 7. Setelah Semua Menu Dicoba

- [ ] Uji di HP sungguhan: kamera, GPS, dan ukuran huruf besar (`panduan-uji.md` bagian 7)
- [ ] Cocokkan angka di dashboard, laporan, rekap, dan halaman orang tua (`panduan-uji.md` bagian 8)
- [ ] Isi ringkasan hasil di awal salinan ini (contoh tabelnya di `panduan-uji.md` bagian 9)
