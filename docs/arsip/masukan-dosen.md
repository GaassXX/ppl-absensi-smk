# Arsip: Masukan Dosen setelah Pengujian

> **Arsip.** Semua masukan sudah dikerjakan dan digabung ke `main` lewat PR #11 (MD-01 sampai MD-10). Sisanya, revisi SRS (MD-11), ada di `../2-pekerjaan.md`, dan usulan revisinya di `../1-rencana.md` bagian 6. Keputusan yang diambil di sini sudah dipindah ke `../3-keputusan.md` bagian 3.2.
>
> Beberapa hal sudah berubah setelah dokumen ini ditulis. Tabel `homerooms` diganti kolom wali kelas di tabel `classes` (iterasi 4). Siapa pembuat dispensasi juga sedang diusulkan diubah (D-01).

## 1. Daftar Masukan

| No | Masukan | Usulan singkat |
|---|---|---|
| 1 | Perlu Guru BK untuk memantau siswa yang bermasalah | Peran baru BK yang hanya melihat data, dengan daftar siswa yang sering alpa atau terlambat |
| 2 | Absen manual jika QR Code bermasalah | Guru menandai kehadiran siswa dari halaman sesi, dengan alasan, dan tercatat di audit log |
| 3 | Izin dan sakit bisa dikonfirmasi guru, bukan hanya Admin TU | Wali kelas mengonfirmasi izin siswa di kelasnya. Admin TU tetap bisa sebagai cadangan |
| 4 | Wali kelas bisa memantau muridnya | Admin menetapkan wali kelas per kelas, lalu wali kelas punya halaman rekap kelasnya |
| 5 | Absensi saat sekolah mengadakan acara | Kalender sekolah, dispensasi, dan sesi kegiatan (bagian 4) |

## 2. Keadaan Aplikasi Sebelum Masukan Dikerjakan

- **Belum ada status alpa.** Status hanya Hadir dan Terlambat. Siswa yang tidak absen tidak punya catatan. Masukan 1 dan 4 butuh angka alpa. (Ternyata rekap admin sudah menghitung alpa saat laporan dibuat. Yang ditambahkan adalah dispensasi, pemakaian ulang hitungan itu untuk wali kelas dan BK, dan hitungan lintas kelas.)
- **Belum ada data kelas.** Nama kelas hanya teks di data siswa dan jadwal, jadi tidak ada tempat menyimpan wali kelas.
- **Izin hanya dikonfirmasi Admin TU** (keputusan 4 November 2026). Masukan 3 mengubah ini.
- **Hanya satu lokasi sekolah yang aktif.** Ini berpengaruh pada kegiatan di luar sekolah.
- **Sesi absen selalu terikat jadwal pelajaran**, dan waktu absen selesai dihitung dari jam jadwal.

## 3. Usulan per Masukan

### 3.1 Absen manual (masukan 2)

Ini masukan yang paling mendesak. HP siswa bisa mati, kamera rusak, GPS meleset, atau sinyal hilang. Tanpa absen manual, siswa yang sebenarnya hadir tercatat tidak hadir.

- Di halaman sesi guru, guru bisa menandai siswa yang belum absen sebagai Hadir atau Terlambat.
- Catatan kehadiran mendapat kolom cara absen (`QR` atau `MANUAL`) dan alasan.
- Absen manual tidak menyimpan koordinat.
- Setiap absen manual dicatat di audit log (siapa, siswa mana, alasannya). Laporan dan Excel menampilkan tanda "Manual", supaya penyalahgunaan bisa dilacak.
- Hanya guru pemilik sesi dan Admin TU yang boleh mencatat absen manual, dan hanya pada hari yang sama dengan sesi.

### 3.2 Hitungan alpa (dibutuhkan masukan 1 dan 4)

- Alpa adalah siswa di kelas sebuah sesi yang **sudah ditutup**, yang tidak punya catatan hadir di sesi itu, dan tidak punya izin, sakit, atau dispensasi yang disetujui pada tanggal itu.
- Dihitung saat laporan dibuat, tanpa menyimpan data baru.
- Alpa hanya dihitung dari sesi yang benar-benar dibuka. Jadi hari libur dan hari tanpa pelajaran otomatis tidak menghasilkan alpa palsu.
- Kelemahannya, jika guru lupa membuka sesi, tidak ada alpa untuk pelajaran itu. Ini bisa diterima, karena absen manual dan pengingat ke guru bisa menutupinya.

### 3.3 Wali kelas (masukan 4)

- **Versi ringan (dipilih saat itu):** tabel baru `homerooms` berisi nama kelas dan guru walinya. Admin mengaturnya di halaman data master.
- **Versi lengkap:** kelas menjadi tabel sendiri, dan data siswa serta jadwal merujuk ke tabel itu. Lebih rapi, tetapi perubahannya besar. (Versi ini akhirnya dikerjakan di iterasi 4, D-03.)
- Halaman baru untuk guru, **Kelas Saya**: rekap per siswa di kelas walinya (hadir, terlambat, izin, sakit, alpa) dengan pilihan periode, dan bisa membuka riwayat setiap siswa.
- Menu Kelas Saya hanya muncul jika guru itu wali kelas.

### 3.4 Konfirmasi izin oleh wali kelas (masukan 3)

- Wali kelas bisa menyetujui atau menolak izin dan sakit siswa di kelasnya.
- Admin TU tetap bisa, sebagai cadangan jika wali kelas berhalangan.
- **Tidak untuk semua guru.** Izin berlaku per tanggal, bukan per mata pelajaran. Jika semua guru bisa mengonfirmasi, dua guru bisa memutuskan berbeda untuk izin yang sama.

### 3.5 Guru BK (masukan 1)

- Peran baru Guru BK, yang bisa melihat semua kelas tetapi tidak bisa mengubah data absensi.
- Halaman **Siswa Perlu Perhatian**: siswa yang alpa atau terlambat melebihi batas dalam periode tertentu, misalnya alpa 3 kali atau lebih dalam 30 hari. Batasnya diatur Admin TU.
- Catatan tindak lanjut BK per siswa (tanggal, catatan, status), hanya terlihat oleh BK dan wali kelas.

## 4. Absensi Saat Ada Acara Sekolah

Ada lima jenis acara yang perlu dibedakan:

| Kasus | Contoh | Usulan |
|---|---|---|
| A. Seluruh sekolah tanpa pelajaran dan tanpa absen | Libur nasional, cuti bersama, rapat guru | Kalender sekolah. Tidak ada sesi, jadi tidak ada alpa |
| B. Seluruh sekolah tanpa pelajaran, tetapi kehadiran dicatat | Class meeting, pentas seni, upacara 17 Agustus, seminar | Sesi kegiatan yang tidak terikat jadwal |
| C. Kegiatan di luar sekolah | Study tour, kunjungan industri, lomba | Sesi kegiatan dengan lokasi sendiri, atau absen manual oleh guru pendamping |
| D. Sebagian siswa meninggalkan pelajaran | Lomba, tugas OSIS, paskibra | Dispensasi |
| E. Kegiatan berbulan-bulan di luar sekolah | PKL | Di luar lingkup untuk saat ini |

### 4.1 Kalender sekolah (kasus A)

- Setiap entri kalender punya nama, tanggal mulai, tanggal selesai, jenis (Libur atau Kegiatan), dan kelas yang terdampak (semua kelas atau kelas tertentu).
- Pada hari libur, guru tidak bisa membuka sesi pelajaran.
- Siswa dan orang tua melihat keterangan "Libur: ..." di riwayat, bukan hari kosong.

### 4.2 Sesi kegiatan (kasus B dan C)

- Sesi absen bisa terikat ke jadwal pelajaran **atau** ke kegiatan di kalender.
- Guru penanggung jawab kegiatan membuka sesi kegiatan. Pesertanya kelas yang terdampak.
- Jam mulai dan selesai diambil dari kegiatan, termasuk untuk waktu absen selesai.
- **Lokasi:** kegiatan bisa punya titik dan radius sendiri (kasus C). Jika kosong, dipakai lokasi sekolah. Jika GPS tidak memungkinkan, guru pendamping memakai absen manual.
- Laporan memisahkan kehadiran kegiatan dari kehadiran pelajaran, supaya rekap mata pelajaran tidak tercampur.

### 4.3 Dispensasi (kasus D)

- Jenis pengajuan baru: Dispensasi.
- Berbeda dengan izin dan sakit, dispensasi **dibuat oleh guru, wali kelas, atau Admin TU**, bukan diajukan siswa, dan bisa untuk banyak siswa sekaligus. Contohnya pembina lomba memilih 5 siswa untuk tanggal tertentu. (Diusulkan diubah menjadi hanya Admin TU, lihat `../3-keputusan.md` bagian 1.1.)
- Langsung disetujui, dan siswa itu tidak dihitung alpa pada tanggal tersebut.
- Di rekap ditampilkan sebagai kolom tersendiri, tidak digabung dengan izin.

### 4.4 PKL (kasus E)

Khas SMK, berlangsung berbulan-bulan di tempat kerja yang berbeda untuk setiap siswa. Untuk saat ini **di luar lingkup**. Siswa yang PKL cukup diberi dispensasi untuk periode PKL supaya tidak dihitung alpa. Absensi harian PKL bisa menjadi pengembangan lanjutan.

## 5. Daftar Pekerjaan

Kode memakai awalan `MD` (masukan dosen). Prioritas: **M** wajib, **S** sebaiknya, **C** boleh dilewati.

| Kode | Pekerjaan | Masukan | Prioritas | Status |
|---|---|---|---|---|
| MD-01 | Absen manual oleh guru di halaman sesi, dengan alasan, tanda "Manual" di laporan, dan audit log | 2 | M | [x] Halaman sesi guru dan admin |
| MD-02 | Hitungan alpa dari sesi yang sudah ditutup, dikurangi izin, sakit, dan dispensasi yang disetujui | 1, 4 | M | [x] |
| MD-03 | Data wali kelas dan pengaturannya di Admin | 4 | M | [x] Sejak iterasi 4 di Admin → Kelas |
| MD-04 | Halaman rekap kelas untuk wali kelas | 4 | M | [x] Guru → Kelas Saya |
| MD-05 | Konfirmasi izin dan sakit oleh wali kelas, Admin TU tetap bisa | 3 | M | [x] Guru → Izin |
| MD-06 | Dispensasi untuk satu atau banyak siswa | 5 | S | [x] Guru/Admin → Dispensasi |
| MD-07 | Kalender sekolah (libur dan kegiatan). Sesi pelajaran tidak bisa dibuka di hari libur | 5 | S | [x] Admin → Kalender |
| MD-08 | Peran BK dan halaman Siswa Perlu Perhatian dengan batas yang bisa diatur | 1 | S | [x] Batas di Admin → Pengaturan |
| MD-09 | Sesi kegiatan yang tidak terikat jadwal, dengan lokasi opsional | 5 | C | [x] |
| MD-10 | Catatan tindak lanjut BK per siswa | 1 | C | [x] Terlihat juga oleh wali kelas |
| MD-11 | Perbarui SRS, dokumen database, dan keputusan | semua | M | [~] Dokumen di repo sudah. SRS belum (lihat `../2-pekerjaan.md`) |

Langkah uji untuk pekerjaan ini ada di `uji-masukan-dosen.md` di folder ini.
