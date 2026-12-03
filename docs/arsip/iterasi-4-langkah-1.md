# Arsip: Iterasi 4 Langkah 1, Data Master

> **Arsip.** I4-01 sampai I4-12 selesai dan digabung ke `main` lewat PR #16 (3 Desember 2026). Langkah 2 sampai 6 (I4-13 sampai I4-22) ada di `../2-pekerjaan.md`. Keputusan iterasi 4 ada di `../3-keputusan.md`. Sisa pekerjaan langkah 1 (cek di HP Android sungguhan, panduan uji dijalankan orang lain) juga sudah dipindah ke `../2-pekerjaan.md`.
>
> Bagian 3 dokumen ini dulu bernama "bagian 5" di `rencana-iterasi-4.md`. File migrasi `iterasi_4_data_master` masih merujuk ke nama lama itu.

## 1. Tujuan Iterasi 4

1. Kelas, mapel, jurusan, tahun ajaran, dan semester punya tabel sendiri. Rekap masa lalu tidak berubah saat siswa naik atau pindah kelas, atau saat jadwal berganti.
2. Rekap ketidakhadiran per semester dalam hari, siap disalin ke e-Rapor.
3. Alur izin mendekati praktik sekolah: orang tua ikut mengajukan, surat dokter bisa dilampirkan.
4. Aturan tata tertib bisa diubah Admin TU dari aplikasi, karena jawaban sekolah belum ada.
5. Nyaman dipakai guru yang sudah berumur dan Admin TU yang mengisi data dalam jumlah banyak.

Karena masih tahap pengembangan, data lama boleh hilang. Langkah 1 memakai satu migrasi, lalu database direset dan diisi data contoh baru.

## 2. Temuan Tampilan Sebelum Langkah 1

Temuan ini menjadi dasar I4-11 dan daftar periksa tampilan di `../1-rencana.md` bagian 3.4.

- Isian, pilihan, dan kotak teks memakai teks 14px di layar lebar. Keterangan di bawah isian 12px (dipakai di 51 tempat). Terlalu kecil untuk mata yang sudah tidak muda.
- Tombol biasa tingginya 36px, dan tombol konfirmasi 32px. Di HP, tombol yang nyaman disentuh minimal 44px.
- Kelas di form jadwal diketik bebas, dengan keterangan "Harus sama persis dengan kelas siswa". Satu salah ketik membuat kelas baru tanpa disadari.
- Menu admin berupa satu daftar berisi 13 item, dan iterasi ini menambah menu.

## 3. Rancangan Database

### 3.1 Tabel baru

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

### 3.2 Perubahan tabel lama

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

`students.parent_id` belum diubah di langkah 1. Tabel `student_guardians` dibuat di I4-17 dengan migrasi kecil tersendiri, supaya langkah 1 tidak menyentuh halaman orang tua.

CHECK, EXCLUDE, dan unique index parsial ditulis manual di `migration.sql`, seperti di migrasi `masukan_dosen`.

### 3.3 Aturan yang berubah

- **Peserta sesi pelajaran** adalah siswa yang terdaftar di kelas jadwal itu pada tanggal sesi (`class_enrollments`). Status siswa dan akun login tidak lagi menentukan, karena siswa yang keluar sudah punya tanggal keluar.
- **Peserta sesi kegiatan** adalah siswa yang terdaftar pada tanggal itu di kelas yang dipilih. Jika tidak ada kelas yang dipilih, pesertanya semua kelas di tahun ajaran tanggal itu.
- **Kelas siswa saat ini** adalah riwayat kelas yang memuat hari ini.
- **Laporan sebuah periode:** setiap siswa dihitung terhadap sesi kelas tempat ia terdaftar pada tanggal sesi. Siswa yang pindah kelas muncul di rekap kedua kelas, masing-masing hanya untuk tanggal ia terdaftar di sana.
- **Wali kelas yang mengonfirmasi izin** adalah wali kelas dari kelas siswa saat izin diajukan. (Diubah saat dikerjakan, lihat 6.1.)
- **Jadwal harus satu tahun ajaran dengan kelasnya.** Dicek di server.
- **Sesi ganda ditolak database** lewat unique (`schedule_id`, `session_date`).

### 3.4 Relasi utama

```text
academic_years 1─* semesters 1─* schedules *─1 subjects
academic_years 1─* classes   1─* schedules
classes        1─* class_enrollments *─1 students
majors         1─* classes
teachers       1─* classes (wali kelas)
school_events  *─* classes (lewat school_event_classes)
```

## 4. Rincian Pekerjaan

| Kode | Pekerjaan | Dasar | Prioritas | Status |
|---|---|---|---|---|
| I4-01 | Schema, migrasi, dan data contoh baru | DB-01, 02, 04 s.d. 10, 13, 14, 18 | M | [x] |
| I4-02 | Tahun ajaran dan semester | DB-07, PS-02 | M | [x] |
| I4-03 | Jurusan, kelas, dan wali kelas | DB-04, DB-06, PU-17 | M | [x] |
| I4-04 | Mata pelajaran | DB-05 | M | [x] |
| I4-05 | Siswa: kelas, pindah kelas, NISN, status, impor | DB-01, DB-13, PS-09 | M | [x] |
| I4-06 | Kenaikan kelas dan kelulusan | DB-01 | S | [x] |
| I4-07 | Jadwal per semester | DB-02, D-07 | M | [x] |
| I4-08 | Kalender: kelas dipilih dari daftar | DB-04 | M | [x] |
| I4-09 | Peserta sesi dari riwayat kelas | DB-01, DB-08 | M | [x] |
| I4-10 | Menu admin dikelompokkan dan daftar persiapan tahun ajaran | Tampilan | S | [x] |
| I4-11 | Ukuran teks dan tombol | Tampilan | S | [~] Cek di HP Android sungguhan belum |
| I4-12 | Tes, data contoh, dan dokumen langkah 1 | | M | [~] Panduan uji belum dijalankan orang lain |

#### I4-01 Schema, migrasi, dan data contoh baru (M)

- Schema sesuai bagian 3, dalam satu migrasi.
- Data contoh baru: tahun ajaran berjalan, jurusan RPL dan TKJ, kelas X sampai XII untuk setiap jurusan, dan 6–8 mapel umum dan kejuruan. Akun, kelas, dan jadwal tetap sama (admin, guru1, guru2, bk1, ortu1, ortu2, siswa 2024001 sampai 2024006), supaya tes otomatis dan panduan uji tetap bisa dipakai.
- **Selesai jika:** `npx prisma migrate reset` berhasil dari database kosong, dan riwayat kelas yang tumpang tindih, sesi ganda, serta dua lokasi aktif ditolak database.

#### I4-02 Tahun ajaran dan semester (M)

- Halaman `/admin/tahun-ajaran` berisi daftar tahun ajaran beserta kedua semesternya.
- Admin cukup memilih tahun mulai, lalu nama "2027/2028" terisi otomatis. Tanggal kedua semester terisi usulan (Juli–Desember dan Januari–Juni), tinggal disesuaikan dengan kalender pendidikan provinsi.
- Semester berjalan tampil di header admin, misalnya "Semester Ganjil 2026/2027" (D-09).
- Pemeriksaan: semester harus di dalam rentang tahun ajarannya, Ganjil sebelum Genap, dan tahun ajaran tidak boleh tumpang tindih. Pesan error menyebut tahun ajaran dan tanggal yang bentrok.
- Tahun ajaran hanya bisa dihapus jika belum punya kelas atau jadwal.

#### I4-03 Jurusan, kelas, dan wali kelas (M)

Menggantikan PU-17 dan halaman Wali Kelas yang lama.

- Halaman `/admin/kelas` menampilkan kelas tahun ajaran berjalan, dikelompokkan per tingkat, dengan kolom nama, jurusan, wali kelas, dan jumlah siswa.
- Admin memilih tingkat, jurusan, dan nomor rombel, lalu nama "XI RPL 1" terisi otomatis. Wali kelas dipilih dari daftar guru aktif.
- **Tambah beberapa kelas sekaligus:** pilih tingkat, jurusan, dan jumlah rombel, lalu sistem membuat "X RPL 1" sampai "X RPL 3".
- Jurusan dikelola di `/admin/kelas/jurusan`.
- Kelas hanya bisa dihapus jika belum punya siswa atau jadwal.

#### I4-04 Mata pelajaran (M)

- Halaman `/admin/mapel` berisi nama, kode (opsional), kelompok (Umum/Kejuruan), dan status aktif.
- Nama yang hanya berbeda huruf besar atau spasi ditolak: "Mapel 'Basis Data' sudah ada".
- Mapel yang sudah dipakai jadwal tidak bisa dihapus, hanya dinonaktifkan.

#### I4-05 Siswa: kelas, pindah kelas, NISN, status, impor (M)

- **Form siswa:** kelas dipilih dari daftar. Isian baru: NISN (boleh dikosongkan dulu), jenis kelamin, dan angkatan.
- **Detail siswa** menampilkan riwayat kelas: kelas, tahun ajaran, tanggal mulai, dan tanggal selesai.
- **Pindah kelas:** Admin memilih kelas tujuan dan tanggal mulai. Konfirmasinya menjelaskan akibatnya, misalnya "Mulai Senin, 8 Desember 2026, Rizky Wijaya terdaftar di XI RPL 2. Kehadiran sebelum tanggal itu tetap tercatat di XI RPL 1."
- **Keluar, pindah sekolah, atau lulus:** Admin memilih status dan tanggalnya. Riwayat kelas ditutup dan akun login dinonaktifkan dalam satu langkah. Riwayat kehadiran tetap tersimpan.
- **Impor CSV:** kolom `kelas` dicocokkan tanpa memedulikan spasi dan huruf besar ("xi rpl1" cocok dengan "XI RPL 1"). Jika tidak cocok, pesannya menyebut kelas yang tersedia. Template mendapat kolom opsional `nisn`.

#### I4-06 Kenaikan kelas dan kelulusan (S)

- Halaman `/admin/kelas/kenaikan`: pilih tahun ajaran asal dan tujuan.
- Untuk setiap kelas asal, kelas tujuan diusulkan otomatis (tingkat +1, jurusan dan rombel sama). Semua siswa dicentang "naik" sejak awal. Siswa yang centangnya dilepas dipilihkan kelas di tingkat yang sama. Kelas XII diproses sebagai "Lulus".
- Ada pratinjau sebelum disimpan, misalnya "XI RPL 1 → XII RPL 1: 30 siswa naik, 1 tinggal kelas".
- Bisa dikerjakan per kelas.

#### I4-07 Jadwal per semester (M)

- Semester terisi semester berjalan. Kelas dan mapel dipilih dari daftar.
- **Jadwal yang sudah dipakai sesi:** kelas dan mapel terkunci, guru, hari, dan jam tetap bisa diubah. Tombol **Hapus** diganti **Nonaktifkan**.
- **Salin jadwal dari semester lain**, dengan pratinjau. Jika dari tahun ajaran lain, kelas dicocokkan berdasarkan nama. Jadwal yang kelasnya tidak ditemukan dilaporkan.
- Daftar jadwal bisa difilter per semester, kelas, dan guru.
- Beranda guru hanya menampilkan jadwal aktif di semester berjalan.

#### I4-08 Kalender: kelas dipilih dari daftar (M)

- Form libur dan kegiatan memakai centang kelas, dikelompokkan per tingkat, dengan tombol cepat "Semua kelas X" dan "Semua kelas".
- Tidak mencentang kelas apa pun berarti semua kelas. Kalimat ini ditulis di form.

#### I4-09 Peserta sesi dari riwayat kelas (M)

- Semua pencarian data yang memakai teks kelas atau mapel diganti, di aturan absensi (`src/lib/attendance/`, `src/lib/homeroom.ts`) dan di semua halaman.
- Saat sesi dibuka, `session_date` ikut diisi.
- **Selesai jika** ada unit test untuk siswa yang pindah kelas di tengah semester, kenaikan kelas (rekap tahun lalu tidak berubah), dan pembukaan sesi ganda.

#### I4-10 Menu admin dan daftar persiapan tahun ajaran (S)

- **Menu admin dikelompokkan:**

  | Kelompok | Menu |
  |---|---|
  | Kehadiran | Dashboard, Izin & Sakit, Dispensasi, Laporan |
  | Data Sekolah | Tahun Ajaran, Kelas, Mapel, Jadwal, Kalender, Lokasi Sekolah |
  | Pengguna | Siswa, Guru, Konselor BK, Orang Tua |
  | | Pengaturan |

- **Kartu "Persiapan tahun ajaran"** di dashboard admin, berisi langkah-langkah persiapan beserta tanda selesai dan tautannya: tahun ajaran → jurusan → kelas dan wali kelas → mapel → siswa → jadwal → lokasi.

#### I4-11 Ukuran teks dan tombol (S)

- Teks isian minimal 16px di semua ukuran layar. Keterangan isian 14px.
- Di halaman HP (guru, siswa, orang tua), tombol dan isian minimal 44px.
- Kontras teks abu-abu dicek minimal 4.5:1 di mode terang dan gelap.
- **Selesai jika** beranda guru, sesi guru, beranda siswa, izin siswa, dan beranda orang tua sudah dicek di zoom 200% dan dengan ukuran huruf Android yang besar.

#### I4-12 Tes, data contoh, dan dokumen langkah 1 (M)

- Unit test untuk aturan di bagian 3.3.
- Tes otomatis lama diperbarui. Tes baru di `e2e/19-iterasi-4-data-master.spec.ts`.
- Dokumen database, README, dan panduan uji diperbarui.

## 5. Urutan Kerja

Langkah 1 dikerjakan dalam satu branch (`feat/iterasi-4-data-master`). Setelah migrasi, kode lama tidak bisa jalan sampai semua pencarian data diganti, jadi langkah ini tidak bisa dipecah.

Urutannya: I4-01, lalu I4-02 sampai I4-04, lalu I4-05, I4-07, dan I4-08, lalu I4-09, lalu I4-06, lalu I4-10 dan I4-11, terakhir I4-12.

## 6. Catatan Pelaksanaan

### 6.1 Yang berbeda dari rencana

| Rencana | Yang dikerjakan | Alasan |
|---|---|---|
| Data contoh memakai tanggal tetap: Ganjil 13 Juli – 19 Desember 2026, Genap 4 Januari – 26 Juni 2027 | Data contoh membuat tahun ajaran yang memuat hari ini: 1 Juli – 30 Juni, Ganjil Juli–Desember, Genap Januari–Juni | Tes otomatis selalu punya semester berjalan, kapan pun dijalankan |
| Nama mapel unik tanpa membedakan huruf besar | Ditambah kolom `subjects.name_key` (huruf kecil, spasi dirapikan) yang unik | "basis  DATA" juga ditolak sebagai kembaran "Basis Data" |
| Kelas tanpa nomor rombel | Ditambah `classes.section` | Dipakai untuk nama kelas otomatis, saran nomor rombel, dan usulan kelas tujuan saat kenaikan |
| Izin dikonfirmasi wali kelas dari kelas siswa **saat izin diajukan** | Dari kelas siswa **hari ini** | Izin yang masih menunggu ikut pindah ke wali kelas baru dan tidak tertahan. Dicatat sebagai D-11 |
| Tombol buka sesi ditekan dua kali memberi pesan "Sesi ini sudah dibuka" | Guru langsung dibawa ke sesi yang sama | Hasilnya sama dengan yang dimaksud guru |
| Anggota tim menjalankan `migrate reset` | Migrasi menolak berjalan jika database lama sudah berisi data, dengan pesan cara reset | Data lama tidak bisa dipindahkan otomatis. Lebih aman gagal dengan pesan jelas |

### 6.2 Aturan yang ditambahkan saat dikerjakan

- **Sesi pelajaran** hanya bisa dibuka untuk jadwal aktif, pada tanggal di dalam semester jadwal itu.
- **Pindah kelas:** riwayat kelas lama ditutup sehari sebelum tanggal mulai. Tanggal mulai harus di dalam tahun ajaran kelas tujuan, dan boleh di masa depan (kelasnya bertanda "Akan datang"). Jika tanggal mulai sama dengan tanggal masuk kelas sekarang, kelasnya diperbaiki tanpa menambah riwayat, untuk salah input.
- **Pindah sekolah, keluar, atau lulus** menutup riwayat kelas pada hari terakhir, menghapus kelas yang belum dimulai, dan menonaktifkan akun. Hari terakhir tidak boleh setelah hari ini. Status bisa dikembalikan ke Aktif.
- **Kenaikan kelas** bisa dibatalkan per kelas sampai tahun ajaran tujuan dimulai.
- **Kegiatan kalender untuk kelas tertentu** harus berada di dalam satu tahun ajaran. Rentang yang melewati akhir tahun ajaran dipisah menjadi dua entri.
- **Daftar persiapan tahun ajaran** tampil selama data tahun berjalan belum lengkap, dan tampil lagi 60 hari sebelum tahun ajaran baru (`PREP_WINDOW_DAYS`).

### 6.3 Tambahan tampilan

- **Pesan setelah pindah halaman** (`src/lib/flash.ts`): aksi yang berpindah halaman menampilkan pesan di halaman tujuan, yang menyebut apa yang terjadi (nama, kelas, tanggal, langkah berikutnya).
- Tombol impor menyebut jumlah siswa dari pratinjau ("Impor 3 siswa").
- Menyimpan siswa, mengubah statusnya, dan mengembalikannya ke Aktif kembali ke halaman siswa itu dengan pesan.
- Menonaktifkan atau mengaktifkan lagi jadwal kembali ke daftar jadwal kelas itu dengan pesan.
- Halaman ubah mapel yang sudah dipakai jadwal menjelaskan kenapa mapel itu tidak bisa dihapus dan apa gantinya.
- Di riwayat kelas, kelas yang baru dimulai di masa depan bertanda **Akan datang**.
- Daftar jadwal yang kosong menyebut kelas atau guru yang difilter beserta semesternya, dengan tautan **Tambah jadwal**.

### 6.4 Hasil pemeriksaan (3 Desember 2026)

| Pemeriksaan | Hasil |
|---|---|
| `npm run lint` | Bersih |
| `npx tsc --noEmit -p .` | Tanpa error |
| `npm test` | 144 unit test lulus |
| `npx playwright test` | 144 tes otomatis lulus (desktop dan HP), termasuk 9 tes baru di `e2e/19-iterasi-4-data-master.spec.ts` |
