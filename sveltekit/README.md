# Aplikasi Absensi versi SvelteKit

Aplikasi baru hasil migrasi dari Next.js + Prisma ke **SvelteKit + Drizzle**. Rencananya ada di [`docs/6-migrasi-sveltekit.md`](../docs/6-migrasi-sveltekit.md).

Sampai peralihan (MG-18), aplikasi resmi tetap aplikasi Next.js di folder utama. Aplikasi ini dibangun di sampingnya, sedikit demi sedikit.

**Yang sudah jalan:** semua 63 halaman aplikasi lama sudah dipindah (MG-15), dan seluruh tes E2E lulus. File Excel dan tampilan semua halaman sudah dibandingkan dengan aplikasi lama (MG-16). Struktur database dan data contoh sekarang diatur dari folder ini (MG-17). Yang tersisa uji manual oleh anggota tim lain, uji di HP sungguhan, dan peralihan (MG-18).

## Yang Dipakai Bersama Aplikasi Lama

- **Database yang sama.** Sejak MG-17 strukturnya diatur migrasi Drizzle di folder `drizzle/`, dan data contohnya diisi `npm run db:seed` dari folder ini. Aplikasi lama tetap jalan dengan database itu, karena strukturnya sama persis.
- **File `.env` di folder utama.** Tidak perlu membuat `.env` baru di folder ini.
- **Akun seed yang sama**, misalnya `admin` dengan password `password123`.

## Prasyarat

- Node.js **22.17 ke atas** (cek dengan `node --version`).
- `.env` dan container database sudah siap lewat langkah 1 sampai 3 di [README utama](../README.md#cara-menjalankan).

## Cara Menjalankan

Pasang dependensi sekali:

```bash
cd sveltekit
npm install
```

Siapkan database, juga sekali:

```bash
npm run db:migrate   # membuat struktur database
npm run db:seed      # mengisi data contoh
```

**Database dibuat sebelum MG-17** (lewat `npx prisma migrate dev`)? `npm run db:migrate` akan gagal dengan pesan `type "AttendanceMethod" already exists`. Pilih salah satu:

- `npm run db:reset`: menghapus semua isi database, lalu membuatnya ulang dari migrasi dan seed. Paling sederhana untuk database di laptop.
- `npm run db:baseline`: isi database tetap. Migrasi Drizzle yang setara dengan migrasi Prisma hanya ditandai sudah dijalankan. Untuk database yang isinya tidak boleh hilang. Backup dulu dengan `npm run db:backup` di folder utama.

### Mode development (satu programmer)

```bash
systemd-run --user --scope -p MemoryMax=4G -p MemorySwapMax=0 npm run dev
```

- Buka http://localhost:5173.
- `systemd-run` membatasi RAM dev server, supaya hanya dev server yang mati jika RAM habis, bukan seluruh PC. Di Windows dan macOS cukup `npm run dev`.
- **Jangan jalankan dua dev server sekaligus**, termasuk dev server aplikasi lama.
- Jika dev server dibuka lewat tunnel, isi `APP_URL` di `.env` dengan alamat tunnel. Tanpa itu, QR Code sesi berisi alamat `http://`, bukan `https://`.

### Mode production (uji bersama dan uji di HP)

```bash
npm run build
PORT=3100 ORIGIN=http://localhost:3100 npm start
```

Di PowerShell (Windows):

```powershell
npm run build
$env:PORT="3100"; $env:ORIGIN="http://localhost:3100"; npm start
```

- Port 3100 dipilih supaya tidak bentrok dengan aplikasi lama di port 3000.
- Pastikan `.env` berisi `BODY_SIZE_LIMIT=1M` (lihat `.env.example`). Tanpa itu, file impor siswa di atas 512 KB ditolak dengan halaman error, bukan pesan yang jelas.
- **`ORIGIN` wajib diisi** dengan alamat yang dibuka di browser. Tanpa itu, semua form ditolak dengan pesan _"Cross-site POST form submissions are forbidden"_.
- **Lewat tunnel HTTPS** (uji di HP), jalankan tunnel dulu, lalu isi `ORIGIN` dengan alamat tunnel, misalnya `ORIGIN=https://contoh.trycloudflare.com`.
- Di mode production, cookie login hanya dikirim lewat HTTPS atau `localhost`, sama dengan aplikasi lama. Jadi dari HP harus lewat tunnel, bukan alamat IP lokal.

## Perintah yang Tersedia

Dijalankan di folder `sveltekit/`.

| Perintah                  | Kegunaan                                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm run dev`             | Dev server                                                                                                 |
| `npm run build`           | Build production ke folder `build/`                                                                        |
| `npm start`               | Menjalankan hasil build. Membaca `.env` di folder utama                                                    |
| `npm run check`           | Pemeriksaan tipe (svelte-check)                                                                            |
| `npm run lint`            | Pemeriksaan format (Prettier) dan kode (ESLint)                                                            |
| `npm run format`          | Merapikan format kode                                                                                      |
| `npm test`                | Unit test                                                                                                  |
| `npm run db:migrate`      | Menjalankan migrasi di `drizzle/` yang belum dijalankan                                                    |
| `npm run db:seed`         | Mengisi data contoh. Aman diulang: data yang sudah ada tidak diubah                                        |
| `npm run db:reset`        | Membuat ulang database dari nol, lalu migrasi dan seed. **Semua data hilang.** Menolak jalan di production |
| `npm run db:baseline`     | Menandai migrasi Drizzle sudah dijalankan di database lama buatan Prisma, tanpa mengubah isinya            |
| `npm run db:generate`     | Membuat migrasi baru dari perubahan di `src/lib/server/schema.ts`                                          |
| `npm run db:check-schema` | Memastikan skema Drizzle sama dengan database. Hanya membaca, tidak mengubah database                      |
| `npm run db:dump`         | Menyimpan isi semua tabel lewat Drizzle ke `backups/db-dump-drizzle.json` di folder utama                  |

## Tes E2E ke Aplikasi Ini

Dijalankan dari **folder utama**. Perintahnya membangun aplikasi ini, lalu menjalankan tes yang sama dengan aplikasi lama.

```bash
npm run test:e2e:svelte                              # semua tes
npm run test:e2e:svelte -- e2e/01-auth.spec.ts       # satu file
npm run test:e2e:svelte -- -g "L-01"                 # satu tes
```

## Memeriksa Hasil Baca Drizzle

Hasil baca Drizzle harus sama dengan Prisma. Dari folder utama:

```bash
TZ=UTC npm run db:dump                       # lewat Prisma
TZ=UTC npm run db:dump --prefix sveltekit    # lewat Drizzle
diff backups/db-dump-prisma.json backups/db-dump-drizzle.json
```

Ulangi dengan `TZ=Asia/Jakarta`. Hasil yang benar: `diff` tidak menampilkan apa-apa.

## Mengubah Struktur Database

Sejak MG-17, struktur database diubah lewat Drizzle. `prisma/schema.prisma` tidak diubah lagi, karena aplikasi lama dibekukan.

1. Ubah `src/lib/server/schema.ts`.
2. Buat migrasinya: `npm run db:generate -- --name <nama-perubahan>`. Hasilnya folder baru di `drizzle/`.
3. Baca `migration.sql` di folder itu. Pastikan isinya sesuai maksud, terutama jika ada kolom atau tabel yang dihapus.
4. Jalankan di database sendiri: `npm run db:migrate`.
5. Commit folder migrasi itu bersama perubahan `schema.ts`, lalu umumkan ke tim. Anggota tim menjalankan `npm run db:migrate` setelah pull.

Aturan yang tidak bisa ditulis di skema (misalnya EXCLUDE) ditulis manual di migrasi kosong dari `npm run db:generate -- --custom --name <nama>`.

Migrasi yang belum dijalankan di database mana pun boleh dihapus foldernya, lalu dibuat ulang dengan `db:generate`. Migrasi yang sudah dijalankan jangan diubah atau diganti namanya. Drizzle mengenali migrasi dari nama foldernya, jadi folder yang namanya berubah dijalankan lagi. Isi yang diubah tidak ikut ke database yang sudah menjalankannya.

## Struktur Folder

```text
src/
├── hooks.server.ts   membaca sesi login di setiap request
├── routes/           halaman, alamatnya sama dengan src/app/ di aplikasi lama
└── lib/
    ├── server/       hanya jalan di server: database, login, audit log
    ├── components/   komponen tampilan (ui/ dari shadcn-svelte)
    └── ...           sisanya disalin dari src/lib/ aplikasi lama
```

## Hal yang Berbeda dari Aplikasi Lama

- Import dari `src/lib` ditulis `#lib/...` **lengkap dengan `.js`**, misalnya `import { db } from "#lib/server/db.js"`, walaupun filenya `.ts`.
- Setiap `load` dan action memanggil `requireRole(locals, ...)` sendiri. Pemeriksaan di layout tidak melindungi action.
- Ikon diimpor satu per satu, misalnya `import Eye from "@lucide/svelte/icons/eye"`, supaya dev server lebih ringan.
- Judul tab browser diisi lewat `load` di `+page.ts` (`{ title: "Masuk" }`), bukan `<svelte:head>` di setiap halaman.
- Tautan dan tombol form yang di aplikasi lama memakai `buttonVariants(...)` langsung sekarang memakai `legacyButtonVariants`, supaya tampilannya sama persis, termasuk bug lamanya (catatan MG-16). Untuk tombol baru, pakai `<Button>`.
- Font cadangan (`app.css`) dan _preload_ file font (`hooks.server.ts`) ditulis sendiri. Di aplikasi lama keduanya dibuat otomatis oleh `next/font`.

## Ekstensi VS Code

Pasang **Svelte for VS Code** (`svelte.svelte-vscode`). Tanpa ekstensi ini, file `.svelte` tidak diwarnai dan error tipe tidak muncul di editor.
