# Struktur Folder

Dokumen ini menjelaskan isi setiap folder di project, supaya anggota tim tahu harus membuka folder mana. Bagian 1 dan 2 bisa dibaca siapa saja. Bagian 3 sampai 6 untuk programmer.

## 1. Gambaran Singkat

```text
absensi-smk/
├── src/          kode aplikasi: halaman dan aturan absensi
├── drizzle/      catatan perubahan struktur database (migrasi)
├── e2e/          tes otomatis yang membuka browser
├── scripts/      alat bantu: isi data contoh, reset, backup database
├── static/       ikon dan file yang dikirim apa adanya ke browser
├── docs/         dokumen proyek (rencana, keputusan, panduan uji)
└── .github/      template Pull Request di GitHub
```

Beberapa folder lain muncul sendiri saat aplikasi dipasang atau dijalankan. Folder itu tidak disimpan di git, lihat bagian 5.

## 2. Folder Utama

| Folder | Isinya | Kapan dibuka |
|---|---|---|
| `src/` | Semua kode aplikasi: halaman yang dilihat pengguna, aturan absensi, dan akses database | Saat menambah atau memperbaiki fitur |
| `drizzle/` | Satu folder per perubahan struktur database, misalnya `20261206170858_lampiran_izin/`. Isinya `migration.sql` (perintah SQL yang dijalankan) dan `snapshot.json` (gambaran struktur sesudahnya) | Dibuat otomatis oleh `bun run db:generate`. Dibaca untuk memeriksa perubahan sebelum commit. Folder yang sudah dijalankan jangan diubah |
| `e2e/` | Tes end-to-end (Playwright). Satu file per kelompok fitur, bernomor sesuai urutan pembuatan, misalnya `11-attendance.spec.ts` untuk absensi. `mobile.spec.ts` menguji tampilan HP | Saat menambah fitur, tambahkan tesnya di sini |
| `scripts/` | Skrip yang dijalankan lewat `bun run`: `seed.ts` (data contoh), `reset-db.ts` (membuat ulang database), `baseline-db.ts`, `check-schema.ts` (mencocokkan skema dengan database), `backup-db.sh` (backup), `tunnel-url.sh` (alamat tunnel aplikasi di Docker), dan `ukur.ts` (mengukur kecepatan dan RAM, catatan migrasi) | Saat mengubah data contoh atau cara backup |
| `static/` | Ikon aplikasi, favicon, dan `manifest.webmanifest` (supaya aplikasi bisa dipasang di layar utama HP) | Saat mengganti ikon atau nama aplikasi di HP |
| `docs/` | Dokumen proyek. Daftar isinya ada di [`README.md`](README.md) | Saat mencari rencana, keputusan, panduan uji, atau aturan kerja programmer (`6-catatan-programmer.md`) |
| `.github/` | `pull_request_template.md`, daftar periksa yang muncul saat membuat Pull Request | Jarang |

## 3. Isi `src/`

```text
src/
├── routes/          halaman aplikasi
├── lib/             kode bersama yang dipakai banyak halaman
├── hooks.server.ts  dijalankan di setiap permintaan: membaca login, mengarahkan ke /login
├── app.html         kerangka HTML semua halaman
├── app.css          gaya dasar (Tailwind CSS)
└── app.d.ts         tipe data bersama untuk TypeScript
```

### 3.1 `src/routes/`: halaman

Nama folder sama dengan alamat halaman. Contoh: `src/routes/admin/kelas/` adalah halaman `/admin/kelas`. Folder bernama `[id]` berarti bagian alamat yang berubah, misalnya `/admin/siswa/12`.

| Folder | Untuk siapa | Isinya |
|---|---|---|
| `login/`, `logout/` | Semua | Masuk dan keluar |
| `akun/` | Semua | Profil Saya: data akun dan ganti password. Dibuka dari nama pengguna di header |
| `admin/` | Admin TU | Dashboard dan menu data master: `siswa/`, `guru/`, `orang-tua/`, `bk/`, `kelas/`, `mapel/`, `jadwal/`, `tahun-ajaran/`, `kalender/`, `lokasi/`, serta `harian/` (absen harian), `izin/`, `dispensasi/`, `pkl/`, `sesi/`, `laporan/`, `pengaturan/` |
| `guru/` | Guru dan wali kelas | Beranda, `sesi/` (membuka sesi dan QR Code), `kelas/` (rekap kelas wali), `izin/`, `dispensasi/` |
| `siswa/` | Siswa | Beranda, `absen/` (scan QR dan GPS), `izin/`, `riwayat/` |
| `orang-tua/` | Orang tua | Riwayat kehadiran anak |
| `bk/` | Guru BK | `rekap/`, `siswa/` (siswa perlu perhatian), `catatan/` |
| `lampiran/[id]/` | Yang berhak | Membuka file lampiran surat izin, dengan pemeriksaan hak akses |

Arti nama file di dalam setiap folder halaman:

| File | Fungsinya |
|---|---|
| `+page.svelte` | Tampilan halaman |
| `+page.server.ts` | Mengambil data dari database (`load`) dan memproses isian form (`actions`). Hanya jalan di server |
| `+page.ts` | Judul tab browser |
| `+layout.svelte`, `+layout.server.ts` | Kerangka bersama untuk semua halaman di folder itu, misalnya menu samping admin |
| `+error.svelte` | Halaman saat terjadi kesalahan |
| Nama lain, misalnya `student-form.svelte` | Potongan tampilan yang hanya dipakai halaman di folder itu |

### 3.2 `src/lib/`: kode bersama

Diimpor dengan awalan `#lib/`, misalnya `#lib/server/db.js`.

| Folder atau file | Isinya |
|---|---|
| `server/` | Kode yang **hanya** jalan di server. Lihat 3.3 |
| `components/` | Potongan tampilan yang dipakai banyak halaman. Lihat 3.4 |
| `attendance/` | Aturan absensi tanpa database: jarak GPS dan tanda lokasi yang tidak wajar (`geo.ts`), Hadir atau Terlambat dan jendela absen selesai (`rules.ts`), perhitungan rekap dan alpa (`report-rules.ts`), aturan lampiran izin, dan label status |
| `validation/` | Pemeriksaan isian form dengan Zod, satu file per kelompok: akun, data master, tahun ajaran, kalender, izin, absensi, pengaturan, impor siswa. `common.ts` berisi pemeriksaan yang dipakai semua form: membuang karakter tak terlihat (termasuk karakter null) dan memastikan tanggal benar-benar ada |
| `client/` | Kode yang hanya jalan di browser: membaca lokasi GPS (`geolocation.ts`) |
| `academic.ts`, `enrollment.ts`, `promotion.ts`, `schedule-plan.ts` | Aturan tahun ajaran dan semester, riwayat kelas, kenaikan kelas, dan salin jadwal |
| `time.ts`, `schedule-time.ts` | Tanggal, jam, dan zona waktu sekolah |
| `login-throttle.ts` | Mengunci username sementara setelah salah password berkali-kali. Perangkat yang pernah berhasil login dihitung terpisah (D-17) |
| `roles.ts`, `enums.ts` | Daftar peran dan pilihan status |
| `csv.ts`, `forms.ts`, `flash-format.ts`, `pagination.ts`, `params.ts`, `maps.ts`, `styles.ts`, `user-name.ts`, `utils.ts` | Alat bantu kecil: CSV, form, pesan berhasil, pembagian halaman, membaca alamat, tautan Google Maps, gaya, nama pengguna |
| `*.test.ts` | Unit test, diletakkan di samping file yang diuji |

### 3.3 `src/lib/server/`

| Folder atau file | Isinya |
|---|---|
| `schema.ts` | Struktur semua tabel database. Diubah di sini, lalu dibuat migrasinya (lihat `README.md` di folder utama) |
| `relations.ts` | Hubungan antar tabel untuk query Drizzle |
| `db.ts`, `db-errors.ts` | Koneksi database dan penerjemah pesan error database |
| `auth.ts`, `jwt.ts`, `password.ts` | Sesi login dan pemeriksaan peran (`requireRole`), token login (JWT), dan hash password. Sesi tersimpan per perangkat di tabel `login_sessions`, jadi Keluar dan ganti password benar-benar mematikan token lama (D-18) |
| `known-device.ts` | Perangkat dikenal: browser yang pernah berhasil login tidak ikut terkunci saat orang lain salah password berkali-kali (D-17) |
| `access.ts` | Aturan pengalihan halaman: peran mana boleh membuka alamat mana |
| `account.ts` | Mengaktifkan dan menonaktifkan akun |
| `attendance/` | Query absensi: membuka sesi, isi dan gambar QR yang berganti setiap 30 detik (`qr-code.ts`, `session-qr.ts`), absen harian wali kelas (`daily.ts`, D-28), daftar hadir, absen manual, dashboard, rekap laporan per pelajaran dan harian, riwayat siswa, kalender |
| `queries/` | Query bersama: tahun ajaran dan kelas, antrean izin, pilihan di form data master, kartu persiapan tahun ajaran |
| `leave-review.ts`, `leave-concern.ts`, `dispensation.ts`, `internship.ts`, `homeroom.ts`, `leave-lock.ts` | Konfirmasi izin, catatan "izin tidak jelas" dari guru mapel, dispensasi, catatan PKL (D-27), pemeriksaan wali kelas dan guru pengajar kelas, dan penyimpanan izin satu siswa yang dibuat bergiliran |
| `attachments.ts` | Menyimpan, membuka, dan menghapus lampiran surat izin |
| `audit.ts` | Mencatat siapa melakukan apa ke audit log |
| `settings.ts`, `config.ts` | Pengaturan dari menu **Pengaturan** dan dari `.env` |
| `school-time.ts`, `semester-context.ts` | Waktu server dan semester berjalan |
| `flash.ts`, `logger.ts`, `params.ts`, `user-name.ts` | Pesan setelah form disimpan, log server, dan alat bantu kecil |

### 3.4 `src/lib/components/`

| Folder | Isinya |
|---|---|
| `ui/` | Komponen dasar dari shadcn-svelte: tombol, kartu, isian, label, tabel, badge, peringatan |
| `form/` | Isian form siap pakai: teks, pilihan, centang, file, lampiran, password, tombol konfirmasi, pesan error. `submissions.svelte.ts` mencatat form mana yang terakhir dikirim, supaya pesan dari form lain di halaman yang sama tidak tertinggal |
| `data-list/` | Bagian halaman daftar: kotak cari, tombol tambah, tautan ubah, baris kosong, badge status, dan pembagi halaman `paged-list.svelte` (tombol Lebih baru dan Lebih lama, D-31) |
| `layout/` | Kerangka halaman: menu admin (`admin-shell`), tampilan HP (`mobile-shell`), daftar menu per peran (`nav-config.ts`), menu pengguna |
| `attendance/` | Tampilan absensi: tabel rekap, pilihan rekap per pelajaran atau harian (`report-kind-tabs.svelte`), panel QR sesi (`session-qr-panel.svelte`), daftar hadir, form absen manual, tabel izin, badge status, filter periode, riwayat siswa |
| File lepas | Logo, avatar, judul halaman, pesan berhasil, kartu status akun |

## 4. File di Folder Utama

| File | Fungsinya |
|---|---|
| `README.md` | Cara menjalankan aplikasi dan perintah penting |
| `AGENTS.md` | Aturan untuk asisten AI yang ikut mengerjakan kode |
| `package.json`, `bun.lock` | Daftar paket yang dipakai dan perintah `bun run`. `bun.lock` mencatat versi pasti setiap paket, diperbarui sendiri oleh `bun install` |
| `.env.example` | Contoh pengaturan rahasia. Disalin menjadi `.env` |
| `docker-compose.yml` | Menjalankan database, migrasi dan seed, aplikasi, dan Cloudflare quick tunnel. Hanya database: `docker compose up -d db` |
| `Dockerfile`, `.dockerignore` | Cara membuat image aplikasi (Bun) untuk `docker-compose.yml`, dan file yang tidak ikut ke image |
| `vite.config.ts` | Pengaturan SvelteKit dan Vite |
| `drizzle.config.ts` | Pengaturan Drizzle: letak `schema.ts` dan folder `drizzle/` |
| `playwright.config.ts` | Pengaturan tes E2E |
| `tsconfig.json`, `eslint.config.js`, `prettier.config.js`, `.prettierignore` | Pengaturan TypeScript, pemeriksa kode, dan perapi format |
| `components.json` | Pengaturan shadcn-svelte |
| `.gitignore` | Daftar file yang tidak disimpan di git |

## 5. Folder yang Tidak Disimpan di Git

Folder ini muncul sendiri. Boleh dihapus kapan saja, kecuali `backups/` dan `uploads/`.

| Folder | Muncul karena | Catatan |
|---|---|---|
| `node_modules/` | `bun install` | Paket yang dipakai aplikasi |
| `.svelte-kit/` | `bun run dev` atau `bun run build` | File sementara SvelteKit |
| `build/` | `bun run build` | Aplikasi siap jalan untuk `bun run start` |
| `test-results/`, `playwright-report/` | `bun run test:e2e` | Screenshot dan laporan tes |
| `backups/` | `bun run db:backup` | **Jangan dihapus sembarangan.** Berisi backup database dan lampiran |
| `uploads/` | Siswa mengunggah lampiran izin | **Jangan dihapus.** Berisi surat izin dan surat dokter (data pribadi siswa) |
| `.env` | Disalin dari `.env.example` | Berisi rahasia. Jangan dibagikan atau di-commit |

## 6. Mau Mengubah Ini, Buka di Mana

| Yang ingin diubah | Buka |
|---|---|
| Tampilan sebuah halaman | `src/routes/<alamat>/+page.svelte` |
| Data yang ditampilkan atau apa yang terjadi saat form disimpan | `src/routes/<alamat>/+page.server.ts` |
| Menu di samping atau bawah layar | `src/lib/components/layout/nav-config.ts` |
| Aturan Hadir, Terlambat, dan absen selesai | `src/lib/attendance/rules.ts`. Batas terlambat (5 menit) diatur di `.env`. Waktu absen selesai, serta jam masuk dan jam pulang absen harian, diatur Admin TU di menu **Pengaturan** |
| Pemeriksaan jarak GPS, dan kapan lokasi absen ditandai "perlu dicek" | `src/lib/attendance/geo.ts`. Radius sekolah diatur di menu **Lokasi Sekolah** |
| Lama QR berganti dan batas QR lama masih diterima | `src/lib/server/attendance/qr-code.ts` |
| Perhitungan rekap dan alpa | `src/lib/attendance/report-rules.ts` dan `src/lib/server/attendance/report.ts` |
| Pesan error isian form | `src/lib/validation/` |
| Batas salah password dan lama kunci login | `.env` (`LOGIN_MAX_ATTEMPTS`, `LOGIN_LOCK_MINUTES`). Aturannya di `src/lib/login-throttle.ts` dan `src/routes/login/+page.server.ts` |
| Tabel atau kolom database | `src/lib/server/schema.ts`, lalu `bun run db:generate` |
| Data contoh dan akun seed | `scripts/seed.ts` |
| Ikon aplikasi di HP | `static/icons/` dan `static/manifest.webmanifest` |
