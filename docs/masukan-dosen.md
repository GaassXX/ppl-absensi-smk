# Masukan Dosen Setelah Pengujian

> **Status: sudah diimplementasikan di branch `feat/masukan-dosen`** dengan opsi yang disarankan di bagian 6, menunggu review dan persetujuan tim. Backlog sudah dipindahkan ke `docs/planning.md` (bagian 4, "Masukan Dosen setelah Pengujian"); PIC diisi saat review. Panduan uji: `docs/testing/testing-masukan-dosen.md`.

Dokumen ini menampung masukan dosen penguji beserta usulan cara mengerjakannya di sistem yang sudah ada.

## 1. Daftar Masukan

| No | Masukan | Ringkasan usulan |
|---|---|---|
| 1 | Perlu guru BK untuk memantau siswa yang bermasalah | Peran baru BK yang hanya bisa melihat data, dengan laporan siswa yang sering alpa atau terlambat |
| 2 | Absen manual jika QR Code bermasalah | Guru menandai kehadiran siswa langsung dari detail sesi, dengan alasan, dan tercatat di audit log |
| 3 | Izin dan sakit bisa dikonfirmasi guru, bukan hanya Admin TU | Wali kelas mengonfirmasi izin siswa di kelasnya, Admin TU tetap bisa sebagai cadangan |
| 4 | Wali kelas bisa memantau murid-muridnya | Admin menetapkan wali kelas per kelas, lalu wali kelas punya halaman rekap kehadiran kelasnya |
| 5 | Absensi saat sekolah mengadakan acara (pertanyaan tambahan) | Kalender sekolah, dispensasi, dan sesi kegiatan. Lihat bagian 4 |

## 2. Kondisi Sistem Saat Ini yang Berpengaruh

Kondisi sebelum masukan dikerjakan. Cara penyelesaiannya ada di bagian 5 (kolom Status) dan bagian 6.

- **Belum ada status alpa.** `AttendanceStatus` hanya berisi `HADIR` dan `TERLAMBAT`. Siswa yang tidak absen tidak punya baris di tabel `attendance`. Masukan 1 dan 4 butuh angka alpa. *(Catatan: rekap admin ternyata sudah menghitung alpa saat query; yang ditambahkan adalah dispensasi, pemakaian ulang untuk wali kelas dan BK, serta perhitungan lintas kelas.)*
- **Belum ada konsep kelas.** `className` hanya teks di `students` dan `schedules`. Tidak ada tempat untuk menyimpan wali kelas.
- **Konfirmasi izin hanya oleh Admin TU** (keputusan 4 November 2026 di `docs/planning.md` bagian 10). Masukan 3 mengubah keputusan ini.
- **Satu lokasi sekolah aktif.** Validasi GPS selalu memakai satu `school_locations` yang aktif. Ini berpengaruh pada kegiatan di luar sekolah.
- **Sesi absen selalu terikat jadwal.** `attendance_sessions.schedule_id` wajib diisi, dan jendela absen selesai dihitung dari jam jadwal.

## 3. Usulan per Masukan

### 3.1 Absen manual (masukan 2)

Ini masukan yang paling mendesak. HP siswa bisa mati, kamera rusak, GPS meleset, atau sinyal hilang. Tanpa absen manual, siswa yang sebenarnya hadir tercatat tidak hadir.

- Di halaman detail sesi guru (`/guru/sesi/[id]`), guru bisa menandai siswa yang belum absen sebagai Hadir atau Terlambat.
- Kolom baru di `attendance`: `method` (`QR` atau `MANUAL`) dan `manual_reason`.
- Absen manual tidak punya `attendance_events` (tanpa koordinat). Ini aman karena tabelnya terpisah.
- Setiap absen manual dicatat di `audit_logs` (siapa, siswa mana, alasan). Laporan dan Excel menampilkan tanda "Manual" supaya penyalahgunaan bisa dilacak.
- Hanya guru pemilik sesi (dan Admin TU) yang boleh mengisi absen manual. Hanya selama sesi aktif atau sampai batas waktu tertentu setelah sesi ditutup, misalnya hari yang sama.

### 3.2 Perhitungan alpa (prasyarat masukan 1 dan 4)

- Alpa adalah siswa di kelas suatu sesi yang **sudah ditutup**, tidak punya baris `attendance` di sesi itu, dan tidak punya izin/sakit/dispensasi yang disetujui pada tanggal itu.
- Dihitung saat query, tanpa menyimpan baris baru dan tanpa mengubah enum.
- Alpa hanya dihitung dari sesi yang benar-benar dibuka. Jadi hari libur dan hari tanpa KBM otomatis tidak menghasilkan alpa palsu (lihat bagian 4).
- Kelemahannya, jika guru lupa membuka sesi, tidak ada alpa untuk pelajaran itu. Ini bisa diterima. Absen manual dan pengingat ke guru bisa menutupinya.

### 3.3 Wali kelas (masukan 4)

- **Versi ringan (disarankan):** tabel baru `homerooms` (`class_name` unik, `teacher_id`). Admin mengatur wali kelas di halaman data master.
- **Versi lengkap:** refaktor ke model `Class` dan ganti `className` di `Student`/`Schedule` dengan relasi. Lebih rapi, tapi migrasinya besar dan menyentuh banyak halaman.
- Halaman baru di `/guru`: rekap per siswa di kelas walinya (hadir, terlambat, izin, sakit, alpa) dengan filter periode, dan bisa membuka riwayat per siswa.
- Navigasi "Kelas Saya" hanya muncul jika guru tersebut menjadi wali kelas.

### 3.4 Konfirmasi izin oleh wali kelas (masukan 3)

- Wali kelas bisa menyetujui atau menolak izin/sakit siswa di kelasnya.
- Admin TU tetap bisa, sebagai cadangan jika wali kelas berhalangan.
- **Tidak untuk semua guru.** Izin berlaku per tanggal, bukan per mata pelajaran. Jika semua guru bisa mengonfirmasi, dua guru bisa memutuskan berbeda untuk izin yang sama.
- `reviewed_by` sudah merujuk ke `users`, jadi tidak perlu perubahan schema untuk mencatat siapa yang mengonfirmasi.

### 3.5 Guru BK (masukan 1)

- Peran baru `COUNSELOR` (BK) yang bisa melihat semua kelas tetapi tidak bisa mengubah data absensi.
- Halaman "Siswa Perlu Perhatian": siswa yang alpa atau terlambat melebihi batas dalam periode tertentu, misalnya alpa 3 kali atau lebih dalam 30 hari. Batas diatur Admin TU.
- Opsional: catatan tindak lanjut BK per siswa (tanggal, catatan, status), hanya terlihat oleh BK dan wali kelas.
- Alternatif lebih ringan: tanpa peran baru, laporan yang sama ditampilkan untuk Admin TU dan wali kelas. Jika dosen menekankan BK sebagai pengguna tersendiri, pakai peran baru.

## 4. Absensi Saat Ada Acara Sekolah

Acara sekolah tidak semuanya sama. Ada lima kasus yang perlu dibedakan:

| Kasus | Contoh | Usulan |
|---|---|---|
| A. Seluruh sekolah tanpa KBM dan tanpa absen | Libur nasional, cuti bersama, rapat guru | Kalender sekolah. Tidak ada sesi, jadi tidak ada alpa |
| B. Seluruh sekolah tanpa KBM, tapi kehadiran dicatat | Class meeting, pensi, upacara 17 Agustus, seminar | Sesi kegiatan yang tidak terikat jadwal |
| C. Kegiatan di luar sekolah | Study tour, kunjungan industri, lomba di luar | Sesi kegiatan dengan lokasi sendiri, atau absen manual oleh guru pendamping |
| D. Sebagian siswa meninggalkan KBM | Ikut lomba, tugas OSIS, paskibra | Dispensasi |
| E. Kegiatan berbulan-bulan di luar sekolah | PKL/Prakerin | Di luar lingkup untuk saat ini |

### 4.1 Kalender sekolah (kasus A)

- Tabel `school_events`: nama, tanggal mulai, tanggal selesai, jenis (`LIBUR` atau `KEGIATAN`), dan kelas yang terdampak (semua kelas atau kelas tertentu).
- Pada tanggal `LIBUR`, guru diberi peringatan atau tidak bisa membuka sesi jadwal biasa.
- Siswa dan orang tua melihat keterangan "Libur: ..." di riwayat, bukan hari kosong.
- Karena alpa dihitung dari sesi yang dibuka (bagian 3.2), kalender ini terutama untuk informasi dan mencegah salah buka sesi. Perhitungan alpa tidak bergantung padanya.

### 4.2 Sesi kegiatan (kasus B dan C)

- `attendance_sessions.schedule_id` dibuat opsional, ditambah `event_id` ke `school_events`. Satu sesi harus punya salah satunya.
- Guru penanggung jawab kegiatan membuka sesi kegiatan. Peserta adalah kelas yang terdampak.
- Jam mulai dan selesai diambil dari kegiatan, bukan jadwal, termasuk untuk jendela absen selesai.
- **Lokasi:** kegiatan bisa punya koordinat dan radius sendiri (kasus C). Jika tidak diisi, memakai lokasi sekolah yang aktif. Jika GPS tidak memungkinkan, guru pendamping memakai absen manual (bagian 3.1).
- Laporan memisahkan kehadiran kegiatan dari kehadiran KBM, supaya rekap mata pelajaran tidak tercampur.

### 4.3 Dispensasi (kasus D)

- Tambah `DISPENSASI` di `LeaveType`.
- Berbeda dengan izin/sakit, dispensasi **dibuat oleh guru, wali kelas, atau Admin TU**, bukan diajukan siswa, dan bisa untuk banyak siswa sekaligus. Contohnya pembina lomba memilih 5 siswa untuk tanggal tertentu.
- Langsung berstatus disetujui, dan siswa tersebut tidak dihitung alpa pada tanggal itu.
- Di rekap ditampilkan sebagai kolom tersendiri, tidak digabung dengan izin.

### 4.4 PKL/Prakerin (kasus E)

Khas SMK, berlangsung berbulan-bulan di lokasi industri yang berbeda-beda per siswa. Untuk saat ini dicatat sebagai **di luar lingkup**. Minimal, siswa yang sedang PKL bisa diberi dispensasi untuk periode PKL supaya tidak dihitung alpa. Absensi harian PKL bisa menjadi pengembangan lanjutan.

## 5. Usulan Backlog

Prioritas: **M** Must, **S** Should, **C** Could. ID memakai awalan `MD` (masukan dosen) sampai dipindahkan ke sprint.

| ID | Tugas | Masukan | Prioritas | Status |
|---|---|---|---|---|
| MD-01 | Absen manual oleh guru di detail sesi, dengan alasan, tanda "Manual" di laporan, dan audit log | 2 | M | [x] `/guru/sesi/[id]` dan `/admin/sesi/[id]` |
| MD-02 | Perhitungan alpa dari sesi yang sudah ditutup, dikurangi izin/sakit/dispensasi yang disetujui | 1, 4 | M | [x] `src/lib/attendance/report-rules.ts` |
| MD-03 | Tabel `homerooms` dan pengaturan wali kelas di Admin | 4 | M | [x] Admin → Wali Kelas |
| MD-04 | Halaman rekap kelas untuk wali kelas | 4 | M | [x] Guru → Kelas Saya |
| MD-05 | Konfirmasi izin/sakit oleh wali kelas, Admin TU tetap bisa | 3 | M | [x] Guru → Izin |
| MD-06 | Dispensasi: dibuat guru/wali/Admin TU untuk satu atau banyak siswa | 5 | S | [x] Guru/Admin → Dispensasi |
| MD-07 | Kalender sekolah (libur dan kegiatan), sesi pelajaran tidak bisa dibuka di hari libur | 5 | S | [x] Admin → Kalender |
| MD-08 | Peran BK dan halaman "Siswa Perlu Perhatian" dengan batas yang bisa diatur | 1 | S | [x] `/bk`, batas di Admin → Pengaturan |
| MD-09 | Sesi kegiatan yang tidak terikat jadwal, dengan lokasi opsional per kegiatan | 5 | C | [x] Kegiatan dengan guru penanggung jawab |
| MD-10 | Catatan tindak lanjut BK per siswa | 1 | C | [x] `/bk/siswa/[id]`, terlihat juga oleh wali kelas |
| MD-11 | Perbarui SRS, `docs/database.md`, dan keputusan di `docs/planning.md` bagian 10 | semua | M | [~] `docs/database.md`, `docs/planning.md`, dan README sudah; SRS perlu direvisi manual (lihat bagian 7) |

**Urutan pengerjaan yang disarankan:** MD-01, lalu MD-02 dan MD-03, lalu MD-04 dan MD-05, lalu MD-06 dan MD-07, terakhir MD-08 sampai MD-10. MD-11 dikerjakan bersamaan dengan item yang mengubah schema.

## 6. Hal yang Perlu Diputuskan

Implementasi memakai opsi yang disarankan di bawah. Semuanya masih bisa diubah jika tim memutuskan lain; tempat mengubahnya disebutkan.

- [x] Batas waktu absen manual setelah sesi ditutup: **hari yang sama** dengan sesi. *(Ubah di `canRecordManual`, `src/lib/attendance/rules.ts`.)*
- [x] Wali kelas: **versi ringan** (`homerooms`). Refaktor ke model `Class` bisa menyusul tanpa membuang data wali kelas.
- [x] Konfirmasi izin: **wali kelas saja**, Admin TU tetap bisa sebagai cadangan. Mengubah keputusan 4 November 2026. *(Aturan di `src/lib/leave-review.ts`.)*
- [x] BK: **peran tersendiri** (`COUNSELOR`), karena dosen menyebut guru BK sebagai pengguna. Wali kelas juga melihat tanda "Perlu perhatian" di rekap kelasnya.
- [x] Batas "siswa perlu perhatian": default **alpa ≥ 3 atau terlambat ≥ 5 dalam 30 hari**, diubah Admin TU di menu Pengaturan.
- [x] Kehadiran kegiatan sekolah (kasus B): **dicatat terpisah**, tidak memengaruhi rekap pelajaran maupun persentase kehadiran.
- [x] PKL: **di luar lingkup**. Siswa PKL diberi dispensasi (satu dispensasi maksimal 186 hari).
- [x] Tambahan keputusan saat implementasi: **dispensasi dihitung hadir** dalam persentase kehadiran, karena siswa menjalankan tugas sekolah. Izin dan sakit tetap tidak dihitung hadir.
- [x] Tambahan keputusan saat implementasi: pada hari **libur**, sesi pelajaran kelas yang terdampak **ditolak** (bukan sekadar peringatan), supaya tidak ada sesi yang menghasilkan alpa palsu. Pada hari **kegiatan**, guru hanya diberi keterangan.

## 7. Usulan Revisi SRS

SRS tidak ada di repository, jadi perlu direvisi manual. Usulan perubahannya:

| Bagian SRS | Usulan |
|---|---|
| Kelas pengguna (2.3) | Tambah **Guru BK** (hanya melihat data kehadiran dan menulis catatan tindak lanjut) dan **Wali kelas** (guru yang ditetapkan per kelas) |
| FR-02 Data master | Tambah pengelolaan wali kelas, akun Guru BK, kalender sekolah (libur dan kegiatan), dan batas siswa perlu perhatian |
| FR-11 Izin/sakit | Konfirmasi oleh wali kelas, Admin TU sebagai cadangan. Tambah **dispensasi** yang dibuat guru/Admin TU dan langsung berlaku |
| FR-13 Daftar hadir | Guru bisa menandai kehadiran secara manual dengan alasan, pada hari yang sama, jika QR/GPS bermasalah |
| FR-16 Rekap | Kolom Dispensasi dan Absen manual; persentase = (Hadir + Terlambat + Dispensasi) / jumlah sesi; kehadiran kegiatan dipisah |
| FR-18 Audit log | Absen manual, pembatalannya, konfirmasi izin oleh wali kelas, dan dispensasi tercatat |
| Kebutuhan baru (usulan FR-19) | Kalender sekolah: sesi pelajaran tidak bisa dibuka di hari libur; kegiatan bisa punya sesi absensi sendiri dengan lokasi opsional |
| Kebutuhan baru (usulan FR-20) | Guru BK melihat daftar siswa yang alpa/terlambat melebihi batas dan mencatat tindak lanjut |
| Class diagram (3.4) | Tambah `Counselor`, `Homeroom`, `SchoolEvent`, `CounselingNote`, `AppSetting`; `AttendanceSession` berelasi ke `Schedule` **atau** `SchoolEvent` (lihat `docs/database.md`) |
