# Sistem Absensi Digital Siswa SMK Putra Perdana Indonesia

Aplikasi web untuk mencatat kehadiran siswa dengan **QR Code** dan **validasi lokasi GPS**, pengganti mesin fingerprint sekolah. Disusun dari dokumen SRS Kelompok 7, mata kuliah Pengembangan Perangkat Lunak, Universitas Esa Unggul.

Rencana, pekerjaan, keputusan, aturan absensi, dan panduan uji ada di folder [`docs/`](docs/README.md). Isi setiap folder project dijelaskan di [`docs/7-struktur-folder.md`](docs/7-struktur-folder.md).

## Peran Pengguna

| Peran | Kegunaan |
|---|---|
| Admin (TU) | Mengelola data master, akun, jadwal, kalender, lokasi sekolah, pengaturan, dan laporan |
| Guru | Membuka sesi absensi (QR Code), memantau kehadiran, absen manual jika QR bermasalah |
| Wali kelas | Guru yang memantau rekap kelasnya, mengonfirmasi izin/sakit, dan membuat dispensasi |
| Guru BK | Melihat kehadiran semua kelas, siswa perlu perhatian, dan catatan tindak lanjut |
| Siswa | Absen masuk dan selesai dengan scan QR + GPS, mengajukan izin/sakit, melihat riwayat |
| Orang Tua | Memantau riwayat kehadiran anak |

## Teknologi

SvelteKit 3 + Svelte 5 + TypeScript (dijalankan dengan Bun, `adapter-node`), Tailwind CSS + shadcn-svelte, PostgreSQL, Drizzle ORM `1.0.0-rc.6`, Zod, `jose` + `argon2` untuk login, `qrcode` dan `html5-qrcode`, `pino`.

## Cara Menjalankan

Ada dua cara:

- **Semua di Docker**: untuk uji di HP, uji bersama, demo, atau server. Database, aplikasi, dan tunnel HTTPS menyala dengan satu perintah. Cukup Docker dan Git, Bun tidak perlu dipasang.
- **Development di laptop**: untuk mengubah kode. Prasyarat: [Bun](https://bun.sh/) **1.4 ke atas**, [Docker](https://www.docker.com/) dengan Docker Compose (atau Podman) untuk database, dan Git. [Node.js](https://nodejs.org/) **22.17 ke atas** hanya dibutuhkan untuk tes Playwright (`bun run test:e2e`).

Setelah clone, pilih langkah 2a untuk Docker atau 2b untuk development.

### 1. Clone repository

```bash
git clone https://github.com/LuqmanSyah/ppl-absensi-smk.git absensi-smk
cd absensi-smk
```

### 2a. Semua di Docker

Dari folder proyek, jalankan satu perintah ini. **Tidak perlu membuat `.env`.**

```bash
docker compose up -d --build
```

Docker menyiapkan PostgreSQL, kunci login, migrasi dan akun contoh, lalu menjalankan aplikasi dengan Bun. Begitu aplikasi siap, Cloudflare Quick Tunnel otomatis menyala. Build pertama bisa memakan waktu beberapa menit.

Untuk melihat alamat HTTPS, buka log container `absensi-tunnel` di Docker Desktop atau jalankan `docker compose logs tunnel`. Buka alamat **`https://....trycloudflare.com`** terbaru di laptop maupun HP. Jika browser belum menemukan alamat baru, tunggu sekitar satu menit lalu muat ulang. Port aplikasi tidak dibuka di `localhost`. Akun contoh ada di tabel langkah 5.

- **Selama tunnel menyala, aplikasi bisa diakses dari internet.** Gunakan data contoh untuk demo. Setelah selesai, jalankan `docker compose stop tunnel` untuk menutup akses internet atau `docker compose down` untuk mematikan semuanya.
- Alamat berganti setiap kali tunnel dinyalakan. Setelah komputer restart, database dan aplikasi ikut menyala, tetapi tunnel tetap mati. Jalankan kembali `docker compose up -d --build` saat akan menguji.
- Di Bash, `./scripts/tunnel-url.sh` menampilkan alamat terbaru. Jika Bun terpasang, `bun run docker:up` menjalankan Compose sekaligus menampilkan alamatnya.

**Pengaturan opsional.** Docker menyimpan kunci login acak di volume `auth` dan data PostgreSQL di `pgdata`. Keduanya tetap ada setelah `docker compose down` atau build ulang. Opsi `down -v` menghapus kedua volume. Database dan folder `uploads/` dipakai bersama dengan development lokal.

Jika `AUTH_SECRET` di environment atau `.env` terisi, Docker memakai kunci itu (minimal 32 karakter). Jika kosong, Docker memakai kunci otomatis. Mengganti kunci membuat pengguna perlu login ulang. Untuk melewati pembuatan akun contoh, isi `SEED=0` di `.env`. Akun yang sudah ada tetap tersimpan.

### 2b. Development di laptop — siapkan `.env`

```bash
cp .env.example .env
openssl rand -base64 32
```

Tempel hasil perintah kedua ke `AUTH_SECRET` di `.env`. Tanpa `openssl` (misalnya di Windows), pakai `bun -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.

Penjelasan setiap variabel ada di [`.env.example`](.env.example). Jangan commit file `.env`.

### 3. Jalankan database

```bash
docker compose up -d db
```

Di Linux dengan Podman (misalnya Fedora): `podman compose up -d db`.

### 4. Pasang dependensi

```bash
bun install
```

### 5. Siapkan database

```bash
bun run db:migrate
bun run db:seed
```

Akun hasil seed, password semua akun `password123` (**hanya untuk development**):

| Peran | Username |
|---|---|
| Admin/TU | `admin` |
| Guru | `guru1` (wali kelas XI RPL 1), `guru2` (wali kelas XI RPL 2) |
| Guru BK | `bk1` |
| Orang Tua | `ortu1`, `ortu2` |
| Siswa | `2024001` sampai `2024006` |

### 6. Jalankan aplikasi

**Development**, buka [http://localhost:5173](http://localhost:5173):

```bash
bun run dev
```

Jangan jalankan dua dev server sekaligus. Di Linux, RAM dev server bisa dibatasi supaya PC tidak ikut macet:

```bash
systemd-run --user --scope -p MemoryMax=4G -p MemorySwapMax=0 bun run dev
```

**Production tanpa Docker** (jika tidak memakai langkah 2a):

Windows (PowerShell):

```powershell
bun run build
$env:PORT="3000"; $env:ORIGIN="http://localhost:3000"; bun run start
```

macOS dan Linux:

```bash
bun run build
PORT=3000 ORIGIN=http://localhost:3000 bun run start
```

- `ORIGIN` wajib sama dengan alamat yang dibuka di browser. Tanpa itu semua form ditolak.
- Kamera, GPS, dan cookie login di HP hanya jalan lewat **HTTPS** atau `localhost`. Untuk uji di HP, cara termudah adalah langkah 2a (semua di Docker). Cara manual dengan tunnel sendiri ada di [`docs/pengujian/panduan-uji.md`](docs/pengujian/panduan-uji.md) bagian 7.

## Perintah Penting

| Perintah | Fungsi |
|---|---|
| `bun run dev` | Server development |
| `bun run build`, `bun run start` | Build dan jalankan production (butuh `ORIGIN`) |
| `bun run check` | Pemeriksaan tipe (svelte-check) |
| `bun run lint` / `bun run format` | Memeriksa / merapikan format dan kode |
| `bun run test` | Unit test dengan `bun test` (file `*.test.ts` di samping kodenya). Jangan `bun test` tanpa `src`: file Playwright di `e2e/` ikut terbaca |
| `bun run test:e2e` | Tes end-to-end Playwright |
| `bun run db:migrate` | Menjalankan migrasi yang belum dijalankan |
| `bun run db:seed` | Mengisi data contoh. Aman dijalankan ulang |
| `bun run db:seed:demo` | Menambah data demo dalam jumlah besar setelah `db:seed`: 12 guru, 10 kelas berisi 24 siswa, jadwal seminggu, riwayat absen 4 minggu, izin, dan catatan BK. Hanya sekali; untuk mengulang, `db:reset` dulu |
| `bun run db:reset` | Membuat ulang database dari nol. **Semua data hilang** |
| `bun run db:generate` | Membuat migrasi dari perubahan `schema.ts` |
| `bun run db:check-schema` | Memastikan skema Drizzle sama dengan database |
| `bun run db:backup` | Backup database dan lampiran izin ke `backups/` |
| `bunx drizzle-kit studio` | Melihat isi database |

## Pengujian

```bash
bunx playwright install chromium   # sekali saja
bun run test:e2e                  # sekitar 1-2 menit termasuk build
bun run test:e2e:ui               # mode interaktif
bun run test:e2e:report           # laporan hasil terakhir
```

Tes E2E memakai database terpisah `absensi_e2e` dan port `3200`, jadi database dan server development tidak tersentuh. Tes absensi dilewati otomatis antara pukul 22:50 dan 00:20 WIB. Jalankan sebelum membuat Pull Request, dan tambahkan tes di `e2e/` untuk fitur baru.

Uji manual per peran: [`docs/pengujian/panduan-uji.md`](docs/pengujian/panduan-uji.md) dan [`docs/pengujian/daftar-menu.md`](docs/pengujian/daftar-menu.md).

## Mengubah Struktur Database

1. Ubah `src/lib/server/schema.ts`.
2. Buat migrasi: `bun run db:generate -- --name <nama-perubahan>`.
3. Baca `migration.sql` yang dibuat, terutama jika ada kolom atau tabel yang dihapus.
4. Jalankan: `bun run db:migrate`.
5. Commit folder migrasi bersama `schema.ts`. Anggota tim menjalankan `bun run db:migrate` setelah pull.
6. Perbarui [`docs/5-database.md`](docs/5-database.md).

Aturan yang tidak bisa ditulis di skema (misalnya EXCLUDE) ditulis di migrasi kosong: `bun run db:generate -- --custom --name <nama>`. **Migrasi yang sudah dijalankan jangan diubah atau diganti namanya.**

## Catatan untuk Programmer

Sebelum menulis kode, baca [`docs/6-catatan-programmer.md`](docs/6-catatan-programmer.md): aturan kerja dan jebakan SvelteKit 3, Svelte 5, dan Drizzle 1.0 yang sudah ditemui. Banyak contoh di internet masih untuk versi lama dan tidak jalan di sini.

## Backup

```bash
bun run db:backup                                 # 14 backup terakhir disimpan
pg_restore --clean --no-owner -d "$DATABASE_URL" backups/absensi-YYYYMMDD-HHMMSS.dump
tar -xzf backups/lampiran-YYYYMMDD-HHMMSS.tar.gz -C .
```

Skrip backup butuh bash: di Windows jalankan lewat Git Bash atau WSL. Atur `BACKUP_DIR` dan `KEEP` untuk mengubah folder dan jumlah backup. Di server, jadwalkan lewat cron, dan simpan salinannya di tempat lain.

## Pemecahan Masalah

| Masalah | Solusi |
|---|---|
| Port 5432 sudah dipakai | Isi `DB_PORT=5433` di `.env` dan ubah port di `DATABASE_URL` menjadi 5433, lalu `docker compose up -d db` |
| `DATABASE_URL belum diisi` | Pastikan `.env` ada di folder utama |
| `password authentication failed for user "absensi"` | Cek dulu `docker exec -it absensi-db psql -U absensi -d absensi -c "select 1"`. Jika berhasil, port 5432 dijawab PostgreSQL lain (biasanya PostgreSQL yang terpasang di Windows/WSL): matikan PostgreSQL itu, atau pakai port 5433 seperti baris di atas. Jika gagal, volume database dibuat dengan password lain: jalankan `docker compose down -v` (data database terhapus), lalu `docker compose up -d db` dan `bun run db:migrate`. Pastikan juga password di `DATABASE_URL` sama dengan `POSTGRES_PASSWORD` |
| "Cross-site POST form submissions are forbidden" | `ORIGIN` kosong atau berbeda dengan alamat di browser, lihat langkah 6 |
| Kamera atau lokasi tidak muncul di HP | Harus lewat HTTPS atau `localhost`, dan izin kamera/lokasi diizinkan |
| Upload lampiran atau impor siswa menampilkan halaman error | Tambahkan `BODY_SIZE_LIMIT=3M` di `.env` (hanya untuk `bun run start`) |
| `bun: command not found` | Pasang Bun dari [bun.sh](https://bun.sh/), lalu buka terminal baru |
| `bun run test:e2e` menolak versi Node.js | Playwright masih memakai Node.js: pasang Node.js 22.17 ke atas |
| Alamat tunnel tidak bisa dibuka | `docker compose ps` untuk melihat container yang mati, lalu `docker compose logs app` atau `docker compose logs tunnel` |
| `db:check-schema` menyebut skema berbeda | Jalankan `bun run db:generate` lalu `bun run db:migrate` |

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
