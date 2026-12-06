# Sistem Absensi Digital Siswa SMK Putra Perdana Indonesia

Aplikasi web untuk mencatat kehadiran siswa menggunakan **QR Code** dan **validasi lokasi GPS**. Proyek ini disusun berdasarkan dokumen SRS (IEEE 830) Kelompok 7, mata kuliah Pengembangan Perangkat Lunak, Universitas Esa Unggul.

## Latar Belakang

Mesin fingerprint di sekolah sering gagal membaca sidik jari dan pemantauan kehadiran masih dilakukan secara manual. Sistem ini menggantikannya dengan absensi berbasis web yang:

- mencatat jam masuk dan pulang secara real-time,
- membatasi absensi hanya di area sekolah (geofencing),
- menentukan status Hadir atau Terlambat secara otomatis (batas 5 menit),
- menyediakan dashboard dan rekap kehadiran untuk sekolah dan orang tua.

## Peran Pengguna

| Peran | Kegunaan |
|---|---|
| Admin (TU) | Mengelola data siswa, akun, jadwal, wali kelas, kalender sekolah, lokasi sekolah, pengaturan, dan melihat laporan. Cadangan konfirmasi izin |
| Guru | Membuka sesi absensi (membuat QR Code), memantau kehadiran, absen manual jika QR bermasalah. Wali kelas juga membuat dispensasi untuk siswa kelasnya |
| Wali kelas (guru) | Guru yang ditetapkan Admin sebagai wali kelas: memantau rekap kelasnya dan mengonfirmasi izin/sakit siswanya |
| Guru BK | Melihat kehadiran semua kelas (tanpa mengubah data), daftar siswa perlu perhatian, dan catatan tindak lanjut |
| Siswa | Check-in dan check-out dengan scan QR + GPS, mengajukan izin atau sakit, melihat riwayat |
| Orang Tua | Memantau riwayat kehadiran anak |

## Fitur Utama

Status pengerjaan mengikuti rencana sprint di bawah. Centang diperbarui seiring pengembangan.

- [x] Login akun individual dengan pembatasan hak akses per peran
- [x] Kelola data master (siswa, akun, jadwal, lokasi sekolah)
- [x] Guru membuka sesi absensi dan menampilkan QR Code
- [x] Siswa check-in/check-out dengan scan QR dan GPS
- [x] Validasi jadwal, waktu server, lokasi (radius dan akurasi GPS), serta duplikasi
- [x] Status Hadir/Terlambat otomatis (batas 5 menit)
- [x] Pengajuan izin atau sakit dengan konfirmasi
- [x] Dashboard kehadiran real-time dan rekap laporan
- [x] Absen selesai pelajaran (validasi lokasi menjelang akhir pelajaran, pengganti deteksi keluar area berkala)
- [x] Pencatatan aktivitas pengguna (audit log)

Tambahan dari masukan dosen penguji (lihat [`docs/arsip/masukan-dosen.md`](docs/arsip/masukan-dosen.md)):

- [x] Absen manual oleh guru saat QR Code, HP, kamera, atau GPS siswa bermasalah (dengan alasan, tanda "Manual", dan audit log)
- [x] Wali kelas: rekap kehadiran kelas dan konfirmasi izin/sakit siswanya (Admin TU tetap bisa sebagai cadangan)
- [x] Guru BK: daftar siswa perlu perhatian (sering alpa/terlambat) dan catatan tindak lanjut
- [x] Dispensasi untuk siswa yang mengikuti kegiatan sekolah (lomba, OSIS, paskibra, PKL)
- [x] Kalender sekolah (hari libur dan kegiatan) dan sesi absensi kegiatan dengan lokasi opsional

Tambahan dari hasil uji tim (lihat [`docs/arsip/perbaikan-hasil-uji.md`](docs/arsip/perbaikan-hasil-uji.md)):

- [x] Ganti password sendiri untuk semua peran (menu **Ganti password** di header)
- [x] Impor siswa per kelas dengan template CSV dan pratinjau. Password awal = NIS, wajib diganti saat login pertama
- [x] Input jam jadwal dengan dropdown dan tombol durasi 1-4 JP (lama 1 JP diatur di Pengaturan)

Iterasi 4 langkah 1, data master (lihat [`docs/arsip/iterasi-4-langkah-1.md`](docs/arsip/iterasi-4-langkah-1.md)):

- [x] Tahun ajaran dan semester. Semester berjalan ditentukan otomatis dari tanggal dan tampil di header admin
- [x] Jurusan, kelas, dan wali kelas per tahun ajaran, termasuk tambah beberapa kelas sekaligus
- [x] Mata pelajaran dipilih dari daftar, tanpa nama kembar
- [x] Riwayat kelas siswa: pindah kelas, pindah sekolah/keluar/lulus, dan NISN. Rekap lama tidak berubah saat siswa pindah atau naik kelas
- [x] Kenaikan kelas dan kelulusan per kelas, dengan pratinjau dan bisa dibatalkan sebelum tahun ajaran baru dimulai
- [x] Jadwal per semester: salin dari semester lain dengan pratinjau, dan jadwal yang sudah dipakai dinonaktifkan, bukan dihapus
- [x] Kalender sekolah: kelas yang terdampak dicentang dari daftar per tingkat
- [x] Kartu "Persiapan tahun ajaran" di dashboard admin
- [x] Teks isian minimal 16px dan tombol minimal 44px di halaman HP, agar nyaman untuk semua umur

Iterasi 4 langkah 4, alur izin (lihat `docs/2-pekerjaan.md` I4-16):

- [x] Lampiran surat izin dan surat dokter (foto atau PDF, maksimal 2 MB). Foto dikecilkan di HP, bisa disusulkan atau diganti selama izin belum dikonfirmasi. Wajib untuk sakit 5 hari sekolah atau lebih. File dihapus otomatis setelah masa simpan (awalnya sampai akhir semester berikutnya)

## Tech Stack

| Lapisan | Teknologi |
|---|---|
| Framework | SvelteKit 3 + Svelte 5 + TypeScript, dijalankan dengan Node.js (`adapter-node`) |
| UI | Tailwind CSS + shadcn-svelte |
| Database | PostgreSQL |
| ORM | Drizzle ORM `1.0.0-rc.6` (driver `pg`) |
| Validasi | Zod |
| Autentikasi | Sesi JWT dengan `jose`, hash password dengan `argon2` |
| QR Code | `qrcode` (generate), `html5-qrcode` (scan) |
| Logging | `pino` |

Sampai 6 Desember 2026 aplikasi ini dibangun dengan Next.js dan Prisma. Alasan dan catatan pemindahannya ada di [`docs/6-migrasi-sveltekit.md`](docs/6-migrasi-sveltekit.md), dan keputusannya D-16 di [`docs/3-keputusan.md`](docs/3-keputusan.md).

## Prasyarat

Pastikan sudah terpasang:

- [Node.js](https://nodejs.org/) versi **22.17 ke atas** (cek dengan `node --version`)
- [Docker](https://www.docker.com/) dengan Docker Compose (untuk database lokal)
- [Git](https://git-scm.com/)

## Cara Menjalankan

### 1. Clone repository

```bash
git clone https://github.com/<username>/absensi-smk.git
cd absensi-smk
```

### 2. Siapkan environment

```bash
cp .env.example .env
```

Lalu buka `.env` dan isi `AUTH_SECRET` dengan string acak:

```bash
openssl rand -base64 32
```

Alternatif jika `openssl` tidak tersedia:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 3. Jalankan database

```bash
docker compose up -d
docker compose ps        # tunggu sampai status healthy
```

> Pengguna Podman (misalnya Fedora) bisa mengganti `docker compose` dengan `podman compose`.

### 4. Pasang dependensi

```bash
npm install
```

Peringatan npm tentang skrip pemasangan `argon2` dan `esbuild` boleh diabaikan. Keduanya sudah membawa file jadi.

### 5. Siapkan database

```bash
npm run db:migrate   # membuat struktur database dari migrasi di folder drizzle/
npm run db:seed      # mengisi data contoh untuk development
```

**Database dibuat dengan Prisma, sebelum 6 Desember 2026?** `npm run db:migrate` akan gagal dengan pesan `type "AttendanceMethod" already exists`. Pilih salah satu:

- `npm run db:reset`: menghapus semua isi database, lalu membuatnya ulang dari migrasi dan seed. Paling sederhana untuk database di laptop.
- `npm run db:baseline`: isi database tetap. Migrasi yang setara dengan migrasi Prisma lama hanya ditandai sudah dijalankan. Untuk database yang isinya tidak boleh hilang, misalnya di hosting. Backup dulu dengan `npm run db:backup`.

Seed membuat tahun ajaran yang memuat tanggal hari ini (1 Juli sampai 30 Juni), lengkap dengan jurusan, kelas, mapel, dan jadwal contoh di semester berjalan.

Akun hasil seed (password semua akun: `password123`, **hanya untuk development**):

| Peran | Username |
|---|---|
| Admin/TU | `admin` |
| Guru | `guru1` (wali kelas XI RPL 1), `guru2` (wali kelas XI RPL 2) |
| Guru BK | `bk1` |
| Orang Tua | `ortu1`, `ortu2` |
| Siswa | `2024001` sampai `2024006` (NIS) |

Seed aman dijalankan ulang: data yang sudah ada tidak diubah.

### 6. Jalankan aplikasi

**Mode development** (satu programmer, berubah otomatis saat kode disimpan):

```bash
systemd-run --user --scope -p MemoryMax=4G -p MemorySwapMax=0 npm run dev
```

Buka [http://localhost:5173](http://localhost:5173).

- `systemd-run` membatasi RAM dev server, supaya jika RAM habis hanya dev server yang mati, bukan seluruh PC. Di Windows dan macOS cukup `npm run dev`.
- Jangan jalankan dua dev server sekaligus.
- Jika dev server dibuka lewat tunnel HTTPS, isi `APP_URL` di `.env` dengan alamat tunnel. Tanpa itu, QR Code sesi berisi alamat `http://`, bukan `https://`.

**Mode production** (uji bersama, uji di HP, dan demo):

```bash
npm run build
PORT=3000 ORIGIN=http://localhost:3000 npm start
```

Di PowerShell (Windows):

```powershell
npm run build
$env:PORT="3000"; $env:ORIGIN="http://localhost:3000"; npm start
```

- **`ORIGIN` wajib diisi** dengan alamat yang dibuka di browser. Tanpa itu, semua form ditolak dengan pesan _"Cross-site POST form submissions are forbidden"_.
- **Lewat tunnel HTTPS** (uji di HP), jalankan tunnel dulu, lalu isi `ORIGIN` dengan alamat tunnel, misalnya `ORIGIN=https://contoh.trycloudflare.com`.
- Di mode production, cookie login hanya dikirim lewat HTTPS atau `localhost`. Jadi dari HP harus lewat tunnel, bukan alamat IP lokal.

> **Penting:** kamera (scan QR) dan GPS hanya bisa diakses browser lewat **HTTPS** atau `localhost`. Untuk mencoba dari HP, gunakan tunnel HTTPS (misalnya Cloudflare Tunnel atau ngrok), bukan alamat IP lokal biasa.

## Variabel Environment

| Variabel | Keterangan | Contoh |
|---|---|---|
| `DATABASE_URL` | Connection string PostgreSQL | `postgresql://absensi:absensi@localhost:5432/absensi` |
| `AUTH_SECRET` | Kunci rahasia penandatangan sesi/JWT | hasil `openssl rand -base64 32` |
| `APP_TIMEZONE` | Zona waktu sekolah untuk perhitungan keterlambatan | `Asia/Jakarta` |
| `APP_URL` | Opsional. Alamat aplikasi yang ditulis di QR Code. Kosongkan untuk memakai alamat yang sedang dibuka | `https://absensi.contoh.id` |
| `LATE_AFTER_MINUTES` | Opsional. Batas menit sebelum siswa dianggap Terlambat | `5` |
| `MAX_GPS_ACCURACY_M` | Opsional. Akurasi GPS terburuk yang diterima (meter) | `50` |
| `OPEN_SESSION_EARLY_MINUTES` | Opsional. Guru boleh membuka sesi N menit sebelum jam mulai | `15` |
| `CHECKOUT_AFTER_PERCENT` | Opsional. Absen selesai dibuka setelah sekian persen durasi pelajaran | `66.67` |
| `CHECKOUT_GRACE_MINUTES` | Opsional. Absen selesai masih diterima N menit setelah jam pelajaran berakhir | `10` |
| `LOGIN_MAX_ATTEMPTS`, `LOGIN_LOCK_MINUTES` | Opsional. Username dikunci sementara setelah sekian kali password salah dalam sekian menit | `5`, `15` |
| `BODY_SIZE_LIMIT` | Batas ukuran kiriman form di mode production. Harus cukup untuk lampiran izin (2 MB) dan file impor siswa (512 KB) | `3M` |
| `UPLOAD_DIR` | Opsional. Folder lampiran surat izin, di luar `static/`. Di hosting, pastikan folder ini tidak hilang saat aplikasi dipasang ulang | `uploads` |
| `PORT`, `ORIGIN` | Diisi saat `npm start`, bukan di `.env`. Port server dan alamat yang dibuka di browser | `3000`, `http://localhost:3000` |

Jangan pernah meng-commit file `.env`. Gunakan `.env.example` sebagai acuan bagi anggota tim.

## Perintah yang Tersedia

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server development |
| `npm run build` | Build untuk production ke folder `build/` |
| `npm start` | Menjalankan hasil build. Butuh `ORIGIN` (lihat langkah 6) |
| `npm run check` | Pemeriksaan tipe TypeScript dan Svelte (svelte-check) |
| `npm run lint` | Pemeriksaan format (Prettier) dan kode (ESLint) |
| `npm run format` | Merapikan format kode |
| `npm test` | Menjalankan unit test (Haversine, status Terlambat, jendela absen selesai, zona waktu, rekap/alpa, kalender, riwayat kelas, kenaikan kelas, salin jadwal) |
| `npm run test:e2e` | Menjalankan pengujian end-to-end (lihat bagian Pengujian) |
| `npm run db:migrate` | Menjalankan migrasi di `drizzle/` yang belum dijalankan |
| `npm run db:seed` | Mengisi data contoh untuk development |
| `npm run db:reset` | Membuat ulang database dari nol, lalu migrasi dan seed. **Semua data hilang.** Menolak jalan di production |
| `npm run db:baseline` | Menandai migrasi sudah dijalankan di database lama buatan Prisma, tanpa mengubah isinya |
| `npm run db:generate` | Membuat migrasi baru dari perubahan di `src/lib/server/schema.ts` (lihat Mengubah Struktur Database) |
| `npm run db:check-schema` | Memastikan skema Drizzle sama dengan database. Hanya membaca |
| `npm run db:backup` | Membuat backup database ke folder `backups/` (lihat bagian Backup) |
| `npx drizzle-kit studio` | Membuka antarmuka untuk melihat isi database |
| `docker compose up -d` | Menjalankan PostgreSQL |
| `docker compose down` | Menghentikan PostgreSQL (data tetap aman) |
| `docker compose down -v` | Menghentikan dan menghapus data database |

## Pengujian

### Unit test

```bash
npm test
```

Menguji fungsi murni tanpa database: rumus Haversine dan validasi lokasi, penentuan Hadir/Terlambat, jendela waktu membuka sesi, konversi zona waktu, perhitungan rekap (alpa, dispensasi, absen manual, siswa perlu perhatian, siswa yang pindah kelas), validasi kalender sekolah, riwayat kelas (pindah kelas dan keluar), usulan kenaikan kelas, serta rencana salin jadwal dan pengecekan bentrok. Memakai test runner bawaan Node.js (`node:test`). File tes berada di samping kodenya dengan akhiran `.test.ts`.

### Pengujian end-to-end (E2E) otomatis

Pengujian E2E memakai [Playwright](https://playwright.dev/). Playwright membuka browser sungguhan, login, mengisi form, dan mengklik tombol seperti pengguna, lalu memeriksa hasilnya. Sebagian skenarionya berasal dari panduan uji lama per sprint di folder `docs/arsip/` (nomor uji seperti `L-01` dan `D-03` tercantum di nama tes).

Persiapan satu kali (mengunduh browser Chromium, sekitar 120 MB):

```bash
npx playwright install chromium
```

Menjalankan tes (pastikan database Docker/Podman sudah berjalan):

```bash
npm run test:e2e           # semua tes, sekitar 1-2 menit termasuk build
npm run test:e2e:ui        # mode interaktif, bisa melihat browser langkah demi langkah
npm run test:e2e:report    # membuka laporan HTML hasil terakhir
npx playwright test e2e/04-students.spec.ts   # hanya satu file
```

Yang terjadi saat tes dijalankan:
- Database terpisah `absensi_e2e` dibuat ulang dari nol (migrasi + seed). **Database development `absensi` tidak tersentuh.**
- Aplikasi di-build lalu dijalankan di port `3200`, jadi `npm run dev` (port 5173) atau `npm start` di port 3000 boleh tetap menyala.
- Tes berjalan di layar desktop, dan `e2e/mobile.spec.ts` di layar HP (Pixel 7).
- Tes membuat kelas uji sendiri (misalnya `XII E2E`) di tahun ajaran seed, lengkap dengan siswa dan riwayat kelasnya. Tes absensi memakai jadwal yang sedang berlangsung dan memalsukan posisi GPS browser. Tes iterasi 4 (`e2e/19-iterasi-4-data-master.spec.ts`) juga membuat tahun ajaran berikutnya untuk menguji kenaikan kelas. Karena bergantung pada jam, tes absensi dilewati otomatis antara pukul 22:50 dan 00:20 WIB.
- Jika ada yang gagal, screenshot dan rekaman langkah tersimpan di `test-results/`. Buka dengan `npm run test:e2e:report`.

Jalankan `npm run test:e2e` sebelum membuat Pull Request. Saat menambah fitur baru, tambahkan juga tesnya di folder `e2e/`.

### Panduan pengujian lengkap

Untuk uji manual semua fitur, termasuk data uji dan hasil yang diharapkan, buka [`docs/pengujian/panduan-uji.md`](docs/pengujian/panduan-uji.md). Panduan ini berisi satu checklist sederhana per peran, termasuk cek kecocokan angka di dashboard. Hasil uji disimpan per putaran di `docs/pengujian/hasil/`.

Panduan uji lama per sprint ada di [`docs/arsip/`](docs/arsip/) (`uji-sprint-1.md` sampai `uji-sprint-3.md` dan `uji-masukan-dosen.md`), hanya sebagai catatan sejarah.

Sebaiknya uji manual dilakukan oleh anggota selain pembuat fitur. Uji manual juga penting untuk menilai tampilan dan kenyamanan pemakaian di HP sungguhan, karena hal itu tidak bisa dinilai oleh tes otomatis.

## Backup dan Pemeliharaan

**Backup database** (NFR-04):

```bash
npm run db:backup                          # simpan ke ./backups, 14 backup terakhir disimpan
BACKUP_DIR=/mnt/backup KEEP=30 npm run db:backup
```

Skrip memakai `pg_dump` jika terpasang, atau menjalankannya di dalam container `absensi-db` (Docker/Podman). Folder lampiran izin (`UPLOAD_DIR`) ikut disimpan sebagai `lampiran-YYYYMMDD-HHMMSS.tar.gz`. Untuk memulihkan:

```bash
pg_restore --clean --no-owner -d "$DATABASE_URL" backups/absensi-YYYYMMDD-HHMMSS.dump
tar -xzf backups/lampiran-YYYYMMDD-HHMMSS.tar.gz -C .   # lampiran, jika UPLOAD_DIR=uploads
```

**Lampiran izin** dihapus otomatis sekali sehari setelah masa simpannya berakhir (diatur di menu **Pengaturan**, beserta tombol **Bersihkan sekarang**). Backup lama masih berisi file yang sudah dihapus sampai backup itu terhapus oleh rotasi `KEEP`.

Contoh jadwal backup harian dengan `crontab -e` di server:

```cron
0 2 * * * cd /path/ke/absensi-smk && npm run db:backup >> backups/backup.log 2>&1
```

Simpan salinan backup di tempat lain (misalnya Google Drive atau server lain), bukan hanya di server yang sama.

**Memasang aplikasi di HP (PWA):** buka aplikasi lewat HTTPS di Chrome Android, lalu menu ⋮ → **Tambahkan ke layar utama** / **Instal aplikasi**. Di iPhone: Safari → tombol Bagikan → **Tambah ke Layar Utama**.

## Struktur Folder

```text
absensi-smk/
├── src/
│   ├── hooks.server.ts      # Membaca sesi login di setiap request, mengalihkan ke /login
│   ├── routes/              # Halaman: alamat sama dengan nama folder, misalnya routes/admin/kelas = /admin/kelas
│   └── lib/
│       ├── server/          # Hanya jalan di server: skema database (schema.ts), login, audit log, query
│       ├── components/      # Komponen tampilan (ui/ dari shadcn-svelte)
│       └── ...              # Aturan absensi, validasi, waktu, dan lainnya (bisa dipakai server dan browser)
├── drizzle/                 # Migrasi database, satu folder per perubahan
├── static/                  # Ikon, favicon, manifest PWA
├── scripts/                 # Seed, reset, baseline, backup database, pemeriksa skema, skrip ukur
├── e2e/                     # Pengujian end-to-end (Playwright)
├── docs/                    # Rencana, pekerjaan, keputusan, riset, database, panduan uji (mulai dari docs/README.md)
├── drizzle.config.ts        # Konfigurasi drizzle-kit
├── vite.config.ts           # Konfigurasi SvelteKit dan Vite
├── docker-compose.yml       # PostgreSQL lokal
├── .env.example
└── README.md
```

## Mengubah Struktur Database

1. Ubah `src/lib/server/schema.ts`.
2. Buat migrasinya: `npm run db:generate -- --name <nama-perubahan>`. Hasilnya folder baru di `drizzle/`.
3. Baca `migration.sql` di folder itu. Pastikan isinya sesuai maksud, terutama jika ada kolom atau tabel yang dihapus.
4. Jalankan di database sendiri: `npm run db:migrate`.
5. Commit folder migrasi itu bersama perubahan `schema.ts`, lalu umumkan ke tim. Anggota tim menjalankan `npm run db:migrate` setelah pull.
6. Perbarui [`docs/5-database.md`](docs/5-database.md).

Aturan yang tidak bisa ditulis di skema (misalnya EXCLUDE) ditulis manual di migrasi kosong dari `npm run db:generate -- --custom --name <nama>`.

Migrasi yang belum dijalankan di database mana pun boleh dihapus foldernya, lalu dibuat ulang dengan `db:generate`. **Migrasi yang sudah dijalankan jangan diubah atau diganti namanya.** Drizzle mengenali migrasi dari nama foldernya, jadi folder yang namanya berubah dijalankan lagi, dan isi yang diubah tidak ikut ke database yang sudah menjalankannya.

## Catatan untuk Programmer

- Banyak contoh di internet masih untuk SvelteKit 2 atau Svelte 4. Daftar perbedaan yang sudah ditemui ada di [`docs/6-migrasi-sveltekit.md`](docs/6-migrasi-sveltekit.md) bagian 11.
- Import dari `src/lib` ditulis `#lib/...` **lengkap dengan `.js`**, misalnya `import { db } from "#lib/server/db.js"`, walaupun filenya `.ts`.
- Setiap `load` dan action memanggil `requireRole(locals, ...)` sendiri. Pemeriksaan di layout tidak melindungi action.
- Ikon diimpor satu per satu, misalnya `import Eye from "@lucide/svelte/icons/eye"`, supaya dev server lebih ringan.
- Judul tab browser diisi lewat `load` di `+page.ts` (`{ title: "Masuk" }`), bukan `<svelte:head>` di setiap halaman.
- Tautan dan tombol form yang meniru tampilan aplikasi lama memakai `legacyButtonVariants`, termasuk bug lamanya (lihat `docs/6-migrasi-sveltekit.md` bagian 9). Untuk tombol baru, pakai `<Button>`.
- Pasang ekstensi VS Code **Svelte for VS Code** (`svelte.svelte-vscode`). Tanpa ekstensi ini, file `.svelte` tidak diwarnai dan error tipe tidak muncul di editor.

## Aturan Bisnis Penting

- Semua waktu kehadiran ditentukan dari **waktu server**, bukan dari perangkat pengguna.
- Absensi ditolak jika di luar radius sekolah atau akurasi GPS terlalu rendah.
- Siswa dianggap **Terlambat** jika check-in melewati 5 menit dari waktu mulai sesi.
- Siswa melakukan **absen selesai** dengan scan QR yang sama setelah 2/3 jam pelajaran berlalu (sampai 10 menit setelah pelajaran berakhir). Siswa yang hadir tetapi tidak absen selesai tetap dihitung hadir, dengan tanda "Tidak absen selesai" di laporan.
- Semua validasi (token QR, jadwal, lokasi, duplikasi) dilakukan di sisi server.
- **Alpa** dihitung saat menyusun laporan: siswa tidak absen pada sesi pelajaran yang sudah berakhir dan tidak punya izin/sakit/dispensasi yang disetujui. Hari tanpa sesi (libur, tanpa KBM) tidak menghasilkan alpa.
- **Absen manual** hanya oleh guru pemilik sesi atau Admin TU, pada hari yang sama dengan sesi, wajib dengan alasan. Ditandai "Manual" di daftar hadir, laporan, dan Excel, serta dicatat di audit log.
- **Izin/sakit** dikonfirmasi wali kelas siswa; Admin TU tetap bisa sebagai cadangan. **Dispensasi** dibuat wali kelas (untuk siswa kelasnya) atau Admin TU (untuk siswa kelas mana pun), langsung berlaku, dan dihitung hadir dalam persentase kehadiran. Wali kelas melihat semua dispensasi kelasnya beserta nama pembuatnya.
- **Password awal** siswa hasil impor CSV adalah NIS-nya. Sampai password diganti, siswa hanya bisa membuka halaman ganti password. Setiap pengguna bisa mengganti password sendiri di `/akun`.
- **Sesi login** memakai JWT tanpa tabel sesi, sehingga mengganti password tidak mengeluarkan perangkat lain yang sudah login. Perangkat itu tetap masuk sampai tokennya habis (paling lama 8 jam). Untuk mengeluarkan seseorang segera, Admin TU menonaktifkan akunnya.
- Pada **hari libur** di kalender sekolah, sesi pelajaran untuk kelas yang terdampak tidak bisa dibuka. **Sesi kegiatan** dibuka guru penanggung jawab dan dicatat terpisah dari rekap pelajaran.
- **Tahun ajaran dan semester berjalan** ditentukan dari tanggal hari ini, tanpa tombol "aktifkan". Jadwal disusun per semester, dan sesi pelajaran hanya bisa dibuka untuk jadwal aktif pada tanggal di dalam semesternya. Satu jadwal hanya punya satu sesi per hari.
- **Kelas siswa** dibaca dari riwayat kelas pada tanggal sesi. Siswa yang pindah kelas di tengah semester tetap tercatat di kelas lamanya untuk tanggal sebelum pindah, sehingga rekap lama tidak berubah. Siswa yang pindah sekolah, keluar, atau lulus tidak lagi dihitung setelah hari terakhirnya, dan riwayat kehadirannya tetap tersimpan.

## Metode dan Rencana Pengembangan

Metode pengembangan: **Agile Scrum** (3 sprint, tiap sprint 2 pertemuan), dilanjutkan dengan perbaikan dari masukan dosen, hasil uji tim, dan iterasi 4.

| Fase | Pertemuan | Cakupan |
|---|---|---|
| Sprint 1 | 8–9 | Akun, login, role, data master |
| Sprint 2 | 10–11 | Absensi QR Code dan GPS, validasi, status, izin/sakit |
| Sprint 3 | 12–13 | Dashboard, rekap, absen selesai, pengujian akhir |
| Masukan dosen, perbaikan hasil uji, iterasi 4 | setelah pengujian | Absen manual, wali kelas, Guru BK, dispensasi, kalender, data master, rekap rapor |
| Presentasi | 14 | Demo dan presentasi |

Rencana lengkap ada di [`docs/1-rencana.md`](docs/1-rencana.md), pekerjaan yang belum selesai di [`docs/2-pekerjaan.md`](docs/2-pekerjaan.md), dan keputusan tim di [`docs/3-keputusan.md`](docs/3-keputusan.md). Pemindahan dari Next.js + Prisma ke SvelteKit + Drizzle (Desember 2026) dicatat di [`docs/6-migrasi-sveltekit.md`](docs/6-migrasi-sveltekit.md).

## Alur Kerja Git (Tim)

- Branch `main` hanya berisi kode yang sudah stabil.
- Setiap fitur dikerjakan di branch terpisah, contoh: `feat/login`, `feat/scan-qr`, `fix/geofence-radius`.
- Gabungkan ke `main` lewat Pull Request dan minta review minimal satu anggota.
- Format pesan commit: `feat: ...`, `fix: ...`, `docs: ...`, `chore: ...`.

## Pemecahan Masalah

**Port 5432 sudah dipakai.** Ubah mapping di `docker-compose.yml` menjadi `"5433:5432"` dan sesuaikan port pada `DATABASE_URL`.

**`DATABASE_URL belum diisi`.** Pastikan file `.env` ada di folder utama (salinan `.env.example`).

**Kamera atau lokasi tidak muncul di HP.** Akses harus lewat HTTPS atau `localhost`, dan izin kamera/lokasi di browser harus diizinkan.

**`npm run db:migrate` gagal dengan `type "AttendanceMethod" already exists`.** Database dibuat dengan Prisma sebelum 6 Desember 2026. Jalankan `npm run db:reset` (data hilang) atau `npm run db:baseline` (data tetap), lihat langkah 5.

**Semua form ditolak dengan "Cross-site POST form submissions are forbidden".** `npm start` dijalankan tanpa `ORIGIN`, atau `ORIGIN` berbeda dengan alamat yang dibuka di browser. Lihat langkah 6.

**Lampiran izin di atas 512 KB atau impor file siswa menampilkan halaman error, bukan pesan "Ukuran ... maksimal ...".** Tambahkan `BODY_SIZE_LIMIT=3M` di `.env` (contohnya di `.env.example`). Hanya berlaku di `npm start`.

**`npm run dev` menolak jalan karena versi Node.js.** SvelteKit 3 butuh Node.js 22.17 ke atas.

**`npm run db:check-schema` menyebut skema berbeda.** Ada perubahan di `schema.ts` yang belum dibuat migrasinya (`npm run db:generate`), atau migrasinya belum dijalankan (`npm run db:migrate`).

## Tim Pengembang (Kelompok 7)

| Nama | NIM |
|---|---|
| Luqman Syahreno | 20240801016 |
| Muhammad Aditya | 20240801234 |
| Angga Aditya Nugraha | 20240801165 |
| Fadhil Afiq Badruzzaman | 20240801119 |
| Rizqi Bagas Wicaksono | 20240801187 |
| Fiery Ardiansyah | 20240801092 |

Dosen Pengampu: Qori Halimatul Hidayah, S.Pd., M.Kom.