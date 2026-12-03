# Analisis Desain Database

> **Status: usulan, dijadwalkan di iterasi 4** (`docs/rencana-iterasi-4.md`). DB-12, DB-15, dan DB-17 tetap di luar lingkup. Ditinjau 2 Desember 2026 terhadap `prisma/schema.prisma` dan kedua migrasi (`init`, `masukan_dosen`). Dokumen ini mendaftar kekurangan desain database saat ini beserta usulan perbaikannya, untuk dibahas tim sebelum masuk backlog. Konteks praktik sekolah ada di `docs/riset-birokrasi-absensi.md`.

ID memakai awalan `DB`. Prioritas: **M** Must, **S** Should, **C** Could.

## 1. Ringkasan

1. **Ada data yang bisa mengubah rekap masa lalu tanpa terlihat.** Siswa tidak punya riwayat kelas, jadwal yang diedit ikut mengubah sesi lama, dan rekap semester tidak bisa dikunci. Ini masalah paling serius karena angka kehadiran dipakai untuk rapor dan keputusan kenaikan kelas.
2. **Kelas, mapel, jurusan, dan tahun ajaran belum punya tabel sendiri.** Nama kelas berupa teks bebas di 4 tempat, nama mapel berupa teks bebas di jadwal.
3. **Beberapa aturan hanya dijaga di kode**, belum oleh database, sehingga bisa jebol saat ada request bersamaan.
4. **Model orang dan peran terlalu sempit.** Satu siswa hanya bisa punya satu akun orang tua, dan satu akun hanya bisa punya satu peran.

## 2. Data yang Mengubah Sejarah

### DB-01 Siswa tidak punya riwayat kelas (M)

`students.class_name` hanya menyimpan kelas saat ini. Daftar siswa sebuah sesi, yang dipakai untuk menghitung alpa, diambil dari kelas siswa **sekarang** (`src/lib/attendance/source.ts`, fungsi yang membangun filter `className: { in: classes }`).

Akibatnya:
- Saat kenaikan kelas di bulan Juli, `class_name` semua siswa diganti. Rekap kelas tahun lalu ikut berubah, dan siswa hilang dari rekap kelas lamanya.
- Siswa yang pindah kelas di tengah semester dihitung **alpa** untuk sesi-sesi kelas barunya yang terjadi **sebelum dia masuk**, dan sesi kelas lamanya tidak lagi terhitung.

**Usulan:** tabel `class_enrollments` (siswa, kelas, tanggal masuk, tanggal keluar). Daftar siswa sebuah sesi diambil dari siswa yang terdaftar di kelas itu **pada tanggal sesi**.

### DB-02 Mengubah jadwal ikut mengubah sesi lama (M)

`attendance_sessions` hanya menyimpan `schedule_id`. Mapel, kelas, dan jam sesi dibaca dari jadwal. Jika Admin mengganti mapel, kelas, atau guru sebuah jadwal, semua sesi lama ikut berubah.

Halaman Admin justru mengarahkan ke sini: jadwal yang sudah dipakai sesi tidak bisa dihapus, dengan pesan *"Ubah jadwalnya saja"* (`src/app/admin/jadwal/actions.ts`, `deleteSchedule`). Padahal jadwal pelajaran berganti setiap semester.

**Usulan:** jadwal terikat semester (`schedules.semester_id`). Jadwal semester baru dibuat sebagai baris baru, bukan dengan mengedit yang lama. Jadwal yang sudah dipakai sesi hanya boleh diedit untuk kolom yang tidak memengaruhi sejarah, atau dinonaktifkan.

### DB-03 Rekap semester tidak bisa dikunci (S)

Alpa dihitung saat query (keputusan MD-02). Ini benar untuk data harian, tetapi jika izin disetujui atau absen manual ditambahkan setelah rapor dicetak, angka di sistem tidak lagi sama dengan rapor.

**Usulan:** tabel `semester_attendance_summaries` (siswa, semester, hari hadir, sakit, izin, alpa, `locked_at`, `locked_by`). Wali kelas atau Admin mengunci rekap saat rapor final. Setelah dikunci, perubahan izin atau absensi di semester itu ditolak atau butuh Admin.

## 3. Data Master yang Masih Teks

| ID | Yang kurang | Kondisi sekarang | Dampak | Prioritas |
|---|---|---|---|---|
| DB-04 | **Tabel kelas** | Nama kelas berupa teks di `students.class_name`, `schedules.class_name`, `homerooms.class_name`, dan `school_events.class_names` (array, tanpa foreign key) | Salah ketik ("XI RPL 1" vs "XI RPL1") memecah data tanpa error. Mengganti nama kelas harus mengubah 4 tabel. Wali kelas bisa ditetapkan untuk kelas yang tidak ada | M |
| DB-05 | **Tabel mapel** | `schedules.subject` berupa teks | Rekap per mapel rawan beda ejaan. Tidak ada kode mapel atau kelompok (umum/kejuruan) | M |
| DB-06 | **Jurusan / kompetensi keahlian** (khas SMK) | Hanya tersirat di nama kelas | Tidak bisa membuat rekap per jurusan (RPL, TKJ, dan lainnya) | S |
| DB-07 | **Tahun ajaran dan semester** | Belum ada. Rekap hanya memakai rentang tanggal | Prasyarat untuk DB-01 sampai DB-03 dan rekap rapor per semester | M |

`homerooms` menjadi tidak perlu jika `classes` punya kolom `homeroom_teacher_id`. Karena kelas terikat tahun ajaran, riwayat wali kelas per tahun ikut tersimpan.

## 4. Aturan yang Hanya Dijaga di Kode

| ID | Aturan | Kondisi sekarang | Usulan | Prioritas |
|---|---|---|---|---|
| DB-08 | Satu sesi per jadwal per hari | Dicek dengan `findFirst` lalu `create` (`src/app/guru/actions.ts`, pembukaan sesi). Dua request yang hampir bersamaan, misalnya tombol ditekan dua kali, bisa membuat 2 sesi | Kolom `session_date` (DATE, tanggal lokal sekolah) dan unique `(schedule_id, session_date)`. Query per tanggal juga jadi lebih sederhana daripada rentang `opened_at` dengan zona waktu | M |
| DB-09 | Hanya satu lokasi sekolah yang aktif | Dijaga lewat `updateMany` di transaksi (`src/app/admin/lokasi/actions.ts`) | Unique index parsial: `CREATE UNIQUE INDEX ... ON school_locations ((true)) WHERE is_active` | C |
| DB-10 | `date_to >= date_from` pada izin | `school_events` sudah punya CHECK ini, `leave_requests` belum | Tambah CHECK yang sama di `leave_requests` | S |

## 5. Orang dan Peran

| ID | Yang kurang | Kondisi sekarang | Usulan | Prioritas |
|---|---|---|---|---|
| DB-11 | **Satu siswa hanya bisa punya satu akun orang tua** | `students.parent_id` hanya satu. Ayah dan ibu tidak bisa sama-sama punya akun. Orang tua juga tidak punya nomor HP | Tabel `student_guardians` (siswa, orang tua, hubungan: ayah/ibu/wali). Tambah `phone` di `parents` | S |
| DB-12 | **Satu akun hanya bisa punya satu peran** | `users.role` hanya satu. `teachers` dan `counselors` menduplikasi `nip` dan `name`. Guru BK yang juga mengajar, atau staf TU yang juga guru, harus memakai 2 akun | Satu tabel `staff` (nip, nama) ditambah `user_roles` (banyak peran per akun). Perubahan besar, karena `requireRole` dan navigasi bergantung pada satu peran | C |
| DB-13 | **Data siswa minim** | Hanya `nis`, `name`, `class_name` | Tambah `nisn` (unique), `gender`, `entry_year` (angkatan), dan `status` (aktif, lulus, pindah, keluar). Status siswa berbeda dari `users.is_active`, yang hanya mengatur boleh tidaknya login | S |

## 6. Izin dan Dispensasi

| ID | Yang kurang | Kondisi sekarang | Usulan | Prioritas |
|---|---|---|---|---|
| DB-14 | **Pembuat izin tidak tercatat** | Untuk dispensasi, pembuatnya disimpan di `reviewed_by` (`src/app/actions/dispensation.ts`, `createMany`). Satu kolom dipakai untuk dua arti, dan pembatalan dispensasi juga membaca `reviewed_by` sebagai pembuat | Kolom `created_by` (FK ke `users`). `reviewed_by` khusus untuk yang menyetujui | S |
| DB-15 | **Dispensasi massal tidak dikelompokkan** | Dispensasi untuk 5 siswa menjadi 5 baris lepas, tanpa ID kelompok dan tanpa tautan ke kegiatan | Tabel `dispensations` (alasan, tanggal, pembuat, `event_id` opsional) dengan `leave_requests.dispensation_id`, atau minimal kolom `batch_id` | C |
| DB-16 | **Tidak ada lampiran** | Belum ada kolom untuk foto surat dokter atau surat izin | Kolom `attachment_path` di `leave_requests`, atau tabel `leave_attachments` | S |
| DB-17 | **Izin selalu seharian** | `date_from`/`date_to` bertipe DATE | Kolom opsional `time_from`/`time_to` untuk izin pulang awal atau izin jam tertentu | C |

## 7. Sisa dan Privasi

| ID | Yang kurang | Kondisi sekarang | Usulan | Prioritas |
|---|---|---|---|---|
| DB-18 | **Kolom yang tidak terpakai** | `attendance.monitoring_status` (enum `MonitoringStatus`) dan `EventType.HEARTBEAT` tidak dipakai di kode aplikasi. Keduanya peninggalan deteksi keluar area berkala yang sudah diganti absen selesai pelajaran | Hapus lewat migrasi, atau beri komentar `/// legacy` di schema dan `docs/database.md` | S |
| DB-19 | **Persetujuan orang tua dan masa simpan GPS** | Belum ada catatan persetujuan orang tua (UU PDP Pasal 25), dan koordinat di `attendance_events` disimpan selamanya | Tabel `guardian_consents` (orang tua, siswa, versi kebijakan, waktu setuju). Aturan masa simpan, misalnya koordinat dihapus setelah semester dikunci (DB-03), sementara `inside_radius` dan `distance_m` tetap disimpan | S |

## 8. Gambaran Tabel Baru

```text
academic_years       id, name ("2026/2027"), start_date, end_date, is_active
semesters            id, academic_year_id, number (1|2), start_date, end_date
majors               id, code ("RPL"), name
classes              id, academic_year_id, grade (10|11|12), major_id, name ("XI RPL 1"),
                     homeroom_teacher_id                     -- menggantikan homerooms
subjects             id, code, name, group (UMUM|KEJURUAN)
class_enrollments    id, student_id, class_id, joined_at, left_at
student_guardians    student_id, parent_id, relation (AYAH|IBU|WALI)

schedules            + semester_id, class_id, subject_id     -- menggantikan class_name dan subject
attendance_sessions  + session_date, unique (schedule_id, session_date)
school_events        class_names[] diganti tabel school_event_classes (event_id, class_id)

semester_attendance_summaries
                     student_id, semester_id, present_days, sick_days, leave_days,
                     absent_days, locked_at, locked_by
```

Relasi utamanya:

```text
academic_years 1─* semesters 1─* schedules *─1 subjects
academic_years 1─* classes   1─* schedules
classes        1─* class_enrollments *─1 students
majors         1─* classes
teachers       1─* classes (wali kelas)
```

## 9. Rencana Pengerjaan

### Paket 1: Perbaikan kecil (risiko rendah)

DB-08, DB-09, DB-10, DB-13 (NISN dan status siswa), DB-14, DB-18.

Satu migrasi kecil. Hampir tidak menyentuh halaman, kecuali form siswa (NISN) dan dispensasi (`created_by`). Bisa dikerjakan tanpa menunggu paket 2.

### Paket 2: Refaktor data master (risiko tinggi)

DB-01, DB-02, DB-04, DB-05, DB-06, DB-07.

Ini "versi lengkap" yang dulu ditunda di `docs/masukan-dosen.md` bagian 3.3. Kolom `class_name` dipakai di banyak halaman (data master, jadwal, sesi, rekap, wali kelas, BK, kalender, Excel), jadi perlu:

1. Migrasi data: buat `academic_years` dan `semesters` untuk tahun berjalan, buat `classes` dan `subjects` dari nilai teks unik yang ada, isi `class_enrollments` dari `students.class_name`, lalu isi foreign key baru.
2. Ganti semua query yang memakai `class_name` dan `subject`.
3. Ubah perhitungan alpa agar memakai `class_enrollments` pada tanggal sesi.
4. Hapus kolom teks lama setelah semua halaman pindah.
5. Perbarui unit test, e2e, seed, dan `docs/database.md`.

### Paket 3: Fitur lanjutan

DB-03, DB-11, DB-15, DB-16, DB-17, DB-19. DB-12 sebaiknya ditunda kecuali ada kebutuhan nyata.

## 10. Pertanyaan untuk Tim

1. Apakah paket 2 dikerjakan sekarang, atau dicatat sebagai pengembangan lanjutan di laporan? Paket ini memperbaiki masalah paling serius, tetapi menyentuh hampir semua halaman.
2. Untuk DB-02: apakah jadwal lama dinonaktifkan per semester, atau cukup dilarang mengedit kelas/mapel/guru pada jadwal yang sudah dipakai sesi?
3. Untuk DB-18: kolom yang tidak terpakai dihapus, atau dibiarkan dengan catatan?
4. Untuk DB-19: berapa lama koordinat GPS perlu disimpan?
