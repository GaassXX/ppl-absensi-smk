# Rencana Iterasi 4: Data Master, Rekap Rapor, dan Alur Izin

> **Status:** disusun 3 Desember 2026. **Langkah 1 (I4-01 sampai I4-12) selesai dikerjakan** di branch `feat/iterasi-4-data-master` dan menunggu ditinjau. Karena belum di-merge, statusnya di papan tiket masih `[~]`. Hal yang dikerjakan berbeda dari rencana, dan yang belum selesai, dicatat di bagian 11. Langkah 2 sampai 6 belum dimulai.
>
> Dasar: `docs/riset-birokrasi-absensi.md`, `docs/analisis-perbedaan-sistem.md` (ID `PS`), `docs/analisis-database.md` (ID `DB`), dan iterasi 4 di `docs/iterasi-perbaikan-hasil-uji.md` (PU-16, PU-17). Jika berbeda, dokumen ini yang berlaku untuk iterasi 4.

ID tiket memakai awalan `I4`. Prioritas: **M** Must, **S** Should, **C** Could. Status: `[ ]` belum, `[~]` sedang dikerjakan, `[x]` selesai dan sudah di-merge.

## 1. Tujuan

1. Kelas, mapel, jurusan, tahun ajaran, dan semester punya tabel sendiri. Rekap masa lalu tidak berubah saat siswa naik atau pindah kelas, atau saat jadwal berganti.
2. Rekap ketidakhadiran per semester dalam satuan hari, siap disalin ke e-Rapor.
3. Alur izin mendekati praktik sekolah: orang tua ikut mengajukan, surat dokter bisa dilampirkan.
4. Aturan tata tertib bisa diubah Admin TU dari aplikasi. Jawaban dari SMK belum ada, jadi sistem dibuat dengan nilai sementara yang mudah diganti (bagian 3).
5. Nyaman dipakai guru yang sudah berumur dan Admin TU yang mengisi data dalam jumlah banyak (bagian 4).

Karena masih development, data dev boleh hilang. Langkah 1 memakai satu migrasi, lalu database direset dan diisi seed baru. Tidak ada pemindahan data lama.

## 2. Keputusan

| ID | Pertanyaan | Keputusan | Status |
|---|---|---|---|
| D-03 | Model data kelas | (b) Versi lengkap: kelas menjadi tabel, dan semua tabel memakai `class_id` | Disepakati 3 Desember 2026 |
| D-06 | Cara migrasi | Satu migrasi baru. Riwayat migrasi lama tidak diubah. Setelah pull, setiap anggota tim menjalankan `npx prisma migrate reset` lalu `npx prisma db seed` | Disepakati 3 Desember 2026 |
| D-07 | Jadwal yang berganti (DB-02) | Jadwal terikat semester. Untuk jadwal yang sudah dipakai sesi, kelas dan mapel dikunci, sedangkan guru, hari, dan jam boleh diubah. Jadwal yang tidak dipakai lagi dinonaktifkan. Ada tombol salin jadwal dari semester lain | Disepakati 3 Desember 2026 |
| D-08 | Kolom tidak terpakai (DB-18) | Dihapus: `attendance.monitoring_status`, enum `MonitoringStatus`, dan `EventType.HEARTBEAT` | Disepakati 3 Desember 2026 |
| D-09 | Cara menentukan tahun ajaran dan semester berjalan | **Usulan:** otomatis dari tanggal, yaitu yang rentangnya memuat hari ini. Saat libur antarsemester, dipakai semester terakhir yang sudah dimulai. Admin tidak perlu ingat "mengaktifkan" tahun ajaran baru | Sudah diterapkan sesuai usulan di langkah 1. Masih perlu ditinjau tim |
| D-05 | Tempat file lampiran | **Usulan:** kode menyimpan file lewat satu modul penyimpanan. Isi awalnya folder lokal (volume Docker). Jika hosting tidak punya disk permanen, modul itu diganti ke object storage (S3/R2) tanpa mengubah halaman | Diputuskan sebelum I4-16 |
| D-10 | Siswa yang orang tuanya belum memberi persetujuan data (PS-03) | **Usulan:** absensi tetap berjalan agar siswa tidak dirugikan. Admin melihat daftar siswa yang belum punya persetujuan, dan koordinat GPS dihapus sesuai masa simpan | Diputuskan sebelum I4-20 |

## 3. Pertanyaan untuk SMK yang Dijadikan Pengaturan

Nomor mengikuti `docs/riset-birokrasi-absensi.md` bagian 6. Begitu sekolah menjawab, Admin TU cukup mengubah nilainya di aplikasi.

| No | Pertanyaan | Nilai sementara | Diatur di | Tiket |
|---|---|---|---|---|
| 1 | Batas terlambat | 5 menit setelah sesi dibuka | Pengaturan → Aturan sekolah. Saat ini masih di environment `LATE_AFTER_MINUTES` | I4-13 |
| 2 | Batas sebelum siswa diserahkan ke BK | Alpa 3 kali atau terlambat 5 kali dalam 30 hari | Sudah ada di Pengaturan, dipindah ke bagian Aturan sekolah | I4-13 |
| 3a | Sakit berapa hari yang wajib surat dokter | Lebih dari 2 hari | Pengaturan → Aturan sekolah | I4-16 |
| 3b | Batas waktu menyusulkan izin | 7 hari setelah tanggal izin. Saat ini masih konstanta `LEAVE_MAX_BACKDATE_DAYS` | Pengaturan → Aturan sekolah | I4-13 |
| 4 | Siapa yang menerima surat izin | Wali kelas, dengan Admin TU sebagai cadangan. Pilihan "izin dari siswa perlu dikonfirmasi orang tua" default mati | Pengaturan → Aturan sekolah | I4-18 |
| 5 | Dispensasi dihitung hadir atau izin di rapor | Hadir (sama dengan PU-11) | Pengaturan → Aturan sekolah | I4-14 |
| 6 | Dasar hitungan ketidakhadiran di e-Rapor | Hadir di minimal satu sesi = 1 hari hadir (PS-01) | Pengaturan → Aturan sekolah | I4-14 |
| 7 | Minimal kehadiran untuk naik kelas | Kosong (tidak ada siswa yang ditandai). Angka 80–90% yang sering beredar bukan aturan nasional, jadi tidak dipasang sebelum sekolah mengonfirmasi | Pengaturan → Aturan sekolah | I4-14 |
| 8 | Guru piket | Di luar lingkup iterasi 4 | | |
| 9 | Absensi PKL | Di luar lingkup iterasi 4 | | |
| 10 | Persetujuan orang tua untuk data siswa | Persetujuan lewat akun Orang Tua, atau dicatat Admin jika lewat kertas | Fitur | I4-20 |

Aturan untuk semua pengaturan di atas:
- Setiap isian menjelaskan artinya dengan contoh nyata, misalnya "Sesi dibuka 07.00 → tepat waktu sampai 07.05".
- Perubahan dicatat di audit log (nilai lama dan nilai baru).
- Perubahan hanya berlaku ke depan. Status yang sudah tercatat, misalnya Terlambat, tidak dihitung ulang. Kalimat ini ditulis di layar.

## 4. Prinsip UI/UX

Pengguna sistem ini termasuk guru yang sudah berumur, yang memakai HP sambil mengajar, dan Admin TU yang mengisi data ratusan siswa di awal tahun. Setiap tiket diperiksa dengan daftar di 4.2, dan daftar ini masuk Definition of Done (bagian 9).

### 4.1 Temuan di tampilan sekarang

- Isian, pilihan, dan kotak teks memakai teks 14px di layar lebar (`md:text-sm` di `src/components/ui/input.tsx`, `src/lib/styles.ts`, dan `TextAreaField`). Keterangan di bawah isian 12px (`text-xs`, dipakai di 51 tempat). Untuk mata yang sudah tidak muda, ini terlalu kecil.
- Tombol default tingginya 36px, dan tombol konfirmasi (`ConfirmActionButton`) 32px. Di HP, target sentuh yang nyaman minimal 44px.
- Kelas di form jadwal diketik bebas dengan keterangan "Harus sama persis dengan kelas siswa". Satu salah ketik membuat kelas baru tanpa disadari. Masalah ini selesai lewat I4-07.
- Menu admin berupa satu daftar berisi 13 item, dan iterasi ini menambah menu. Perlu dikelompokkan (I4-10).

### 4.2 Daftar periksa setiap halaman

1. **Mudah dibaca.** Isi dan isian minimal 16px. Keterangan minimal 14px. Teks abu-abu tetap kontras (minimal 4.5:1).
2. **Mudah disentuh.** Tombol dan isian di halaman HP (guru, siswa, orang tua) minimal 44px. Tombol berbahaya tidak diletakkan bersebelahan dengan tombol yang sering ditekan.
3. **Bahasa sekolah, bukan bahasa program.** "Semester Ganjil 2026/2027", "Pindah kelas", "Tanpa Keterangan". Hindari istilah seperti "enrollment", "record", "token", "ID".
4. **Memilih, bukan mengetik.** Kelas, mapel, jurusan, guru, dan semester dipilih dari daftar. Nilai awal sudah terisi dengan pilihan yang paling mungkin: semester berjalan, tanggal hari ini, kelas dari filter yang sedang dibuka.
5. **Konteks selalu terlihat.** Halaman menyebut semester dan kelas yang sedang ditampilkan, supaya pengguna tidak salah mengira sedang melihat data tahun lalu.
6. **Hasil aksi disebut lengkap.** Pesan sukses menyebut apa yang terjadi: "Jadwal Basis Data XI RPL 1, Senin 07.00–08.30, disimpan", bukan hanya "Berhasil".
7. **Aksi yang sulit dibatalkan diberi pratinjau dan konfirmasi yang menyebut akibatnya.** Contoh: "30 siswa XI RPL 1 akan dipindah ke XII RPL 1 mulai 13 Juli 2027."
8. **Kesalahan mudah diperbaiki.** Isian tidak hilang saat ada error. Pesan error berada di dekat isiannya dan menyebut cara memperbaikinya: "Kelas 'XI RPL1' tidak ada. Mungkin maksud Anda XI RPL 1?"
9. **Halaman kosong menunjukkan langkah berikutnya.** "Belum ada kelas untuk 2027/2028", diikuti tombol **Tambah kelas**.
10. **Tidak bergantung pada warna saja.** Status selalu punya teks atau ikon, tidak hanya warna badge.
11. **Tidak bisa terkirim dua kali.** Tombol berubah menjadi "Menyimpan..." atau "Memproses..." dan tidak bisa ditekan lagi (pola ini sudah ada di `ActionForm` dan `ConfirmActionButton`).
12. **Langkah sesedikit mungkin untuk pekerjaan harian.** Pekerjaan guru yang paling sering, yaitu membuka sesi dan melihat siapa yang belum hadir, tidak boleh bertambah langkahnya karena fitur baru.

### 4.3 Cara memeriksa

- Pembuat fitur mencobanya sendiri sebagai peran itu, dengan alur nyata. Contohnya, guru membuka sesi dari HP sambil berdiri, atau Admin TU mengimpor satu kelas dari file Excel yang disimpan ulang sebagai CSV.
- Buka dengan zoom browser 200%, dan di Android dengan ukuran huruf sistem besar. Tidak boleh ada teks yang terpotong atau tombol yang tertutup.
- Isi form admin hanya dengan keyboard (Tab, Enter, panah).
- Jika memungkinkan, minta satu guru di SMK mencoba alur utama (buka sesi, lihat daftar hadir, konfirmasi izin) dan catat di mana mereka ragu.

## 5. Rancangan Schema (Langkah 1)

### 5.1 Tabel baru

```text
academic_years       id, name ("2026/2027", unik), start_date, end_date
                     CHECK end_date > start_date
semesters            id, academic_year_id, number (1 = Ganjil, 2 = Genap), start_date, end_date
                     unik (academic_year_id, number), CHECK number IN (1, 2), CHECK end_date >= start_date
majors               id, code ("RPL", unik), name ("Rekayasa Perangkat Lunak")
classes              id, academic_year_id, grade (10-13), major_id, name ("XI RPL 1"),
                     homeroom_teacher_id (boleh kosong)
                     unik (academic_year_id, name)
subjects             id, name (unik tanpa membedakan huruf besar), code (boleh kosong),
                     group (UMUM | KEJURUAN), is_active
class_enrollments    id, student_id, class_id, joined_at, left_at (kosong = masih di kelas itu)
                     CHECK left_at >= joined_at
                     EXCLUDE: rentang tanggal milik satu siswa tidak boleh tumpang tindih
                     (butuh ekstensi btree_gist, tersedia di image Postgres resmi, Neon, dan Supabase)
school_event_classes event_id, class_id (primary key gabungan)
```

Di Prisma, tabel `classes` diberi nama model `SchoolClass` (`prisma.schoolClass`), karena `class` adalah kata kunci JavaScript.

### 5.2 Perubahan tabel lama

```text
students             - class_name
                     + nisn (10 digit, unik, boleh kosong dulu), gender (L | P), entry_year (angkatan),
                       status (AKTIF | LULUS | PINDAH | KELUAR)
schedules            - class_name, subject
                     + semester_id, class_id, subject_id, is_active
attendance_sessions  + session_date (tanggal lokal sekolah)
                       unik (schedule_id, session_date) dan unik (event_id, session_date)
school_events        - class_names (pindah ke school_event_classes; kosong tetap berarti semua kelas)
leave_requests       + created_by (FK users). reviewed_by khusus untuk yang menyetujui
                       CHECK date_to >= date_from
attendance           - monitoring_status
attendance_events    event_type tanpa HEARTBEAT
school_locations     unique index parsial: hanya satu lokasi yang aktif
homerooms            dihapus, diganti classes.homeroom_teacher_id
```

`students.parent_id` belum diubah di langkah 1. Tabel `student_guardians` (DB-11) dibuat di I4-17 dengan migrasi kecil tersendiri, supaya langkah 1 tidak menyentuh halaman orang tua.

CHECK, EXCLUDE, dan unique index parsial ditulis manual di `migration.sql`, seperti di migrasi `masukan_dosen`.

### 5.3 Aturan yang berubah

- **Peserta sesi pelajaran** adalah siswa yang punya riwayat kelas (`class_enrollments`) di kelas jadwal itu, dengan rentang tanggal yang memuat `session_date`. Status siswa dan akun login tidak lagi menentukan, karena siswa yang keluar sudah punya `left_at`.
- **Peserta sesi kegiatan** adalah siswa yang terdaftar pada tanggal itu di kelas yang dipilih. Jika tidak ada kelas yang dipilih, pesertanya semua kelas di tahun ajaran tanggal itu.
- **Kelas siswa saat ini** adalah riwayat kelas yang memuat hari ini.
- **Laporan sebuah periode:** setiap siswa dihitung terhadap sesi kelas tempat ia terdaftar pada tanggal sesi. Siswa yang pindah kelas muncul di rekap kedua kelas, masing-masing hanya untuk tanggal ia terdaftar di sana.
- **Wali kelas yang mengonfirmasi izin** adalah wali kelas dari kelas siswa saat izin itu diajukan.
- **Jadwal harus satu tahun ajaran dengan kelasnya:** semester jadwal dan kelas jadwal harus berada di tahun ajaran yang sama. Aturan ini dicek di server action.
- **Sesi ganda ditolak oleh database** lewat unique `(schedule_id, session_date)`. Jika guru menekan tombol dua kali, pesannya "Sesi ini sudah dibuka", bukan error.

### 5.4 Relasi utama

```text
academic_years 1─* semesters 1─* schedules *─1 subjects
academic_years 1─* classes   1─* schedules
classes        1─* class_enrollments *─1 students
majors         1─* classes
teachers       1─* classes (wali kelas)
school_events  *─* classes (lewat school_event_classes)
```

## 6. Papan Tiket

| ID | Judul | Langkah | Dasar | Prioritas | PIC | Status |
|---|---|---|---|---|---|---|
| I4-01 | Schema, migrasi, dan seed baru | 1 | DB-01, 02, 04 s.d. 10, 13, 14, 18 | M | | [~] |
| I4-02 | Tahun ajaran dan semester | 1 | DB-07, PS-02 | M | | [~] |
| I4-03 | Jurusan, kelas, dan wali kelas | 1 | DB-04, DB-06, PU-17 | M | | [~] |
| I4-04 | Mata pelajaran | 1 | DB-05 | M | | [~] |
| I4-05 | Siswa: kelas, pindah kelas, NISN, status, impor | 1 | DB-01, DB-13, PS-09 | M | | [~] |
| I4-06 | Kenaikan kelas dan kelulusan | 1 | DB-01 | S | | [~] |
| I4-07 | Jadwal per semester | 1 | DB-02, D-07 | M | | [~] |
| I4-08 | Kalender: kelas dipilih dari daftar | 1 | DB-04 | M | | [~] |
| I4-09 | Peserta sesi dari riwayat kelas | 1 | DB-01, DB-08 | M | | [~] |
| I4-10 | Menu admin dikelompokkan dan daftar persiapan tahun ajaran | 1 | UX | S | | [~] |
| I4-11 | Ukuran teks dan tombol | 1 | UX | S | | [~] |
| I4-12 | Tes, seed, dan dokumen langkah 1 | 1 | | M | | [~] |
| I4-13 | Pengaturan aturan sekolah | 2 | Bagian 3 | S | | [ ] |
| I4-14 | Rekap rapor per semester | 3 | PS-01 | M | | [ ] |
| I4-15 | Kunci rekap semester | 3 | DB-03 | S | | [ ] |
| I4-16 | Lampiran surat izin/sakit | 4 | PU-16, PS-05, DB-16, D-05 | S | | [ ] |
| I4-17 | Lebih dari satu orang tua per siswa | 4 | DB-11 | S | | [ ] |
| I4-18 | Izin dari orang tua | 4 | PS-04 | S | | [ ] |
| I4-19 | Ringkasan alpa dan terlambat untuk orang tua | 4 | PS-06 | S | | [ ] |
| I4-20 | Persetujuan orang tua dan masa simpan GPS | 5 | PS-03, DB-19, D-10 | S | | [ ] |
| I4-21 | QR yang berganti berkala | 6 | PS-10 | S | | [ ] |

Di luar lingkup iterasi 4: guru piket dan izin keluar (PS-07, DB-17), eskalasi SP dan poin (PS-08), PKL (PS-11), satu akun banyak peran (DB-12), dan pengelompokan dispensasi (DB-15).

## 7. Rincian Tiket

### Langkah 1: Fondasi Data Master

#### I4-01 Schema, migrasi, dan seed baru (M)

- Schema sesuai bagian 5 dalam satu migrasi.
- Seed baru:
  - Tahun ajaran 2026/2027: Ganjil 13 Juli – 19 Desember 2026, Genap 4 Januari – 26 Juni 2027. Ini tanggal contoh, nanti disesuaikan dengan kalender pendidikan provinsi.
  - Jurusan RPL dan TKJ, kelas X sampai XII untuk setiap jurusan, dan 6–8 mapel umum dan kejuruan.
  - Akun tetap sama (admin, guru1, guru2, bk1, ortu1, ortu2, siswa 2024001 sampai 2024006), begitu juga kelas dan jadwalnya, supaya tes E2E dan panduan uji tetap bisa dipakai.
- **Selesai jika:**
  - `npx prisma migrate reset` berhasil dari database kosong.
  - Riwayat kelas yang tumpang tindih, sesi ganda, dan dua lokasi aktif ditolak oleh database. Sudah dicoba lewat SQL.

#### I4-02 Tahun ajaran dan semester (M)

- Halaman `/admin/tahun-ajaran` berisi daftar tahun ajaran beserta kedua semesternya.
- Form tambah:
  - Admin cukup memilih tahun mulai, dan nama "2027/2028" terisi otomatis.
  - Tanggal kedua semester terisi usulan (Juli–Desember dan Januari–Juni). Admin tinggal menyesuaikannya dengan kalender pendidikan provinsi.
- Semester berjalan tampil di header admin, misalnya "Semester Ganjil 2026/2027" (D-09).
- Validasi:
  - Semester harus berada di dalam rentang tahun ajarannya.
  - Semester Ganjil harus sebelum Genap.
  - Tahun ajaran tidak boleh tumpang tindih dengan tahun ajaran lain. Pesan error menyebut tahun ajaran dan tanggal yang bentrok.
- Tahun ajaran hanya bisa dihapus jika belum punya kelas atau jadwal.

#### I4-03 Jurusan, kelas, dan wali kelas (M)

Menggantikan PU-17 dan halaman `/admin/wali-kelas`.

- Halaman `/admin/kelas`:
  - Menampilkan kelas tahun ajaran berjalan, dikelompokkan per tingkat (X, XI, XII).
  - Kolom: nama, jurusan, wali kelas, dan jumlah siswa.
  - Tahun ajaran lain bisa dipilih dari daftar.
- Form kelas:
  - Admin memilih tingkat, jurusan, dan nomor rombel, lalu nama "XI RPL 1" terisi otomatis. Nama tetap bisa diubah.
  - Wali kelas dipilih dari daftar guru aktif. Jika guru itu sudah menjadi wali kelas lain di tahun yang sama, muncul keterangan.
- **Tambah beberapa kelas sekaligus:** pilih tingkat, jurusan, dan jumlah rombel, lalu sistem membuat "X RPL 1" sampai "X RPL 3". Ini menghemat waktu TU di awal tahun.
- Jurusan (kode dan nama) dikelola di `/admin/kelas/jurusan`, karena jarang berubah.
- Kelas hanya bisa dihapus jika belum punya siswa atau jadwal.

#### I4-04 Mata pelajaran (M)

- Halaman `/admin/mapel` berisi nama, kode (opsional), kelompok (Umum/Kejuruan), dan status aktif.
- Saat menambah mapel, nama yang hanya berbeda huruf besar atau spasi ditolak dengan pesan "Mapel 'Basis Data' sudah ada".
- Mapel yang sudah dipakai jadwal tidak bisa dihapus, hanya dinonaktifkan. Mapel nonaktif tidak muncul di pilihan form jadwal.

#### I4-05 Siswa: kelas, pindah kelas, NISN, status, impor (M)

- **Form siswa:**
  - Kelas dipilih dari daftar kelas tahun ajaran berjalan.
  - Isian baru: NISN (10 digit, boleh dikosongkan dulu), jenis kelamin, dan angkatan.
- **Detail siswa** menampilkan riwayat kelas: kelas, tahun ajaran, tanggal mulai, dan tanggal selesai.
- **Pindah kelas:**
  - Admin memilih kelas tujuan dan tanggal mulai (default hari ini).
  - Konfirmasinya menjelaskan akibatnya: "Mulai Senin, 8 Desember 2026, Rizky Wijaya terdaftar di XI RPL 2. Kehadiran sebelum tanggal itu tetap tercatat di XI RPL 1."
- **Keluar, pindah sekolah, atau lulus:**
  - Admin memilih status dan tanggalnya. Riwayat kelas ditutup dan akun login dinonaktifkan dalam satu langkah.
  - Riwayat kehadiran siswa tetap tersimpan.
- **Impor CSV:**
  - Kelas dipilih dari daftar.
  - Kolom `kelas` di file dicocokkan tanpa memedulikan spasi dan huruf besar, sehingga "xi rpl1" cocok dengan "XI RPL 1". Jika tidak ada yang cocok, pesannya menyebut kelas yang tersedia.
  - Template mendapat kolom opsional `nisn`.
- **Daftar siswa:**
  - Filter kelas diambil dari tabel kelas.
  - Ada kolom NISN.
  - Status selain Aktif ditampilkan sebagai badge berteks.

#### I4-06 Kenaikan kelas dan kelulusan (S)

- Halaman `/admin/kelas/kenaikan` dipakai dengan memilih tahun ajaran asal dan tahun ajaran tujuan.
- Untuk setiap kelas asal:
  - Kelas tujuan diusulkan otomatis: tingkat +1, jurusan dan nomor rombel sama.
  - Daftar siswanya diberi centang "naik", semuanya tercentang sejak awal.
  - Siswa yang centangnya dilepas dipilihkan kelas di tingkat yang sama.
  - Kelas XII diproses sebagai "Lulus".
- Sebelum disimpan, ada pratinjau, misalnya "XI RPL 1 → XII RPL 1: 30 siswa naik, 1 tinggal kelas".
- Penyimpanan berjalan dalam satu transaksi dan dicatat di audit log.
- Riwayat kelas lama ditutup pada tanggal akhir tahun ajaran asal. Riwayat kelas baru dimulai pada tanggal awal tahun ajaran tujuan.
- Bisa dikerjakan per kelas, tidak harus semua kelas sekaligus.

#### I4-07 Jadwal per semester (M)

- **Form jadwal:**
  - Semester terisi semester berjalan.
  - Kelas dan mapel dipilih dari daftar. Keterangan "Harus sama persis dengan kelas siswa" dihapus.
- **Jadwal yang sudah dipakai sesi:**
  - Kelas dan mapel terkunci, disertai keterangan alasannya.
  - Guru, hari, dan jam tetap bisa diubah.
  - Tombol **Hapus** diganti **Nonaktifkan**.
- **Salin jadwal dari semester lain:**
  - Admin memilih semester sumber, melihat pratinjau, lalu menyimpan.
  - Jika sumbernya dari tahun ajaran lain, kelas dicocokkan berdasarkan nama. Jadwal yang kelasnya tidak ditemukan dilaporkan, tidak dilewati diam-diam.
  - Pengecekan bentrok tetap berjalan.
- **Daftar jadwal** bisa difilter per semester (default semester berjalan), kelas, dan guru.
- **Beranda guru** hanya menampilkan jadwal aktif di semester berjalan.
- Opsional jika waktu cukup: tampilan jadwal per kelas dalam bentuk tabel hari × jam, seperti jadwal di papan kelas.

#### I4-08 Kalender: kelas dipilih dari daftar (M)

- Form libur dan kegiatan memakai centang kelas yang dikelompokkan per tingkat.
- Ada tombol cepat "Semua kelas X" dan "Semua kelas".
- Tidak mencentang kelas apa pun tetap berarti semua kelas. Kalimat ini ditulis di form.

#### I4-09 Peserta sesi dari riwayat kelas (M)

- Ganti semua query yang memakai teks kelas atau mapel. Bagian utamanya:
  - aturan absensi: `src/lib/attendance/source.ts`, `roster.ts`, `report.ts`, `dashboard.ts`, dan `src/lib/homeroom.ts`;
  - halaman guru, siswa, orang tua, BK, laporan, Excel, izin, dan dispensasi.
- Aturannya mengikuti bagian 5.3.
- Saat sesi dibuka, `session_date` ikut diisi. Query per tanggal memakai `session_date`, bukan rentang `opened_at`.
- **Selesai jika** ada unit test untuk:
  - siswa yang pindah kelas di tengah semester: tidak alpa di kelas baru sebelum tanggal masuk, dan sesi di kelas lama tetap terhitung;
  - kenaikan kelas: rekap tahun lalu tidak berubah;
  - pembukaan sesi ganda.

#### I4-10 Menu admin dan daftar persiapan tahun ajaran (S)

- **Menu admin dikelompokkan:**

  | Kelompok | Menu |
  |---|---|
  | Kehadiran | Dashboard, Izin & Sakit, Dispensasi, Laporan |
  | Data Sekolah | Tahun Ajaran, Kelas, Mapel, Jadwal, Kalender, Lokasi Sekolah |
  | Pengguna | Siswa, Guru, Konselor BK, Orang Tua |
  | | Pengaturan |

- **Kartu "Persiapan tahun ajaran"** di dashboard admin, tampil selama data belum lengkap:
  - Isinya langkah-langkah persiapan, masing-masing dengan tanda selesai dan tautannya: tahun ajaran → jurusan → kelas dan wali kelas → mapel → siswa → jadwal → lokasi.
  - Kartu yang sama muncul lagi menjelang tahun ajaran baru jika tahun ajaran itu belum punya kelas.

#### I4-11 Ukuran teks dan tombol (S)

- Teks isian, pilihan, dan kotak teks minimal 16px di semua ukuran layar. Hapus `md:text-sm` dari ketiganya.
- Keterangan isian 14px (`text-sm`).
- Di layout HP (guru, siswa, orang tua), tombol dan isian minimal 44px. Tombol konfirmasi tidak memakai ukuran `sm`.
- Kontras `muted-foreground` dicek minimal 4.5:1 di mode terang dan gelap.
- **Selesai jika** halaman beranda guru, sesi guru, beranda siswa, izin siswa, dan beranda orang tua sudah dicek di zoom 200% dan dengan ukuran huruf sistem Android yang besar.

#### I4-12 Tes, seed, dan dokumen langkah 1 (M)

- Unit test untuk aturan di bagian 5.3.
- Tes E2E lama diperbarui. Tes E2E baru ditulis di `e2e/19-iterasi-4-data-master.spec.ts`.
- Perbarui `docs/database.md`, README, dan panduan uji. Bagian data master di panduan uji ditulis ulang, ditambah butir baru untuk I4-02 sampai I4-11.

### Langkah 2: Aturan Sekolah

#### I4-13 Pengaturan aturan sekolah (S)

- Halaman Pengaturan mendapat bagian **Aturan sekolah**, berisi:
  - batas terlambat dalam menit, dipindah dari environment;
  - batas menyusulkan izin dalam hari, dipindah dari konstanta;
  - batas "siswa perlu perhatian", yang sudah ada.
- `LATE_AFTER_MINUTES` hanya dipakai sebagai nilai awal sebelum Admin pernah menyimpan pengaturan.
- **Contoh yang ikut berubah:** saat angka diubah, contoh di bawah isian ikut berubah, misalnya "Sesi dibuka 07.00 → tepat waktu sampai 07.05".
- Pengaturan lain di bagian 3 ditambahkan di bagian yang sama oleh tiket fiturnya masing-masing.

### Langkah 3: Rekap Rapor

#### I4-14 Rekap rapor per semester (M)

- Rekap per kelas per semester dengan kolom:
  - NISN, NIS, Nama, Hari sekolah;
  - Hadir, Sakit, Izin, dan Tanpa Keterangan, dalam hari;
  - Kehadiran %.
- Nama kolom sama dengan e-Rapor, misalnya "Tanpa Keterangan", bukan "Alpa".
- Aturan konversi sesi ke hari mengikuti `docs/analisis-perbedaan-sistem.md` bagian 3, ditambah pengaturan no. 5 sampai 7 di bagian 3.
- **Tempat dan unduhan:**
  - Wali kelas membukanya di Kelas Saya, Admin di Laporan.
  - Tombol **Salin tabel** (kolom dipisah tab, siap ditempel ke Excel atau e-Rapor) dan **Unduh Excel**.
- **Mengecek angka:** angka bisa diklik untuk melihat daftar tanggalnya, supaya wali kelas bisa mencocokkan dengan buku atau WhatsApp sebelum mengisi rapor.
- Jika minimal kehadiran diisi, siswa di bawah ambang ditandai dengan teks, bukan hanya warna.

#### I4-15 Kunci rekap semester (S)

- Tabel baru `semester_attendance_summaries` (DB-03), dibuat dengan migrasi kecil.
- Wali kelas atau Admin mengunci rekap kelas setelah melihat pratinjaunya. Setelah dikunci, rapor memakai angka yang tersimpan.
- **Setelah rekap dikunci:**
  - Izin atau absen manual yang mengubah tanggal di semester itu hanya bisa dilakukan Admin.
  - Halaman rekap memberi tahu jika angka terkini berbeda dari angka yang dikunci, beserta tombol **Buka kunci** untuk Admin.

### Langkah 4: Alur Izin

#### I4-16 Lampiran surat izin/sakit (S)

Melanjutkan PU-16 di `docs/iterasi-perbaikan-hasil-uji.md`. Bergantung pada D-05.

- **Saat siswa atau orang tua melampirkan:**
  - Foto bisa diambil langsung dari kamera HP atau dipilih dari galeri.
  - Gambar dikecilkan di browser sebelum diunggah, dan ada pratinjau sebelum dikirim.
- Lampiran wajib untuk sakit lebih dari N hari. N diatur di Aturan sekolah, default 2.
- Wali kelas melihat lampiran langsung di halaman konfirmasi izin, bisa diperbesar, dan tidak perlu mengunduh.
- File hanya bisa dibuka siswa yang bersangkutan, orang tuanya, wali kelasnya, Admin TU, dan Guru BK. File disajikan lewat Route Handler yang memeriksa hak akses.

#### I4-17 Lebih dari satu orang tua per siswa (S)

- Tabel `student_guardians` (siswa, orang tua, hubungan: Ayah, Ibu, atau Wali) dan kolom `parents.phone`.
- Migrasi kecil memindahkan isi `students.parent_id` ke tabel baru, lalu menghapus kolom lamanya.
- Form siswa bisa menautkan lebih dari satu orang tua. Form orang tua mendapat isian **Nomor WhatsApp**.

#### I4-18 Izin dari orang tua (S)

- Orang tua bisa mengajukan izin/sakit untuk anaknya. Form-nya sama dengan form siswa. Jika anaknya lebih dari satu, orang tua memilih anak lebih dulu.
- **Pengaturan "Izin dari siswa perlu dikonfirmasi orang tua"** (default mati, menunggu jawaban SMK no. 4):
  - Jika aktif dan siswa punya akun orang tua, izin dari siswa berstatus **Menunggu orang tua** sebelum sampai ke wali kelas.
  - Siswa tanpa akun orang tua tetap langsung ke wali kelas.
- Wali kelas melihat siapa yang mengajukan: siswa atau orang tua (beserta namanya).
- Status baru ini dihitung sama dengan "Izin menunggu" di laporan (PU-10).

#### I4-19 Ringkasan alpa dan terlambat untuk orang tua (S)

- Beranda orang tua menampilkan satu kartu per anak, misalnya "Minggu ini: 1 tanpa keterangan, 2 terlambat", beserta tanggal dan mapelnya. Kejadian terbaru di atas.
- Tampilannya berupa daftar dengan huruf besar, tanpa tabel lebar yang harus digeser.
- Notifikasi WhatsApp otomatis tetap menjadi pengembangan lanjutan.

### Langkah 5: Privasi

#### I4-20 Persetujuan orang tua dan masa simpan GPS (S)

Bergantung pada D-10.

- Tabel `guardian_consents` (orang tua, siswa, versi kebijakan, waktu setuju).
- Halaman kebijakan privasi singkat dalam bahasa sehari-hari: data apa yang disimpan, untuk apa, siapa yang bisa melihat, dan berapa lama.
- Orang tua diminta menyetujui saat login pertama, dalam satu layar dengan satu tombol. Kebijakannya bisa dibaca lagi dari menu.
- Admin melihat daftar siswa yang belum punya persetujuan, dan bisa mencatat persetujuan yang diterima lewat kertas.
- **Masa simpan:**
  - Koordinat GPS dihapus setelah rekap semester dikunci (I4-15) ditambah N hari. N diatur di Aturan sekolah.
  - `inside_radius` dan `distance_m` tetap disimpan.

### Langkah 6: Keamanan QR

#### I4-21 QR yang berganti berkala (S)

- Token diturunkan dari rahasia sesi dan waktu, dan berganti setiap 30 detik. Token sebelumnya masih diterima 10 detik untuk menutupi jeda scan.
- **Layar guru:**
  - QR besar dengan hitung mundur kecil.
  - Ada mode layar penuh untuk proyektor. Ukuran QR mengikuti layar agar tetap terbaca dari bangku belakang.
- **Siswa yang memindai QR lama** melihat pesan "QR sudah berganti. Pindai langsung dari layar guru." Lokasi yang sudah didapat tidak perlu diambil ulang.

## 8. Urutan Kerja dan Branch

- **Langkah 1 (I4-01 sampai I4-12) dikerjakan dalam satu branch,** `feat/iterasi-4-data-master`. Setelah migrasi, kode lama tidak bisa jalan sampai semua query diganti, jadi langkah ini tidak bisa dipecah menjadi beberapa Pull Request yang masing-masing bisa di-merge.
- **Urutan di dalam branch:**
  1. I4-01 (schema dan seed)
  2. I4-02, I4-03, I4-04 (data master)
  3. I4-05, I4-07, I4-08 (form yang memakai data master)
  4. I4-09 (query dan aturan peserta sesi)
  5. I4-06 (kenaikan kelas)
  6. I4-10 dan I4-11 (UX)
  7. I4-12 (tes dan dokumen)
- **Langkah 2 sampai 6:** masing-masing dikerjakan di branch sendiri dari `main`, setelah langkah 1 di-merge. Setiap migrasi diumumkan ke tim.

**Setelah pull branch yang membawa migrasi langkah 1:**

```bash
npm install
npx prisma migrate reset   # menghapus data dev dan menjalankan semua migrasi
npx prisma db seed         # Prisma 7 tidak menjalankan seed otomatis
```

## 9. Definition of Done Iterasi 4

Berlaku sebagai tambahan dari Definition of Done umum di `docs/planning.md` bagian 5 dan bagian 6 di `docs/iterasi-perbaikan-hasil-uji.md`:

1. Halaman yang disentuh sudah dicek dengan daftar periksa UI/UX di bagian 4.2, dengan cara di bagian 4.3.
2. Aturan baru (peserta sesi, konversi hari, kunci rekap) punya unit test.
3. `docs/database.md` sama dengan `prisma/schema.prisma`.
4. Panduan uji punya butir untuk setiap tiket, dan sudah dijalankan oleh orang selain pembuatnya.

## 10. Risiko

| Risiko | Mitigasi |
|---|---|
| Branch langkah 1 besar dan tertinggal jauh dari `main` | Selama langkah 1, tidak ada fitur lain yang masuk `main`. Uji ulang PU-18 diselesaikan sebelum branch ini di-merge |
| Banyak halaman berubah sekaligus, dan ada yang terlewat | Cari `className` dan `subject` di `src` sampai tidak ada sisa yang berarti teks kelas atau mapel. Tes E2E dijalankan per bagian |
| Aturan peserta sesi berubah dan angka laporan bergeser | Unit test untuk pindah kelas dan kenaikan kelas (I4-09) sebelum halaman diganti |
| Tanggal semester belum pasti | Seed memakai tanggal bawaan (1 Juli sampai 30 Juni). Admin mengubahnya di halaman Tahun Ajaran (I4-02) |
| Jawaban SMK berbeda dari nilai sementara | Semua angka tata tertib ada di Pengaturan (bagian 3), jadi tidak perlu mengubah kode |

## 11. Catatan Pelaksanaan Langkah 1

Ditulis 3 Desember 2026, setelah I4-01 sampai I4-12 selesai di branch `feat/iterasi-4-data-master`.

### 11.1 Yang berbeda dari rencana

| Rencana | Yang dikerjakan | Alasan |
|---|---|---|
| I4-01: seed memakai tanggal contoh, Ganjil 13 Juli – 19 Desember 2026 dan Genap 4 Januari – 26 Juni 2027 | Seed membuat tahun ajaran yang memuat hari ini dengan tanggal bawaan: 1 Juli – 30 Juni, Ganjil Juli – Desember, Genap Januari – Juni | Seed dan tes E2E selalu punya semester berjalan, kapan pun dijalankan. Tanggal sebenarnya diubah admin di halaman Tahun Ajaran |
| 5.1: `subjects.name` unik tanpa membedakan huruf besar | Ditambah kolom `subjects.name_key` (nama huruf kecil dengan spasi dirapikan) yang unik | "basis  DATA" juga ditolak sebagai duplikat "Basis Data", bukan hanya beda huruf besar |
| 5.1: `classes` tanpa nomor rombel | Ditambah `classes.section` (nomor rombel, minimal 1) | Dipakai untuk nama kelas otomatis, saran nomor rombel yang belum dipakai, dan usulan kelas tujuan saat kenaikan kelas (tingkat berikutnya, jurusan dan rombel sama) |
| 5.3: izin dikonfirmasi wali kelas dari kelas siswa **saat izin diajukan** | Izin dikonfirmasi wali kelas dari kelas siswa **hari ini** | Saat siswa pindah kelas, izin yang masih menunggu ikut pindah ke wali kelas barunya dan tidak tertahan di wali kelas lama. **Perlu dikonfirmasi tim** |
| 5.3: tombol buka sesi ditekan dua kali memberi pesan "Sesi ini sudah dibuka" | Guru langsung dibawa ke sesi yang sama | Hasilnya sama dengan yang dimaksud guru, jadi tidak perlu pesan |
| D-06: anggota tim menjalankan `migrate reset` | Migrasi menolak berjalan jika `students`, `schedules`, `attendance_sessions`, atau `leave_requests` sudah berisi data, dengan pesan cara reset | Data lama tidak bisa dipindahkan otomatis ke model kelas baru. Lebih aman gagal dengan pesan jelas daripada berhenti setengah jalan |

D-09 (semester berjalan otomatis dari tanggal) diterapkan sesuai usulan, tetapi keputusannya tetap menunggu tinjauan tim.

### 11.2 Aturan yang ditambahkan saat dikerjakan

- **Sesi pelajaran** hanya bisa dibuka untuk jadwal aktif, pada tanggal di dalam semester jadwal itu. Pesan penolakannya menyebut semester dan rentang tanggalnya.
- **Pindah kelas:** riwayat kelas lama ditutup sehari sebelum tanggal mulai, dan tanggal mulai harus di dalam tahun ajaran kelas tujuan. Tanggal mulai boleh di masa depan; kelasnya bertanda "Akan datang". Jika tanggal mulai sama dengan tanggal masuk kelas sekarang, kelasnya diperbaiki tanpa menambah riwayat, untuk salah input.
- **Pindah sekolah, keluar, atau lulus** menutup riwayat kelas pada hari terakhir, menghapus kelas yang belum dimulai, dan menonaktifkan akun login. Hari terakhir tidak boleh setelah hari ini. Status bisa dikembalikan ke Aktif.
- **Kenaikan kelas** bisa dibatalkan per kelas sampai tahun ajaran tujuan dimulai. Siswa yang lulus berstatus Lulus dan akunnya dinonaktifkan; pembatalan mengembalikan keduanya.
- **Kegiatan kalender untuk kelas tertentu** harus berada di dalam satu tahun ajaran, karena kelas terikat tahun ajaran. Rentang yang melewati akhir tahun ajaran dipisah menjadi dua entri. Kegiatan untuk semua kelas tidak dibatasi.
- **Daftar persiapan tahun ajaran** di dashboard tampil selama data tahun berjalan belum lengkap, dan tampil lagi menjelang tahun ajaran baru: 60 hari sebelum tahun ajaran baru dimulai, atau saat tahun berjalan tinggal 60 hari dan tahun berikutnya belum dibuat (`PREP_WINDOW_DAYS`).

### 11.3 Tambahan UI/UX

- **Pesan setelah pindah halaman** (`src/lib/flash.ts`): aksi yang diakhiri redirect menampilkan pesan di halaman tujuan. Pesan menyebut apa yang terjadi (nama, kelas, tanggal, langkah berikutnya) dan tetap tampil sampai ditutup atau pengguna pindah halaman. Dipakai di form admin yang berpindah halaman setelah disimpan: tahun ajaran, jurusan, kelas, mapel, siswa, impor, kenaikan kelas, jadwal, kalender, guru, Guru BK, orang tua, dan lokasi.
- Tombol impor menyebut jumlah siswa dari pratinjau ("Impor 3 siswa").
- Menyimpan siswa, mengubah statusnya, dan mengembalikannya ke Aktif kembali ke halaman siswa itu dengan pesan.
- Form Pindah kelas dan form Keluar/Lulus berada di satu halaman dan sama-sama punya isian tanggal. `ActionForm` diberi `idPrefix` agar setiap label menunjuk ke isiannya sendiri.
- Menonaktifkan atau mengaktifkan lagi jadwal kembali ke daftar jadwal kelas itu dengan pesan.
- Halaman ubah mapel yang sudah dipakai jadwal menjelaskan kenapa mapel itu tidak bisa dihapus dan apa gantinya (hilangkan centang Aktif), seperti halaman kelas dan tahun ajaran.
- Di tabel riwayat kelas, kelas yang baru dimulai di masa depan bertanda **Akan datang** dengan kolom Sampai "seterusnya", bukan "sekarang".
- Daftar jadwal yang kosong menyebut kelas atau guru yang difilter beserta semesternya. Untuk filter kelas ada tautan **Tambah jadwal**.

### 11.4 Belum selesai

- **I4-11:** pemeriksaan zoom 200% dan layar HP baru dilakukan lewat Playwright. Pemeriksaan di HP Android sungguhan dengan ukuran huruf sistem besar belum dilakukan (panduan uji butir 7.9).
- **Definition of Done nomor 4:** panduan uji yang baru belum dijalankan oleh orang selain pembuatnya.
- **Database development lama** harus di-reset oleh setiap anggota tim (`npx prisma migrate reset`, lalu `npx prisma db seed`).

### 11.5 Hasil pemeriksaan

Dijalankan 3 Desember 2026 di branch ini:

| Pemeriksaan | Hasil |
|---|---|
| `npm run lint` | Bersih |
| `npx tsc --noEmit -p .` | Tanpa error |
| `npm test` | 144 unit test lulus |
| `npx playwright test` | 144 tes E2E lulus (desktop dan HP), termasuk 9 tes baru di `e2e/19-iterasi-4-data-master.spec.ts` |
