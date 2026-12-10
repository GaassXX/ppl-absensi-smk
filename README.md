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

SvelteKit 3 + Svelte 5 + TypeScript (Node.js, `adapter-node`), Tailwind CSS + shadcn-svelte, PostgreSQL, Drizzle ORM `1.0.0-rc.6`, Zod, `jose` + `argon2` untuk login, `qrcode` dan `html5-qrcode`, `pino`.

## Cara Menjalankan

Prasyarat: [Node.js](https://nodejs.org/) **22.17 ke atas**, [Docker](https://www.docker.com/) dengan Docker Compose (atau Podman), dan Git.

### 1. Clone repository

```bash
git clone https://github.com/<username>/absensi-smk.git
cd absensi-smk
```

### 2. Siapkan `.env`

```bash
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Tempel hasil perintah kedua ke `AUTH_SECRET` di `.env`. Di Linux bisa juga pakai `openssl rand -base64 32`.

Penjelasan setiap variabel ada di [`.env.example`](.env.example). Jangan commit file `.env`.

### 3. Jalankan database

```bash
docker compose up -d
```

Di Linux dengan Podman (misalnya Fedora): `podman compose up -d`.

### 4. Pasang dependensi

```bash
npm install
```

Peringatan tentang skrip pemasangan `argon2` dan `esbuild` boleh diabaikan.

### 5. Siapkan database

```bash
npm run db:migrate
npm run db:seed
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
npm run dev
```

Jangan jalankan dua dev server sekaligus. Di Linux, RAM dev server bisa dibatasi supaya PC tidak ikut macet:

```bash
systemd-run --user --scope -p MemoryMax=4G -p MemorySwapMax=0 npm run dev
```

**Production** (uji bersama, uji di HP, demo):

Windows (PowerShell):

```powershell
npm run build
$env:PORT="3000"; $env:ORIGIN="http://localhost:3000"; npm start
```

macOS dan Linux:

```bash
npm run build
PORT=3000 ORIGIN=http://localhost:3000 npm start
```

- `ORIGIN` wajib sama dengan alamat yang dibuka di browser. Tanpa itu semua form ditolak.
- Kamera, GPS, dan cookie login di HP hanya jalan lewat **HTTPS** atau `localhost`. Untuk uji di HP pakai tunnel HTTPS (Cloudflare Tunnel atau ngrok) dan isi `ORIGIN` dengan alamat tunnel. Langkahnya ada di [`docs/pengujian/panduan-uji.md`](docs/pengujian/panduan-uji.md) bagian 7.

## Perintah Penting

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server development |
| `npm run build`, `npm start` | Build dan jalankan production (butuh `ORIGIN`) |
| `npm run check` | Pemeriksaan tipe (svelte-check) |
| `npm run lint` / `npm run format` | Memeriksa / merapikan format dan kode |
| `npm test` | Unit test (`node:test`, file `*.test.ts` di samping kodenya) |
| `npm run test:e2e` | Tes end-to-end Playwright |
| `npm run db:migrate` | Menjalankan migrasi yang belum dijalankan |
| `npm run db:seed` | Mengisi data contoh. Aman dijalankan ulang |
| `npm run db:reset` | Membuat ulang database dari nol. **Semua data hilang** |
| `npm run db:generate` | Membuat migrasi dari perubahan `schema.ts` |
| `npm run db:check-schema` | Memastikan skema Drizzle sama dengan database |
| `npm run db:backup` | Backup database dan lampiran izin ke `backups/` |
| `npx drizzle-kit studio` | Melihat isi database |

## Pengujian

```bash
npx playwright install chromium   # sekali saja
npm run test:e2e                  # sekitar 1-2 menit termasuk build
npm run test:e2e:ui               # mode interaktif
npm run test:e2e:report           # laporan hasil terakhir
```

Tes E2E memakai database terpisah `absensi_e2e` dan port `3200`, jadi database dan server development tidak tersentuh. Tes absensi dilewati otomatis antara pukul 22:50 dan 00:20 WIB. Jalankan sebelum membuat Pull Request, dan tambahkan tes di `e2e/` untuk fitur baru.

Uji manual per peran: [`docs/pengujian/panduan-uji.md`](docs/pengujian/panduan-uji.md) dan [`docs/pengujian/daftar-menu.md`](docs/pengujian/daftar-menu.md).

## Mengubah Struktur Database

1. Ubah `src/lib/server/schema.ts`.
2. Buat migrasi: `npm run db:generate -- --name <nama-perubahan>`.
3. Baca `migration.sql` yang dibuat, terutama jika ada kolom atau tabel yang dihapus.
4. Jalankan: `npm run db:migrate`.
5. Commit folder migrasi bersama `schema.ts`. Anggota tim menjalankan `npm run db:migrate` setelah pull.
6. Perbarui [`docs/5-database.md`](docs/5-database.md).

Aturan yang tidak bisa ditulis di skema (misalnya EXCLUDE) ditulis di migrasi kosong: `npm run db:generate -- --custom --name <nama>`. **Migrasi yang sudah dijalankan jangan diubah atau diganti namanya.**

## Catatan untuk Programmer

- Banyak contoh di internet masih untuk SvelteKit 2 atau Svelte 4. Perbedaan yang sudah ditemui ada di [`docs/6-migrasi-sveltekit.md`](docs/6-migrasi-sveltekit.md) bagian 11.
- Import dari `src/lib` ditulis `#lib/...` **lengkap dengan `.js`**, misalnya `import { db } from "#lib/server/db.js"`.
- Setiap `load` dan action memanggil `requireRole(locals, ...)` sendiri. Pemeriksaan di layout tidak melindungi action.
- Ikon diimpor satu per satu: `import Eye from "@lucide/svelte/icons/eye"`.
- Judul tab diisi lewat `load` di `+page.ts` (`{ title: "Masuk" }`), bukan `<svelte:head>`.
- Tombol baru pakai `<Button>`. Tautan yang berbentuk tombol pakai `buttonVariants(...)`.
- Kelas tambahan untuk `selectClassName` digabung lewat `cn(selectClassName, "w-auto")`. Jika ditulis bersambung di dalam teks kelas, `w-full` bawaannya tetap menang.
- Pasang ekstensi VS Code **Svelte for VS Code** (`svelte.svelte-vscode`).

## Backup

```bash
npm run db:backup                                 # 14 backup terakhir disimpan
pg_restore --clean --no-owner -d "$DATABASE_URL" backups/absensi-YYYYMMDD-HHMMSS.dump
tar -xzf backups/lampiran-YYYYMMDD-HHMMSS.tar.gz -C .
```

Skrip backup butuh bash: di Windows jalankan lewat Git Bash atau WSL. Atur `BACKUP_DIR` dan `KEEP` untuk mengubah folder dan jumlah backup. Di server, jadwalkan lewat cron, dan simpan salinannya di tempat lain.

## Pemecahan Masalah

| Masalah | Solusi |
|---|---|
| Port 5432 sudah dipakai | Ubah mapping di `docker-compose.yml` menjadi `"5433:5432"` dan sesuaikan `DATABASE_URL` |
| `DATABASE_URL belum diisi` | Pastikan `.env` ada di folder utama |
| `password authentication failed for user "absensi"` | Cek dulu `docker exec -it absensi-db psql -U absensi -d absensi -c "select 1"`. Jika berhasil, port 5432 dijawab PostgreSQL lain (biasanya PostgreSQL yang terpasang di Windows/WSL): matikan PostgreSQL itu, atau pakai port 5433 seperti baris di atas. Jika gagal, volume database dibuat dengan password lain: jalankan `docker compose down -v` (data database terhapus), lalu `docker compose up -d` dan `npm run db:migrate`. Pastikan juga password di `DATABASE_URL` sama dengan `POSTGRES_PASSWORD` |
| "Cross-site POST form submissions are forbidden" | `ORIGIN` kosong atau berbeda dengan alamat di browser, lihat langkah 6 |
| Kamera atau lokasi tidak muncul di HP | Harus lewat HTTPS atau `localhost`, dan izin kamera/lokasi diizinkan |
| Upload lampiran atau impor siswa menampilkan halaman error | Tambahkan `BODY_SIZE_LIMIT=3M` di `.env` (hanya untuk `npm start`) |
| `npm run dev` menolak versi Node.js | Pakai Node.js 22.17 ke atas |
| `db:check-schema` menyebut skema berbeda | Jalankan `npm run db:generate` lalu `npm run db:migrate` |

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
