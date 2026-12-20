# Catatan untuk Programmer

Dokumen ini berisi aturan kerja dan jebakan yang perlu diketahui sebelum menulis kode. Seluruh isinya untuk programmer.

Aplikasi dibuat dengan **SvelteKit 3** dan **Svelte 5** untuk halaman dan server, serta **Drizzle ORM `1.0.0-rc.6`** untuk berbicara dengan database PostgreSQL. Banyak contoh di internet masih untuk SvelteKit 2, Svelte 4, atau Drizzle 0.x, dan tidak jalan di sini. Hampir semua jebakan di bawah ditemukan saat aplikasi dipindah dari Next.js dan Prisma (D-16). Cerita lengkap pemindahan itu ada di `arsip/migrasi-sveltekit.md`.

Cara menjalankan project dan perintah sehari-hari ada di `README.md` di folder utama. Letak file ada di `7-struktur-folder.md`.

## 1. Aturan Kerja

1. **Setiap `load` dan setiap action memanggil `requireRole`.** `hooks.server.ts` hanya pintu depan. Pemeriksaan di layout tidak melindungi action. Prinsip ini memenuhi NFR-02.
2. **Hanya fitur yang stabil.** Fitur yang harus dinyalakan dengan flag `experimental` tidak dipakai, misalnya *remote functions* dan `await` di dalam komponen.
3. **Struktur database diubah lewat `src/lib/server/schema.ts`, lalu `bun run db:generate`.** Migrasi yang sudah pernah dijalankan tidak diubah. Langkahnya ada di `README.md` bagian "Mengubah Struktur Database".
4. **`drizzle-kit push` hanya dipakai dengan `--explain`**, yang hanya menampilkan rencana tanpa mengubah database. Tanpa itu, push langsung mengubah database, dan aturan yang tidak dikenal Drizzle (misalnya EXCLUDE) bisa terhapus. `bun run db:check-schema` memakai cara ini untuk memeriksa `schema.ts` sama dengan database.
5. **Versi Drizzle dikunci tanpa `^`.** Versi 1.0 masih RC, jadi naik versi hanya dengan sengaja, setelah membaca catatan rilisnya.
6. **Jalankan satu dev server saja, dengan batas memori:**
   ```bash
   systemd-run --user --scope -p MemoryMax=4G -p MemorySwapMax=0 bun run dev
   ```
   Jika melewati batas, hanya dev server yang dimatikan, bukan seluruh PC.
7. **Uji bersama selalu memakai mode production**, yaitu build lalu jalankan hasil build-nya (`bun run build`, lalu `bun run start`), atau semuanya di Docker (`bun run docker:up`). Dev server hanya untuk satu programmer.
8. **Sebelum selesai**, jalankan `bun run check`, `bun run lint`, dan `bun run test`. Untuk perubahan halaman, juga `bun run test:e2e`.

## 2. Jebakan yang Sudah Diketahui

Setiap baris berisi jebakannya, akibatnya jika terlewat, dan cara menanganinya.

### 2.1 SvelteKit dan Svelte

| Jebakan | Akibat jika terlewat | Cara menangani |
|---|---|---|
| Pemeriksaan peran di `+layout.server.ts` tidak ikut berjalan untuk action | Pengguna dengan peran lain bisa mengirim form | `requireRole` di setiap action (aturan 1) |
| Banyak contoh di internet masih untuk SvelteKit 2 (`$lib`, `svelte.config.js`, `$app/stores`, `$app/environment`, tipe `Handle` dan `SubmitFunction` dari `@sveltejs/kit`) | Kode tidak jalan di versi 3 | Ikuti dokumentasi versi 3: `#lib`, `vite.config.ts`, `$app/state`, `$app/env`, `Handle` dari `@sveltejs/kit/hooks`, `SubmitFunction` dari `$app/forms` |
| Import dari `src/lib` tanpa `.js` | File tidak ditemukan (`Cannot find module`), karena `#lib/*` di `package.json` menunjuk nama file apa adanya | `#lib/...` lengkap dengan `.js`, misalnya `import { db } from "#lib/server/db.js"` |
| `invalidateAll`, `pushState`, `replaceState`, dan opsi `replaceState` di `goto` sudah usang (*deprecated*) sejak SvelteKit 3.5 | Akan dihapus di versi berikutnya. Banyak contoh di internet masih memakainya | `refreshAll()`, dan `goto(alamat, { shallow: true, replace: true })` |
| `goto("/alamat")` ditulis langsung | `bun run lint` gagal (`svelte/no-navigation-without-resolve`) | `goto(resolve("/alamat"))`, dengan `resolve` dari `$app/paths` |
| Nilai turunan ditulis dengan `const x = data.y` | Tampilan tidak berubah setelah data dimuat ulang | Pakai `$derived(...)` |
| `new Set()` atau `new Map()` yang diubah isinya di komponen | `bun run lint` gagal (`svelte/prefer-svelte-reactivity`). Perubahan isinya tidak diketahui Svelte | `SvelteSet` atau `SvelteMap` dari `svelte/reactivity`. Untuk hitungan sementara, tulis tanpa mengubah isi Set |
| Daftar `{#each}` tanpa kunci | Isian di baris yang salah setelah daftar berubah | `{#each rows as row (row.id)}` |
| `bind:ref` (atau prop lain yang ditulis `$bindable(nilaiBawaan)`, seperti `ref` di komponen `ui/`) diikat ke variabel yang awalnya `undefined` | Halaman error 500 (`props_invalid_value`) | Beri nilai awal: `let input = $state<HTMLInputElement \| null>(null)` |
| Snippet ditulis di dalam isi komponen lain | `bun run check` gagal: snippet itu dianggap props komponen tersebut | Tulis isinya langsung, atau letakkan snippet di luar komponen |
| Library browser (`html5-qrcode`, kamera, GPS) ikut jalan di server saat render | Error saat halaman dibuka | Import dinamis di dalam `onMount` |
| Komponen mengimpor kode yang membaca `process.env`, misalnya pengaturan zona waktu sekolah | Halaman rusak di browser, karena `process` hanya ada di server | Simpan kode itu di `#lib/server/`, supaya build gagal jika terbawa ke browser. Teks yang membutuhkannya disusun di `load` |
| `<title>` di `<svelte:head>` tidak dikembalikan saat pindah halaman | Judul tab masih "Masuk" setelah login | Judul diisi lewat `load` (`{ title: "Masuk" }`) dan disusun di `routes/+layout.svelte` |
| `load` halaman mengembalikan `title` untuk judul di isi halaman | Judul tab browser ikut berubah, karena layout utama menyusunnya dari `page.data.title` | Pakai nama lain, misalnya `heading` |

**Form dan action**

| Jebakan | Akibat jika terlewat | Cara menangani |
|---|---|---|
| `redirect` setelah POST memakai kode yang salah | Browser mengulang POST | `redirect(303, ...)` |
| Pengalihan di `hooks.server.ts` | Tes R-05 mengharapkan kode yang sama dengan aplikasi lama | 307 untuk GET, 303 untuk kiriman form. Pemeriksaan di `+server.ts` tidak sempat berjalan, karena hook mengalihkan lebih dulu |
| CSRF selalu aktif di SvelteKit 3. Tanpa `ORIGIN`, `adapter-node` menganggap alamatnya `https`, juga di `localhost` | Semua form ditolak di `bun run start` dengan "Cross-site POST form submissions are forbidden" | Isi `ORIGIN` dengan alamat yang dibuka di browser (`localhost` atau alamat tunnel), atau pakai `PROTOCOL_HEADER` dan `HOST_HEADER`. Saat `bun run dev` pemeriksaan ini tidak berjalan |
| Form dikosongkan setelah berhasil, sedangkan isian saat gagal hanya kembali jika dikirim | Isian hilang saat ada error | Kembalikan `values` di `fail()` |
| `use:enhance` mengosongkan form dulu, baru memuat ulang data | Form yang tetap tampil setelah simpan (misalnya Pengaturan) sempat menampilkan nilai lama. Isian yang dirender di browser tanpa `defaultValue` menjadi kosong | `ActionForm` memuat ulang data dulu (`update({ reset: false })`), baru mengosongkan form. Isian diberi `defaultValue` |
| Setelah form `?/nama` berhasil, `update()` dari `use:enhance` pindah ke alamat action tanpa `?/nama` (perilaku baru SvelteKit 3.5). Alamat itu sudah kehilangan query halaman, misalnya `?dari=...&sampai=...` | Pilihan di halaman kembali ke bawaan. Pesan hasil di `ActionForm` hilang, karena dibuang `afterNavigate` | `update({ navigate: false })`, seperti di `ActionForm` dan `ConfirmActionButton` |
| Alamat action `?/promote` menggantikan seluruh query di alamat halaman (`?ke=5`) | Action tidak tahu tahun ajaran tujuan yang sedang dibuka | Kirim lewat isian tersembunyi, misalnya `targetYearId` |
| Form dikirim sebelum JavaScript halaman selesai dimuat | Hasilnya tidak muncul, karena `use:enhance` belum aktif | Hasil kiriman biasa ada di `page.form`. `ActionForm` membacanya jika alamat halaman menunjuk ke action form itu |
| Beberapa form di satu halaman, masing-masing menyimpan pesan hasilnya sendiri | Pesan merah atau hijau dari form sebelumnya tetap tampil setelah form lain dikirim | Sudah ditangani di `ActionForm`, `ConfirmActionButton`, dan pesan hijau di atas halaman lewat `form/submissions.svelte.ts`. Form baru sebaiknya memakai komponen itu |
| Tombol aksi di baris daftar yang langsung hilang setelah berhasil (misalnya Setujui izin) | Pesan berhasil di bawah tombol ikut hilang, pengguna tidak tahu tombolnya berhasil | Action memanggil `setFlash()` juga, supaya pesannya tampil di atas halaman (contoh di `leave-review.ts`) |
| Mengirim action dari kode, bukan dari form, misalnya kiriman absen setelah lokasi GPS didapat | Tidak ada cara stabil lain. *Remote functions* masih eksperimen | Form action biasa yang dikirim dengan `fetch` dan dibaca dengan `deserialize` (contohnya di `siswa/absen/`) |
| Form berisi isian file tanpa `enctype="multipart/form-data"` | Saat `bun run dev` muncul error. Tanpa JavaScript, file tidak ikut terkirim | `<ActionForm enctype="multipart/form-data">` dan `FileField` |
| `adapter-node` menolak kiriman di atas 512 KB (`BODY_SIZE_LIMIT`) sebelum action berjalan | File impor yang sedikit di atas 512 KB, atau lampiran izin, mendapat halaman error, bukan pesan "Ukuran ... maksimal ..." | `BODY_SIZE_LIMIT=3M` di `.env` (contohnya di `.env.example`): lampiran 2 MB ditambah isian lain |
| Komponen `Input` dari `ui/` dipakai untuk isian file | Error "Failed to set the 'value' property" saat memilih file, karena `Input` mengikat `value` | Pakai `FileField`, atau `<input type="file">` biasa seperti di `attachment-field.svelte` |
| Tautan unduhan Excel ditangani router | Unduhan gagal atau halaman kosong | Atribut `download` pada tautannya. Router melewatkan tautan dengan atribut itu |
| Alamat di QR diambil dari `url.origin`. Saat `bun run dev`, isinya selalu `http://` ditambah host yang diminta | Dibuka lewat tunnel, QR berisi alamat `http://`, bukan `https://` | Isi `APP_URL` dengan alamat tunnel. Saat `bun run start`, `ORIGIN` sudah berisi alamat tunnel, jadi QR sudah benar. Di Docker, alamatnya dibaca dari header tunnel, jadi QR juga benar |

### 2.2 Tampilan

| Jebakan | Akibat jika terlewat | Cara menangani |
|---|---|---|
| Baris baru di antara dua tag menjadi satu spasi | Ada spasi yang tidak diinginkan, misalnya di antara label dan angka di kotak ringkasan | Tulis tag-tagnya bersambung. Prettier memecahnya lagi ke baris baru, jadi beri `<!-- prettier-ignore -->` di atasnya |
| Svelte membuang spasi di awal isi blok `{#if}` dan `{:else}` | Teks menempel, misalnya "3 jadwal· Lihat daftar siswa" | Jika semua cabang diawali spasi, tulis spasinya sebelum `{#if}`. Jika hanya satu cabang, tulis `{" · "}` di dalam blok, dan matikan aturan lint `svelte/no-useless-mustaches` untuk baris itu |
| Kelas tambahan ditulis bersambung setelah `selectClassName`, misalnya `"{selectClassName} w-auto"`. Kelas tidak digabung, jadi urutan CSS yang menentukan | `w-full` bawaan menang: filter di halaman daftar memanjang satu baris penuh, bertumpuk ke bawah | `cn(selectClassName, "w-auto")` |
| Tombol baru ditulis sebagai `<button>` biasa, atau tautan berbentuk tombol diberi kelas sendiri | Tampilan tombol tidak seragam | Tombol pakai `<Button>`. Tautan yang berbentuk tombol pakai `buttonVariants(...)` |
| Ikon diimpor dari `@lucide/svelte` sekaligus | Dev server lebih lambat, karena semua ikon ikut dimuat | Satu per satu: `import Eye from "@lucide/svelte/icons/eye"` |
| *Preload* file font di `hooks.server.ts` dan font cadangan di `app.css` dihapus | Teks di dalam `<select>` 1 piksel lebih rendah di Chrome. Saat koneksi lambat, tata letak bergeser ketika font selesai diunduh | Biarkan keduanya. Angka font cadangan diambil dari CSS aplikasi lama |

### 2.3 Drizzle dan Database

| Jebakan | Akibat jika terlewat | Cara menangani |
|---|---|---|
| Beberapa penulisan yang saling bergantung tidak dibungkus transaksi | Data setengah jadi, misalnya akun tanpa data guru | Bungkus dengan `db.transaction` |
| Memeriksa data dulu, lalu mengubah atau menghapusnya di langkah terpisah | Jika orang lain mengubah data di antara kedua langkah, hasilnya salah. Contoh: izin yang baru disetujui wali kelas ikut terhapus saat siswa membatalkannya (bug MG-14) | Tulis syaratnya di `where` perintah yang mengubah, lalu periksa jumlah baris dari `returning`. Contoh di `leave-review.ts` dan `siswa/izin/+page.server.ts`. Jika yang disimpan ada di tabel lain atau berupa file, kunci dulu baris induknya di dalam transaksi dengan syarat yang sama dan `.for("update")`, seperti `saveAttachment` di `attachments.ts` |
| Kolom `updated_at` tidak berubah sendiri | Kolom tidak pernah berubah, tanpa error | `.$onUpdate()` |
| Kolom jam dan tanggal bawaan Drizzle berupa teks | Hitungan jam pelajaran dan status Terlambat salah | Tipe kolom sendiri untuk jam, mode `date` untuk tanggal |
| Waktu tersimpan atau terbaca dengan zona waktu yang salah | Jam absen bergeser 7 jam | Jalankan tes E2E juga dengan zona waktu server lain: `TZ=UTC bun run test:e2e` |
| Tanggal JavaScript dimasukkan langsung ke `` sql`...` `` | Tersimpan atau dibandingkan dengan jam lokal: bergeser 7 jam di WIB, tanpa error | Bandingkan lewat operator kolom, misalnya `gt(auditLogs.createdAt, tanggal)`, yang mengirim waktu UTC. Atau kirim `tanggal.toISOString()` |
| Koordinat bawaan Drizzle berupa teks | Hitungan jarak GPS salah | `numeric` mode `number` |
| Error database dibungkus `DrizzleQueryError`. Kodenya kode PostgreSQL, misalnya `23505` (data dobel) dan `23P01` (EXCLUDE) | Pesan "data sudah ada" berubah menjadi halaman error | `db-errors.ts`, yang juga memeriksa `error.cause` |
| Hitungan per baris dan filter "punya data terkait" | Angka atau penyaringan di daftar salah | `db.$count`, subquery, filter relasi Drizzle 1.0, atau `exists` dan `notExists` |
| Pencarian dengan `like` | Pencarian membedakan huruf besar dan kecil | `ilike` |
| Nilai `undefined` di `where` | Halaman error 500: "Unexpected 'undefined' in filter value" | `EmptyFilter` dari `drizzle-orm`, atau kuncinya tidak ditulis |
| Kolom tanggal dibandingkan langsung di `where` relational query, misalnya `sessionDate: tanggal` | `bun run check` gagal: nilai langsung hanya untuk angka, teks, dan boolean | `sessionDate: { eq: tanggal }` |
| "Kolom kosong" ditulis `null` | Filter tidak sesuai | `{ isNull: true }` |
| `findFirst` yang tidak menemukan data mengembalikan `undefined`, bukan `null` | Nilai `undefined` ikut terkirim ke tampilan atau ke perbandingan `=== null` | Ubah dengan `?? null` jika nilainya dipakai lebih lanjut |
| Filter bersama ditulis `as const` | `bun run check` gagal: daftar `OR` yang readonly ditolak | `as const` hanya pada nilai, misalnya `{ isNull: true as const }` |
| `db.$count` hanya menerima kondisi SQL, sedangkan `findMany` memakai objek `where` | Filter ditulis dua kali dan bisa berbeda, sehingga jumlah tidak cocok dengan daftar | Tulis filternya sekali sebagai fungsi SQL, pakai di `db.$count` dan di `findMany` lewat `where: { RAW: (t) => ... }`. Kolomnya diambil dari `t`, karena tabelnya diberi alias (`"d0"`) |
| `update` dan `delete` tidak punya filter lewat relasi | Kode tidak bisa ditulis dengan filter relasi | Subquery: `inArray(kolom, db.select({ id }).from(...).where(...))` |
| Urutan hasil `returning` dari insert banyak baris tidak dijanjikan PostgreSQL | Id tertukar antarbaris, misalnya akun siswa A terhubung ke data siswa B | Cocokkan lewat kolom unik (NIS), bukan urutan baris |
| EXCLUDE tidak bisa ditulis di skema Drizzle, dan `pull` membacanya sebagai index biasa | Riwayat kelas yang tumpang tindih tidak lagi ditolak database | SQL manual di migrasi. `push` hanya dengan `--explain` (aturan 4). `db:check-schema` melewati rencana penghapusan index-nya |
| Migrasi dikenali dari nama foldernya. Isi file tidak dibandingkan | Folder yang diganti namanya dijalankan lagi, lalu gagal (`already exists`). Isi yang diubah setelah dijalankan tidak pernah sampai ke database yang sudah menjalankannya, tanpa error | Migrasi yang sudah dijalankan tidak diubah. Perubahan selalu lewat migrasi baru (`bun run db:generate`) |
| `drizzle-kit pull --init` untuk database lama | Yang dicatat migrasi baru hasil baca database, bukan migrasi milik proyek. EXCLUDE tidak ikut. Ditolak jika folder berisi lebih dari satu migrasi | `bun run db:baseline` |
| `bun run db:migrate` ke database lokal yang dibuat sebelum 6 Desember 2026 (masih buatan Prisma) | Gagal dengan `type "AttendanceMethod" already exists` | `bun run db:reset` jika isinya boleh hilang, `bun run db:baseline` jika harus tetap |

### 2.4 Lingkungan Kerja

| Jebakan | Akibat | Cara menangani |
|---|---|---|
| Dua dev server dijalankan bersamaan | RAM habis | Jalankan satu per satu, dengan batas memori (aturan 6) |
| Laptop memakai Node.js versi lama | Playwright (`bun run test:e2e`) tidak mau jalan. Perintah lain memakai Node.js jika terpasang | Node.js 22.17 ke atas |
| `bun test` diketik tanpa `src` | File Playwright di `e2e/` ikut dijalankan runner Bun, lalu gagal | `bun run test`, yang menjalankan `bun test src` |
| Bun membaca `.env` dengan sendirinya di setiap perintah `bun` | Nilai di `.env` ikut terpakai di skrip dan tes. Nilai yang sudah ada di environment tidak ditimpa, jadi `DATABASE_URL` tes E2E tetap aman | Tidak perlu `--env-file`. Untuk mengganti nilai sementara, isi di environment, misalnya `DATABASE_URL=... bun run db:seed` |
| Mengganti `AUTH_SECRET` atau menghapus volume `auth` saat memakai kunci otomatis | Sesi lama tidak berlaku lagi | Docker Compose memakai `AUTH_SECRET` jika terisi. Jika kosong, `setup` membuat kunci sekali di volume `auth`. Gunakan `docker compose down` tanpa `-v` untuk mempertahankan kunci dan database. Di luar Docker, isi `AUTH_SECRET` sendiri |
| `ORIGIN` diisi kosong (`ORIGIN=`) | Aplikasi production tidak mau menyala (`Invalid ORIGIN`) | Jangan tulis `ORIGIN` sama sekali jika tidak dipakai. Karena itu `docker-compose.yml` meneruskan variabel satu per satu, bukan seluruh `.env` |
| Aplikasi di Docker dibuka lewat `localhost` | Tidak bisa: port 3000 tidak dibuka ke luar container. Alamat aplikasi dibaca dari header cloudflared (`PROTOCOL_HEADER`, `HOST_HEADER`), dan tanpa header itu `adapter-node` menganggap alamatnya `https`, sehingga form akan ditolak | Buka alamat tunnel (`bun run docker:url`), juga di laptop |
| Perintah disimpan di variabel shell, misalnya `PSQL="docker exec ... psql"` lalu `$PSQL -c ...`, di zsh (bawaan macOS) | zsh tidak memecah isi variabel menjadi beberapa kata, jadi perintahnya tidak jalan. Pesan errornya mudah terlewat, dan perbandingan sesudahnya memakai data lama | Fungsi shell, atau tulis perintahnya langsung. Sebelum percaya hasil perbandingan, pastikan databasenya memang baru dibuat |
| Bun tidak menjalankan skrip pemasangan paket dependensi | Paket yang butuh kompilasi saat dipasang bisa tidak jalan | `argon2` membawa file jadi dan sudah dicoba jalan di Bun, juga di image Docker. Jika menambah paket native baru, coba dulu dengan `bun build/index.js` |
| Ekstensi VS Code untuk Svelte belum dipasang | Tidak ada warna kode dan pemeriksaan tipe di editor | Pasang **Svelte for VS Code** (`svelte.svelte-vscode`) |
