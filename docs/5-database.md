# Database

Dokumen ini menjelaskan data apa saja yang disimpan aplikasi dan bagaimana aturannya. Bagian 1 bisa dibaca siapa saja. Bagian 2 dan 3 berisi perbedaan dari class diagram SRS beserta kekurangan yang ditemukan. Bagian 4 dan seterusnya adalah rincian teknis untuk programmer.

> **Acuan utama:** `src/lib/server/schema.ts` (tabel dan kolom) dan `src/lib/enums.ts` (nilai enum). Aturan yang tidak bisa ditulis di skema ada di migrasi `drizzle/20261205222515_aturan_manual`. Jika dokumen ini berbeda dengan file-file itu, file itu yang benar. Perbarui dokumen ini setiap kali ada migrasi yang mengubah struktur database.

## 1. Gambaran Singkat

**Data yang disimpan, dikelompokkan menurut kegunaannya:**

| Kelompok | Isi | Tabel |
|---|---|---|
| Akun dan orang | Akun login, sesi login per perangkat, lalu profil Admin TU, guru, Guru BK, orang tua, dan siswa | `users`, `login_sessions`, `admins`, `teachers`, `counselors`, `parents`, `students` |
| Data sekolah | Tahun ajaran, semester, jurusan, kelas, riwayat kelas siswa, mata pelajaran, jadwal, lokasi sekolah, kalender, pengaturan | `academic_years`, `semesters`, `majors`, `classes`, `class_enrollments`, `subjects`, `schedules`, `school_locations`, `school_events`, `school_event_classes`, `app_settings` |
| Kehadiran | Sesi yang dibuka guru (berisi QR), catatan hadir per siswa, dan lokasi saat absen masuk dan absen selesai | `attendance_sessions`, `attendance`, `attendance_events` |
| Izin | Pengajuan izin dan sakit, dispensasi, lampiran surat, dan catatan "izin tidak jelas" dari guru mapel | `leave_requests`, `leave_attachments`, `leave_concerns` |
| Pemantauan | Catatan tindak lanjut Guru BK, dan catatan siapa melakukan apa (audit log) | `counseling_notes`, `audit_logs` |

**Hal yang perlu diketahui:**
- **Alpa tidak disimpan.** Siswa yang tidak absen tidak punya catatan kehadiran. Alpa dihitung saat laporan dibuat: siswa peserta sesi yang sudah berakhir, tanpa catatan hadir, dan tanpa izin yang disetujui.
- **Kelas siswa dilihat per tanggal.** Siswa tidak "punya" satu kelas. Yang disimpan adalah riwayatnya: di kelas mana, dari tanggal berapa sampai tanggal berapa. Karena itu rekap tahun lalu tidak berubah saat siswa naik atau pindah kelas.
- **Jam selalu dari server.** Jam absen tidak diambil dari HP siswa, jadi mengubah jam HP tidak berpengaruh.
- **Data tidak dihapus.** Akun dinonaktifkan. Siswa yang lulus, pindah, atau keluar diberi status, dan riwayat kehadirannya tetap ada.

**Ringkasan teknis:**

| Hal | Nilai |
|---|---|
| Database | PostgreSQL |
| ORM | Drizzle ORM 1.0 (`drizzle-orm/node-postgres`, driver `pg`). Sampai Desember 2026 memakai Prisma 7 (D-16) |
| Penamaan tabel dan kolom | `snake_case`, nama tabel jamak (`users`, `attendance_sessions`) |
| Penyimpanan waktu | UTC (`timestamp`), diubah ke `Asia/Jakarta` di aplikasi |
| Penyimpanan tanggal | `date` berisi tanggal lokal sekolah (tahun ajaran, semester, riwayat kelas, `session_date`, izin, kalender) |
| Primary key | `id` integer yang bertambah otomatis |
| Penghapusan data | Akun tidak dihapus, tetapi `is_active = false`. Siswa yang lulus, pindah, atau keluar ditandai lewat `students.status` |

## 2. Perbedaan dari Class Diagram SRS

Rancangan mengikuti class diagram SRS (Gambar 13, bagian 3.4), ditambah hal-hal di bawah agar kebutuhan fungsional bisa terpenuhi. Tambahan ini perlu dicatat sebagai revisi SRS (D-14 di `3-keputusan.md`).

Nama migrasi di bawah adalah migrasi Prisma lama. Sejak pindah ke Drizzle (D-16), semuanya digabung dalam migrasi `drizzle/20261205222514_init` dan `20261205222515_aturan_manual`. Tambahan sesudahnya punya migrasi sendiri, ditulis di tabelnya.

**Sejak awal:**

| Tambahan | Alasan | Kebutuhan |
|---|---|---|
| `schedules.teacher_id` | Jadwal harus dicocokkan dengan guru yang membuka sesi | FR-03, FR-04 |
| `attendance_sessions.expires_at` | QR kedaluwarsa, agar tidak bisa dipakai di luar jam pelajaran | FR-04, NFR-06 |
| `attendance_events.accuracy_m`, `inside_radius`, `distance_m` | Bukti pemeriksaan GPS, dan bahan penelusuran jika ada sengketa | FR-06, NFR-06 |
| Tabel `leave_requests` | Izin dan sakit perlu dikonfirmasi. Tidak ada di class diagram | FR-11 |
| Tabel `audit_logs` | Catatan aktivitas pengguna | FR-18, NFR-02 |

**Dari masukan dosen** (migrasi `masukan_dosen`, lihat `arsip/masukan-dosen.md`):

| Tambahan | Alasan | Pekerjaan |
|---|---|---|
| `attendance.method`, `attendance.manual_reason` | Absen manual oleh guru saat QR, HP, atau GPS bermasalah, dengan alasan | MD-01 |
| Wali kelas per kelas | Awalnya tabel `homerooms` berisi teks nama kelas. Sejak iterasi 4 diganti `classes.homeroom_teacher_id` | MD-03 |
| Peran `COUNSELOR` dan tabel `counselors` | Guru BK sebagai pengguna tersendiri yang hanya melihat data | MD-08 |
| Tabel `counseling_notes` | Catatan tindak lanjut BK per siswa | MD-10 |
| Nilai `DISPENSASI` di `LeaveType` | Dispensasi untuk siswa yang mengikuti kegiatan sekolah | MD-06 |
| Tabel `school_events` | Kalender sekolah: hari libur dan kegiatan | MD-07 |
| `attendance_sessions.schedule_id` boleh kosong, ditambah `event_id` | Sesi kegiatan yang tidak terikat jadwal pelajaran | MD-09 |
| Tabel `app_settings` | Pengaturan yang diubah Admin TU dari aplikasi | MD-08 |

**Dari iterasi 4 langkah 1** (migrasi `iterasi_4_data_master`, lihat `arsip/iterasi-4-langkah-1.md`). Kelas dan mapel tidak lagi berupa teks, sehingga rekap masa lalu tidak berubah saat siswa naik atau pindah kelas.

| Perubahan | Alasan | Dasar |
|---|---|---|
| Tabel `academic_years` dan `semesters` | Jadwal disusun per semester, kelas per tahun ajaran. Tahun ajaran dan semester berjalan ditentukan dari tanggal hari ini | DB-07, D-09 |
| Tabel `majors` dan `classes` | Kelas menjadi data yang dipilih, bukan teks yang diketik. Wali kelas disimpan di `classes.homeroom_teacher_id` | DB-04, DB-06, D-03 |
| Tabel `class_enrollments` (riwayat kelas) | Kelas siswa pada suatu tanggal bisa ditelusuri, termasuk setelah pindah kelas dan kenaikan kelas | DB-01 |
| Tabel `subjects` | Mapel dipilih dari daftar, tanpa kembar karena beda huruf besar atau spasi | DB-05 |
| Tabel `school_event_classes` | Kelas yang terdampak libur atau kegiatan dipilih dari daftar, menggantikan `school_events.class_names` | DB-04 |
| `students.nisn`, `gender`, `entry_year`, `status` | Data siswa yang dipakai sekolah dan e-Rapor. Status sekolah terpisah dari akun login | DB-13 |
| `schedules.semester_id`, `class_id`, `subject_id`, `is_active` | Jadwal terikat semester. Jadwal yang sudah dipakai sesi dinonaktifkan, bukan dihapus | DB-02, D-07 |
| `attendance_sessions.session_date` dan unique per jadwal atau kegiatan per tanggal | Sesi ganda ditolak database. Pencarian per tanggal tidak lagi menghitung dari `opened_at` | DB-08 |
| `leave_requests.created_by` dan CHECK rentang tanggal | Pembuat pengajuan tercatat terpisah dari yang menyetujui | DB-10, DB-14 |
| Unique index parsial `school_locations` | Hanya satu lokasi sekolah yang aktif | DB-09 |
| Dihapus: `students.class_name`, `schedules.class_name`, `schedules.subject`, `school_events.class_names`, tabel `homerooms`, `attendance.monitoring_status`, enum `MonitoringStatus`, nilai `HEARTBEAT` | Digantikan relasi di atas, atau tidak dipakai lagi | D-08, DB-18 |

**Dari iterasi 4 langkah 4** (migrasi `drizzle/20261206170858_lampiran_izin`):

| Perubahan | Alasan | Dasar |
|---|---|---|
| Tabel `leave_attachments` | Lampiran surat izin dan surat dokter. Filenya di folder server, tabel ini hanya menyimpan nama file acak dan keterangannya | DB-16, D-05, I4-16 |

**Dari permintaan 13 Desember 2026** (migrasi `drizzle/20261212173234_catatan_izin_guru`):

| Perubahan | Alasan | Dasar |
|---|---|---|
| Tabel `leave_concerns` | Guru mapel menandai izin atau sakit yang masih menunggu sebagai "tidak jelas", untuk dipertimbangkan wali kelas | D-25 |

Lalu migrasi `drizzle/20261212181206_pkl`:

| Perubahan | Alasan | Dasar |
|---|---|---|
| Nilai `PKL` di `LeaveType` | Admin TU mencatat siswa yang sedang PKL beserta tanggal dan tempatnya. Tempat PKL disimpan di `reason` | D-27 |

Lalu migrasi `drizzle/20261212183326_absen_harian`:

| Perubahan | Alasan | Dasar |
|---|---|---|
| Kolom `attendance_sessions.class_id`, `start_time`, `end_time` | Absen harian wali kelas: satu sesi per kelas per hari, dengan jam masuk dan jam pulang yang disalin dari Pengaturan saat sesi dibuka | D-28 |
| `attendance_sessions_source_check` menjadi tepat satu dari `schedule_id`, `event_id`, `class_id` | Sesi harian bukan sesi pelajaran dan bukan sesi kegiatan | D-28 |

## 3. Kekurangan Desain yang Ditemukan

Ditinjau 2 Desember 2026. Kode memakai awalan `DB`. Prioritas: **M** wajib, **S** sebaiknya, **C** boleh dilewati.

Masalah terbesar waktu itu: ada data yang bisa mengubah rekap masa lalu tanpa terlihat. Siswa tidak punya riwayat kelas, mengubah jadwal ikut mengubah sesi lama, dan rekap semester tidak bisa dikunci. Ini serius karena angka kehadiran dipakai untuk rapor dan kenaikan kelas.

| Kode | Masalah | Akibatnya | Penyelesaian | Prioritas | Status |
|---|---|---|---|---|---|
| DB-01 | Siswa tidak punya riwayat kelas | Saat kenaikan kelas, rekap kelas tahun lalu ikut berubah. Siswa pindah kelas dihitung alpa di kelas barunya sebelum ia masuk | Tabel `class_enrollments`. Peserta sesi diambil dari kelas siswa pada tanggal sesi | M | Selesai (I4-01, I4-05, I4-09) |
| DB-02 | Mengubah jadwal ikut mengubah sesi lama | Mapel atau kelas sesi lama ikut berganti | Jadwal terikat semester. Kelas dan mapel dikunci jika sudah dipakai sesi | M | Selesai (I4-07, D-07) |
| DB-03 | Rekap semester tidak bisa dikunci | Izin yang disetujui setelah rapor dicetak membuat angka di aplikasi berbeda dari rapor | Tabel `semester_attendance_summaries` (siswa, semester, hari hadir, sakit, izin, alpa, `locked_at`, `locked_by`) | S | Belum (I4-15) |
| DB-04 | Kelas hanya berupa teks di 4 tempat | Salah ketik ("XI RPL1") membuat kelas baru tanpa disadari | Tabel `classes` | M | Selesai (I4-03, I4-08) |
| DB-05 | Mapel hanya berupa teks | Rekap per mapel rawan beda ejaan | Tabel `subjects` | M | Selesai (I4-04) |
| DB-06 | Jurusan hanya tersirat di nama kelas | Tidak bisa membuat rekap per jurusan | Tabel `majors` | S | Selesai (I4-03) |
| DB-07 | Belum ada tahun ajaran dan semester | Rekap hanya memakai rentang tanggal | Tabel `academic_years` dan `semesters` | M | Selesai (I4-02) |
| DB-08 | Satu sesi per jadwal per hari hanya dijaga kode | Tombol ditekan dua kali bisa membuat 2 sesi | `session_date` dan unique (`schedule_id`, `session_date`) | M | Selesai (I4-01) |
| DB-09 | Satu lokasi aktif hanya dijaga kode | Dua permintaan yang bersamaan bisa menghasilkan dua lokasi aktif | Unique index parsial | C | Selesai (I4-01) |
| DB-10 | Tanggal akhir izin tidak diperiksa database | Izin dengan tanggal terbalik bisa tersimpan | CHECK `date_to >= date_from` | S | Selesai (I4-01) |
| DB-11 | Satu siswa hanya bisa punya satu akun orang tua | Ayah dan ibu tidak bisa sama-sama punya akun. Orang tua tidak punya nomor HP | Tabel `student_guardians` dan `parents.phone` | S | Belum (I4-17) |
| DB-12 | Satu akun hanya satu peran | Guru BK yang juga mengajar harus memakai 2 akun | Tabel `staff` dan `user_roles`. Perubahan besar | C | Di luar lingkup |
| DB-13 | Data siswa minim | Tidak ada NISN, jenis kelamin, angkatan, dan status | Kolom `nisn`, `gender`, `entry_year`, `status` | S | Selesai (I4-05) |
| DB-14 | Pembuat dispensasi disimpan di kolom penyetuju | Satu kolom dipakai untuk dua arti | Kolom `created_by` | S | Selesai (I4-01) |
| DB-15 | Dispensasi untuk banyak siswa tidak dikelompokkan | Dispensasi 5 siswa menjadi 5 baris lepas | Tabel `dispensations` atau kolom `batch_id` | C | Di luar lingkup |
| DB-16 | Tidak ada lampiran surat | Surat dokter tidak bisa dilampirkan | Tabel `leave_attachments` | S | Selesai (I4-16) |
| DB-17 | Izin selalu seharian | Izin pulang lebih awal tidak bisa dicatat | Kolom jam mulai dan jam selesai | C | Di luar lingkup |
| DB-18 | Kolom peninggalan pemantauan berkala tidak terpakai | Membingungkan | Dihapus | S | Selesai (D-08) |
| DB-19 | Belum ada persetujuan orang tua, koordinat disimpan selamanya | Tidak sesuai UU PDP Pasal 25 | Tabel `guardian_consents` dan aturan masa simpan | S | Belum (I4-20) |

Tambahan yang direncanakan di luar daftar ini: kolom `leave_requests.letter_number` (nomor surat dispensasi) di I4-22, jika usulan revisi D-01 disetujui.

## 4. Diagram Relasi (ERD)

```mermaid
erDiagram
  USERS ||--o| ADMINS : "profil"
  USERS ||--o| TEACHERS : "profil"
  USERS ||--o| STUDENTS : "profil"
  USERS ||--o| PARENTS : "profil"
  USERS ||--o| COUNSELORS : "profil"
  USERS ||--o{ LOGIN_SESSIONS : "login di perangkat"
  PARENTS ||--o{ STUDENTS : "wali dari"
  ACADEMIC_YEARS ||--|{ SEMESTERS : "terdiri dari"
  ACADEMIC_YEARS ||--o{ CLASSES : "memiliki"
  MAJORS ||--o{ CLASSES : "jurusan"
  TEACHERS ||--o{ CLASSES : "wali kelas"
  CLASSES ||--o{ CLASS_ENROLLMENTS : "berisi"
  STUDENTS ||--o{ CLASS_ENROLLMENTS : "riwayat kelas"
  SEMESTERS ||--o{ SCHEDULES : "berlaku di"
  CLASSES ||--o{ SCHEDULES : "jadwal kelas"
  SUBJECTS ||--o{ SCHEDULES : "mapel"
  TEACHERS ||--o{ SCHEDULES : "mengajar"
  TEACHERS ||--o{ SCHOOL_EVENTS : "penanggung jawab"
  SCHOOL_EVENTS ||--o{ SCHOOL_EVENT_CLASSES : "kelas terdampak"
  CLASSES ||--o{ SCHOOL_EVENT_CLASSES : "terdampak"
  TEACHERS ||--o{ ATTENDANCE_SESSIONS : "membuka"
  SCHEDULES ||--o{ ATTENDANCE_SESSIONS : "dijalankan pada"
  SCHOOL_EVENTS ||--o{ ATTENDANCE_SESSIONS : "sesi kegiatan"
  ATTENDANCE_SESSIONS ||--o{ ATTENDANCE : "memuat"
  STUDENTS ||--o{ ATTENDANCE : "tercatat"
  ATTENDANCE ||--o{ ATTENDANCE_EVENTS : "memiliki"
  STUDENTS ||--o{ LEAVE_REQUESTS : "untuk siswa"
  USERS ||--o{ LEAVE_REQUESTS : "membuat dan mengonfirmasi"
  LEAVE_REQUESTS ||--o| LEAVE_ATTACHMENTS : "lampiran"
  LEAVE_REQUESTS ||--o{ LEAVE_CONCERNS : "catatan guru mapel"
  TEACHERS ||--o{ LEAVE_CONCERNS : "menulis"
  USERS ||--o{ AUDIT_LOGS : "melakukan"
  STUDENTS ||--o{ COUNSELING_NOTES : "dicatat"
  COUNSELORS ||--o{ COUNSELING_NOTES : "menulis"
  SCHOOL_LOCATIONS
  APP_SETTINGS
```

`school_locations` berdiri sendiri. Aplikasi memakai satu-satunya lokasi dengan `is_active = true` untuk memeriksa radius, kecuali sesi kegiatan yang punya lokasi sendiri di `school_events`. `app_settings` juga berdiri sendiri.

Kelas siswa tidak disimpan di `students`. Kelas siswa pada suatu tanggal adalah baris `class_enrollments` yang rentangnya (`joined_at` sampai `left_at`) memuat tanggal itu.

## 5. Enum

Enum adalah kolom yang isinya hanya boleh salah satu dari daftar nilai tertentu.

| Enum | Nilai | Keterangan |
|---|---|---|
| `Role` | `ADMIN`, `TEACHER`, `STUDENT`, `PARENT`, `COUNSELOR` | Satu akun hanya satu peran. `COUNSELOR` = Guru BK. Wali kelas tetap `TEACHER` |
| `SessionStatus` | `ACTIVE`, `CLOSED` | Status sesi absensi |
| `AttendanceStatus` | `HADIR`, `TERLAMBAT` | Ditentukan otomatis oleh server, atau dipilih guru saat absen manual. Alpa **tidak** disimpan, tetapi dihitung saat laporan dibuat |
| `AttendanceMethod` | `QR`, `MANUAL` | Cara kehadiran dicatat |
| `EventType` | `CHECK_IN`, `CHECK_OUT` | Jenis kejadian lokasi: absen masuk dan absen selesai |
| `LeaveType` | `IZIN`, `SAKIT`, `DISPENSASI`, `PKL` | Jenis pengajuan. `DISPENSASI` dibuat wali kelas atau Admin TU dan langsung `APPROVED` (D-01). `PKL` dibuat Admin TU dan langsung `APPROVED` (D-27) |
| `LeaveStatus` | `PENDING`, `APPROVED`, `REJECTED` | Status konfirmasi pengajuan |
| `SchoolEventType` | `LIBUR`, `KEGIATAN` | Jenis entri kalender sekolah |
| `CounselingStatus` | `DIPROSES`, `SELESAI` | Status catatan tindak lanjut BK |
| `StudentStatus` | `AKTIF`, `LULUS`, `PINDAH`, `KELUAR` | Status siswa di sekolah. Berbeda dari `users.is_active`, yang hanya mengatur boleh tidaknya login |
| `Gender` | `L`, `P` | Jenis kelamin siswa |
| `SubjectGroup` | `UMUM`, `KEJURUAN` | Kelompok mata pelajaran |

## 6. Struktur Tabel

Tanda: **PK** primary key, **FK** foreign key (merujuk ke tabel lain), **UQ** unik, **NN** wajib diisi.

### 6.1 `users`
Akun login untuk semua peran.

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| username | varchar | UQ, NN | |
| password_hash | text | NN | Hash argon2, jangan simpan password asli |
| role | Role | NN | |
| is_active | boolean | NN, default `true` | Nonaktifkan akun alih-alih menghapus |
| must_change_password | boolean | NN, default `false` | `true` untuk siswa hasil impor CSV (password awal = NIS). Semua halaman dialihkan ke `/akun` sampai password diganti (PU-14) |
| created_at | timestamp | NN, default now | |

### 6.2 `admins`
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| user_id | integer | FK → users.id, UQ, NN | Relasi 1:1 |
| name | varchar | NN | |

### 6.3 `teachers`
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| user_id | integer | FK → users.id, UQ, NN | |
| nip | varchar | UQ, NN | |
| name | varchar | NN | |

### 6.4 `parents`
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| user_id | integer | FK → users.id, UQ, NN | |
| name | varchar | NN | |

### 6.5 `students`
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| user_id | integer | FK → users.id, UQ, NN | |
| parent_id | integer | FK → parents.id, nullable | Satu orang tua bisa memiliki banyak siswa |
| nis | varchar(30) | UQ, NN | Nomor induk lokal sekolah, sekaligus username login |
| nisn | varchar(10) | UQ, nullable | NISN 10 digit angka (CHECK `students_nisn_check`). Boleh kosong sampai diisi TU |
| name | varchar(100) | NN | |
| gender | Gender | nullable | |
| entry_year | smallint | nullable | Angkatan (tahun masuk), misalnya 2026 |
| status | StudentStatus | NN, default `AKTIF` | Selain `AKTIF`, siswa tidak tampil di daftar siswa default dan akunnya dinonaktifkan |

Kelas siswa ada di `class_enrollments` (6.10), bukan di tabel ini.

### 6.6 `academic_years`
Tahun ajaran, misalnya 2026/2027 (I4-02).

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| name | varchar(9) | UQ, NN | `2026/2027`. Dibentuk dari tahun mulai, tidak diketik |
| start_date | date | NN | Biasanya 1 Juli |
| end_date | date | NN | Biasanya 30 Juni. CHECK `end_date > start_date` |
| created_at | timestamp | NN, default now | |

Rentang dua tahun ajaran tidak boleh tumpang tindih (dicek di server action, dengan pesan yang menyebut tahun ajaran yang bentrok). Tahun ajaran hanya bisa dihapus jika belum punya kelas dan jadwal.

### 6.7 `semesters`
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| academic_year_id | integer | FK → academic_years.id (cascade), NN | |
| number | smallint | NN | 1 = Ganjil, 2 = Genap. CHECK `number IN (1, 2)` |
| start_date | date | NN | |
| end_date | date | NN | CHECK `end_date >= start_date` |

UQ (`academic_year_id`, `number`). Aplikasi memastikan kedua semester berada di dalam rentang tahun ajaran dan Ganjil selesai sebelum Genap dimulai. Tanggal semester tidak bisa digeser sampai mengeluarkan sesi yang sudah dibuka di semester itu.

### 6.8 `majors`
Jurusan (kompetensi atau konsentrasi keahlian).

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| code | varchar(10) | UQ, NN | Contoh: `RPL`. Huruf besar dan angka tanpa spasi |
| name | varchar(100) | NN | Contoh: `Rekayasa Perangkat Lunak` |

### 6.9 `classes`
Kelas (rombongan belajar) dalam satu tahun ajaran. Di kode, tabelnya `classes` di `schema.ts` (dulu model Prisma `SchoolClass`, karena `class` adalah kata kunci JavaScript).

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| academic_year_id | integer | FK → academic_years.id, NN | |
| grade | smallint | NN | Tingkat 10-13 (13 untuk SMK 4 tahun). CHECK `classes_grade_check` |
| major_id | integer | FK → majors.id, NN | |
| section | smallint | NN | Nomor rombel, mulai 1. Dipakai untuk usulan nama dan usulan kelas tujuan saat kenaikan |
| name | varchar(30) | NN | Contoh: `XI RPL 1`. Terisi otomatis dari tingkat, jurusan, dan rombel, tetapi boleh diubah |
| homeroom_teacher_id | integer | FK → teachers.id (set null), nullable | Wali kelas. Satu guru boleh mewalikan lebih dari satu kelas |

UQ (`academic_year_id`, `name`): "XI RPL 1" tahun 2026/2027 dan "XI RPL 1" tahun 2027/2028 adalah dua kelas berbeda. Kelas hanya bisa dihapus jika belum punya siswa, jadwal, atau kegiatan.

### 6.10 `class_enrollments`
Riwayat kelas siswa (I4-05, I4-06).

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| student_id | integer | FK → students.id (cascade), NN | |
| class_id | integer | FK → classes.id, NN | |
| joined_at | date | NN | Hari pertama di kelas ini |
| left_at | date | nullable | Hari terakhir di kelas ini (inklusif). Kosong = masih di kelas ini |

Constraint tambahan:
- CHECK `class_enrollments_date_range_check`: `left_at` tidak sebelum `joined_at`.
- EXCLUDE `class_enrollments_no_overlap` (butuh ekstensi `btree_gist`, ditulis manual di migrasi `aturan_manual` karena tidak bisa ditulis di skema Drizzle): rentang tanggal milik satu siswa tidak boleh tumpang tindih, jadi pada satu tanggal siswa hanya di satu kelas.

### 6.11 `subjects`
Mata pelajaran (I4-04).

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| name | varchar(100) | NN | Nama tampilan, spasi ganda dirapikan |
| name_key | varchar(100) | UQ, NN | Nama huruf kecil dengan spasi tunggal. "Basis  data" dan "Basis Data" sama-sama `basis data`, jadi tidak bisa dibuat dua kali |
| code | varchar(20) | nullable | Contoh: `BD` |
| group | SubjectGroup | NN, default `UMUM` | |
| is_active | boolean | NN, default `true` | Mapel nonaktif tidak muncul di form jadwal; jadwal yang sudah ada tetap berjalan |

Mapel yang sudah dipakai jadwal tidak bisa dihapus, hanya dinonaktifkan.

### 6.12 `schedules`
Jadwal pelajaran per semester (D-07).

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| semester_id | integer | FK → semesters.id, NN | |
| class_id | integer | FK → classes.id, NN | Harus kelas di tahun ajaran yang sama dengan semesternya (dicek di server action) |
| subject_id | integer | FK → subjects.id, NN | |
| teacher_id | integer | FK → teachers.id, NN | Tambahan dari class diagram |
| day | smallint | NN | 1 = Senin ... 7 = Minggu |
| start_time | time | NN | Waktu lokal sekolah |
| end_time | time | NN | CHECK `schedules_time_range_check`: lebih besar dari `start_time` |
| is_active | boolean | NN, default `true` | Jadwal nonaktif tidak tampil di beranda guru dan siswa, dan sesinya tidak bisa dibuka. Sesi lamanya tetap ada |

Jadwal yang sudah dipakai sesi: semester, kelas, dan mapel terkunci, sedangkan guru, hari, dan jam tetap bisa diubah. Jadwal seperti ini tidak bisa dihapus, hanya dinonaktifkan. Bentrok guru atau kelas di hari dan jam yang sama ditolak saat menyimpan, mengaktifkan lagi, dan menyalin jadwal.

### 6.13 `school_locations`
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| name | varchar | NN | |
| latitude | decimal(10,7) | NN | |
| longitude | decimal(10,7) | NN | |
| radius_m | integer | NN | Radius geofencing dalam meter |
| is_active | boolean | NN, default `true` | Hanya satu lokasi aktif, dijaga unique index parsial `school_locations_single_active_key` |

### 6.14 `attendance_sessions`
Sesi absensi yang dibuka guru, berisi token QR.

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| teacher_id | integer | FK → teachers.id, NN | Guru pengajar, atau guru penanggung jawab untuk sesi kegiatan |
| schedule_id | integer | FK → schedules.id, nullable | Terisi untuk sesi pelajaran (KBM) |
| event_id | integer | FK → school_events.id, nullable | Terisi untuk sesi kegiatan (MD-09) |
| class_id | integer | FK → classes.id, nullable | Terisi untuk absen harian wali kelas (D-28) |
| start_time, end_time | time | nullable | Jam masuk dan jam pulang absen harian saat sesi dibuka. Hanya terisi untuk absen harian |
| qr_token | varchar | UQ, NN | Token acak (minimal 32 byte, base64url) |
| session_date | date | NN | Tanggal lokal sekolah saat sesi dibuka. Dasar semua query per tanggal |
| opened_at | timestamp | NN, default now | Dipakai sebagai acuan batas terlambat |
| expires_at | timestamp | NN | Tambahan dari class diagram |
| status | SessionStatus | NN, default `ACTIVE` | |

Constraint tambahan:
- CHECK `attendance_sessions_source_check`: tepat satu dari `schedule_id`, `event_id`, dan `class_id` yang terisi.
- CHECK `attendance_sessions_daily_hours_check`: absen harian wajib punya `start_time` dan `end_time`, dengan jam pulang setelah jam masuk.
- UQ (`schedule_id`, `session_date`), UQ (`event_id`, `session_date`), dan UQ (`class_id`, `session_date`): satu sesi per jadwal, kegiatan, atau kelas (absen harian) per tanggal. Jika tombol buka sesi ditekan dua kali, permintaan kedua memakai sesi yang sudah dibuat.

### 6.15 `attendance`
Satu baris per siswa per sesi.

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| session_id | integer | FK → attendance_sessions.id, NN | |
| student_id | integer | FK → students.id, NN | |
| check_in_at | timestamp | nullable | Waktu server |
| check_out_at | timestamp | nullable | Waktu server |
| status | AttendanceStatus | NN | |
| method | AttendanceMethod | NN, default `QR` | `MANUAL` jika ditandai guru (MD-01) |
| manual_reason | varchar(200) | nullable | Alasan absen manual |

Constraint tambahan: **UQ (`session_id`, `student_id`)** untuk mencegah check-in ganda (FR-07), dan **CHECK `attendance_manual_reason_check`**: `method = 'MANUAL'` wajib punya `manual_reason`. Absen manual tidak punya baris `attendance_events` (tanpa koordinat).

### 6.16 `attendance_events`
Catatan lokasi tiap kejadian (absen masuk dan absen selesai).

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| attendance_id | integer | FK → attendance.id, NN | |
| event_type | EventType | NN | |
| recorded_at | timestamp | NN, default now | Waktu server |
| latitude | decimal(10,7) | NN | |
| longitude | decimal(10,7) | NN | |
| accuracy_m | float | nullable | Akurasi GPS dari browser |
| distance_m | float | nullable | Jarak ke titik sekolah hasil hitung server |
| inside_radius | boolean | NN | Hasil validasi geofencing |

### 6.17 `leave_requests`
Pengajuan izin atau sakit dari siswa, dispensasi dari wali kelas/Admin TU (`type = DISPENSASI`), dan catatan PKL dari Admin TU (`type = PKL`, tempat PKL di `reason`, D-27).

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| student_id | integer | FK → students.id, NN | |
| type | LeaveType | NN | |
| date_from | date | NN | |
| date_to | date | NN | Sama dengan `date_from` jika satu hari. CHECK `date_to >= date_from` |
| reason | text | NN | |
| status | LeaveStatus | NN, default `PENDING` | |
| created_by | integer | FK → users.id, NN | Pembuat pengajuan: siswa (izin/sakit) atau guru/Admin TU (dispensasi) |
| reviewed_by | integer | FK → users.id, nullable | Wali kelas atau Admin TU yang mengonfirmasi; untuk dispensasi sama dengan pembuatnya |
| reviewed_at | timestamp | nullable | |
| created_at | timestamp | NN, default now | |

Constraint tambahan:
- EXCLUDE `leave_requests_no_overlap` (ditulis manual di migrasi `izin_tidak_tumpang_tindih`, sama seperti `class_enrollments_no_overlap`): pengajuan milik satu siswa yang masih menunggu atau sudah disetujui tidak boleh bertumpang tindih tanggalnya. Aplikasi sudah memeriksanya sebelum menyimpan, tetapi dua kiriman yang tiba bersamaan bisa sama-sama lolos pemeriksaan itu. Pengajuan yang ditolak tidak ikut diperiksa.

### 6.18 `audit_logs`
| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| user_id | integer | FK → users.id, nullable | Kosong jika login gagal tanpa akun dikenal |
| action | varchar | NN | Contoh: `LOGIN`, `LOGIN_FAILED`, `LOGIN_BLOCKED`, `STUDENT_CREATE`, `STUDENT_MOVE`, `STUDENT_EXIT`, `SESSION_OPEN`, `ATTENDANCE_MANUAL`, `LEAVE_APPROVE`, `LEAVE_ATTACHMENT_ADD`, `LEAVE_ATTACHMENT_REPLACE`, `LEAVE_ATTACHMENT_CLEANUP`, `DISPENSATION_CREATE`, `ACADEMIC_YEAR_CREATE`, `CLASS_CREATE`, `CLASS_PROMOTE`, `CLASS_PROMOTE_UNDO`, `SUBJECT_CREATE`, `SCHEDULE_COPY`, `SCHEDULE_DEACTIVATE`, `HOMEROOM_SET`, `EVENT_CREATE`, `COUNSELING_NOTE_CREATE`, `SETTINGS_UPDATE` |
| entity | varchar | nullable | Nama tabel terkait |
| entity_id | integer | nullable | |
| detail | jsonb | nullable | Data tambahan, jangan simpan password atau token |
| ip_address | varchar | nullable | |
| created_at | timestamp | NN, default now | |

### 6.19 `counselors`
Profil Guru BK (peran `COUNSELOR`).

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| user_id | integer | FK → users.id, UQ, NN | |
| nip | varchar | UQ, NN | |
| name | varchar | NN | |

### 6.20 `school_events`
Kalender sekolah (MD-07) dan sumber sesi kegiatan (MD-09).

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| name | varchar(100) | NN | |
| type | SchoolEventType | NN | `LIBUR` atau `KEGIATAN` |
| date_from | date | NN | |
| date_to | date | NN | CHECK `date_to >= date_from`. Paling lama 62 hari per entri (dicek di aplikasi) |
| teacher_id | integer | FK → teachers.id, nullable | Penanggung jawab sesi kegiatan. Kosong = kegiatan tanpa absensi |
| start_time | time | nullable | Jam kegiatan, wajib jika ada penanggung jawab |
| end_time | time | nullable | |
| latitude | decimal(10,7) | nullable | Lokasi kegiatan di luar sekolah. Kosong = lokasi sekolah aktif |
| longitude | decimal(10,7) | nullable | |
| radius_m | integer | nullable | |
| created_at | timestamp | NN, default now | |

### 6.21 `school_event_classes`
Kelas yang terdampak libur atau kegiatan (I4-08). Tidak ada baris = berlaku untuk semua kelas.

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| event_id | integer | PK, FK → school_events.id (cascade) | |
| class_id | integer | PK, FK → classes.id | Harus kelas di tahun ajaran tanggal mulai kegiatan |

Jika kelas dipilih, rentang tanggal kegiatan harus berada di dalam satu tahun ajaran. Kegiatan yang melewati pergantian tahun ajaran dipisah menjadi dua entri.

### 6.22 `counseling_notes`
Catatan tindak lanjut BK (MD-10). Hanya terlihat oleh Guru BK dan wali kelas siswa.

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| student_id | integer | FK → students.id, NN | |
| counselor_id | integer | FK → counselors.id, NN | Penulis catatan |
| date | date | NN | Tanggal tindak lanjut |
| note | text | NN | Isi catatan. Tidak disalin ke `audit_logs` karena bersifat pribadi |
| status | CounselingStatus | NN, default `DIPROSES` | |
| created_at | timestamp | NN, default now | |
| updated_at | timestamp | NN | |

### 6.23 `app_settings`
Pengaturan yang diubah Admin TU dari aplikasi.

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| key | varchar(50) | PK | `attention`, `lesson`, `checkout`, `daily`, `attachment`, dan `attachment_cleanup` |
| value | jsonb | NN | `attention`: `{ "alpaMin": 3, "lateMin": 5, "periodDays": 30 }`. `lesson`: `{ "lessonMinutes": 45 }`, lama 1 JP untuk tombol durasi di form jadwal (PU-13). `checkout`: `{ "afterPercent": 67, "graceMinutes": 10 }`, jendela absen selesai (aturan 7a). `daily`: `{ "startTime": "07:00", "endTime": "15:30", "checkoutMinutes": 15 }`, jam masuk, jam pulang, dan berapa menit sebelum jam pulang absen pulang dibuka (aturan 7g). `attachment`: `{ "sickNoteMinDays": 5, "keepSemesters": 1 }`, batas hari sekolah sakit yang wajib surat dokter dan masa simpan lampiran (I4-16). `attachment_cleanup`: waktu dan hasil pembersihan lampiran terakhir, diisi aplikasi. Nilai default dipakai jika belum diatur |
| updated_at | timestamp | NN | |

### 6.24 `leave_attachments`
Lampiran surat izin atau surat dokter (I4-16), paling banyak satu per pengajuan. Filenya disimpan di folder `UPLOAD_DIR` (awalnya `uploads/`), bukan di database (D-05).

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| leave_request_id | integer | FK → leave_requests.id (cascade), UQ, NN | Pengajuan dibatalkan = barisnya ikut terhapus, filenya dihapus aplikasi |
| file_name | varchar(100) | UQ, NN | Nama file acak (UUID), tanpa nama atau NIS siswa |
| mime_type | varchar(50) | NN | `image/jpeg`, `image/png`, atau `application/pdf`, dibaca dari isi file |
| size_bytes | integer | NN | Paling besar 2 MB (dicek di aplikasi) |
| uploaded_by | integer | FK → users.id, NN | |
| uploaded_at | timestamp | NN, default now | |
| deleted_at | timestamp | nullable | Diisi saat file dihapus karena masa simpan berakhir. Barisnya tetap ada |

### 6.25 `login_sessions`
Sesi login per perangkat. Token login di cookie hanya berlaku selama barisnya masih ada. Tombol **Keluar** menghapus baris perangkat itu, jadi salinan tokennya tidak bisa dipakai lagi. Ganti password menghapus baris perangkat lain, dan akun yang dinonaktifkan kehilangan semua barisnya.

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | varchar(32) | PK | Id acak, juga tertulis di token login |
| user_id | integer | FK → users.id (cascade), NN | |
| created_at | timestamp | NN, default now | Waktu login |
| expires_at | timestamp | NN | 8 jam setelah login, sama dengan token. Baris kedaluwarsa dihapus saat pemiliknya login lagi |

### 6.26 `leave_concerns`
Catatan "izin tidak jelas" dari guru mapel (D-25). Guru yang mengajar kelas siswa pada tanggal izin bisa menulisnya selama izin atau sakit masih menunggu. Keputusan tetap di wali kelas, yang melihat catatan ini di menu **Izin**.

| Kolom | Tipe | Constraint | Keterangan |
|---|---|---|---|
| id | integer | PK | |
| leave_request_id | integer | FK → leave_requests.id (cascade), NN | Pengajuan dibatalkan = catatannya ikut terhapus |
| teacher_id | integer | FK → teachers.id, NN | Guru mapel yang menulis |
| note | text | NN | Apa yang tidak jelas, 5 sampai 300 karakter |
| created_at | timestamp | NN, default now | Diperbarui saat guru mengubah catatannya |

## 7. Index

Index mempercepat pencarian data. Index unik (UQ) juga mencegah data kembar.

| Tabel | Index | Tujuan |
|---|---|---|
| users | UQ `username` | Login |
| students | UQ `nis`, UQ `nisn` | Pencarian siswa |
| teachers | UQ `nip` | |
| academic_years | UQ `name` | |
| semesters | UQ (`academic_year_id`, `number`), index `start_date` | Semester berjalan |
| classes | UQ (`academic_year_id`, `name`), index `homeroom_teacher_id` | Kelas per tahun ajaran dan kelas wali seorang guru |
| class_enrollments | index (`student_id`, `joined_at`), index (`class_id`, `joined_at`), EXCLUDE gist | Kelas siswa pada suatu tanggal dan siswa sebuah kelas |
| subjects | UQ `name_key` | Cegah mapel kembar |
| schedules | index (`semester_id`, `day`), (`teacher_id`, `day`), (`class_id`, `day`) | Jadwal hari ini per guru dan per kelas |
| school_locations | unique index parsial `WHERE is_active` | Hanya satu lokasi aktif |
| attendance_sessions | UQ `qr_token`, index (`status`, `expires_at`) | Validasi token QR saat scan |
| attendance_sessions | UQ (`schedule_id`, `session_date`), UQ (`event_id`, `session_date`), UQ (`class_id`, `session_date`), index `session_date` | Satu sesi per hari dan query per tanggal |
| school_events | index (`date_from`, `date_to`) | Kegiatan/libur pada tanggal tertentu |
| school_event_classes | PK (`event_id`, `class_id`), index `class_id` | Libur/kegiatan sebuah kelas |
| counseling_notes | index (`student_id`, `date`) | Catatan BK per siswa |
| attendance | UQ (`session_id`, `student_id`) | Cegah duplikasi |
| attendance | index (`student_id`, `check_in_at`) | Riwayat siswa dan orang tua |
| attendance_events | index (`attendance_id`, `recorded_at`) | Riwayat lokasi per absensi |
| leave_requests | index (`student_id`, `date_from`) | |
| leave_attachments | UQ `leave_request_id`, UQ `file_name` | Satu lampiran per pengajuan |
| leave_concerns | UQ (`leave_request_id`, `teacher_id`) | Satu catatan per guru per pengajuan |
| audit_logs | index (`user_id`, `created_at`) | Penelusuran aktivitas |
| login_sessions | index `user_id` | Mengeluarkan semua perangkat milik satu akun |

## 8. Aturan

Nomor aturan tidak berurutan sempurna (ada 4a dan 7a sampai 7f) karena aturan ditambahkan bertahap. Nomornya dipertahankan supaya rujukan lama tetap cocok.

1. **Satu akun satu peran.** `users.role` menentukan tabel profil mana yang terisi. Setiap tabel profil punya `user_id` unik, dan aplikasi memastikan perannya sesuai.
2. **Waktu selalu dari server.** `check_in_at`, `check_out_at`, dan `recorded_at` diisi server, tidak pernah diterima dari browser (NFR-03).
3. **Status terlambat.** `status = TERLAMBAT` jika `check_in_at` lebih dari 5 menit (`LATE_AFTER_MINUTES`) setelah jam mulai pelajaran, selain itu `HADIR` (FR-08). Jika guru baru membuka sesi setelah pelajaran dimulai, patokannya `attendance_sessions.opened_at` (D-24). Membuka sesi lagi tidak menggeser `opened_at` (D-12).
4. **Pemeriksaan lokasi di server.** Jarak dihitung dengan rumus Haversine terhadap lokasi aktif. Hasilnya disimpan di `attendance_events` (`distance_m`, `inside_radius`). Absensi dengan `inside_radius = false` ditolak dan tidak membuat baris `attendance`. Percobaan yang ditolak dicatat di `audit_logs` dengan aksi `ATTENDANCE_REJECTED` (kode alasan, jarak, dan akurasi), **tanpa** koordinat asli siswa.

   4a. **Sesi absensi.** Satu sesi per jadwal (atau kegiatan) per `session_date`, dijaga unique di database. Sesi bisa dibuka mulai 15 menit sebelum jam mulai (`OPEN_SESSION_EARLY_MINUTES`). Sesi pelajaran hanya bisa dibuka untuk jadwal aktif, pada tanggal di dalam semester jadwal itu. Jika sesi hari itu sudah ada, misalnya guru menutup lalu membuka lagi atau menekan tombol dua kali, sesi dan QR yang sama dipakai kembali, dan dibuka lagi jika sudah ditutup.
5. **Data tidak dihapus.** Guru dan akun dinonaktifkan lewat `is_active`. Siswa yang lulus, pindah sekolah, atau keluar diubah `students.status`-nya. Dalam satu transaksi, riwayat kelasnya ditutup pada hari terakhir dan akunnya dinonaktifkan. Relasi ke `attendance` memakai aturan **Restrict** agar riwayat tidak hilang.
6. **Hapus berantai hanya untuk data turunan.** Menghapus `attendance` boleh ikut menghapus `attendance_events` miliknya, tetapi tidak sebaliknya.
7. **Izin, sakit, dispensasi, dan alpa (MD-02).** Pengajuan berstatus `APPROVED` dibaca saat menyusun rekap, tidak membuat baris `attendance`. **Alpa** = siswa peserta sesi pelajaran (aturan 10) yang **sudah berakhir** (ditutup atau lewat `expires_at`), tanpa baris `attendance`, dan tanpa izin, sakit, dispensasi, atau PKL `APPROVED` pada tanggal sesi. Dihitung saat laporan dibuat, sehingga hari libur dan hari tanpa pelajaran otomatis tidak menghasilkan alpa. Kelemahannya: jika guru lupa membuka sesi, tidak ada alpa untuk pelajaran itu. Persentase kehadiran = (Hadir + Terlambat + Dispensasi) / jumlah sesi yang sudah berakhir. Sesi ketika siswa sedang PKL tidak dihitung hadir maupun tidak hadir, dan tidak masuk jumlah sesi (D-27).

   7a. **Absen selesai (FR-09, FR-10).** Pemantauan lokasi berkala tidak dipakai. Sebagai gantinya siswa melakukan absen selesai (`check_out_at`, kejadian `CHECK_OUT` dengan pemeriksaan radius) mulai sekian persen durasi pelajaran (awalnya 67%, dihitung dari jam mulai jadwal) sampai sekian menit (awalnya 10) setelah pelajaran berakhir. Kedua angka diatur Admin TU di menu **Pengaturan** (`app_settings.checkout`). Absen masuk ditutup saat pelajaran berakhir. `attendance_sessions.expires_at` = jam selesai + tambahan menit yang berlaku saat sesi dibuka. Siswa yang hadir tetapi `check_out_at` kosong setelah sesi berakhir ditampilkan "Tidak absen selesai" di laporan, tanpa mengubah status Hadir atau Terlambat. Kolom `monitoring_status` dan nilai `HEARTBEAT` sudah dihapus di iterasi 4 (D-08).

   7b. **Absen manual (MD-01).** Hanya guru pemilik sesi atau Admin TU, hanya pada tanggal yang sama dengan sesi (selama aktif maupun setelah ditutup), untuk siswa peserta yang belum punya baris `attendance`. Menyimpan `method = MANUAL`, `manual_reason`, status pilihan guru, dan `check_in_at` = waktu server saat ditandai. Absen manual tidak punya absen selesai, jadi tidak ditandai "Tidak absen selesai". Pembatalan (hanya untuk baris `MANUAL`) menghapus baris itu. Keduanya dicatat di `audit_logs`.

   7c. **Konfirmasi izin (MD-05).** Oleh wali kelas (`classes.homeroom_teacher_id`) dari kelas siswa hari ini, atau Admin TU. Siswa yang pindah kelas ditangani wali kelas barunya (D-11). Guru lain tidak bisa, karena izin berlaku per tanggal dan dua guru bisa memutuskan berbeda.

   7d. **Dispensasi (MD-06).** Dibuat guru, wali kelas, atau Admin TU untuk satu atau banyak siswa, langsung `APPROVED` dengan `reviewed_by` = pembuat. Siswa yang sudah punya izin, sakit, atau dispensasi (menunggu atau disetujui) pada rentang yang sama dilewati. Hanya pembuat atau Admin TU yang bisa membatalkan (baris dihapus, tercatat di audit log). Diusulkan hanya Admin TU (revisi D-01, I4-22).

   7e. **Kalender dan sesi kegiatan (MD-07, MD-09).** Pada tanggal `LIBUR` yang mencakup kelas sebuah jadwal, guru tidak bisa membuka sesi pelajaran jadwal itu. Kegiatan dengan `teacher_id` bisa dibuka guru tersebut sebagai sesi kegiatan (`event_id` terisi), satu sesi per kegiatan per hari, dengan jam dari `school_events` (termasuk waktu absen selesai) dan lokasi kegiatan jika diisi. Peserta = siswa yang pada tanggal itu terdaftar di kelas yang dipilih di `school_event_classes`, atau di kelas mana pun jika tidak ada kelas yang dipilih. Sesi kegiatan **tidak** masuk rekap pelajaran, dan ditampilkan terpisah di riwayat siswa dan halaman kegiatan. Kegiatan yang sudah punya sesi tidak bisa dihapus.

   7f. **Guru BK (MD-08, MD-10).** Peran `COUNSELOR` hanya membaca data kehadiran semua kelas dan menulis `counseling_notes`. "Siswa perlu perhatian" = alpa ≥ `alpaMin` atau terlambat ≥ `lateMin` dalam `periodDays` hari terakhir (`app_settings.attention`).

   7g. **Absen harian wali kelas (D-28).** Wali kelas (`classes.homeroom_teacher_id`) membuka satu sesi per kelas per hari (`attendance_sessions.class_id`), mulai 15 menit sebelum jam masuk sampai jam pulang, di hari sekolah yang bukan libur kelas itu. Admin TU bisa membukanya sebagai cadangan; `teacher_id` tetap wali kelas. `start_time` dan `end_time` disalin dari `app_settings.daily`. Absen pagi = absen masuk: Terlambat jika lebih dari 5 menit setelah `start_time`, atau setelah `opened_at` jika sesi dibuka terlambat (sama dengan aturan 3). Absen pulang = absen selesai: dibuka `checkoutMinutes` sebelum `end_time` dan ditutup `graceMinutes` (`app_settings.checkout`) setelahnya. Pesertanya siswa kelas itu (aturan 10). Rekap harian dihitung terpisah dengan aturan 7 yang sama (alpa harian = tidak absen pagi tanpa izin, sakit, dispensasi, atau PKL), dan tidak memengaruhi rekap per pelajaran maupun angka rapor.
8. **Penyimpanan data lokasi.** Koordinat hanya disimpan saat absen masuk dan absen selesai, sebagai bukti absensi. Percobaan absen yang ditolak hanya mencatat jarak dan akurasi di `audit_logs`, tanpa koordinat. Masa simpan koordinat direncanakan di I4-20.
9. **Tahun ajaran dan semester berjalan (D-09).** Yang rentangnya memuat hari ini. Saat libur di antara dua rentang, dipakai yang terakhir sudah dimulai. Admin tidak perlu "mengaktifkan" tahun ajaran baru.
10. **Peserta sesi dan kelas siswa (I4-09).** Peserta sesi pelajaran adalah siswa yang punya `class_enrollments` di kelas jadwal itu dengan rentang yang memuat `session_date`. Status siswa dan akun login tidak ikut menentukan. Rekap sebuah periode menghitung setiap siswa terhadap sesi kelas tempat ia terdaftar pada tanggal sesi. Jadi siswa yang pindah kelas muncul di rekap kedua kelas, masing-masing hanya untuk tanggal ia terdaftar di sana.
11. **Pindah kelas (I4-05).** Riwayat kelas lama ditutup sehari sebelum tanggal mulai di kelas baru. Jika tanggal mulainya sama dengan tanggal masuk kelas lama, riwayat itu diperbaiki (kelasnya diganti), untuk kasus salah input.
12. **Kenaikan kelas dan kelulusan (I4-06).** Dikerjakan per kelas asal dalam satu transaksi. Riwayat kelas lama ditutup pada hari terakhir tahun ajaran asal, dan riwayat kelas baru (naik atau tinggal kelas) dimulai pada hari pertama tahun ajaran tujuan. Siswa kelas XII yang lulus diberi `status = LULUS` dan akunnya dinonaktifkan. Riwayat kelasnya berlaku sampai akhir tahun ajaran. Kenaikan satu kelas bisa dibatalkan sekaligus sampai tahun ajaran tujuan dimulai. Setelah itu, perbaikan dilakukan per siswa lewat pindah kelas.
13. **Salin jadwal (I4-07).** Jadwal aktif semester sumber disalin ke semester tujuan. Dalam tahun ajaran yang sama, kelasnya tetap. Dari tahun ajaran lain, kelas dicocokkan berdasarkan nama. Jadwal yang kelasnya tidak ada, mapel atau gurunya nonaktif, sudah ada, atau bentrok tidak disalin. Alasannya ditampilkan di pratinjau dan dicatat di audit log.
14. **Lampiran izin (I4-16).** Hanya siswa itu, orang tuanya, wali kelasnya (kelas hari ini atau kelas pada tanggal izin), Admin TU, dan Guru BK yang bisa membuka file, lewat `/lampiran/[id]`. Lampiran bisa ditambah atau diganti selama pengajuan `PENDING`; file lama langsung dihapus. Sakit yang bersambung sampai `sickNoteMinDays` hari sekolah atau lebih wajib berlampiran (dicek di server). Masa simpan: sampai akhir semester ke-`keepSemesters` setelah semester tanggal izin. Setelah itu filenya dihapus dan `deleted_at` diisi, sekali sehari atau lewat tombol di Pengaturan. Jika semester tujuannya belum dibuat, file tetap disimpan.

## 9. Contoh Query

Rentang memuat tanggal `d` berarti `joined_at <= d AND (left_at IS NULL OR left_at >= d)`. Kondisi ini dipakai di hampir semua query kelas.

**Kelas siswa pada suatu tanggal**:

```sql
SELECT c.name, y.name AS tahun_ajaran
FROM class_enrollments e
JOIN classes c ON c.id = e.class_id
JOIN academic_years y ON y.id = c.academic_year_id
WHERE e.student_id = $1
  AND e.joined_at <= $2 AND (e.left_at IS NULL OR e.left_at >= $2);
```

**Riwayat kehadiran satu siswa pada rentang tanggal** (FR-12, FR-14):

```sql
SELECT s.session_date, a.check_in_at, a.check_out_at, a.status, sub.name AS mapel
FROM attendance a
JOIN attendance_sessions s ON s.id = a.session_id
JOIN schedules sc ON sc.id = s.schedule_id
JOIN subjects sub ON sub.id = sc.subject_id
WHERE a.student_id = $1
  AND s.session_date BETWEEN $2 AND $3
ORDER BY s.session_date DESC, a.check_in_at DESC;
```

**Rekap kehadiran per kelas** (FR-16). Setiap siswa dihitung terhadap sesi yang tanggalnya ada di dalam riwayat kelasnya:

```sql
SELECT st.nis, st.name,
  COUNT(*)                                          AS sesi,
  COUNT(a.id) FILTER (WHERE a.status = 'HADIR')     AS hadir,
  COUNT(a.id) FILTER (WHERE a.status = 'TERLAMBAT') AS terlambat
FROM attendance_sessions s
JOIN schedules sc ON sc.id = s.schedule_id
JOIN class_enrollments e
  ON e.class_id = sc.class_id
 AND e.joined_at <= s.session_date AND (e.left_at IS NULL OR e.left_at >= s.session_date)
JOIN students st ON st.id = e.student_id
LEFT JOIN attendance a ON a.session_id = s.id AND a.student_id = st.id
WHERE sc.class_id = $1
  AND s.session_date BETWEEN $2 AND $3
  AND (s.status = 'CLOSED' OR s.expires_at <= now())
GROUP BY st.id
ORDER BY st.name;
```

**Alpa per siswa dalam rentang tanggal** (MD-02). Sesi kegiatan tidak dihitung; izin/sakit/dispensasi yang disetujui dikecualikan:

```sql
SELECT st.nis, st.name, COUNT(*) AS alpa
FROM attendance_sessions s
JOIN schedules sc ON sc.id = s.schedule_id
JOIN class_enrollments e
  ON e.class_id = sc.class_id
 AND e.joined_at <= s.session_date AND (e.left_at IS NULL OR e.left_at >= s.session_date)
JOIN students st ON st.id = e.student_id
WHERE s.session_date BETWEEN $1 AND $2
  AND (s.status = 'CLOSED' OR s.expires_at <= now())
  AND NOT EXISTS (SELECT 1 FROM attendance a WHERE a.session_id = s.id AND a.student_id = st.id)
  AND NOT EXISTS (
    SELECT 1 FROM leave_requests l
    WHERE l.student_id = st.id AND l.status = 'APPROVED'
      AND s.session_date BETWEEN l.date_from AND l.date_to
  )
GROUP BY st.id
ORDER BY alpa DESC;
```

**Siswa yang hadir tetapi tidak absen selesai pada sesi tertentu** (FR-10):

```sql
SELECT st.nis, st.name, a.check_in_at
FROM attendance a
JOIN students st ON st.id = a.student_id
WHERE a.session_id = $1
  AND a.method = 'QR'
  AND a.check_out_at IS NULL;
```

## 10. Data Contoh (Seed)

Data contoh diisi dengan `bun run db:seed` (isinya di `scripts/seed.ts`), supaya semua anggota tim punya data uji yang sama.

| Data | Jumlah | Catatan |
|---|---|---|
| Tahun ajaran | 1 | Tahun ajaran yang memuat hari ini, 1 Juli sampai 30 Juni. Semester Ganjil Juli–Desember, Genap Januari–Juni, supaya tes dan uji manual bisa dijalankan kapan saja |
| Jurusan | 2 | RPL dan TKJ |
| Kelas | 7 | X RPL 1, X TKJ 1, XI RPL 1, XI RPL 2, XI TKJ 1, XII RPL 1, XII TKJ 1 |
| Mapel | 7 | 4 umum, 3 kejuruan |
| Admin | 1 | |
| Guru | 2 | `guru1` dan `guru2`, dengan 3 jadwal di semester berjalan |
| Wali kelas | 2 | `guru1` untuk XI RPL 1, `guru2` untuk XI RPL 2 |
| Guru BK | 1 | `bk1` |
| Orang tua | 2 | `ortu1` dan `ortu2` |
| Siswa | 6 | `2024001` sampai `2024006` di XI RPL 1 dan XI RPL 2 sejak awal tahun ajaran. Beberapa terhubung ke orang tua |
| Lokasi sekolah | 1 | Koordinat contoh, radius 100 m |

Password akun contoh hanya untuk pengembangan dan **tidak boleh dipakai di hosting sungguhan**.

Hal yang masih perlu disepakati soal database (revisi SRS, satu siswa dengan banyak orang tua, dan lainnya) ada di `3-keputusan.md`.
