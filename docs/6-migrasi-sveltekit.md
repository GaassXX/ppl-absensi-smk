# Rencana Migrasi ke SvelteKit dan Drizzle

Dokumen ini berisi rencana memindahkan aplikasi dari **Next.js + Prisma** ke **SvelteKit + Drizzle**. Bagian 1 sampai 3 bisa dibaca siapa saja. Bagian 4 dan seterusnya adalah rincian teknis untuk programmer.

> **Status (6 Desember 2026):** Aplikasi Next.js sudah dihapus. Aplikasi SvelteKit sekarang ada di folder utama, dan seluruh tes E2E (144 tes) lulus di sana (MG-18). Ke-63 halaman sudah dipindah dan dibandingkan dengan aplikasi lama (MG-16), dan struktur database diatur Drizzle (MG-17). Keenam usulan di bagian 2 sudah disetujui (D-16). Yang belum: uji di HP sungguhan (MG-16), serta pengukuran sebelum dan sesudah (MG-01 dan MG-19). Aplikasi lama tetap bisa diukur dari commit `ba8ba77` (bagian 10, MG-01). Semua pekerjaan masih di branch `feat/migrasi-sveltekit-kerangka`.
>
> **Dikerjakan sendiri.** Seluruh migrasi dikerjakan pemilik repo. Karena itu tiga langkah yang ditulis untuk tim tidak dijalankan: uji manual oleh anggota lain (MG-16), pengukuran di laptop anggota (MG-01 dan MG-19), dan pengumuman reset database ke tim (MG-18).
>
> **Alamat file.** Selama migrasi, aplikasi baru ada di folder `sveltekit/`. Sejak MG-18 isinya ada di folder utama, jadi `sveltekit/src/...` di dokumen ini sekarang `src/...`. Alamat seperti `src/app/...`, `src/components/...`, dan `prisma/...` adalah file aplikasi lama yang sudah dihapus. Isinya masih bisa dilihat di commit `ba8ba77`.

## 1. Ringkasan

### 1.1 Apa yang Berubah

Aplikasi dibangun dengan dua alat utama:
- **Framework**, yaitu kerangka untuk membuat halaman dan mengolah isian form. Sekarang **Next.js**, diganti **SvelteKit**.
- **ORM**, yaitu pustaka yang menerjemahkan kode program menjadi perintah database. Sekarang **Prisma**, diganti **Drizzle**.

**Yang tidak berubah:**
- Database PostgreSQL beserta seluruh isinya.
- Alamat halaman, misalnya `/admin/kelas` tetap `/admin/kelas`.
- Tampilan, teks, dan cara pakai.
- Aturan absensi, izin, dan rekap.

### 1.2 Kenapa

1. **Supaya ringan di laptop.** Development terasa sangat lambat di laptop anggota tim. Pada **Rabu malam, 2 Desember 2026**, PC pemilik repo (RAM 16 GB) kehabisan memori saat uji bersama tiga teman lewat Cloudflare Tunnel dengan `npm run dev`. Pemakaian memori mencapai hampir 12 GB RAM, ditambah 7,7 GB dari 8 GB swap, dan Chrome serta Discord crash.
   - Penyebabnya gabungan beberapa hal: dev server, VS Code, browser, dan aplikasi lain. Bukan Next.js saja.
   - Karena itu, kondisi sebelum dan sesudah migrasi **diukur dengan cara yang sama** (MG-01 dan MG-19), supaya hasilnya terbukti, bukan perkiraan.
2. **Bentuk aplikasinya cocok.** Sebagian besar aplikasi ini berupa form, validasi di server, lalu pesan berhasil atau error. SvelteKit punya *form actions* yang memang dibuat untuk pola ini.
3. **Belajar.** Proyek ini juga tempat mencoba teknologi lain dan berlatih memindahkan sistem yang sudah berjalan.

### 1.3 Cara Kerja

- **Aplikasi baru dibangun di samping aplikasi lama**, di folder `sveltekit/` dalam repo yang sama. Aplikasi lama tetap dipakai, termasuk untuk demo, sampai aplikasi baru lulus semua tes.
- **Dipindah per kelompok halaman.** Setiap kelompok dikerjakan di branch sendiri dan digabung ke `main` lewat PR.
- **Tes E2E yang sudah ada menjadi ukuran selesai.** Ke-20 file tes itu mencoba aplikasi seperti pengguna: membuka alamat, mengisi form, dan membaca teks di layar. Selama alamat dan teksnya sama, tes yang sama bisa dijalankan ke aplikasi baru tanpa diubah.
- **Kedua aplikasi memakai database yang sama** selama masa transisi.
- **Peralihan dilakukan sekali di akhir** (MG-18). Setelah itu aplikasi lama dihapus.

```text
Selama migrasi:
  aplikasi lama (Next.js + Prisma)    ──┐
                                        ├── database PostgreSQL yang sama
  aplikasi baru (SvelteKit + Drizzle) ──┘   (struktur masih diatur migrasi Prisma)

Setelah peralihan (MG-18):
  aplikasi baru (SvelteKit + Drizzle) ───── database PostgreSQL (struktur diatur migrasi Drizzle)
```

## 2. Keputusan Tim

Keenam usulan di bawah disetujui tim pada 6 Desember 2026, lalu dicatat sebagai D-16 di `3-keputusan.md` bagian 3.4.

| No | Pertanyaan | Keputusan |
|---|---|---|
| 1 | Apakah aplikasi Next.js dibekukan selama migrasi? | **Ya.** Hanya perbaikan bug untuk demo. Fitur iterasi 4 langkah 2 sampai 6 (I4-13 sampai I4-22) dibangun langsung di aplikasi baru, setelah modulnya pindah. Jika tidak dibekukan, setiap fitur harus dibuat dua kali |
| 2 | Demo (pertemuan 14) memakai aplikasi yang mana? | Aplikasi Next.js, kecuali peralihan (MG-18) sudah selesai dan semua tes lulus sebelum demo |
| 3 | Login: pindahkan cara login yang sekarang, atau ganti dengan Better Auth (add-on resmi SvelteKit)? | **Pindahkan yang sekarang** (JWT dengan `jose`, password `argon2`). Password semua akun tetap berlaku, dan perilakunya sudah dijaga tes. Better Auth bisa dicoba setelah peralihan |
| 4 | Versi Drizzle | **`1.0.0-rc.6`** (20 November 2026), dikunci tanpa `^`. Versi stabil saat ini `0.45.4`. Dokumentasi resmi Drizzle sudah ditulis untuk 1.0, dan filter relasi (pengganti `some` dan `none` di Prisma) hanya ada di 1.0. Risikonya, versi RC masih bisa berubah |
| 5 | Hosting (D-13) | Menentukan *adapter* SvelteKit. Usulan awal **`adapter-node`**: aplikasi dijalankan dengan Node.js di server sendiri atau Docker, sama dengan cara uji sekarang. Jika memilih Vercel, ganti ke adapter Vercel |
| 6 | Pencatatan keputusan | Keputusan awal proyek di `3-keputusan.md` bagian 3.1 menyebut Next.js dan Prisma. Saat tim setuju, catat keputusan baru di sana (D-16). Jika SRS menyebut teknologi, ikut direvisi (MD-11) |

## 3. Tahapan

| Tahap | Pekerjaan | Hasil yang bisa dilihat |
|---|---|---|
| 0. Persiapan | MG-01, MG-02 | Angka pemakaian RAM dan kecepatan sebelum pindah. Daftar semua halaman |
| 1. Kerangka | MG-03 sampai MG-08 | Bisa login di aplikasi baru dan melihat menu sesuai peran. Tes E2E bisa diarahkan ke aplikasi baru |
| 2. Modul | MG-09 sampai MG-15 | Setiap kelompok halaman lulus tes E2E-nya |
| 3. Peralihan | MG-16 sampai MG-18 | Semua tes lulus, database diatur Drizzle, aplikasi lama dihapus |
| 4. Penutup | MG-19, MG-20 | Perbandingan sebelum dan sesudah, catatan belajar |

Setiap tahap selesai dengan aplikasi lama yang tetap berjalan. Jika migrasi berhenti di tengah, aplikasi lama tidak terganggu.

---

## 4. Kondisi Sekarang

Ukuran kode per 5 Desember 2026, di luar kode buatan otomatis di `src/generated/`:

| Bagian | Isi | Baris |
|---|---|---|
| `src/app/` | 63 halaman, 7 layout, 25 file Server Actions, 2 Route Handler (Excel laporan, template CSV impor), `manifest.ts`, `not-found.tsx` | ±10.900 |
| `src/components/` | 37 file. 7 komponen shadcn/ui (alert, badge, button, card, input, label, table). 26 file `"use client"` di seluruh `src/` | ±2.650 |
| `src/lib/` | 28 file tidak bergantung pada Next.js, React, atau Prisma, jadi bisa disalin. 13 unit test | ±4.500 |

**Pemakaian Prisma:**
- 84 file, ±288 query, 28 file mengimpor tipe atau enum dari `@/generated/prisma`.
- ±75 baris `_count`, 13 filter relasi (`some`, `none`), 8 `groupBy` atau `aggregate`, ±20 penulisan bersarang.
- 10 transaksi: 7 bentuk fungsi dan 3 bentuk daftar.
- 8 penanganan error Prisma.
- Kolom khusus: 12 tanggal, 4 jam, 6 koordinat, 2 JSON, 2 `@updatedAt`.
- 14 aturan database ditulis manual di file migrasi: 12 CHECK, 1 EXCLUDE (riwayat kelas tidak boleh tumpang tindih), dan 1 index unik sebagian (hanya satu lokasi aktif).

**Fitur khas Next.js yang harus diganti:**
- `revalidatePath` (22 file), `PageProps` (42 file), `redirect` (23 file), `notFound` (18 file), `next/link` (34 file), `next/navigation` (42 file).
- `cache()` dari React (3 file), `cacheComponents` di `next.config.ts`, dan `proxy.ts`.

**Tes:** 20 file tes E2E Playwright dan 51 penanda `data-testid` di kode.

## 5. Teknologi Pengganti

Versi per 5 Desember 2026. Semua versi ditulis tanpa `^` di `package.json`, supaya semua laptop memakai versi yang sama.

| Sekarang | Pengganti | Catatan |
|---|---|---|
| Next.js 16.4 (App Router) | **SvelteKit 3.5**, **Svelte 5.60** | Hanya pola yang stabil: `load` dan form actions. *Remote functions* dan `await` di dalam komponen masih eksperimen, jadi tidak dipakai |
| React 19 | Svelte 5 (`$state`, `$derived`, `$props`) | |
| Prisma 7 + `@prisma/adapter-pg` | **Drizzle ORM dan drizzle-kit `1.0.0-rc.6`** + `pg` | Drizzle adalah add-on resmi SvelteKit (`npx sv add drizzle`) |
| Turbopack | Vite 8 | SvelteKit 3 butuh Vite 8.0.12 ke atas |
| Tailwind 4 (`@tailwindcss/turbopack`) | Tailwind 4 (`@tailwindcss/vite`) | Kelas dan warna tetap sama |
| shadcn/ui React + `@base-ui/react` | shadcn-svelte 1.8 (bits-ui 2) | |
| `lucide-react` 1.67 | `@lucide/svelte` 1.67 | Versinya sengaja sama. Versi yang lebih baru menggambar ulang beberapa ikon (MG-16). Dinaikkan setelah peralihan |
| `next/font/google` (Plus Jakarta Sans, Geist Mono) | Paket `@fontsource-variable` | Dua hal yang dulu dibuat otomatis oleh `next/font` ditulis sendiri: font cadangan (`app.css`) dan *preload* file font (`hooks.server.ts`) |
| `jose`, `argon2`, `zod`, `exceljs`, `qrcode`, `html5-qrcode`, `pino` | Tetap | Tidak bergantung framework |
| `next start` | `@sveltejs/adapter-node` 6 | Bergantung pada D-13 |
| Playwright, `tsx --test` | Tetap | |
| Node.js 20+ | **Node.js 22.17 ke atas**, TypeScript 6 ke atas | Setiap anggota tim mengecek dengan `node --version` |

## 6. Bentuk Aplikasi Baru

### 6.1 Struktur Folder

```text
./                       folder utama (sebelum MG-18: sveltekit/)
├── package.json         termasuk "imports": { "#lib": ..., "#lib/*": ... }
├── vite.config.ts       konfigurasi SvelteKit (di versi 3 tidak lagi di svelte.config.js)
├── drizzle.config.ts
├── drizzle/             migrasi Drizzle (mulai MG-17)
├── static/              favicon, ikon, manifest
└── src/
    ├── app.html, app.css
    ├── hooks.server.ts  baca sesi, isi locals.user, arahkan ke /login, wajib ganti password
    ├── lib/
    │   ├── server/      hanya jalan di server; build gagal jika terbawa ke browser
    │   │   ├── db.ts, schema.ts, relations.ts
    │   │   ├── auth.ts          requireRole, login, logout (dari dal.ts, session.ts, jwt.ts)
    │   │   ├── audit.ts, settings.ts, flash.ts, account.ts, config.ts
    │   │   └── queries/         query yang dipakai banyak halaman, dikelompokkan per modul
    │   ├── forms.ts     hasil validasi Zod → fail(400, { values, fieldErrors })
    │   ├── enums.ts     nilai enum, dipakai skema Drizzle dan tampilan
    │   ├── attendance/, validation/, time.ts, ...   disalin dari aplikasi lama
    │   └── components/  komponen Svelte (ui/ dari shadcn-svelte)
    └── routes/          alamat sama dengan sekarang
        ├── login/+page.svelte, +page.server.ts
        ├── admin/+layout.svelte, +layout.server.ts
        ├── admin/kelas/+page.svelte, +page.server.ts
        ├── admin/mapel/subject-form.svelte, subject.server.ts   form dan kode bersama halaman tambah dan ubah
        ├── admin/laporan/excel/+server.ts
        └── ...
```

### 6.2 Alur Satu Halaman

```text
GET /admin/kelas
  hooks.server.ts   cek cookie sesi, isi locals.user        (pengganti proxy.ts dan cache() di dal.ts)
  +page.server.ts   load: requireRole("ADMIN"), query sendiri atau dari #lib/server/queries
  +page.svelte      tampilan, menerima data dari load

POST /admin/kelas?/create   (form dengan use:enhance)
  hooks.server.ts → action: requireRole("ADMIN"), validasi Zod
    gagal     → fail(400, { values, errors })   isian tetap, error di dekat isiannya
    berhasil  → simpan, pesan flash, redirect(303, ...)
  data halaman dimuat ulang otomatis            (pengganti revalidatePath)
```

## 7. Peta Pemindahan

| Next.js sekarang | SvelteKit |
|---|---|
| `src/app/admin/kelas/page.tsx` (async, membaca database) | `src/routes/admin/kelas/+page.server.ts` (`load`) + `+page.svelte` |
| `src/app/admin/kelas/[id]/page.tsx` | `src/routes/admin/kelas/[id]/...`, tanda `[id]` sama |
| `layout.tsx` | `+layout.svelte`, dan `+layout.server.ts` jika butuh data |
| File `"use server"` + `useActionState` + `ActionForm` | `actions` di `+page.server.ts` + `<form method="POST" use:enhance>` + prop `form` |
| `revalidatePath` | Dihapus. Data dimuat ulang otomatis setelah action |
| `redirect("/x")` / `notFound()` | `redirect(303, "/x")` / `error(404)` |
| `searchParams` di `PageProps` | `url.searchParams` di `load` |
| `PageProps<...>` | Tipe buatan otomatis `PageServerLoad`, `Actions`, `PageProps` dari `./$types` |
| `proxy.ts` | `hooks.server.ts` (`handle`) |
| `requireRole` di `dal.ts` + `cache()` | `requireRole(locals, ...)` di setiap `load` dan action. User dibaca sekali per request di `hooks.server.ts` |
| Route Handler (`route.ts`) | `+server.ts` yang mengembalikan `Response` |
| `import "server-only"` | Folder `#lib/server/` |
| `"use client"` | Tidak perlu. Kode khusus browser dijalankan di `onMount` |
| `next/link`, `useRouter`, `usePathname` | `<a href>` biasa, `goto`, `page` dari `$app/state` |
| `router.refresh()` (memuat ulang data tanpa pindah halaman) | `refreshAll()` dari `$app/navigation` |
| `window.history.replaceState` | `goto(alamat, { shallow: true, replace: true })` |
| Server Action yang dipanggil langsung dari kode, bukan dari form | Form action yang dikirim dengan `fetch`, lalu hasilnya dibaca dengan `deserialize` dari `$app/forms` |
| `export const metadata` | `<svelte:head>` |
| `manifest.ts`, `apple-icon.png`, `favicon.ico` | File di `static/` |
| `not-found.tsx` | `+error.svelte` |
| `allowedDevOrigins` (uji HP lewat tunnel) | `server.allowedHosts` di `vite.config.ts` |

## 8. Aturan Selama Migrasi

1. **Aplikasi Next.js tetap aplikasi resmi sampai MG-18.** Selama itu hanya ada perbaikan bug (keputusan nomor 1 di bagian 2).
2. **Alamat, teks, dan `data-testid` dibuat sama persis**, supaya tes E2E bisa dipakai tanpa diubah. Perbaikan tampilan dikerjakan setelah peralihan, di PR tersendiri. Bug lama yang ditemukan dicatat dulu.
3. **Struktur database tetap diatur migrasi Prisma sampai MG-17.** Setiap perubahan di `schema.prisma` ikut disalin ke `sveltekit/src/lib/server/schema.ts` di PR yang sama, lalu diperiksa dengan `npm run db:check-schema`. Sejak MG-17, perubahan struktur dibuat lewat Drizzle (`README.md`, bagian "Mengubah Struktur Database").
4. **Hasil baca Drizzle harus sama dengan Prisma.** Contohnya, kolom tanggal tetap berupa `Date`, bukan teks. Diperiksa dengan perbandingan isi database (MG-04).
5. **Setiap `load` dan setiap action memanggil `requireRole`.** `hooks.server.ts` hanya pintu depan. Pemeriksaan di layout tidak melindungi action. Ini sama dengan prinsip sekarang di `src/lib/dal.ts` (NFR-02).
6. **Hanya fitur yang stabil.** Fitur yang harus dinyalakan dengan flag `experimental` tidak dipakai.
7. **Jangan menjalankan dua dev server sekaligus.** Jalankan dev server dengan batas memori:
   ```bash
   systemd-run --user --scope -p MemoryMax=4G -p MemorySwapMax=0 npm run dev
   ```
   Jika melewati batas, hanya dev server yang dimatikan, bukan seluruh PC.
8. **Uji bersama selalu memakai mode production**, yaitu build lalu jalankan hasil build-nya. Dev server hanya untuk satu programmer.
9. **`drizzle-kit push` hanya dipakai dengan `--explain`**, yang hanya menampilkan rencana tanpa mengubah database. Tanpa itu, push langsung mengubah database, dan dokumentasinya tidak menjelaskan apa yang terjadi pada aturan yang tidak dikenal Drizzle, seperti EXCLUDE.
10. **Setiap pekerjaan menambah catatan belajar** (bagian 13).

**Selesai untuk setiap modul (MG-09 sampai MG-15) jika:**
- semua halamannya di Lampiran A sudah dicentang;
- tes E2E terkait lulus di aplikasi baru;
- `npm run check` (svelte-check), lint, dan build lulus;
- halamannya sudah dicek dengan daftar periksa tampilan (`1-rencana.md` bagian 3.4);
- catatan belajar sudah ditambah.

## 9. Daftar Pekerjaan

Kode **MG** (migrasi). Status: `[ ]` belum, `[~]` sedang dikerjakan, `[x]` selesai dan sudah digabung ke `main`.

| Kode | Pekerjaan | Tes E2E terkait | Status |
|---|---|---|---|
| **Tahap 0: Persiapan** | | | |
| MG-01 | Ukur kondisi sekarang: RAM, waktu siap, waktu buka halaman | | [~] |
| MG-02 | Periksa daftar halaman di Lampiran A dan bagi ke anggota tim | | [~] |
| **Tahap 1: Kerangka** | | | |
| MG-03 | Buat proyek SvelteKit di `sveltekit/` | | [~] |
| MG-04 | Skema Drizzle, koneksi database, dan pemeriksa otomatis | | [~] |
| MG-05 | Salin kode yang tidak bergantung framework, beserta unit test-nya | | [~] |
| MG-06 | Tampilan dasar: CSS, komponen, layout per peran, halaman sementara | `03` | [~] |
| MG-07 | Login, sesi, hak akses, ganti password, audit log | `01`, `02`, `10` | [~] |
| MG-08 | Tes E2E bisa dijalankan ke aplikasi baru | semua | [~] |
| **Tahap 2: Modul** | | | |
| MG-09 | Mapel dan jurusan (percobaan pertama, pembuat pola) | `19` | [~] |
| MG-10 | Lokasi, guru, orang tua, akun Guru BK, pengaturan | `05`, `07`, `08` | [~] |
| MG-11 | Tahun ajaran dan semester, kelas, kalender, jadwal | `06`, `19` | [~] |
| MG-12 | Siswa dan riwayat kelas, impor siswa, kenaikan kelas | `04`, `09`, `19` | [~] |
| MG-13 | Sesi, absen siswa (QR dan GPS), absen selesai, absen manual, beranda guru dan siswa | `11`, `13`, `mobile` | [~] |
| MG-14 | Izin, dispensasi, wali kelas, Guru BK | `12`, `15`, `16`, `18` | [~] |
| MG-15 | Dashboard admin, laporan dan Excel, riwayat siswa, halaman orang tua | `14`, `17` | [~] |
| **Tahap 3: Peralihan** | | | |
| MG-16 | Uji penerimaan: semua tes lulus, uji manual, uji HP, Excel dibandingkan | semua | [~] |
| MG-17 | Migrasi database dan data contoh dipegang Drizzle | semua | [~] |
| MG-18 | Aplikasi baru menggantikan aplikasi lama | semua | [~] |
| **Tahap 4: Penutup** | | | |
| MG-19 | Ukur ulang dan bandingkan dengan MG-01 | | [ ] |
| MG-20 | Catatan belajar (diisi sepanjang migrasi) | | [~] |

Nomor tes E2E mengacu ke nama file di `e2e/`, misalnya `19` berarti `19-iterasi-4-data-master.spec.ts`. Beberapa file tes (`15` sampai `19`) mencakup banyak modul, jadi baru lulus penuh setelah semua modulnya pindah. Sebelum itu, jalankan per tes dengan `npx playwright test -g "<nama tes>"`.

**Bug lama yang ditemukan selama migrasi.** Sesuai aturan 8 nomor 2, bug ini ikut dipindah apa adanya, lalu diperbaiki setelah peralihan (MG-18) di PR tersendiri.

| Ditemukan di | Bug | Akibatnya bagi pengguna |
|---|---|---|
| MG-13 | Isi kartu hasil absen siswa disusun ke bawah (`flex flex-col`), sehingga setiap potongan teks dan setiap huruf tebal menjadi baris sendiri. **Sudah diperbaiki:** setiap kalimat dibungkus `<p>` di `attendance-flow.svelte` | Kalimat "Matematika, tercatat pukul **07:05**. Status: **Hadir**." terpecah menjadi lima baris berjarak. Siswa harus membaca potongan-potongan |
| MG-14 | Pembatalan izin oleh siswa memeriksa status "menunggu", lalu menghapus pengajuannya di langkah terpisah. Perbaikannya: hapus dengan syarat status masih menunggu, seperti konfirmasi izin | Jika wali kelas menyetujui tepat di antara kedua langkah itu, izin yang sudah disetujui ikut terhapus. Sangat jarang terjadi |
| MG-16 | Tautan dan tombol form yang memakai `buttonVariants(...)` langsung, tanpa `<Button>`, tidak membuang kelas yang bertabrakan. Varian outline kehilangan garis tepinya, dan tombol kecil (`sm`) mendapat ikon lebih besar dan sudut lebih bulat. Di aplikasi baru ditiru dengan `legacyButtonVariants` (catatan MG-16). **Sudah diperbaiki:** semua memakai `buttonVariants` biasa, `legacyButtonVariants` dihapus, dan garis tepi tombol outline dipertegas (`border-input`) | Tombol yang seharusnya sama terlihat berbeda. Misalnya "Impor CSV", "Tambah beberapa kelas", dan "Unduh template CSV" tampil tanpa garis tepi, sedangkan tombol outline lain bergaris tepi |

## 10. Rincian Pekerjaan

### Tahap 0: Persiapan

**MG-01 Ukur kondisi sekarang**
- Diukur di PC pemilik repo. Rencana awalnya juga di satu laptop anggota tim, tetapi tidak dilakukan karena migrasi dikerjakan pemilik repo sendiri.
- **Mode dev:**
  - waktu dari `npm run dev` sampai halaman login terbuka;
  - waktu membuka 10 halaman pertama kali;
  - puncak RAM dev server.
- **Mode production:**
  - waktu build;
  - puncak RAM saat 4 pengguna simulasi (Admin, Guru, Siswa, Orang Tua) membuka semua halamannya bersamaan.
- **Cara mengukur:** satu skrip, supaya langkahnya sama persis saat diulang di MG-19.
  - Aplikasi Next.js sudah dihapus di MG-18. Aplikasi lama diukur dari commit `ba8ba77`, commit terakhir yang masih berisi kedua aplikasi beserta versi skrip yang bisa mengukur `next`. Commit itu dibuka di folder terpisah dengan `git worktree`, jadi folder kerja tidak berubah. Jalankan satu per satu:
    ```bash
    git worktree add ../absensi-sebelum ba8ba77
    cp .env ../absensi-sebelum/
    cd ../absensi-sebelum
    npm ci                               # paket aplikasi Next.js
    npm ci --prefix sveltekit            # paket untuk membuat database absensi_ukur
    npx tsx scripts/ukur.ts dev next     # mode dev
    npx tsx scripts/ukur.ts prod next    # mode production
    mkdir -p ../absensi-smk/backups && cp backups/ukur-*.json ../absensi-smk/backups/
    cd ../absensi-smk
    git worktree remove ../absensi-sebelum
    ```
  - `npm ci` dipakai, bukan `npm install`, supaya `package-lock.json` di folder itu tidak berubah. Jika berubah, `git worktree remove` menolak menghapus foldernya.
  - Aplikasi baru (MG-19) diukur dari folder utama: `npx tsx scripts/ukur.ts dev svelte`, lalu `npx tsx scripts/ukur.ts prod svelte`.
  - Skrip menjalankan server dengan `systemd-run` (batas RAM 8 GB, tanpa swap), membuat ulang database khusus `absensi_ukur` dari migrasi dan seed, menghapus cache build, lalu membuka halaman dengan Playwright. Hasilnya tampil di layar dan disimpan di `backups/`.
  - Ada dua angka RAM. **anon** adalah memori yang benar-benar dipakai program. Angka inilah yang ditulis di bagian 12. **MemoryPeak** ikut menghitung cache file yang bisa dibuang sistem kapan saja, jadi besarnya bergantung pada batas RAM dan isi cache saat itu.
  - Skrip hanya jalan di Linux karena butuh systemd.
- **Sebelum mengukur, tutup browser dan aplikasi berat lain.** Pengukuran aplikasi lama belum dijalankan. Pada 5 Desember 2026 RAM bebas di PC pemilik repo hanya 3,9 GB dan swap sudah terpakai 2,5 GB, jadi hasilnya tidak mewakili dan bisa membuat PC hang lagi. Skripnya sudah dicoba ke aplikasi SvelteKit, mode dev dan production.
- Catat juga pemakaian RAM VS Code (**Help → Open Process Explorer**). Ukuran folder `.next/` dicatat skrip.
- Hasilnya ditulis di bagian 12.

**MG-02 Periksa daftar halaman**
- Lampiran A berisi 63 halaman yang sudah dikelompokkan per pekerjaan. Periksa ulang, lalu isi nama PIC per kelompok.
- Sudah diperiksa: ke-63 alamat di Lampiran A sama dengan isi `src/app/`, dan semuanya sudah ada di aplikasi baru sebagai halaman sementara.
- **PIC tidak diisi** (diputuskan 6 Desember 2026). Pembagian halaman per anggota tidak dibutuhkan lagi, karena ke-63 halaman sudah dipindah.

### Tahap 1: Kerangka

**MG-03 Buat proyek SvelteKit**
- `npx sv create sveltekit` (TypeScript) dengan add-on `tailwindcss`, `eslint`, `prettier`, dan `sveltekit-adapter` (pilihan `node`). Kunci semua versi.
- Add-on `drizzle` dari `sv` tidak dipakai, karena tidak menyediakan driver `pg`. `drizzle-orm`, `drizzle-kit`, dan `pg` dipasang sendiri.
- Aplikasi baru memakai `.env` di folder utama. `vite.config.ts` dan `drizzle.config.ts` membacanya dengan `process.loadEnvFile`, dan `npm start` dengan `node --env-file-if-exists=../.env`. Nilai yang sudah ada di environment tidak ditimpa, sehingga tes E2E tetap bisa memakai database tes.
- `vite.config.ts`:
  - konfigurasi SvelteKit;
  - `server.allowedHosts` untuk alamat tunnel (`.trycloudflare.com`, `.ngrok-free.app`, `.ngrok-free.dev`).
- `package.json` aplikasi baru punya skrip `dev`, `build`, `start` (`node build`), `check`, `lint`, dan `test`.
- `README` singkat di `sveltekit/`: cara menjalankan aplikasi baru di samping aplikasi lama.

**MG-04 Skema Drizzle, koneksi, dan pemeriksa**
- Buat database bersih **terpisah** dari migrasi Prisma, misalnya `absensi_drizzle`: `CREATE DATABASE`, lalu `npx prisma migrate deploy` dengan `DATABASE_URL` diarahkan ke database itu. Jangan memakai `npx prisma migrate reset`, karena perintah itu mengosongkan database development.
- Lalu jalankan `npx drizzle-kit pull` di `sveltekit/`. Nama camelCase sudah diatur di `drizzle.config.ts`. Hasilnya dipindah ke `#lib/server/schema.ts` dan `relations.ts`.
- **Rapikan hasil pull** supaya hasil bacanya sama dengan Prisma:

  | Bagian | Yang diatur |
  |---|---|
  | Nama properti | camelCase seperti di Prisma, misalnya `classId`. Nama kolom di database tetap `class_id` |
  | Nama relasi | Disamakan dengan nama di `schema.prisma`, misalnya `student.enrollments` |
  | Tanggal (12 kolom) | Mode `date`, supaya tetap `Date` tengah malam UTC. `dbDate` dan `isoDate` di `academic.ts` tetap dipakai |
  | Jam (4 kolom) | Drizzle mengembalikan teks `"07:00:00"`, Prisma mengembalikan `Date` tanggal 1 Januari 1970. Buat tipe kolom sendiri (*custom type*) yang mengembalikan `Date` seperti Prisma |
  | Waktu kejadian (`DateTime` biasa) | Mode `date`. Harus tetap tersimpan dan terbaca sebagai UTC |
  | Koordinat (6 kolom) | `numeric` dengan mode `number`. Bawaannya berupa teks |
  | JSON (2 kolom) | `jsonb`, dengan tipe isinya |
  | `@updatedAt` (2 kolom) | `.$onUpdate(() => new Date())`. Tanpa ini kolomnya tidak pernah berubah, dan tidak ada error |
  | 12 CHECK dan 1 index unik sebagian | Ditulis di skema jika belum terbawa `pull` |
  | EXCLUDE dan ekstensi `btree_gist` | Tidak bisa ditulis di skema Drizzle. Cukup diberi komentar. SQL-nya dipindah di MG-17 |

- `#lib/server/db.ts` membuat satu koneksi untuk seluruh aplikasi.
- `#lib/enums.ts` berisi nilai ke-12 enum sebagai konstanta TypeScript biasa. Skema Drizzle (`pgEnum`) dan komponen tampilan sama-sama memakai file ini.
- `#lib/server/db-errors.ts` berisi `isUniqueViolation` (kode error PostgreSQL `23505`), `isExclusionViolation` (`23P01`), dan `isCheckViolation` (`23514`).
  - Fungsi ini memeriksa `error.code` dan juga `error.cause?.code`, karena dokumentasi Drizzle belum menjelaskan apakah error dari driver dibungkus. Hasil uji: Drizzle 1.0 membungkusnya dalam `DrizzleQueryError`, dan kode PostgreSQL ada di `error.cause`.
  - Diberi unit test.
- **Pemeriksa otomatis:**
  - `npm run db:check-schema` menjalankan `drizzle-kit push --explain` ke database yang dibuat dari migrasi Prisma. Hasil yang benar: tidak ada rencana perubahan, kecuali yang menyangkut EXCLUDE. EXCLUDE terbaca sebagai index biasa (`class_enrollments_no_overlap`), jadi rencana menghapusnya dilewati skrip dengan keterangan.
  - `npm run db:dump` dibuat di kedua aplikasi. Skrip ini menyimpan isi semua tabel ke file JSON, satu lewat Prisma dan satu lewat Drizzle. Kedua file dibandingkan dengan `diff`, dan hasil yang benar adalah tidak ada beda. Jalankan dua kali, dengan `TZ=UTC` dan `TZ=Asia/Jakarta`. Jika jam bergeser 7 jam, status Terlambat dan rekap bisa salah tanpa ada error.
  - Hasil 5 Desember 2026: isi database `absensi_drizzle`, `absensi`, dan `absensi_e2e` sama persis lewat kedua ORM, dengan kedua zona waktu.

**MG-05 Salin kode yang tidak bergantung framework**
- Ke-28 file di `src/lib/` yang tidak mengimpor Next.js, React, atau Prisma disalin apa adanya. Contohnya `attendance/rules` dan `geo`, `time.ts`, `schedule-time.ts`, `promotion.ts`, `enrollment.ts`, `csv.ts`, dan seluruh `validation/`.
- File yang hanya mengimpor enum dari `@/generated/prisma` (misalnya `attendance/rules.ts` dan `roles.ts`) cukup diganti import enum-nya ke `#lib/enums`.
- Import `@/lib/...` diganti `#lib/...`, lengkap dengan ekstensi file sesuai aturan SvelteKit 3.
- Ke-13 unit test ikut disalin dan harus lulus tanpa diubah isinya.
- Hasilnya 29 file kode dan 13 unit test. Yang berbeda dari aslinya hanya baris import, ditambah tanda BOM di regex `csv.ts` yang ditulis `\uFEFF`, karena ESLint menolak karakter yang tidak terlihat.

**MG-06 Tampilan dasar**
- `app.html` (`lang="id"`), `app.css` dari `globals.css`, dan font lewat `@fontsource`.
- shadcn-svelte disiapkan dengan warna dasar yang sama, ditambah 7 komponen: alert, badge, button, card, input, label, dan table.
- Komponen sendiri dipindah ke Svelte: `page-header`, `data-list`, `brand`, `flash-message`, `account-status-card`, isi `form/` dan `layout/`. `nav-config.ts` disalin.
- **Komponen form** menjaga perilaku sekarang:
  - tombol berubah menjadi "Menyimpan..." dan tidak bisa ditekan dua kali (daftar periksa 3.4 butir 11);
  - isian tidak hilang saat error;
  - error muncul di dekat isiannya.
- **Halaman sementara untuk semua 63 alamat** bertuliskan "Halaman ini belum dipindah". Dengan begitu menu sudah bisa diklik, dan tes yang gagal jelas penyebabnya.
- `+error.svelte` untuk halaman tidak ditemukan. Manifest dan ikon dipindah ke `static/`.
- Halaman sementara memakai judul yang sama dengan halaman aslinya, dan beranda setiap peran menyapa "Halo, {nama}". Dengan begitu tes navigasi dan login sudah bisa lulus sebelum modulnya pindah.

**MG-07 Login, sesi, hak akses**
- `hooks.server.ts` membaca cookie sesi, memeriksanya dengan `jose`, lalu mengambil user. Akun nonaktif dianggap tidak login.
- Aturan pengalihan halaman disalin dari `proxy.ts` dan `roles.ts`: belum login ke `/login`, peran yang salah ke beranda perannya, dan wajib ganti password ke `/akun`.
- `requireRole(locals, ...)` di `#lib/server/auth.ts`, dipanggil di setiap `load` dan action.
- Action login: batas percobaan (`login-throttle.ts` disalin), `argon2`, dan audit log. Logout memakai action POST.
- Cookie memakai `path: "/"`, `httpOnly`, `sameSite: "lax"`, dan `secure` di production.
- Pesan flash setelah simpan memakai cookie, dibaca di layout utama.
- Halaman `/akun` (ganti password).
- Logout dikirim ke `POST /logout` (`routes/logout/+server.ts`). Audit log mengambil alamat IP dari `x-forwarded-for`, lalu dari `getClientAddress()` jika header itu tidak ada.

**MG-08 Tes E2E ke aplikasi baru**
- `playwright.config.ts` membaca variabel `E2E_TARGET`:
  - `next` (bawaan): seperti sekarang;
  - `svelte`: membangun `sveltekit/`, lalu menjalankan `node build` dengan `PORT` dan `ORIGIN` yang sesuai.
- Skrip baru `npm run test:e2e:svelte`. Skrip ini memilih `svelte` tanpa perlu mengisi `E2E_TARGET`, jadi perintahnya sama di Windows dan Linux.
- `e2e/global-setup.ts` tetap memakai migrasi dan seed Prisma sampai MG-17.
- **Hasil 5 Desember 2026:** di aplikasi baru, `01` (11 tes) dan `02` (7 tes) lulus semua, begitu juga N-01/N-02 di `03` dan kedua tes PU-12 di `18`.
  - `10` baru bisa lulus setelah MG-10 sampai MG-12, karena memeriksa aksi data master.
  - Bagian `10` yang menyangkut MG-07 sudah dicek langsung di database: aksi login tercatat beserta alamat IP, dan tidak ada password di detailnya.

### Tahap 2: Modul

Setiap modul memindahkan halaman di Lampiran A, query-nya, dan action-nya. Query yang hanya dipakai satu halaman ditulis di `+page.server.ts` halaman itu. Query yang dipakai banyak halaman masuk ke `#lib/server/queries/`. Yang perlu diperhatikan per modul:

**MG-09 Mapel dan jurusan (percobaan pertama)**
- Dipilih karena kecil, tetapi sudah memuat pola dasar: daftar dengan jumlah data terkait (`_count`), tambah, ubah, hapus, dan error data duplikat.
- `_count` diganti `db.$count` atau subquery `count(*)`. Error `P2002` diganti `isUniqueViolation`.
- **Hasilnya menjadi contoh untuk modul lain.** Tulis polanya di catatan belajar: `load`, action, validasi, flash, dan konfirmasi hapus, lengkap dengan kode Prisma, kode Drizzle, dan SQL yang dihasilkan (dari log query Drizzle).

**MG-10 Lokasi, guru, orang tua, akun Guru BK, pengaturan**
- **Lokasi:** transaksi pertama (`db.transaction(async (tx) => ...)`), koordinat GPS, dan aturan "hanya satu lokasi aktif".
- **Guru, orang tua, akun BK:** Prisma membuat akun `users` dan data `teachers` dalam satu perintah bersarang, dan otomatis dalam satu transaksi. Di Drizzle ini menjadi dua `insert` yang **harus dibungkus `db.transaction`**. Jika lupa, bisa tersisa akun tanpa data guru.
- Pencarian yang tidak membedakan huruf besar dan kecil (`mode: "insensitive"`) menjadi `ilike`.
- Reset password akun (`admin/actions/account.ts`). `upsert` di pengaturan menjadi `insert ... onConflictDoUpdate`.

**MG-11 Tahun ajaran, kelas, kalender, jadwal**
- **Tahun ajaran:** kolom tanggal, transaksi, dan aturan CHECK (`23514`).
- **Kelas:** `kelas/actions.ts` punya 20 query. Memuat `groupBy` dan `createMany` (tambah banyak kelas). Daftar persiapan tahun ajaran banyak memakai `_count`.
- **Kalender:** `attendance/calendar.ts` ikut menentukan hari sekolah dan penolakan sesi di hari libur.
- **Jadwal:** satu-satunya modul yang menulis kolom jam. Uji ulang bentrok jadwal dan salin jadwal.

**MG-12 Siswa, impor, kenaikan kelas**
- **Siswa:** `siswa/actions.ts` punya 21 query.
  - Pelanggaran EXCLUDE (riwayat kelas tumpang tindih) sekarang ditangkap lewat `PrismaClientUnknownRequestError`. Diganti `isExclusionViolation`.
  - Transaksi bentuk daftar (`$transaction([...])`) diubah menjadi bentuk fungsi.
- **Impor:**
  - Satu transaksi berisi banyak penulisan bersarang (akun, siswa, riwayat kelas). Bandingkan `insert` satu per satu dengan `insert` banyak baris sekaligus beserta `returning`. Ukur waktunya untuk satu kelas.
  - Template CSV menjadi `+server.ts`.
  - `adapter-node` menolak kiriman di atas 512 KB (`BODY_SIZE_LIMIT`), padahal batas file impor juga 512 KB. File yang sedikit lebih besar mendapat halaman error, bukan pesan "Ukuran file maksimal 512 KB.". Naikkan `BODY_SIZE_LIMIT`, misalnya ke `1M` seperti batas bawaan Server Actions.
- **Kenaikan kelas:** dua transaksi besar, dan `deleteMany` dengan filter relasi yang di Drizzle menjadi subquery. Uji kenaikan, kelulusan, dan pembatalannya.

**MG-13 Sesi dan absen**
- Bagian paling penting bagi pengguna. Dikerjakan setelah pola-pola di modul sebelumnya sudah dicoba.
- **Pemindai QR, kamera, dan GPS hanya jalan di browser.** `html5-qrcode` dan `lib/client/geolocation.ts` dimuat dengan import dinamis di dalam `onMount`, supaya tidak dijalankan di server.
- QR di layar guru tetap dibuat dengan `qrcode`.
- `attendance/rules.ts` yang disalin di MG-05 masih memuat `isUniqueViolation` versi Prisma (`P2002`). Ganti dengan `#lib/server/db-errors.js`, lalu hapus fungsi lama beserta tesnya.
- Waktu absen menentukan status tepat waktu atau Terlambat. Jalankan lagi `db:dump` dengan dua zona waktu.
- Uji sekali dengan HP sungguhan lewat tunnel: buka sesi, pindai QR, lalu absen selesai.

**MG-14 Izin, dispensasi, wali kelas, Guru BK**
- Pengajuan izin siswa, konfirmasi izin oleh wali kelas dan Admin, dispensasi, Kelas Saya, dan halaman Guru BK beserta catatannya.
- Jika I4-22 (dispensasi oleh Admin TU) sudah disetujui, langsung dibangun di aplikasi baru (keputusan nomor 1 di bagian 2).
- `attendance/report.ts` ikut dipindah di sini, bukan di MG-15, karena Kelas Saya dan halaman Guru BK memakainya.

**MG-15 Dashboard, laporan, orang tua**
- `attendance/report.ts`, yang berisi query paling rumit (10 query dengan 16 `select` atau `include` bertingkat), sudah dipindah di MG-14. Halaman MG-15 tinggal memakainya.
- **Excel** menjadi `+server.ts`. Tautan unduhannya tetap memakai atribut `download` seperti di aplikasi lama. Router SvelteKit melewatkan tautan dengan atribut itu, jadi file diunduh browser.
- **Cara membuktikan:** unduh Excel dari data seed yang sama di kedua aplikasi, lalu bandingkan isinya sel per sel. Hasilnya harus sama persis.
- Angka dashboard memakai `groupBy`. Panduan uji bagian 8 (angka dashboard cocok dengan data) dijalankan di aplikasi baru.

### Tahap 3: Peralihan

**MG-16 Uji penerimaan**
- Ke-20 file tes E2E lulus di aplikasi baru, termasuk proyek `mobile`.
- Panduan uji dijalankan manual oleh orang selain pengerjanya, minimal bagian 1 sampai 6 dan bagian 8. Tidak dilakukan, karena migrasi dikerjakan pemilik repo sendiri. Yang dijalankan: seluruh tes E2E dan perbandingan screenshot semua halaman.
- Uji di HP sungguhan (panduan uji bagian 7). Jalankan build production dengan `ORIGIN` diisi alamat tunnel.
- Excel laporan sama persis dengan aplikasi lama.
- Tampilan semua halaman dibandingkan lewat screenshot kedua aplikasi yang berjalan.

**MG-17 Migrasi database dipegang Drizzle**
1. `npx drizzle-kit generate` membuat migrasi awal dari skema.
2. `npx drizzle-kit generate --custom` membuat migrasi kosong untuk SQL yang ditulis manual: ekstensi `btree_gist`, aturan EXCLUDE, dan aturan lain yang tidak terbawa skema.
3. **Bukti struktur sama.** Buat dua database kosong, satu dari migrasi Prisma dan satu dari migrasi Drizzle. Bandingkan hasil `pg_dump --schema-only` keduanya. Yang boleh berbeda hanya tabel riwayat migrasi. Nama constraint dan index juga harus sama.
4. `prisma/seed.ts` ditulis ulang dengan Drizzle. `e2e/global-setup.ts` memakai `drizzle-kit migrate` dan seed yang baru.
5. **Database lama:**
   - Database di laptop direset.
   - Database yang sudah berisi data sungguhan (misalnya di hosting, jika T-04 sudah berjalan) **tidak boleh direset**. Backup dulu (`npm run db:backup`), lalu tandai migrasi awal sebagai sudah dijalankan (*baseline*). Dokumentasi Drizzle menyebut `drizzle-kit pull --init` untuk ini. Ternyata tidak cocok, jadi dibuat `npm run db:baseline` (alasannya di catatan MG-17).

**MG-18 Aplikasi baru menggantikan aplikasi lama**
- Isi `sveltekit/` dipindah ke folder utama dengan `git mv`, supaya riwayat file tetap terlacak.
- **Dihapus:**
  - aplikasi Next.js (`src/app`, `src/components`, `next.config.ts`, `next-env.d.ts`, `.next/`);
  - Prisma (`prisma/schema.prisma`, `prisma.config.ts`, `src/generated/`, `src/lib/prisma.ts`, dan paket `prisma`, `@prisma/client`, `@prisma/adapter-pg`);
  - skrip `db:dump` lama.

  Migrasi Prisma lama tetap bisa dilihat lewat riwayat git.
- **Diperbarui:**
  - `package.json` (skrip);
  - `README.md` (teknologi, cara menjalankan, masalah umum);
  - template PR;
  - blok Next.js di `AGENTS.md`. Bagian "Aturan Kerja Agent" tetap ada.
- **Dokumen di folder ini:**
  - `README.md`: daftar dokumen dan kamus, termasuk kode MG;
  - `1-rencana.md`: pilihan dasar, bagian 3.1, dan bagian 3.3 butir 8;
  - `2-pekerjaan.md` bagian 3: perintah reset database;
  - `3-keputusan.md`: keputusan baru D-16 dan catatan di bagian 3.1;
  - `5-database.md`: acuan utama menjadi `src/lib/server/schema.ts`;
  - `pengujian/panduan-uji.md`: perintah menjalankan aplikasi, port, dan `ORIGIN` untuk tunnel.
- Diumumkan ke tim. Setiap anggota memasang ulang paket (`npm install`), lalu mereset database lokal. Tidak perlu diumumkan, karena hanya pemilik repo yang bekerja di repo ini. Di komputer lain, setelah pull: `npm install`, lalu `npm run db:reset` atau `npm run db:baseline` (`README.md` langkah 5).

### Tahap 4: Penutup

**MG-19 Ukur ulang**
- Ulangi MG-01 dengan skrip dan PC yang sama, lalu tulis hasilnya di bagian 12.
- Jika aplikasi baru tidak lebih ringan, catat apa adanya. Hasil seperti itu juga temuan.

**MG-20 Catatan belajar**
- Diisi sedikit demi sedikit mulai MG-09, di bagian 13.

## 11. Jebakan yang Sudah Diketahui

**SvelteKit**

| Jebakan | Akibat jika terlewat | Cara menangani |
|---|---|---|
| Pemeriksaan peran di `+layout.server.ts` tidak ikut berjalan untuk action | Pengguna dengan peran lain bisa mengirim form | `requireRole` di setiap action (aturan 8 nomor 5) |
| Nilai turunan ditulis dengan `const x = data.y` | Tampilan tidak berubah setelah data dimuat ulang | Pakai `$derived(...)` |
| Library browser (`html5-qrcode`, kamera, GPS) ikut jalan di server saat render | Error saat halaman dibuka | Import dinamis di dalam `onMount` |
| Tautan unduhan Excel ditangani router | Unduhan gagal atau halaman kosong | Atribut `download` pada tautannya, seperti di aplikasi lama. Router melewatkan tautan dengan atribut itu |
| CSRF selalu aktif di SvelteKit 3. Tanpa `ORIGIN`, `adapter-node` menganggap alamatnya `https`, juga di `localhost` | Semua form ditolak di `npm start` dengan "Cross-site POST form submissions are forbidden" | Isi `ORIGIN` dengan alamat yang dibuka di browser (`localhost` atau alamat tunnel), atau pakai `PROTOCOL_HEADER` dan `HOST_HEADER`. Saat `npm run dev` pemeriksaan ini tidak berjalan |
| `redirect` setelah POST memakai kode yang salah | Browser mengulang POST | `redirect(303, ...)` |
| Form dikosongkan setelah berhasil, sedangkan isian saat gagal hanya kembali jika dikirim | Isian hilang saat ada error | Kembalikan `values` di `fail()` |
| Daftar `{#each}` tanpa kunci | Isian di baris yang salah setelah daftar berubah | `{#each rows as row (row.id)}` |
| Banyak contoh di internet masih untuk SvelteKit 2 (`$lib`, `svelte.config.js`, `$app/stores`, `$app/environment`, tipe `Handle` dan `SubmitFunction` dari `@sveltejs/kit`) | Kode tidak jalan di versi 3 | Ikuti dokumentasi versi 3: `#lib`, `vite.config.ts`, `$app/state`, `$app/env`, `Handle` dari `@sveltejs/kit/hooks`, `SubmitFunction` dari `$app/forms` |
| `<title>` di `<svelte:head>` tidak dikembalikan saat pindah halaman | Judul tab masih "Masuk" setelah login | Judul diisi lewat `load` (`{ title: "Masuk" }`) dan disusun di `routes/+layout.svelte` |
| Form dikirim sebelum JavaScript halaman selesai dimuat | Hasilnya tidak muncul, karena `use:enhance` belum aktif | Hasil kiriman biasa ada di `page.form`. `ActionForm` membacanya jika alamat halaman menunjuk ke action form itu |
| Fitur eksperimen (remote functions, `await` di komponen) | Bisa berubah tanpa pemberitahuan | Tidak dipakai (aturan 8 nomor 6) |
| `use:enhance` mengosongkan form dulu, baru memuat ulang data | Form yang tetap tampil setelah simpan (misalnya Pengaturan) sempat menampilkan nilai lama. Isian yang dirender di browser tanpa `defaultValue` menjadi kosong | `ActionForm` memuat ulang data dulu (`update({ reset: false })`), baru mengosongkan form. Isian diberi `defaultValue` |
| Form berisi isian file tanpa `enctype="multipart/form-data"` | Saat `npm run dev` muncul error. Tanpa JavaScript, file tidak ikut terkirim | `<ActionForm enctype="multipart/form-data">` dan `FileField` |
| `adapter-node` menolak kiriman di atas 512 KB (`BODY_SIZE_LIMIT`) sebelum action berjalan | File impor yang sedikit di atas 512 KB, atau lampiran izin, mendapat halaman error, bukan pesan "Ukuran ... maksimal ..." | `BODY_SIZE_LIMIT=3M` di `.env` (contohnya di `.env.example`): lampiran 2 MB ditambah isian lain. Dulu `1M`, dinaikkan untuk lampiran izin (I4-16) |
| Komponen `Input` dari `ui/` dipakai untuk isian file | Error "Failed to set the 'value' property" saat memilih file, karena `Input` mengikat `value` | Pakai `FileField`, atau `<input type="file">` biasa seperti di `attachment-field.svelte` |
| `bind:ref` (atau prop lain yang ditulis `$bindable(nilaiBawaan)`, seperti `ref` di komponen `ui/`) diikat ke variabel yang awalnya `undefined` | Halaman error 500 (`props_invalid_value`) | Beri nilai awal: `let input = $state<HTMLInputElement \| null>(null)` |
| Alamat action `?/promote` menggantikan seluruh query di alamat halaman (`?ke=5`) | Action tidak tahu tahun ajaran tujuan yang sedang dibuka | Kirim lewat isian tersembunyi, misalnya `targetYearId` |
| `new Set()` atau `new Map()` yang diubah isinya di komponen | `npm run lint` gagal (`svelte/prefer-svelte-reactivity`). Perubahan isinya tidak diketahui Svelte | `SvelteSet` atau `SvelteMap` dari `svelte/reactivity`. Untuk hitungan sementara, tulis tanpa mengubah isi Set |
| `invalidateAll`, `pushState`, `replaceState`, dan opsi `replaceState` di `goto` sudah usang (*deprecated*) sejak SvelteKit 3.5 | Akan dihapus di versi berikutnya. Banyak contoh di internet masih memakainya | `refreshAll()`, dan `goto(alamat, { shallow: true, replace: true })` |
| Server Action yang dipanggil langsung dari kode, misalnya kiriman absen setelah lokasi GPS didapat | Tidak ada padanan yang stabil. Remote functions masih eksperimen | Form action biasa yang dikirim dengan `fetch` dan dibaca dengan `deserialize` (contohnya di catatan MG-13) |
| Snippet ditulis di dalam isi komponen lain | `npm run check` gagal: snippet itu dianggap props komponen tersebut | Tulis isinya langsung, atau letakkan snippet di luar komponen |
| `goto("/alamat")` ditulis langsung | `npm run lint` gagal (`svelte/no-navigation-without-resolve`) | `goto(resolve("/alamat"))`, dengan `resolve` dari `$app/paths` |
| Baris baru di antara dua tag. JSX membuangnya, Svelte menjadikannya satu spasi | Teks berbeda dari aplikasi lama, misalnya ada spasi yang dulu tidak ada | Jika di aplikasi lama tanpa spasi, tulis tag-tagnya bersambung. Prettier memecahnya lagi ke baris baru, jadi beri `<!-- prettier-ignore -->` di atasnya |
| Alamat di QR diambil dari `url.origin`. Saat `npm run dev`, isinya selalu `http://` ditambah host yang diminta | Dibuka lewat tunnel, QR berisi alamat `http://`, bukan `https://` | Isi `APP_URL` dengan alamat tunnel. Saat `npm start`, `ORIGIN` sudah berisi alamat tunnel, jadi QR sudah benar |
| Setelah form `?/nama` berhasil, `update()` dari `use:enhance` pindah ke alamat action tanpa `?/nama` (perilaku baru SvelteKit 3.5). Alamat itu sudah kehilangan query halaman, misalnya `?dari=...&sampai=...` | Pilihan di halaman kembali ke bawaan. Pesan hasil di `ActionForm` hilang, karena dibuang `afterNavigate` | `update({ navigate: false })`, seperti di `ActionForm` dan `ConfirmActionButton`. Alamat tidak berubah, sama dengan Server Action |
| `load` halaman mengembalikan `title` untuk judul di isi halaman | Judul tab browser ikut berubah, karena layout utama menyusunnya dari `page.data.title` | Pakai nama lain, misalnya `heading` |
| Komponen mengimpor kode yang membaca `process.env`, misalnya pengaturan zona waktu sekolah | Halaman rusak di browser, karena `process` hanya ada di server | Simpan kode itu di `#lib/server/`, supaya build gagal jika terbawa ke browser. Teks yang membutuhkannya disusun di `load` |
| `proxy.ts` mengalihkan dengan kode 307 (bawaan `NextResponse.redirect()`), sedangkan contoh SvelteKit memakai 303 | Kode status berbeda dari aplikasi lama. Tes R-05 gagal | Di `hooks.server.ts`: 307 untuk GET, 303 untuk kiriman form. Pemeriksaan di `+server.ts` tidak sempat berjalan, karena hook mengalihkan lebih dulu |

**Tampilan** (ditemukan dengan membandingkan screenshot kedua aplikasi, MG-16)

| Jebakan | Akibat jika terlewat | Cara menangani |
|---|---|---|
| Svelte membuang spasi di awal isi blok `{#if}` dan `{:else}`. JSX menyimpan `{" · "}` | Teks menempel, misalnya "3 jadwal· Lihat daftar siswa" | Jika semua cabang diawali spasi, tulis spasinya sebelum `{#if}`. Jika hanya satu cabang, tulis `{" · "}` di dalam blok, dan matikan aturan lint `svelte/no-useless-mustaches` untuk baris itu |
| `buttonVariants` di shadcn-svelte (tailwind-variants) selalu membuang kelas yang bertabrakan. Di shadcn React (cva), itu hanya terjadi di dalam `<Button>` | Tautan berbentuk tombol tampil berbeda dari aplikasi lama: garis tepi muncul, ikon dan sudut tombol kecil berubah | Selama migrasi ditiru dengan `legacyButtonVariants`. Setelah peralihan diganti `buttonVariants` biasa (bug lama MG-16 di bagian 9) |
| Kelas tambahan ditulis bersambung setelah `selectClassName`, misalnya `"{selectClassName} w-auto"`. Kelas tidak digabung, jadi urutan CSS yang menentukan | `w-full` bawaan menang: filter di halaman daftar memanjang satu baris penuh, bertumpuk ke bawah | `cn(selectClassName, "w-auto")` |
| `@lucide/svelte` terbaru lebih baru dari `lucide-react` di aplikasi lama | 3 dari 55 ikon tergambar berbeda | Pakai versi yang sama, 1.67.0 |
| `next/font` diam-diam menambah *preload* file font dan font cadangan yang ukurannya disetel. `@fontsource` hanya menyediakan file font | Teks di dalam `<select>` 1 piksel lebih rendah di Chrome. Saat koneksi lambat, tata letak bergeser ketika font selesai diunduh | Opsi `preload` di `resolve` (`hooks.server.ts`) untuk file font latin. Font cadangan di `app.css`, dengan angka dari CSS hasil build aplikasi lama |

**Drizzle**

| Jebakan | Akibat jika terlewat | Cara menangani |
|---|---|---|
| Penulisan bersarang di Prisma otomatis berada dalam satu transaksi | Data setengah jadi, misalnya akun tanpa data guru | Bungkus dengan `db.transaction` |
| `@updatedAt` diisi oleh Prisma, bukan oleh database | Kolom tidak pernah berubah, tanpa error | `.$onUpdate()` |
| Kolom jam dan tanggal bawaan Drizzle berupa teks | Hitungan jam pelajaran dan status Terlambat salah | Tipe kolom sendiri untuk jam, mode `date` untuk tanggal |
| Waktu tersimpan atau terbaca dengan zona waktu yang salah | Jam absen bergeser 7 jam | Jalankan tes E2E juga dengan zona waktu server lain: `TZ=UTC npm run test:e2e`. Selama migrasi diperiksa dengan `db:dump` di dua zona waktu (MG-04). Skrip itu dihapus di MG-18 karena butuh Prisma |
| Koordinat bawaan Drizzle berupa teks | Hitungan jarak GPS salah | `numeric` mode `number` |
| Kode error berbeda (`P2002` menjadi `23505`, EXCLUDE menjadi `23P01`), dan dibungkus `DrizzleQueryError` | Pesan "data sudah ada" berubah menjadi halaman error | `db-errors.ts`, yang juga memeriksa `error.cause` |
| Tanggal JavaScript dimasukkan langsung ke `` sql`...` `` | Tersimpan atau dibandingkan dengan jam lokal: bergeser 7 jam di WIB, tanpa error | Bandingkan lewat operator kolom, misalnya `gt(auditLogs.createdAt, tanggal)`, yang mengirim waktu UTC. Atau kirim `tanggal.toISOString()` |
| `_count`, `some`, dan `none` tidak punya padanan langsung yang sama | Angka atau penyaringan di daftar salah | `db.$count`, subquery, filter relasi Drizzle 1.0, atau `exists` dan `notExists` |
| `mode: "insensitive"` | Pencarian jadi membedakan huruf besar dan kecil | `ilike` |
| Nilai `undefined` di `where`. Prisma melewatkannya, Drizzle 1.0 menolaknya | Halaman error 500: "Unexpected 'undefined' in filter value" | `EmptyFilter` dari `drizzle-orm`, atau kuncinya tidak ditulis |
| Kolom tanggal dibandingkan langsung di `where` relational query, misalnya `sessionDate: tanggal` | `npm run check` gagal: nilai langsung hanya untuk angka, teks, dan boolean | `sessionDate: { eq: tanggal }` |
| "Kolom kosong" ditulis `null` seperti di Prisma | Filter tidak sesuai | `{ isNull: true }` |
| `findFirst` yang tidak menemukan data mengembalikan `undefined`, bukan `null` seperti Prisma | Nilai `undefined` ikut terkirim ke tampilan atau ke perbandingan `=== null` | Ubah dengan `?? null` jika nilainya dipakai lebih lanjut |
| Filter bersama ditulis `as const` | `npm run check` gagal: daftar `OR` yang readonly ditolak | `as const` hanya pada nilai, misalnya `{ isNull: true as const }` |
| Transaksi bentuk daftar | Tidak ada padanannya di Drizzle | Diubah ke bentuk fungsi |
| `findMany` dan `count` Prisma memakai objek `where` yang sama, sedangkan `db.$count` hanya menerima kondisi SQL | Filter ditulis dua kali dan bisa berbeda, sehingga jumlah tidak cocok dengan daftar | Tulis filternya sekali sebagai fungsi SQL, pakai di `db.$count` dan di `findMany` lewat `where: { RAW: (t) => ... }`. Kolomnya diambil dari `t`, karena tabelnya diberi alias (`"d0"`) |
| `update` dan `delete` di Drizzle tidak punya filter lewat relasi seperti `deleteMany` Prisma | Kode tidak bisa ditulis seperti versi lama | Subquery: `inArray(kolom, db.select({ id }).from(...).where(...))` |
| Urutan hasil `returning` dari insert banyak baris tidak dijanjikan PostgreSQL | Id tertukar antarbaris, misalnya akun siswa A terhubung ke data siswa B | Cocokkan lewat kolom unik (NIS), bukan urutan baris |
| EXCLUDE tidak bisa ditulis di skema Drizzle, dan `pull` membacanya sebagai index biasa | Riwayat kelas yang tumpang tindih tidak lagi ditolak database | SQL manual di migrasi. `push` hanya dengan `--explain`. `db:check-schema` melewati rencana penghapusan index-nya |
| Drizzle 1.0 masih RC | Perilaku berubah saat naik versi | Versi dikunci. Naik versi hanya dengan sengaja, setelah membaca catatan rilisnya |
| Migrasi dikenali dari nama foldernya. Isi file tidak dibandingkan | Folder yang diganti namanya dijalankan lagi, lalu gagal (`already exists`). Isi yang diubah setelah dijalankan tidak pernah sampai ke database yang sudah menjalankannya, tanpa error | Migrasi yang sudah dijalankan tidak diubah. Perubahan selalu lewat migrasi baru (`npm run db:generate`) |
| `drizzle-kit pull --init` untuk database lama | Yang dicatat migrasi baru hasil baca database, bukan migrasi milik proyek. EXCLUDE tidak ikut. Ditolak jika folder berisi lebih dari satu migrasi | `npm run db:baseline` |
| `npm run db:migrate` ke database buatan Prisma | Gagal dengan `type "AttendanceMethod" already exists` | `npm run db:reset` jika isinya boleh hilang, `npm run db:baseline` jika harus tetap |

**Lingkungan kerja**

| Jebakan | Akibat | Cara menangani |
|---|---|---|
| Dua dev server dijalankan bersamaan, misalnya aplikasi lama dan baru selama migrasi | RAM habis | Jalankan satu per satu, dengan batas memori (aturan 8 nomor 7) |
| Laptop memakai Node.js versi lama | SvelteKit 3 tidak mau jalan | Node.js 22.17 ke atas |
| Perintah disimpan di variabel shell, misalnya `PSQL="docker exec ... psql"` lalu `$PSQL -c ...`, di zsh (bawaan macOS) | zsh tidak memecah isi variabel menjadi beberapa kata, jadi perintahnya tidak jalan. Pesan errornya mudah terlewat, dan perbandingan sesudahnya memakai data lama | Fungsi shell, atau tulis perintahnya langsung. Sebelum percaya hasil perbandingan, pastikan databasenya memang baru dibuat |
| npm 12 tidak menjalankan skrip pemasangan paket | Muncul peringatan untuk `argon2` dan `esbuild` saat `npm install` | Abaikan. Keduanya sudah membawa file jadi, dan tetap jalan |

## 12. Hasil Pengukuran

Diisi di MG-01 (sebelum) dan MG-19 (sesudah), di PC pemilik repo.

| Ukuran | Sebelum (Next.js + Prisma) | Sesudah (SvelteKit + Drizzle) |
|---|---|---|
| Waktu dev server siap | | |
| Waktu buka 10 halaman pertama kali (dev) | | |
| Puncak RAM dev server | | |
| Waktu build production | | |
| Puncak RAM production, 4 pengguna simulasi | | |
| Puncak RAM VS Code | | |
| Jumlah baris kode (di luar kode buatan otomatis) | 18.259 | 21.649 |

Baris kode aplikasi lama dihitung dari file `.ts`, `.tsx`, dan `.css` di `src/` pada commit `ba8ba77`, tanpa `src/generated/`. Aplikasi baru dihitung dari file `.ts`, `.svelte`, dan `.css` di `src/` setelah MG-18. Keduanya termasuk unit test dan komponen `ui/` dari shadcn.

Aplikasi baru lebih panjang 3.390 baris (19%), dalam 350 file. Aplikasi lama 233 file.

| Jenis file | Lama | Baru |
|---|---|---|
| Tampilan (`.tsx` di aplikasi lama, `.svelte` di aplikasi baru) | 9.858 | 8.511 |
| Kode lain (`.ts`, tanpa unit test) | 7.184 | 11.731 |
| Unit test (`.test.ts`) | 1.061 | 1.222 |
| CSS | 156 | 185 |

Kode tampilan lebih pendek. Yang bertambah adalah file `.ts`. Sebagian karena kode yang dulu ditulis di dalam `page.tsx` (membaca database, lalu menampilkan) sekarang ada di `+page.server.ts`. Itu hanya memindahkan baris dari tampilan ke `.ts`, jadi tidak menjelaskan seluruh tambahannya. Penyebab lainnya belum diteliti.

## 13. Catatan Belajar

Isinya:
- contoh kode lama dan kode baru, beserta SQL yang dihasilkan, untuk setiap pola (mulai MG-09): daftar, relasi, hitungan, filter relasi, transaksi, penulisan bersarang, form dengan validasi, dan unduhan file;
- jebakan yang ditemukan, dan bagaimana menemukannya;
- kesimpulan: kapan Next.js + Prisma lebih cocok, dan kapan SvelteKit + Drizzle.

### Tahap 1: Kerangka (MG-03 sampai MG-08)

**Form login: Server Action menjadi form action**

Lama (`src/app/actions/auth.ts`, dipanggil lewat `useActionState` di komponen klien):

```ts
export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  // ...validasi, cek kunci, cek password
  if (!user || !passwordOk) return { message: INVALID_LOGIN, username };
  redirect(user.mustChangePassword ? ACCOUNT_PATH : ROLE_HOME[user.role]);
}
```

Baru (`sveltekit/src/routes/login/+page.server.ts`, dikirim dari form biasa dengan `use:enhance`):

```ts
export const actions: Actions = {
  default: async ({ request, cookies }) => {
    // ...validasi, cek kunci, cek password (sama)
    if (!user || !passwordOk) return fail(400, { message: INVALID_LOGIN, username });
    redirect(303, user.mustChangePassword ? ACCOUNT_PATH : ROLE_HOME[user.role]);
  },
};
```

Hasil gagal sampai ke halaman sebagai prop `form`. Karena yang dikirim adalah form HTML biasa, login tetap jalan walaupun JavaScript belum selesai dimuat.

**Sesi login: `proxy.ts` dan `cache()` menjadi `hooks.server.ts`**
- Pengguna dibaca sekali per request di `handle`, lalu disimpan di `locals.user`. `requireRole(locals, ...)` cukup membaca `locals`, tanpa query lagi.
- Di Next.js, `proxy.ts` harus melewatkan Server Action, karena pengalihan di sana merusak balasan action (PU-01). Di SvelteKit, `redirect()` di `handle` diubah menjadi balasan yang benar untuk setiap jenis request, termasuk form `use:enhance` (dibaca dari kode SvelteKit, `respond.js`).

**Jebakan yang ditemukan, dan bagaimana menemukannya**
- **Judul tab tertinggal "Masuk" setelah login.** Ditemukan dengan membaca hasil compile Svelte: `<title>` hanya mengisi `document.title`, tanpa mengembalikannya saat halaman ditutup.
- **Semua form ditolak di `npm start` tanpa `ORIGIN`, juga di `localhost`.** Ditemukan dari kode `adapter-node`, lalu dibuktikan dengan `curl`: 403 tanpa `ORIGIN`, dan pesan validasi biasa (400) dengan `ORIGIN`.
- **Tanggal di `sql` mentah bergeser 7 jam.** Dibuktikan dengan skrip kecil yang menjalankan query yang sama dengan `TZ=UTC` dan `TZ=Asia/Jakarta`: untuk waktu 00:00 UTC, database menulis 07:00. Tes L-11 (kunci login setelah 5 kali gagal) ikut membuktikan cara yang benar: server berjalan dengan zona WIB dan database dengan UTC, dan kuncinya tetap bekerja.
- **`Handle` dan `SubmitFunction` tidak lagi diekspor `@sveltejs/kit`.** Ditemukan oleh `npm run check`.

**Pilihan lain di tahap ini**
- Import `#lib/...js` lewat `imports` di `package.json`, pengganti `@/lib/...`.
- Ikon diimpor satu per satu (`@lucide/svelte/icons/<nama>`). Impor dari `@lucide/svelte` sekaligus membuat dev server ikut memproses semua ikon.
- ESLint tanpa pemeriksaan tipe, sama dengan aplikasi lama, supaya hemat RAM. Akibatnya aturan `svelte/no-navigation-without-resolve` dimatikan untuk link, karena link yang dikirim lewat props hanya bisa diperiksa dengan tipe. Aplikasi ini selalu dipasang di alamat utama, jadi `resolve()` tidak dibutuhkan.
- Query bertingkat memakai relational query Drizzle (`db.query.users.findFirst({ where: { id }, with: { ... } })`), yang bentuknya mirip Prisma. Query lain memakai `db.select()`.

### Tahap 2: Modul

**MG-09 dan MG-10: pola halaman data master**

Satu kelompok halaman (misalnya guru) sekarang berisi:
- `+page.server.ts` di setiap halaman: `load` untuk membaca data dan `actions` untuk menyimpan. Keduanya memanggil `requireRole`.
- `+page.svelte` untuk tampilan.
- `teacher-form.svelte` dan `teacher.server.ts` di folder modul: form dan kode yang dipakai halaman tambah dan ubah.

Server Action yang diikat ke id (`updateTeacher.bind(null, id)`) menjadi action bernama di halaman detail (`?/update`, `?/delete`, `?/setActive`). Id-nya dibaca dari alamat halaman (`params.id`). Setelah berhasil, action memasang pesan flash lalu `redirect(303, ...)`, atau mengembalikan `{ success, message }` jika pengguna tetap di halaman yang sama (Pengaturan, tambah jurusan).

**Hitungan data terkait (`_count`)**

Lama:

```ts
prisma.subject.findMany({
  orderBy: [{ isActive: "desc" }, { group: "asc" }, { name: "asc" }],
  include: { _count: { select: { schedules: true } } },
});
```

Baru:

```ts
db.query.subjects.findMany({
  orderBy: { isActive: "desc", group: "asc", name: "asc" },
  extras: { scheduleCount: (t) => db.$count(schedules, eq(schedules.subjectId, t.id)) },
});
```

SQL yang dihasilkan (dari `.toSQL()`, kolom lain diringkas):

```sql
select "d0"."id" as "id", ...,
  ((select count(*) from "schedules" where "schedules"."subject_id" = "d0"."id")) as "scheduleCount"
from "subjects" as "d0"
order by "d0"."is_active" desc, "d0"."group" asc, "d0"."name" asc
```

**Pencarian dan filter relasi**

Lama (`contains` dengan `mode: "insensitive"`, dan `some` untuk relasi banyak):

```ts
where: {
  OR: [
    { name: { contains: query, mode: "insensitive" } },
    { user: { username: { contains: query, mode: "insensitive" } } },
    { students: { some: { name: { contains: query, mode: "insensitive" } } } },
  ],
}
```

Baru (`like` berisi `` `%${query}%` ``):

```ts
where: {
  OR: [{ name: { ilike: like } }, { user: { username: { ilike: like } } }, { students: { name: { ilike: like } } }],
}
```

Filter relasi, baik ke satu data (`user`) maupun banyak (`students`), menjadi `exists`:

```sql
where ("d0"."name" ilike $1)
   or (exists (select * from "users" as "f0" where "d0"."user_id" = "f0"."id" and "f0"."username" ilike $2))
   or (exists (select * from "students" as "f0" where "d0"."id" = "f0"."parent_id" and "f0"."name" ilike $3))
```

**Penulisan bersarang menjadi transaksi**

Lama (akun dan data guru dalam satu perintah, otomatis satu transaksi):

```ts
prisma.teacher.create({
  data: { nip, name, user: { create: { username, role: "TEACHER", passwordHash } } },
});
```

Baru:

```ts
db.transaction(async (tx) => {
  const [user] = await tx.insert(users).values({ username, role: "TEACHER", passwordHash }).returning({ id: users.id });
  const [teacher] = await tx.insert(teachers).values({ userId: user.id, nip, name }).returning();
  return teacher;
});
```

SQL: dua perintah di antara `begin` dan `commit`, misalnya `insert into "users" (...) values (default, $1, $2, $3, default, default, default) returning "id"`. Ubah data guru juga menjadi dua `update` dalam satu transaksi.

**`upsert` menjadi `insert ... on conflict`** (Pengaturan)

```ts
db.insert(appSettings)
  .values({ key, value, updatedAt: new Date() })
  .onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt: new Date() } });
```

```sql
insert into "app_settings" ("key", "value", "updated_at") values ($1, $2, $3)
on conflict ("key") do update set "value" = $4, "updated_at" = $5
```

**MG-11: hitungan per kelompok, nilai terkecil dan terbesar, dan form yang saling bergantung**

`groupBy` Prisma menjadi select biasa dengan `.groupBy()` (daftar tahun ajaran):

```ts
// Lama
prisma.schedule.groupBy({ by: ["semesterId"], _count: { _all: true } });
// Baru
db.select({ semesterId: schedules.semesterId, count: count() }).from(schedules).groupBy(schedules.semesterId);
```

```sql
select "semester_id", count(*) from "schedules" group by "schedules"."semester_id"
```

Di daftar kelas, hitungan siswa per kelas tidak lagi memakai `groupBy`, tetapi `extras` di query kelas, dengan kondisi "terdaftar pada tanggal itu" (`enrollmentCoversSql`). Hasilnya satu query, bukan dua.

`aggregate` dengan `_min` dan `_max` menjadi `min()` dan `max()`. Filter relasi Prisma (`schedule: { semesterId }`) menjadi `innerJoin`:

```sql
select min("attendance_sessions"."session_date"), max("attendance_sessions"."session_date")
from "attendance_sessions" inner join "schedules" on "attendance_sessions"."schedule_id" = "schedules"."id"
where "schedules"."semester_id" = $1
```

`upsert` dengan kunci gabungan (tahun ajaran dan nomor semester) memakai `target` berupa daftar kolom:

```ts
tx.insert(semesters)
  .values({ academicYearId: yearId, ...s })
  .onConflictDoUpdate({ target: [semesters.academicYearId, semesters.number], set: { startDate: s.startDate, endDate: s.endDate } });
```

Hitungan lewat relasi dua tingkat (jadwal di semester milik tahun ajaran tertentu) menjadi subquery `in`:

```ts
db.$count(schedules, inArray(schedules.semesterId, db.select({ id: semesters.id }).from(semesters).where(eq(semesters.academicYearId, yearId))));
```

```sql
select count(*) from "schedules" where "schedules"."semester_id" in (select "id" from "semesters" where "semesters"."academic_year_id" = $1)
```

Pola lain:
- `createMany` menjadi satu `insert` dengan banyak baris: `db.insert(classes).values([...])`.
- Penulisan bersarang `classes: { deleteMany: {}, create: [...] }` (kelas terdampak kegiatan) menjadi `delete` lalu `insert` dalam satu transaksi.
- `classes: { some: {} }` ("punya minimal satu kelas") cukup ditulis `classes: true`.
- Form yang isiannya saling bergantung (nama kelas terisi dari tingkat, jurusan, dan rombel; kelas mengikuti semester; tanggal mengikuti tahun mulai) memakai `$state` yang nilai awalnya dibaca sekali dengan `untrack(...)`, sama dengan `useState` di React. `key` React untuk mengulang isian menjadi `{#key ...}`.

**MG-12: siswa, impor, dan kenaikan kelas**

Daftar siswa memakai filter yang sama untuk daftar (dibatasi 200) dan jumlah totalnya. Di Prisma cukup satu objek `where` untuk `findMany` dan `count`. Di Drizzle, `db.$count` hanya menerima kondisi SQL, jadi filternya ditulis sekali sebagai fungsi SQL:

```ts
const filter = (t: typeof students) =>
  and(
    status ? eq(t.status, status) : undefined,
    selectedClass ? exists(db.select({ id: classEnrollments.id }).from(classEnrollments).where(and(eq(classEnrollments.studentId, t.id), ...))) : undefined,
    query ? or(ilike(t.name, `%${query}%`), like(t.nis, `%${query}%`), like(t.nisn, `%${query}%`)) : undefined,
  );

db.query.students.findMany({ where: { RAW: (t) => filter(t) ?? EmptyFilter }, orderBy: { name: "asc" }, limit: 200, ... });
db.$count(students, filter(students));
```

Di dalam `findMany`, tabel siswa diberi alias `"d0"`, jadi kolomnya diambil dari `t`, bukan dari `students`:

```sql
select "d0"."id", ... from "students" as "d0"
where (("d0"."status" = $1)
  and (exists (select "id" from "class_enrollments" where (("class_enrollments"."student_id" = "d0"."id") and ...)))
  and (("d0"."name" ilike $5) or ("d0"."nis" like $6) or ("d0"."nisn" like $7)))
order by "d0"."name" asc limit $8
```

Penulisan banyak data sekaligus:
- `updateMany` menjadi `update(...).where(inArray(kolom, daftarId))`. `createMany` menjadi `insert(...).values([...])`.
- `deleteMany` dengan filter lewat relasi (riwayat kelas di tahun ajaran tujuan, saat kenaikan dibatalkan) menjadi subquery:

```sql
delete from "class_enrollments"
where ("class_enrollments"."student_id" in ($1, $2))
  and ("class_enrollments"."class_id" in (select "id" from "classes" where "classes"."academic_year_id" = $3))
```

- `connect` dan `disconnect` (menghubungkan siswa ke orang tua) cukup mengisi kolom `parentId` atau mengosongkannya dengan `null`.
- `{ in: [] }` (daftar kosong, misalnya file impor tanpa NISN) aman: Drizzle menulisnya `where 1 = 0`, hasilnya kosong seperti Prisma.

**Impor siswa: satu per satu atau banyak baris sekaligus**

Versi lama memakai `$transaction([...])` berisi satu `create` bersarang per siswa (akun, data siswa, riwayat kelas), jadi 3 perintah per siswa. Versi baru memakai 3 `insert` banyak baris dalam satu transaksi. Id akun dan id siswa dari `returning` dicocokkan lewat NIS, karena PostgreSQL tidak menjanjikan urutan hasilnya.

Hasil ukur untuk satu kelas (36 siswa) dengan database di laptop yang sama, median dari 7 kali, transaksinya dibatalkan:

| Bagian | Waktu |
|---|---|
| Membuat hash password awal (argon2, 36 kali) | 684 ms |
| Insert satu per satu (108 perintah) | 15 ms |
| Insert banyak baris (3 perintah) | 4 ms |

Waktu impor hampir seluruhnya untuk hash password. Insert banyak baris sekitar 4 kali lebih cepat, tetapi selisihnya kecil di database lokal. Selisihnya baru terasa jika database ada di server lain: setiap perintah menunggu jaringan, sehingga 108 perintah jauh lebih lama daripada 3.

**Form dengan isian file, Set, dan alamat action**
- Isian file memakai `FileField` di dalam `<ActionForm enctype="multipart/form-data">`. Pratinjau CSV dibaca di browser dari `onFileChange`, dengan fungsi yang sama dengan action (`parseStudentCsv`).
- Template CSV (`route.ts` di Next.js) menjadi `+server.ts` dengan fungsi `GET`. Tautannya memakai atribut `download`, yang tidak ditangani router SvelteKit.
- Daftar siswa yang tinggal kelas (dan kelas terpilih di kalender) memakai `SvelteSet`: `stay.add(id)` langsung memperbarui tampilan. Sebelumnya Set dibuat baru setiap berubah. Ditemukan lewat `npm run lint`.
- Halaman kenaikan per kelas dibuka dengan `?ke=<tahun tujuan>`. Alamat action `?/promote` menggantikan query itu, jadi tahun tujuan dikirim lewat isian tersembunyi.

**Jebakan yang ditemukan, dan bagaimana menemukannya**
- **`undefined` di `where` membuat halaman error 500.** Prisma melewatkan filter yang `undefined`, Drizzle 1.0 menolaknya. Ditemukan oleh tes I4-04: menyimpan mapel menghasilkan error 500, dan log server berisi "Unexpected 'undefined' in filter value". Setelah itu semua filter bersama (`enrolledOn`, `participantWhere`) diperiksa, karena juga masih memakai `null` dan `some` dari Prisma.
- **Filter bersama dengan `as const` ditolak tipe Drizzle.** Ditemukan oleh `npm run check`.
- **Form Pengaturan sempat menampilkan nilai lama setelah disimpan.** Ditemukan saat membaca kode `use:enhance` (`@sveltejs/kit/src/runtime/app/forms/client.js`): form dikosongkan sebelum data baru dimuat. Pada versi React, form baru dikosongkan setelah data baru tiba.
- **Batas kiriman 512 KB di `adapter-node`.** Ditemukan saat membaca `node_modules/@sveltejs/adapter-node/src/handler.js` sebelum memindahkan impor: batas itu berlaku sebelum action berjalan, jadi pesan "Ukuran file maksimal 512 KB." tidak pernah muncul. Ditambahkan `BODY_SIZE_LIMIT=1M` di `.env.example`.
- **`npm run lint` gagal saat dijalankan di MG-12.** 36 file dari MG-09 sampai MG-12 belum rapi formatnya, dan `Set` yang diubah isinya di pemilih kelas kalender (MG-11) ditandai. Format dirapikan dengan `npm run format`. Sejak itu `npm run lint` dijalankan setiap modul selesai, bersama `npm run check`.

**MG-13: sesi dan absen**

**Server Action yang dipanggil dari kode menjadi form action yang dikirim dengan `fetch`**

Absen siswa tidak dikirim dari form. Setelah QR terbaca dan lokasi GPS didapat, kodenya langsung memanggil Server Action dengan objek:

```ts
// Lama (src/app/siswa/absen/attendance-flow.tsx)
const result = await submitAttendance({ token, mode, latitude, longitude, accuracy });
```

SvelteKit punya remote functions untuk ini, tetapi masih eksperimen (aturan 8 nomor 6). Penggantinya form action biasa (`kirim` di `siswa/absen/+page.server.ts`), yang dikirim dengan `fetch` seperti contoh di dokumentasi form actions:

```ts
// Baru (sveltekit/src/routes/siswa/absen/attendance-flow.svelte)
const response = await fetch("/siswa/absen?/kirim", {
  method: "POST",
  headers: { accept: "application/json", "x-sveltekit-action": "true" },
  body: new URLSearchParams({ token, mode, latitude: String(position.latitude), ... }),
});
const result = deserialize(await response.text());
if (result.type === "success") return result.data;
if (result.type === "redirect") await applyAction(result); // misalnya sesi login sudah habis
```

- Isinya teks form, jadi angka diubah lagi di server dengan `Number(...)`, lalu diperiksa zod seperti dulu. Isian kosong dijadikan `NaN` supaya ditolak, karena `Number("")` bernilai 0.
- Pemeriksaan asal kiriman (CSRF) tetap berlaku untuk kiriman ini.
- Hasil `redirect` diteruskan ke `applyAction`, sama dengan yang dilakukan `use:enhance`. Di aplikasi lama, Next.js mengikuti `redirect()` dari Server Action dengan sendirinya.
- Token dihapus dari alamat halaman setelah terkirim (supaya refresh tidak mengirim ulang) dengan `goto(resolve("/siswa/absen"), { shallow: true, replace: true })`. `replaceState` dari `$app/navigation`, yang biasa dipakai untuk ini, sudah usang di SvelteKit 3.5.

**Satu action dipakai dua halaman (absen manual)**

`actions/manual-attendance.ts` dulu diimpor halaman sesi guru dan halaman sesi Admin. Di SvelteKit, action milik halaman. Kodenya dipindah ke `#lib/server/attendance/manual.ts`, lalu kedua halaman mendaftarkannya dengan nama yang sama. Pemeriksaan peran tetap ditulis di halamannya:

```ts
// sveltekit/src/routes/admin/sesi/[id]/+page.server.ts
export const actions: Actions = {
  manual: async ({ locals, params, request }) =>
    recordManualAttendance(requireRole(locals, "ADMIN"), requireId(params.id), await request.formData()),
  cancelManual: async ({ locals, request }) => cancelManualAttendance(requireRole(locals, "ADMIN"), await request.formData()),
};
```

Isi halaman sesi yang sama untuk guru dan Admin (jam penting, daftar hadir, ringkasan) juga dipindah ke satu fungsi, `getSessionPageData`.

**Penulisan bersarang dan transaksi bentuk daftar**

Absen masuk menulis baris absen dan catatan lokasinya. Prisma melakukannya dengan satu `create` bersarang:

```ts
// Lama
prisma.attendance.create({
  data: { sessionId, studentId, checkInAt: now, status, events: { create: { ...eventData, eventType: "CHECK_IN" } } },
});
// Baru
db.transaction(async (tx) => {
  const [row] = await tx.insert(attendance).values({ sessionId, studentId, checkInAt: now, status }).returning({ id: attendance.id });
  await tx.insert(attendanceEvents).values({ ...eventData, attendanceId: row.id, eventType: "CHECK_IN" });
  return row;
});
```

Jika tombol absen ditekan dua kali, kiriman kedua ditolak constraint unik `attendance_session_id_student_id_key`. Transaksinya batal seluruhnya, lalu error itu ditangkap `isUniqueViolation` dan siswa mendapat jawaban "Anda sudah tercatat hadir". Absen selesai (`$transaction([update, create])`) juga menjadi `db.transaction`.

**Hitungan lewat relasi dua tingkat**

Jumlah izin yang menunggu konfirmasi wali kelas (beranda guru):

```ts
// Lama
prisma.leaveRequest.count({
  where: { status: "PENDING", student: { enrollments: { some: { classId: { in: homeroomIds }, ...enrolledOn(date) } } } },
});
// Baru
db.$count(
  leaveRequests,
  and(
    eq(leaveRequests.status, "PENDING"),
    exists(
      db.select({ id: classEnrollments.id }).from(classEnrollments).where(
        and(eq(classEnrollments.studentId, leaveRequests.studentId), inArray(classEnrollments.classId, homeroomIds), enrollmentCoversSql(date)),
      ),
    ),
  ),
);
```

```sql
select count(*) from "leave_requests"
where ("leave_requests"."status" = $1)
  and (exists (select "id" from "class_enrollments"
               where ("class_enrollments"."student_id" = "leave_requests"."student_id")
                 and ("class_enrollments"."class_id" in ($2, $3))
                 and ("class_enrollments"."joined_at" <= $4)
                 and (("class_enrollments"."left_at" is null) or ("class_enrollments"."left_at" >= $5))))
```

Prisma melewati tabel siswa (`student`, lalu `enrollments`). Di SQL baru, riwayat kelas langsung dicocokkan lewat `student_id` milik izin, jadi tabel siswa tidak perlu ikut.

**Kode yang hanya jalan di browser**
- `html5-qrcode` diimpor dinamis di dalam `onMount`: hanya dimuat di browser, tidak pernah saat render di server, dan baru diunduh saat pemindai dibuka.
- `lib/client/geolocation.ts` cukup diimpor biasa. Isinya hanya fungsi, dan `navigator` baru disentuh saat fungsinya dipanggil di browser. Ini berbeda dari rencana di bagian 10, yang meminta keduanya diimpor dinamis.
- Gambar QR tetap dibuat di server dengan `qrcode` (data URL di `load`), sama dengan aplikasi lama. Paket yang dipakai server saat berjalan (`qrcode`) masuk `dependencies`. Paket yang hanya untuk browser (`html5-qrcode`) masuk `devDependencies`, karena ikut dibundel saat build.
- Daftar hadir diperbarui setiap 10 detik dengan `refreshAll()` (pengganti `router.refresh()`), hanya saat tab sedang dilihat.

**Hasil uji MG-13**
- Tes E2E `11`, `13`, dan proyek `mobile`, beserta tes sesi dan absen di file `15` sampai `17`, lulus di aplikasi baru. Yang masih gagal hanya tes halaman modul lain: riwayat siswa, dashboard, dan laporan (MG-15), serta izin dan dispensasi (MG-14).
- `db:dump` setelah tes absen berjalan (3 sesi, 9 absen termasuk 1 absen manual, 11 catatan lokasi): hasil Prisma dan Drizzle sama persis, baik dengan `TZ=UTC` maupun `TZ=Asia/Jakarta`. Jam absen tersimpan dalam UTC yang benar.
- Uji dengan HP sungguhan lewat tunnel belum dikerjakan. Pindah ke MG-16 (panduan uji bagian 7).

**Jebakan yang ditemukan, dan bagaimana menemukannya**
- **`invalidateAll`, `replaceState`, dan `pushState` sudah usang di SvelteKit 3.5.** Ditemukan saat membaca tipe `$app/navigation` (`node_modules/@sveltejs/kit/types/index.d.ts`, tanda `@deprecated`), sebelum menulis pembaruan otomatis daftar hadir. Penggantinya `refreshAll()` dan `goto(..., { shallow: true, replace: true })`.
- **Snippet di dalam isi komponen menjadi props komponen itu.** Ditemukan oleh `npm run check`: tombol-tombol di kartu hasil absen ditulis sebagai snippet di dalam `<StatusCard>`, dan Svelte menganggapnya props `StatusCard`.
- **`goto` dengan alamat yang ditulis langsung ditolak lint.** Ditemukan oleh `npm run lint` (`svelte/no-navigation-without-resolve`). Diganti `goto(resolve(...))`. Arahan `redirect` dari server diteruskan ke `applyAction`.
- **Tanggal di filter relational query harus ditulis `{ eq: tanggal }`.** Ditemukan oleh `npm run check` di query ringkasan hari ini (`#lib/server/attendance/dashboard.ts`).
- **Isi kartu hasil absen terpecah per baris.** Ditemukan lewat screenshot dari tes sementara yang memutus koneksi saat absen: isi kartu disusun `flex flex-col`, sehingga setiap potongan teks menjadi baris sendiri. Struktur HTML-nya sama dengan versi React, jadi bug ini sudah ada di aplikasi lama. Dicatat di daftar bug lama (bagian 9).

**MG-14: izin, dispensasi, wali kelas, dan Guru BK**

**Tombol yang diikat ke id menjadi isian tersembunyi**

Di React, tombol Setujui dan Tolak mengikat id pengajuan dan keputusannya ke Server Action:

```tsx
// Lama (src/components/attendance/leave-review-table.tsx)
<ConfirmActionButton action={review.bind(null, l.id, "APPROVED")} label="Setujui" variant="default" />
```

Di SvelteKit, tombol itu form kecil yang dikirim ke action halaman. Id dan keputusan ikut sebagai isian tersembunyi:

```svelte
<!-- Baru (sveltekit/src/lib/components/attendance/leave-review-table.svelte) -->
<ConfirmActionButton action="?/review" fields={{ leaveId: String(l.id), decision: "APPROVED" }} label="Setujui" variant="default" />
```

- Isian tersembunyi bisa diubah pengguna. Karena itu server memeriksa ulang semuanya: id harus angka, keputusan hanya `APPROVED` atau `REJECTED`, dan yang mengonfirmasi harus wali kelas siswa itu atau Admin TU.
- Kodenya ada di satu tempat (`#lib/server/leave-review.ts`), lalu didaftarkan di `/guru/izin` dan `/admin/izin` dengan peran masing-masing, seperti absen manual di MG-13. Dispensasi (`#lib/server/dispensation.ts`) memakai cara yang sama.
- Di aplikasi lama, Server Action dispensasi menerima guru dan Admin TU dari halaman mana pun. Sekarang action di `/guru/dispensasi` hanya menerima guru, dan di `/admin/dispensasi` hanya Admin TU. Bagi pengguna tidak ada bedanya, karena setiap halaman memang hanya bisa dibuka peran itu.

**`updateMany` dengan jumlah baris menjadi `update ... returning`**

Wali kelas dan Admin TU bisa mengonfirmasi izin yang sama pada saat bersamaan. Yang kedua harus mendapat pesan "Pengajuan sudah diproses atau dibatalkan.", bukan menimpa keputusan yang pertama:

```ts
// Lama (src/lib/leave-review.ts)
const result = await prisma.leaveRequest.updateMany({
  where: { id: leaveId, status: "PENDING" },
  data: { status: decision, reviewedBy: user.id, reviewedAt: new Date() },
});
if (result.count === 0) return { message: "Pengajuan sudah diproses atau dibatalkan." };
// Baru (sveltekit/src/lib/server/leave-review.ts)
const updated = await db
  .update(leaveRequests)
  .set({ status: decision, reviewedBy: user.id, reviewedAt: new Date() })
  .where(and(eq(leaveRequests.id, leaveId), eq(leaveRequests.status, "PENDING")))
  .returning({ id: leaveRequests.id });
if (updated.length === 0) return fail(400, { message: "Pengajuan sudah diproses atau dibatalkan." });
```

Syarat "masih menunggu" diperiksa database pada saat mengubah, jadi tidak ada jeda antara memeriksa dan mengubah. Pembatalan izin oleh siswa di aplikasi lama tidak memakai cara ini (dicatat di daftar bug lama, bagian 9).

**`attendance/report.ts` dipindah lebih awal**

Rencana di bagian 10 menaruhnya di MG-15, tetapi Kelas Saya dan halaman Guru BK sudah memakainya. Filter `some` Prisma untuk relasi banyak menjadi filter relasi biasa, dan Drizzle menyusunnya menjadi `exists`:

```ts
// Sesi kelas siswa, ditambah sesi lain yang ia hadiri
// Lama
OR: [...ownSessionFilters, { attendances: { some: { studentId } } }],
// Baru
OR: [...ownSessionFilters, { attendances: { studentId } }],
```

SQL yang dihasilkan untuk satu kelas (dari `.toSQL()`, tanda kurungnya dirapikan):

```sql
select "d0"."id" from "attendance_sessions" as "d0"
where "d0"."session_date" >= $1 and "d0"."session_date" <= $2
  and "d0"."schedule_id" is not null
  and ((exists (select * from "schedules" as "f0" where "d0"."schedule_id" = "f0"."id" and "f0"."class_id" = $3)
        and "d0"."session_date" >= $4 and "d0"."session_date" <= $5)
       or exists (select * from "attendance" as "f0" where "d0"."id" = "f0"."session_id" and "f0"."student_id" = $6))
```

Filter lewat relasi satu (`schedule: { classId }`) juga menjadi `exists`, bukan `join`.

**Jam dan tanggal disusun di server**

Di Next.js, komponen riwayat siswa hanya dirender di server, jadi bisa langsung memformat jam dengan zona waktu sekolah dari `config.ts`. Di SvelteKit, komponen juga dirender di browser, padahal `config.ts` membaca `process.env`. Karena itu teks jam dan tanggal (misalnya "Sen, 5 Okt 2026" dan "07:02") disusun di `load` lewat `studentHistoryView` (`#lib/server/attendance/history.ts`), dan komponennya hanya menampilkan.

`config.ts` juga dipindah ke `#lib/server/`. Kode di folder `server/` tidak boleh terbawa ke browser, jadi kesalahan ini sekarang tertangkap saat build. Dibuktikan dengan menambah impornya ke satu komponen untuk sementara:

```text
SvelteKit error: server_only_import
Cannot import `#lib/server/config.ts` into code that runs in the browser, as this could leak sensitive information.
```

`formatLeaveRange` tetap dipakai di komponen. Fungsi itu tidak memakai zona waktu sekolah, karena tanggal izin disimpan sebagai tanggal UTC.

**Hasil uji MG-14**
- `npm run check`, `npm run lint`, unit test (171), dan build lulus.
- Tes izin, dispensasi, wali kelas, dan Guru BK lulus di aplikasi baru: I2-01 sampai I2-03, W-01 sampai W-04, D-01, D-02, K-01, B-01 sampai B-05, PU-05, PU-15, dan navigasi siswa di HP.
- Masih menunggu halaman MG-15: I2-04 sampai I2-06 (Admin TU membuka antrean izin lewat tautan "Izin menunggu" di dashboard), M-05 dan K-02 (halaman laporan), serta file `17` (tes pertamanya memeriksa dashboard admin).
- Seluruh tes dijalankan sekali setelah perbaikan `navigate: false` (jebakan pertama di bawah). Yang gagal hanya tes halaman MG-15, ditambah PU-13 (jebakan kedua di bawah). Tes modul sebelumnya yang sempat berjalan tetap lulus. Sebagian tidak dijalankan, karena tes MG-15 di file yang sama gagal lebih dulu (jebakan ketiga). Semuanya diuji lagi setelah MG-15.

**Jebakan yang ditemukan, dan bagaimana menemukannya**
- **Setelah form berhasil, SvelteKit 3.5 pindah ke alamat action.** Ditemukan oleh tes B-01: catatan BK tersimpan dan muncul di daftar, tetapi pesan "Catatan disimpan." tidak tampil. Trace Playwright (`trace.zip`) memperlihatkan urutan permintaannya: `POST /bk/siswa/12?/create`, lalu `GET /bk/siswa/12/__data.json` tanpa `dari` dan `sampai`. Kode `use:enhance` (`@sveltejs/kit/src/runtime/app/forms/client.js`) menjelaskan sebabnya. Jika alamat hasil action (alamat action tanpa `?/create`) berbeda dengan alamat sekarang, `update()` pindah halaman, meniru kiriman form biasa. Perpindahan itu menjalankan `afterNavigate`, yang membuang pesan di `ActionForm`. Diperbaiki dengan `update({ navigate: false })` di `ActionForm`, `ConfirmActionButton`, dan dua form yang memakai `use:enhance` sendiri (wali kelas di daftar kelas, absen manual). Perbaikan ini juga berlaku untuk halaman modul sebelumnya, misalnya daftar kelas tahun ajaran lain (`/admin/kelas?tahun=...`).
- **PU-13 gagal jika seluruh tes dijalankan pada hari Minggu.** Jadwal baru ditolak dengan pesan "Bentrok dengan jadwal Siti Rahmawati di XII ITERASI 2 (Uji Iterasi 2, Minggu 00:01-23:58)". File `17` membuat jadwal guru2 sepanjang hari ini dan tidak menghapusnya, sedangkan PU-13 memilih hari Minggu untuk guru yang sama. Bentrok itu benar menurut aturan aplikasi, jadi juga terjadi di aplikasi lama. Yang diperbaiki tesnya: file `17` menghapus data kelasnya setelah selesai (`test.afterAll`).
- **Tes yang gagal membuat tes sesudahnya tidak dijalankan.** File `12`, `15`, dan `17` memakai mode serial. Saat M-05 (laporan, MG-15) gagal, 13 tes sesudahnya di file `15` ikut tidak dijalankan, termasuk semua tes Guru BK. Laporan Playwright hanya menulis "did not run". Tes itu baru benar-benar teruji setelah tes MG-15 dikecualikan, misalnya `--grep-invert "M-05|K-02"`.
- **`title` dari `load` mengganti judul tab.** Ditemukan saat menulis beranda Guru BK: layout utama menyusun judul tab dari `page.data.title`, sehingga sapaan "Halo, ..." akan menjadi judul tab. Namanya diganti `heading`.
- **Prettier memecah tag yang harus bersambung.** Kotak ringkasan siswa (misalnya "Sakit" lalu angkanya) harus ditulis bersambung (jebakan baris baru di bagian 11), tetapi Prettier memecahnya lagi ke baris baru. Diketahui dengan mengompilasi potongan komponen memakai `svelte/compiler`, lalu membandingkan hasilnya sebelum dan sesudah Prettier. Diberi `<!-- prettier-ignore -->`.

**MG-15: dashboard, laporan, riwayat siswa, dan orang tua**

**Unduhan file: route handler menjadi `+server.ts`**

```ts
// Lama (src/app/admin/laporan/excel/route.ts)
export async function GET(request: NextRequest) {
  const admin = await requireRole("ADMIN");
  const params = request.nextUrl.searchParams;
  // ...susun workbook dengan exceljs, lalu kembalikan Response berisi file
}
// Baru (sveltekit/src/routes/admin/laporan/excel/+server.ts)
export const GET: RequestHandler = async ({ locals, url }) => {
  const admin = requireRole(locals, "ADMIN");
  const params = url.searchParams;
  // ...sisanya sama persis
};
```

- Hanya tiga baris pertama yang berubah. Keduanya mengembalikan `Response` standar web, jadi kode workbook disalin apa adanya.
- `exceljs` 4.4.0, versi yang sama dengan aplikasi lama, masuk `dependencies`, karena dipakai server saat berjalan (seperti `qrcode` di MG-13).
- Tautan "Unduh Excel" tetap memakai atribut `download`. Router SvelteKit melewatkan tautan ke alamat sendiri yang punya atribut itu, saat diklik maupun saat preload (`get_link_info` di `@sveltejs/kit/src/runtime/client/utils.js`). Rencana awal memakai `data-sveltekit-reload`, ternyata tidak perlu.

**Hitungan per kelompok lewat relasi: `groupBy` menjadi join**

Daftar persiapan tahun ajaran di dashboard menghitung siswa per kelas, hanya untuk kelas di tahun ajaran itu. `groupBy` Prisma bisa menyaring lewat relasi (`class: { academicYearId }`). Di Drizzle, tabel kelas di-join sendiri:

```ts
// Lama (src/lib/queries/setup-checklist.ts)
prisma.classEnrollment.groupBy({
  by: ["classId"],
  where: { class: { academicYearId: year.id }, ...enrolledOn(refDate) },
  _count: { _all: true },
});
// Baru (sveltekit/src/lib/server/queries/setup-checklist.ts)
db.select({ classId: classEnrollments.classId, count: count() })
  .from(classEnrollments)
  .innerJoin(classes, eq(classes.id, classEnrollments.classId))
  .where(and(eq(classes.academicYearId, year.id), enrollmentCoversSql(refDate)))
  .groupBy(classEnrollments.classId);
```

```sql
select "class_enrollments"."class_id", count(*) from "class_enrollments"
inner join "classes" on "classes"."id" = "class_enrollments"."class_id"
where "classes"."academic_year_id" = $1
  and "class_enrollments"."joined_at" <= $2
  and ("class_enrollments"."left_at" is null or "class_enrollments"."left_at" >= $3)
group by "class_enrollments"."class_id"
```

Bentuk hasilnya juga berbeda: jumlah di `e._count._all` (Prisma) menjadi `e.count` (Drizzle).

**Jumlah lewat relasi: subquery di `db.$count`**

Kotak "Guru aktif" di dashboard menghitung guru yang akunnya aktif:

```ts
// Lama
prisma.teacher.count({ where: { user: { isActive: true } } });
// Baru
db.$count(teachers, inArray(teachers.userId, db.select({ id: users.id }).from(users).where(eq(users.isActive, true))));
```

```sql
select count(*) from "teachers"
where "teachers"."user_id" in (select "id" from "users" where "users"."is_active" = $1)
```

**Membuktikan hasilnya sama dengan aplikasi lama**

Fungsi lama bisa dijalankan di luar Next.js dengan `npx tsx --conditions=react-server --tsconfig tsconfig.json <skrip>` dari folder utama. Pilihan `--conditions=react-server` membuat `import "server-only"` dan `cache()` dari React bisa dimuat. Satu skrip memanggil fungsi lama (Prisma), satu lagi fungsi baru (Drizzle), lalu kedua file JSON hasilnya dibandingkan dengan `cmp`. Skripnya hanya alat bantu sementara, tidak disimpan di repo.

- **Rekap kelas dan rekap siswa** (`getClassReport`, `getStudentReport`): 56 kelas dan 48 siswa di database tes setelah seluruh tes E2E berjalan, dengan 6 periode, jadi 624 rekap. Hasilnya sama persis. Diulang setelah menambah dua sesi kegiatan sekolah: satu sudah ditutup (ada siswa Hadir, Terlambat, tidak absen selesai, dan peserta dari kelas lain), satu lagi masih dibuka hari ini. Hasilnya tetap sama, dan 38 rekap siswa memuat sesi kegiatan itu.
- **Dashboard Admin TU** (ringkasan hari ini, lima angka data master, dan daftar persiapan): sama persis di database tes dan database development, masing-masing pada 5 tanggal. Tanggalnya diganti dengan jam palsu (`Date` diganti di awal skrip), supaya cabang lain daftar persiapan ikut teruji: menjelang tahun ajaran baru, tahun berikutnya belum dibuat, dan tahun berjalan belum lengkap.
- **File Excel** dibandingkan di MG-16, dengan mengunduh dari kedua aplikasi yang berjalan: 196 file sama persis.

**Hasil uji MG-15**
- `npm run check`, `npm run lint`, unit test (171), dan build lulus.
- Seluruh tes E2E lulus di aplikasi baru dalam satu kali jalan: 144 tes dari 20 file, termasuk 7 tes proyek `mobile`. Tes yang di MG-14 masih menunggu halaman MG-15 (I2-04 sampai I2-06, M-05, K-02, dan file `17`) ikut lulus, begitu juga PU-13 setelah perbaikan tes di file `17`.
- Komponen halaman sementara (`placeholder.svelte`) dihapus, karena ke-63 halaman sudah dipindah.

**Jebakan yang ditemukan, dan bagaimana menemukannya**
- **Kode pengalihan 303, padahal aplikasi lama 307.** Ditemukan oleh tes R-05: guru membuka alamat unduhan Excel, dan tes mengharapkan kode 307. `NextResponse.redirect()` di `proxy.ts` memakai 307 jika kodenya tidak ditulis (`?? 307` di `next/dist/server/web/spec-extension/response.js`), sedangkan `hooks.server.ts` memakai `redirect(303, ...)`. Perbaikan pertama dipasang di endpoint Excel, tetapi tes tetap gagal dengan angka yang sama: hook sudah mengalihkan sebelum endpoint berjalan. Sekarang hook memakai 307 untuk GET dan tetap 303 untuk kiriman form. Bagi browser, 303 dan 307 sama saja untuk GET.
- **Nama tabel Drizzle bisa sama dengan nama variabel di kode lama.** Tabel diimpor dengan nama jamak (`classes`, `students`, `teachers`), padahal kode Prisma memakai nama itu untuk hasil query, misalnya `const [classes, enrolled, scheduled] = ...` di daftar persiapan. Jika tetap sama, `classes` di dalam fungsi itu menunjuk ke variabel, bukan ke tabel. Hasil query diberi nama lain, misalnya `classRows` dan `studentCount`.

### Tahap 3: Peralihan

**MG-16: uji penerimaan**

**Membandingkan dengan aplikasi lama yang berjalan**

Kedua aplikasi dijalankan dalam mode production dengan database tes yang sama (`absensi_e2e`): aplikasi lama di port 3000, aplikasi baru di port 3100. Seperti di MG-15, skrip pembandingnya hanya alat bantu sementara, tidak disimpan di repo.

- **File Excel.** Setiap nama kelas di database tes (28) diunduh dengan 7 periode, jadi 196 file dari masing-masing aplikasi. File xlsx sebenarnya berupa zip. Setiap file di dalamnya dibandingkan, kecuali jam pembuatan file, begitu juga header `content-type`, `content-disposition`, dan `cache-control`. Hasilnya sama persis: 475 baris siswa dan 11.241 sel.
- **Penolakan unduhan** (kelas tidak ada, tanpa kelas, akun guru, belum login): kode status, pesan, dan tujuan pengalihan sama. Bedanya hanya isi respons pengalihan: Next.js menulis alamat tujuannya di sana, SvelteKit membiarkannya kosong. Browser tidak menampilkannya.
- **Tampilan.** Ke-63 halaman di Lampiran A dibuka di kedua aplikasi dengan Playwright, masing-masing dengan akun yang sesuai, lalu di-screenshot satu halaman penuh. Sebagian juga dibuka dalam ukuran HP (Pixel 7), jadi ada 68 tampilan: 54 desktop dan 14 HP. Pasangan screenshot dibandingkan per piksel.
  - 62 tampilan sama persis.
  - 5 tampilan berbeda 2 sampai 73 piksel. Penyebabnya, React memecah teks seperti `{n} kelas` menjadi beberapa simpul teks ("28" dan " kelas"), sedangkan Svelte menulisnya sebagai satu. Huruf di sekitar batas simpul bergeser kurang dari satu piksel. Teksnya sama.
  - 1 tampilan, QR di halaman sesi aktif, berbeda isinya, karena alamat di dalam QR memuat port (3000 dan 3100). Gambar QR masing-masing aplikasi sama persis dengan QR yang dibuat ulang dari alamatnya sendiri dengan `qrcode`.
- **Font.** File font dari `next/font` (diunduh dari Google Fonts saat build) tidak memuat tabel *hinting* (`prep`), sedangkan file dari `@fontsource` memuatnya. Isi lainnya sama, versinya juga sama. Di Chrome Linux, tempat pengujian, jarak antarhuruf di aplikasi lama jadi tidak rata. Supaya yang dibandingkan hanya tata letak, aplikasi lama diberi file font milik aplikasi baru saat screenshot (`route` di Playwright). Perbedaan font ini dibiarkan, karena hasil aplikasi baru justru lebih rapi.

**Yang ditemukan dan diperbaiki**

1. **Gambar ikon.** `@lucide/svelte` 1.87 menggambar ulang 3 dari 55 ikon yang dipakai (`calendar-clock`, `monitor-smartphone`, dan `party-popper`). Ditemukan dengan menggambar setiap ikon dari kedua paket ke kanvas di browser, lalu membandingkan pikselnya. Membandingkan teks SVG-nya tidak cukup, karena urutan dan penulisan path bisa berbeda walaupun gambarnya sama. Versinya dikunci ke 1.67.0, sama dengan `lucide-react` di aplikasi lama.
2. **Kelas tombol yang bertabrakan.** Di aplikasi lama, banyak tautan memakai kelas tombol tanpa komponen `<Button>`:

   ```tsx
   // Lama (src/app/admin/siswa/page.tsx)
   <Link href="/admin/siswa/impor" className={buttonVariants({ variant: "outline" })}>
   ```

   `buttonVariants` dari cva hanya menyusun kelas. Kelas yang bertabrakan baru dibuang di dalam `<Button>`, lewat `cn`. Kelas dasar tombol memuat `border-transparent`, dan varian outline menambah `border-border`. Keduanya terpasang, dan yang menang adalah yang ditulis belakangan di file CSS: `border-transparent`. Jadi garis tepinya tidak terlihat. Hal yang sama terjadi pada ikon dan sudut tombol kecil.

   `buttonVariants` di shadcn-svelte memakai tailwind-variants, yang selalu membuang kelas yang bertabrakan. Akibatnya garis tepinya muncul di aplikasi baru. Untuk tempat-tempat itu dibuat versi tanpa penggabungan:

   ```ts
   // Baru (sveltekit/src/lib/components/legacy-button-variants.ts)
   export const legacyButtonVariants = tv({ extend: buttonVariants }, { twMerge: false });
   ```

   Dipakai di 32 tempat dalam 21 file. `<Button>` tetap memakai `buttonVariants`, karena di aplikasi lama kelasnya juga digabung. Perilaku ini dicatat sebagai bug lama di bagian 9.
3. **Spasi di awal blok `{#if}`.** JSX menyimpan spasi yang ditulis sebagai `{" · "}`. Svelte membuang spasi di awal isi blok `{#if}` dan `{:else}`, termasuk yang ditulis seperti itu. Akibatnya teks menempel di 2 halaman:

   ```svelte
   <!-- Hasilnya "sudah diproses· 46 siswa belum diproses." -->
   sudah diproses{#if pendingStudents > 0} · <strong>…</strong> belum diproses{:else} · semua siswa sudah diproses{/if}.
   <!-- Benar: kedua cabang diawali spasi, jadi spasinya ditulis sebelum {#if} -->
   sudah diproses {#if pendingStudents > 0}· <strong>…</strong> belum diproses{:else}· semua siswa sudah diproses{/if}.
   ```

   Di detail kelas, spasi hanya dibutuhkan jika tautan "Lihat daftar siswa" tampil. Di sana tetap ditulis `{" · "}` seperti di aplikasi lama. Aturan lint `svelte/no-useless-mustaches` menganggap kurung kurawal itu tidak perlu, jadi dimatikan untuk baris itu dengan `<!-- eslint-disable-next-line svelte/no-useless-mustaches -->`. Hasil kedua cara dicek dengan merender potongan komponen di server.
4. **Teks di dalam kotak pilihan (`<select>`) 1 piksel lebih rendah.** Ukuran, posisi, padding, dan seluruh *computed style* kotak pilihan sama. Yang berbeda hanya daftar font. Ternyata `next/font` diam-diam menambah dua hal:
   - *preload* file font huruf latin (lewat header `Link`), supaya font sudah termuat saat halaman pertama kali disusun;
   - font cadangan `Plus Jakarta Sans Fallback`: Arial yang ukurannya disetel agar sama dengan font aslinya.

   `@fontsource` hanya menyediakan file font dan `@font-face`. Keduanya ditambahkan:

   ```ts
   // sveltekit/src/hooks.server.ts, di dalam handle
   return resolve(event, {
     preload: (file) => (file.type === "font" ? LATIN_FONT.test(file.filename) : file.type === "js" || file.type === "css"),
   });
   ```

   ```css
   /* sveltekit/src/app.css. Angkanya disalin dari CSS hasil build aplikasi lama */
   @font-face {
     font-family: "Plus Jakarta Sans Fallback";
     src: local("Arial");
     ascent-override: 98.88%;
     descent-override: 21.15%;
     line-gap-override: 0%;
     size-adjust: 104.98%;
   }
   ```

   Percobaan: dengan keduanya, screenshot sama persis dengan aplikasi lama. Jika *preload* dibuang, teksnya kembali turun 1 piksel. Jadi penyebab langsungnya font yang belum termuat saat halaman pertama kali disusun. Font cadangan tetap dipasang, karena saat koneksi lambat ia menjaga tata letak tidak bergeser ketika font aslinya muncul.

**Hasil uji MG-16**
- `npm run check`, `npm run lint`, unit test (171), dan build lulus.
- Seluruh tes E2E lulus di aplikasi baru dalam satu kali jalan, setelah semua perbaikan di atas: 144 tes dari 20 file, termasuk 7 tes proyek `mobile`.
- **Belum:** uji di HP sungguhan lewat tunnel (panduan uji bagian 7).
- Uji manual oleh anggota tim selain pengerjanya tidak dilakukan, karena migrasi dikerjakan pemilik repo sendiri.

**MG-17: migrasi database dipegang Drizzle**

**Dua migrasi pengganti empat migrasi Prisma**

```text
sveltekit/drizzle/
├── 20261205222514_init/            dari drizzle-kit generate: tabel, enum, relasi, index, 12 CHECK, index unik sebagian
│   ├── migration.sql
│   └── snapshot.json               dibaca drizzle-kit untuk menghitung migrasi berikutnya. Jangan diubah manual
└── 20261205222515_aturan_manual/   dari drizzle-kit generate --custom: ekstensi btree_gist dan EXCLUDE riwayat kelas
    ├── migration.sql
    └── snapshot.json
```

- Di Drizzle 1.0, setiap migrasi berupa satu folder. Versi 0.x menyimpan daftar migrasinya di `meta/_journal.json`.
- CHECK dan index unik sebagian sudah ditulis di `schema.ts` sejak MG-04, jadi ikut dibuat `generate`. Yang ditulis manual hanya EXCLUDE, karena tidak bisa ditulis di skema:

```sql
-- sveltekit/drizzle/20261205222515_aturan_manual/migration.sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "class_enrollments" ADD CONSTRAINT "class_enrollments_no_overlap"
  EXCLUDE USING gist ("student_id" WITH =, daterange("joined_at", "left_at", '[]') WITH &&);
```

`--> statement-breakpoint` memisahkan perintah. Semua migrasi yang belum jalan dijalankan dalam satu transaksi, jadi jika satu perintah gagal, tidak ada yang tersimpan.

**Bukti struktur sama**

```bash
# Dua database kosong: absensi_mg17_prisma dan absensi_mg17_drizzle
DATABASE_URL=.../absensi_mg17_prisma npx prisma migrate deploy
DATABASE_URL=.../absensi_mg17_drizzle npm run db:migrate --prefix sveltekit
pg_dump --schema-only --no-owner --no-privileges <nama database> > <nama database>.sql
diff absensi_mg17_prisma.sql absensi_mg17_drizzle.sql
```

Hasilnya 1.797 dan 1.828 baris. Yang berbeda hanya tabel catatan migrasi masing-masing: `public._prisma_migrations` di satu sisi, dan skema `drizzle` berisi `__drizzle_migrations` beserta sequence-nya di sisi lain. Semua tabel, kolom, enum, constraint, index, CHECK, EXCLUDE, dan ekstensi sama, termasuk namanya.

**Seed: `upsert` menjadi cari dulu, lalu tambah**

```ts
// Lama (prisma/seed.ts)
prisma.user.upsert({ where: { username }, update: {}, create: { username, role, passwordHash } });

// Baru (sveltekit/scripts/seed.ts)
findOrCreate(
  () => db.query.users.findFirst({ where: { username } }),
  () => db.insert(schema.users).values({ username, role, passwordHash }).returning(),
);
```

`insert ... on conflict do nothing` lebih singkat, tetapi PostgreSQL tetap memakai nomor id berikutnya walaupun barisnya tidak jadi ditambah. Jika seed diulang, id data yang dibuat sesudahnya melompat.

Pembuktiannya: database dari migrasi Prisma diisi seed lama, database dari migrasi Drizzle diisi seed baru. Isi keduanya dibandingkan dengan `pg_dump --data-only`, kecuali hash password (selalu berbeda karena *salt* acak) dan waktu pembuatan baris. Hasilnya sama: 53 baris dengan id yang sama, dan posisi semua sequence sama. Kedua seed lalu dijalankan sekali lagi, dan isinya tidak berubah.

**Database yang sudah ada**

| Keadaan | Perintah (di `sveltekit/`) | Akibat |
|---|---|---|
| Database baru, masih kosong | `npm run db:migrate`, lalu `npm run db:seed` | |
| Database di laptop, isinya boleh hilang | `npm run db:reset` | Database dibuat ulang (`DROP DATABASE ... WITH (FORCE)`), lalu migrasi dan seed. Bertanya dulu, kecuali dengan `--force`. Menolak jalan saat `NODE_ENV=production` |
| Database buatan Prisma yang isinya harus tetap, misalnya di hosting | `npm run db:backup` di folder utama, lalu `npm run db:baseline` | Kedua migrasi Drizzle ditandai sudah dijalankan. Struktur dan isi tabel tidak berubah. Tabel `_prisma_migrations` dibiarkan sebagai riwayat |

`db:baseline` menolak database yang belum menjalankan keempat migrasi Prisma, yang punya migrasi Prisma lain, dan yang sudah punya catatan migrasi Drizzle.

Rencana menyebut `drizzle-kit pull --init` untuk database lama. Ternyata tidak cocok:
- `pull --init` membaca database, menulis **migrasi baru** dari hasil bacaan itu, lalu mencatat migrasi baru itu sebagai sudah dijalankan. Yang tercatat bukan `init` dan `aturan_manual` milik proyek. EXCLUDE juga terbaca sebagai index biasa (jebakan di MG-04), jadi tidak ikut.
- `--init` ditolak jika folder migrasi berisi lebih dari satu migrasi. Di sini sudah ada dua.

Keterangan ini dari dokumentasi yang ikut terpasang di paket (`node_modules/drizzle-kit/skills/drizzle/pull.md`) dan kode migratornya (`drizzle-orm/up-migrations/pg-program.js`).

**Migrasi dikenali dari namanya.** Di kode migrator Drizzle 1.0 (`getMigrationsToRun` di `drizzle-orm/migrator.utils.js`), yang dijalankan adalah migrasi yang nama foldernya belum ada di tabel `drizzle.__drizzle_migrations`. Isi file tidak dibandingkan. Karena itu `db:baseline` cukup mencatat nama, hash, dan waktu setiap migrasi, sama dengan yang ditulis migrator. Akibatnya juga:
- folder migrasi yang diganti namanya akan dijalankan lagi, lalu gagal karena tabelnya sudah ada;
- isi migrasi yang diubah setelah dijalankan tidak ikut ke database yang sudah menjalankannya, tanpa error.

**Pengujian `db:baseline` dan `db:reset`**
- Di salinan database development (`CREATE DATABASE ... TEMPLATE absensi`): setelah baseline, `db:migrate` tidak menjalankan apa pun, `db:check-schema` cocok, dan hasil `pg_dump` skema `public` (struktur dan isi) sama persis dengan sebelumnya.
- Kelima penolakan dicoba: baseline diulang, database buatan Drizzle, database kosong, migrasi Prisma belum lengkap, dan ada migrasi Prisma yang tidak dikenal. Semuanya ditolak tanpa mengubah database.
- Database Prisma yang lebih dulu dicoba dengan `db:migrate` gagal dengan `type "AttendanceMethod" already exists`. Transaksinya dibatalkan, tetapi tabel catatan migrasi Drizzle yang kosong tertinggal. `db:baseline` tetap bisa dijalankan sesudahnya.
- `db:reset` di database sementara: menolak tanpa `--force` jika tidak dijalankan di terminal, menolak saat `NODE_ENV=production`, dan dengan `--force` membuat ulang database, termasuk EXCLUDE.
- Database development pemilik repo di-baseline, tidak direset, supaya isinya tetap. Backup-nya dibuat dulu (`backups/absensi-20261206-154507.dump`). Skema `public` yang dipakai aplikasi lama tidak berubah sama sekali.

**Yang ikut memakai migrasi dan seed baru**
- `e2e/global-setup.ts` membuat database tes dengan `npm run db:migrate --prefix sveltekit` dan `npm run db:seed --prefix sveltekit`, juga saat tes diarahkan ke aplikasi Next.js.
- `scripts/ukur.ts` (MG-01 dan MG-19) menyiapkan database `absensi_ukur` dengan cara yang sama.

**Jebakan yang ditemukan, dan bagaimana menemukannya**
- **Perbandingan struktur yang pertama ternyata membandingkan database lama.** Perintah `psql` disimpan di variabel shell lalu dipanggil dengan `$PSQL -c "DROP DATABASE ..."`. zsh tidak memecah isi variabel menjadi beberapa kata, jadi perintahnya tidak jalan, dan database sisa percobaan sebelumnya yang dibandingkan. Ketahuan karena Prisma menjawab "No pending migrations to apply" untuk database yang seharusnya baru dan kosong. Waktu pembuatan databasenya lalu dicek (`pg_stat_file('base/<oid>/PG_VERSION')`), dan ternyata dari sesi sebelumnya. Diulang dengan fungsi shell.
- **`pull --init` tidak cocok untuk baseline**, dan **migrasi dikenali dari nama**. Keduanya ditemukan saat membaca dokumentasi dan kode migrator sebelum menulis `db:baseline`, seperti diuraikan di atas.

**Hasil uji MG-17**
- Seluruh tes E2E lulus di aplikasi baru dengan database tes buatan migrasi dan seed Drizzle: 144 tes dari 20 file, termasuk 7 tes proyek `mobile`.
- `npm run check`, `npm run lint`, dan unit test (171) lulus.
- `drizzle-kit generate --explain` menjawab `no_changes`, dan `drizzle-kit check` menjawab `ok`. Artinya migrasi di `drizzle/` sudah sama dengan `schema.ts`.

**MG-18: aplikasi baru menggantikan aplikasi lama**

**Yang dipindah dan dihapus**
- Isi `sveltekit/` dipindah ke folder utama dengan `git mv`: `src/`, `static/`, `drizzle/`, skrip database, dan file pengaturan (`package.json`, `vite.config.ts`, `drizzle.config.ts`, `tsconfig.json`, ESLint, Prettier, `components.json`). Folder `sveltekit/` tidak ada lagi.
- Dihapus:
  - aplikasi Next.js: 191 file di `src/`, `next.config.ts`, `public/`, dan `eslint.config.mjs`;
  - Prisma: `prisma/` (skema, empat migrasi, seed) dan `prisma.config.ts`;
  - `scripts/db-dump.ts`, pembanding hasil baca Prisma dan Drizzle dari MG-04. Skrip ini tidak bisa jalan tanpa Prisma;
  - `skills-lock.json`, yang hanya berisi skill agent untuk Prisma.
- Semua yang dihapus masih bisa dilihat di commit `ba8ba77`.
- Komentar enum di `prisma/schema.prisma` dibandingkan dengan `src/lib/enums.ts`. Hanya keterangan nilai `DISPENSASI` yang belum ikut pindah, jadi ditambahkan.

**Pengaturan yang berubah**
- `.env` dibaca dari folder utama oleh `vite.config.ts`, `drizzle.config.ts`, skrip `db:*`, dan `npm start` (`node --env-file-if-exists=.env`).
- Paket `dotenv` ikut hilang bersama `package.json` lama. Penggantinya `process.loadEnvFile` bawaan Node.js, di `e2e/env.ts` dan `scripts/ukur.ts`. Seperti `dotenv`, nilai yang sudah ada di environment tidak ditimpa. Ini dicoba dulu, karena tes E2E bergantung padanya untuk memakai database tes.
- `playwright.config.ts` hanya punya satu target: build production, lalu `npm start` di port 3200 dengan `ORIGIN`. Pilihan `E2E_TARGET` dan skrip `test:e2e:svelte` dihapus. `@playwright/test` dipindah ke `package.json` aplikasi baru, dengan versi dikunci `1.64.1` seperti paket lain.
- `tsconfig.json` sekarang juga mencakup `scripts/`, `e2e/`, dan file pengaturan, jadi `npm run check` ikut memeriksa tes E2E.
- ESLint dan Prettier sekarang juga memeriksa `e2e/` dan `scripts/`. Akibatnya:
  - file tes E2E dirapikan Prettier. Hanya bentuk tulisannya yang berubah, isi tesnya tidak;
  - satu tes menulis karakter BOM langsung di dalam regex, dan ditolak ESLint (`no-irregular-whitespace`). Ditulis ulang menjadi `/^\uFEFF/`, yang artinya sama;
  - file Markdown dikecualikan dari Prettier (`.prettierignore`), karena Prettier melebarkan tabel ringkas di `docs/`.
- `scripts/ukur.ts` hanya mengukur aplikasi baru. Aplikasi lama diukur dari commit `ba8ba77` (MG-01).

**Dokumen yang diperbarui**
- `README.md`: teknologi, cara menjalankan (dev di port 5173, production dengan `PORT` dan `ORIGIN`), tabel perintah, struktur folder, cara mengubah struktur database, catatan untuk programmer, dan masalah umum.
- `AGENTS.md`: blok Next.js diganti petunjuk SvelteKit 3 dan Drizzle 1.0. Bagian "Aturan Kerja Agent" tidak diubah.
- Template PR: daftar periksa memakai perintah aplikasi baru dan folder migrasi Drizzle.
- Folder `docs/`: `README.md` (dokumen ini masuk daftar, kode MG masuk kamus), `1-rencana.md`, `2-pekerjaan.md`, `5-database.md`, dan `pengujian/panduan-uji.md`. Dokumen di `arsip/` tidak diubah, karena isinya catatan masa lalu.

**Hasil uji MG-18**, dijalankan dari folder utama:
- `npm run check` (0 error), `npm run lint`, dan unit test (171) lulus.
- `npm run db:migrate`, `npm run db:check-schema`, dan `drizzle-kit check` jalan dari folder utama.
- Seluruh tes E2E lulus: 144 tes dari 20 file, termasuk 7 tes proyek `mobile`.
- Seluruh tes E2E juga lulus dengan zona waktu server UTC (`TZ=UTC npm run test:e2e`), pengganti pemeriksaan `db:dump` di dua zona waktu. Sudah dicoba bahwa `TZ` memang sampai ke server yang dijalankan Playwright: server kecil di `webServer` melaporkan selisih 0 menit dari UTC dengan `TZ=UTC`, dan −420 menit (WIB) tanpa itu.
- Pada percobaan pertama dengan UTC, satu tes (I4-05 pindah kelas) gagal saat komputer sedang menjalankan lint dan unit test bersamaan. Kelas tujuan sudah dipilih, tetapi kosong lagi saat form dikirim. File tesnya diulang tanpa beban lain dan lulus, begitu juga seluruh tes. Dugaannya, pilihan dibuat sebelum halaman selesai dimuat (*hydration*) lalu dikembalikan. Belum diteliti. Perlu diperhatikan di HP yang lambat.

---

## Lampiran A: Daftar Halaman

63 halaman, dikelompokkan per pekerjaan. Centang setelah halamannya pindah dan tes terkaitnya lulus. Huruf tebal menandai file yang ikut dipindah selain halaman.

**MG-07 Login dan akun (3)**
- [x] `/` (pengalihan ke beranda sesuai peran)
- [x] `/login`
- [x] `/akun`
- **Ikut dipindah:** `actions/auth.ts`, layout utama dan 6 layout per peran (MG-06)

**MG-09 Mapel dan jurusan (5)**
- [x] `/admin/mapel`, `/admin/mapel/baru`, `/admin/mapel/[id]`
- [x] `/admin/kelas/jurusan`, `/admin/kelas/jurusan/[id]`

**MG-10 Data master (13)**
- [x] `/admin/lokasi`, `/admin/lokasi/baru`, `/admin/lokasi/[id]`
- [x] `/admin/guru`, `/admin/guru/baru`, `/admin/guru/[id]`
- [x] `/admin/orang-tua`, `/admin/orang-tua/baru`, `/admin/orang-tua/[id]`
- [x] `/admin/bk`, `/admin/bk/baru`, `/admin/bk/[id]`
- [x] `/admin/pengaturan`
- **Ikut dipindah:** `admin/actions/account.ts` (reset password akun)

**MG-11 Data akademik (14)**
- [x] `/admin/tahun-ajaran`, `/admin/tahun-ajaran/baru`, `/admin/tahun-ajaran/[id]`
- [x] `/admin/kelas`, `/admin/kelas/baru`, `/admin/kelas/[id]`, `/admin/kelas/tambah-banyak`
- [x] `/admin/kalender`, `/admin/kalender/baru`, `/admin/kalender/[id]`
- [x] `/admin/jadwal`, `/admin/jadwal/baru`, `/admin/jadwal/[id]`, `/admin/jadwal/salin`

**MG-12 Siswa (6)**
- [x] `/admin/siswa`, `/admin/siswa/baru`, `/admin/siswa/[id]`
- [x] `/admin/siswa/impor`
- [x] `/admin/kelas/kenaikan`, `/admin/kelas/kenaikan/[id]`
- **Ikut dipindah:** `admin/siswa/impor/template/route.ts` (template CSV)

**MG-13 Sesi dan absen (6)**
- [x] `/guru` (beranda guru, membuka sesi)
- [x] `/guru/sesi`, `/guru/sesi/[id]`
- [x] `/admin/sesi/[id]`
- [x] `/siswa` (beranda siswa)
- [x] `/siswa/absen`
- **Ikut dipindah:** `guru/actions.ts`, `actions/manual-attendance.ts`, `siswa/absen/actions.ts`

**MG-14 Izin, dispensasi, wali kelas, Guru BK (11)**
- [x] `/siswa/izin`, `/guru/izin`, `/admin/izin`
- [x] `/guru/dispensasi`, `/admin/dispensasi`
- [x] `/guru/kelas`, `/guru/kelas/siswa/[id]`
- [x] `/bk`, `/bk/catatan`, `/bk/rekap`, `/bk/siswa/[id]`
- **Ikut dipindah:** `actions/dispensation.ts`, `bk/actions.ts`, `lib/leave-review.ts`, `attendance/report.ts`

**MG-15 Dashboard, laporan, orang tua (5)**
- [x] `/admin` (dashboard)
- [x] `/admin/laporan`, `/admin/laporan/siswa/[id]`
- [x] `/siswa/riwayat`
- [x] `/orang-tua`
- **Ikut dipindah:** `admin/laporan/excel/route.ts` (unduhan Excel)
