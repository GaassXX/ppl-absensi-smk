# Dokumen Proyek Absensi SMK

Folder ini berisi semua dokumen proyek selain kode. Dokumen ditulis supaya bisa dibaca orang yang bukan programmer, misalnya dosen, guru, dan pihak sekolah. Bagian yang teknis selalu diberi tanda.

## Mulai dari Mana

| Saya ingin... | Buka |
|---|---|
| Tahu tujuan proyek, jadwal, dan cara kerja tim | [`1-rencana.md`](1-rencana.md) |
| Tahu apa yang belum selesai | [`2-pekerjaan.md`](2-pekerjaan.md) |
| Tahu apa yang sudah diputuskan, apa yang perlu dibahas tim, dan apa yang perlu ditanyakan ke sekolah | [`3-keputusan.md`](3-keputusan.md) |
| Tahu cara sekolah sungguhan mengurus absensi, dan bedanya dengan aplikasi kita | [`4-riset-sekolah.md`](4-riset-sekolah.md) |
| Tahu data apa yang disimpan aplikasi (untuk programmer: struktur database) | [`5-database.md`](5-database.md) |
| Tahu kenapa dan bagaimana aplikasi dipindah ke SvelteKit (untuk programmer) | [`6-migrasi-sveltekit.md`](6-migrasi-sveltekit.md) |
| Tahu isi setiap folder di project dan harus membuka folder mana | [`7-struktur-folder.md`](7-struktur-folder.md) |
| Menguji aplikasi | [`pengujian/panduan-uji.md`](pengujian/panduan-uji.md) |
| Tahu menu apa saja di setiap peran dan apa yang bisa dilakukan di dalamnya, sebagai daftar centang saat uji di browser | [`pengujian/daftar-menu.md`](pengujian/daftar-menu.md) |
| Melihat pekerjaan yang sudah selesai | [`arsip/`](arsip/) |

```text
docs/
├── README.md               halaman ini
├── 1-rencana.md            tujuan, jadwal, cara kerja tim, risiko, kebutuhan SRS
├── 2-pekerjaan.md          pekerjaan yang belum selesai
├── 3-keputusan.md          keputusan: menunggu, pertanyaan ke sekolah, sudah berlaku
├── 4-riset-sekolah.md      riset cara sekolah mengurus absensi
├── 5-database.md           data yang disimpan aplikasi
├── 6-migrasi-sveltekit.md  pemindahan aplikasi dari Next.js ke SvelteKit
├── 7-struktur-folder.md    isi setiap folder di project
├── pengujian/
│   ├── panduan-uji.md      langkah uji semua fitur
│   ├── daftar-menu.md      daftar menu per peran dan isinya, untuk uji di browser
│   └── hasil/2026-12-03/   hasil uji putaran pertama (1-login-keamanan, 2-admin-tu, 3-guru, 4-siswa)
└── arsip/                  pekerjaan yang sudah selesai
    ├── sprint-1-3.md           Sprint 0 sampai 3
    ├── masukan-dosen.md        masukan dosen setelah pengujian
    ├── perbaikan-hasil-uji.md  perbaikan PU-01 sampai PU-17
    ├── iterasi-4-langkah-1.md  data master (I4-01 sampai I4-12)
    └── uji-*.md                panduan uji lama per sprint
```

## Status Singkat (6 Desember 2026)

- **Teknologi:** sejak 6 Desember 2026 aplikasi memakai SvelteKit dan Drizzle, menggantikan Next.js dan Prisma (D-16). Fitur dan tampilan tetap sama.
- **Sudah jadi:** login dan hak akses, data master, absensi dengan QR dan GPS, absen selesai, izin dan sakit, dashboard, laporan dan Excel, halaman orang tua, absen manual, wali kelas, Guru BK, dispensasi, kalender sekolah, ganti password, impor siswa per kelas, tahun ajaran dan semester, kelas dan riwayat kelas, kenaikan kelas.
- **Sedang direncanakan:** rekap untuk rapor, lampiran surat dokter, izin dari orang tua, persetujuan orang tua untuk data, QR yang berganti-ganti (iterasi 4 langkah 2 sampai 6).
- **Sebelum demo:** uji menyeluruh, uji di HP, pasang di hosting, revisi SRS.
- **Menunggu keputusan:** siapa pembuat dispensasi, tempat menyimpan file, hosting, dan lainnya. Lihat `3-keputusan.md` bagian 1.

## Kamus Kode

Kode dipakai supaya satu hal bisa dirujuk dengan singkat. **Kode tidak pernah diganti**, karena juga dipakai di komentar kode program dan nama tes otomatis.

| Kode | Artinya | Ada di |
|---|---|---|
| FR-01 sampai FR-18 | Kebutuhan fungsional di SRS (apa yang harus bisa dilakukan aplikasi) | SRS, `1-rencana.md` bagian 6 |
| NFR-01 sampai NFR-08 | Kebutuhan non-fungsional di SRS (misalnya keamanan dan kecepatan) | SRS |
| EI-01 sampai EI-04 | Kebutuhan antarmuka eksternal di SRS (misalnya kamera dan GPS) | SRS |
| S0-xx sampai S4-xx | Pekerjaan di Sprint 0 sampai 4 | `arsip/sprint-1-3.md`, Sprint 4 di `2-pekerjaan.md` |
| T-01 sampai T-06 | Pengujian dan persiapan akhir sebelum demo | `2-pekerjaan.md` |
| MD-01 sampai MD-11 | Pekerjaan dari masukan dosen | `arsip/masukan-dosen.md` |
| PU-01 sampai PU-18 | Perbaikan dari hasil uji tim | `arsip/perbaikan-hasil-uji.md` |
| I4-01 sampai I4-22 | Pekerjaan iterasi 4 | `arsip/iterasi-4-langkah-1.md` (I4-01 sampai I4-12), `2-pekerjaan.md` (sisanya) |
| D-01 sampai D-16 | Keputusan tim | `3-keputusan.md` |
| MG-01 sampai MG-20 | Pekerjaan pemindahan aplikasi ke SvelteKit | `6-migrasi-sveltekit.md` |
| PS-01 sampai PS-12 | Perbedaan aplikasi dengan cara sekolah sungguhan | `4-riset-sekolah.md` bagian 5 |
| DB-01 sampai DB-19 | Kekurangan desain database yang ditemukan | `5-database.md` bagian 3 |
| 1.1, 2.3.4, 8.11 | Nomor butir di panduan uji | `pengujian/panduan-uji.md` |
| L-01, A-03, D-03, dan seterusnya | Nomor uji lama per sprint, dipakai di nama tes otomatis. **`D-03` di sini nomor uji, bukan keputusan D-03** | `arsip/uji-*.md` |

Prioritas: **M** wajib (Must), **S** sebaiknya (Should), **C** boleh dilewati (Could).

Status: `[ ]` belum, `[~]` sedang dikerjakan, `[x]` selesai dan sudah digabung ke `main`.

## Kamus Istilah

**Tentang absensi**

| Istilah | Artinya |
|---|---|
| Sesi | Satu kali guru membuka absen untuk satu pelajaran pada satu hari. Setiap sesi punya QR sendiri |
| Absen masuk | Siswa memindai QR di layar guru saat pelajaran dimulai |
| Absen selesai | Siswa memindai QR yang sama menjelang akhir pelajaran (mulai 2/3 pelajaran), untuk menunjukkan ia masih di sekolah. Menggantikan pemantauan lokasi terus-menerus, yang tidak bisa dilakukan aplikasi web |
| Terlambat | Absen masuk lebih dari 5 menit setelah sesi dibuka |
| Alpa (Tanpa Keterangan) | Tidak absen di sesi yang sudah berakhir, tanpa izin, sakit, atau dispensasi. Alpa tidak dicatat saat itu juga, tetapi dihitung saat laporan dibuat |
| Izin | Tidak masuk karena keperluan pribadi atau keluarga, dengan pemberitahuan |
| Sakit | Tidak masuk karena sakit |
| Izin menunggu | Izin atau sakit yang sudah diajukan tetapi belum dikonfirmasi wali kelas. Tidak dihitung alpa |
| Dispensasi | Siswa tidak ikut pelajaran karena tugas sekolah (lomba, OSIS, paskibra). Dihitung hadir. Bukti aslinya surat dispensasi dari sekolah |
| Absen manual | Guru mencatat kehadiran siswa tanpa QR, misalnya karena HP siswa mati. Wajib alasan, dan bertanda "Manual" di laporan |
| Radius / geofencing | Batas area sekolah. Lokasi HP siswa harus berada di dalam radius ini saat absen |
| Hari sekolah | Hari yang ada jadwal pelajaran untuk kelas itu, dikurangi hari libur di kalender sekolah |

**Tentang sekolah**

| Istilah | Artinya |
|---|---|
| Admin TU | Petugas Tata Usaha. Di aplikasi berperan sebagai Admin |
| Wali kelas | Guru yang bertanggung jawab atas satu kelas. Mengonfirmasi izin dan melihat rekap kelasnya |
| Guru BK | Guru Bimbingan dan Konseling. Hanya melihat data, dan menulis catatan tindak lanjut untuk siswa bermasalah |
| Guru piket | Guru yang bertugas menjaga ketertiban hari itu. Belum ada di aplikasi |
| NIS / NISN | Nomor induk siswa dari sekolah / nomor induk siswa nasional (10 digit) |
| Tahun ajaran / semester | Misalnya 2026/2027. Semester Ganjil (Juli–Desember) dan Genap (Januari–Juni) |
| Riwayat kelas | Catatan kelas siswa dari waktu ke waktu, termasuk pindah kelas dan naik kelas |
| e-Rapor | Aplikasi rapor dari pemerintah. Wali kelas mengisi jumlah hari sakit, izin, dan tanpa keterangan di sana |
| Tata tertib | Aturan sekolah. Sebagian besar aturan absensi (batas terlambat, kapan wajib surat dokter) ditetapkan di sini, bukan aturan nasional |
| PKL | Praktik Kerja Lapangan, khas SMK. Siswa bekerja di perusahaan selama beberapa bulan |

**Tentang pembuatan aplikasi**

| Istilah | Artinya |
|---|---|
| SRS | Dokumen kebutuhan perangkat lunak yang disusun di awal kuliah. Tidak disimpan di folder ini |
| Sprint / iterasi | Putaran kerja pendek. Setiap putaran diakhiri dengan hasil yang bisa dicoba |
| PIC | Orang yang bertanggung jawab atas satu pekerjaan |
| Branch | Salinan kode untuk mengerjakan satu fitur tanpa mengganggu kode utama (`main`) |
| Pull Request (PR) | Permintaan agar perubahan di branch ditinjau lalu digabung ke `main` |
| Framework | Kerangka kode program. Aplikasi ini memakai SvelteKit untuk tampilan dan server, dan Drizzle untuk berbicara dengan database |
| Migrasi | File yang mengubah struktur database. Setiap anggota tim menjalankannya di laptop masing-masing. Kata ini juga dipakai untuk pemindahan aplikasi ke SvelteKit (`6-migrasi-sveltekit.md`) |
| Seed (data contoh) | Akun dan data palsu untuk mencoba aplikasi, sama untuk semua anggota tim |
| Tes otomatis | Program yang mencoba aplikasi seperti pengguna (tes E2E, di folder `e2e/`) atau memeriksa satu aturan hitungan (unit test) |
| Audit log | Catatan siapa melakukan apa dan kapan, misalnya siapa mencatat absen manual |
| HTTPS | Alamat web yang aman. Kamera dan GPS di browser hanya jalan lewat HTTPS |
| Hosting | Server di internet tempat aplikasi dipasang supaya bisa dibuka dari HP mana pun |

## Aturan Menulis Dokumen

1. **Tulis untuk orang yang bukan programmer.** Kalimat pendek, satu gagasan per kalimat. Istilah teknis dijelaskan saat pertama dipakai, atau ditambahkan ke kamus di atas.
2. **Satu hal, satu tempat.** Keputusan hanya ditulis di `3-keputusan.md`. Pekerjaan yang belum selesai hanya ditulis di `2-pekerjaan.md`. Dokumen lain cukup merujuk.
3. **Pekerjaan yang sudah selesai dipindah ke `arsip/`**, supaya dokumen aktif tetap pendek.
4. **Kode tidak diganti dan tidak dipakai ulang.** Keputusan baru mendapat kode berikutnya (D-17, dan seterusnya).
5. **Nomor butir panduan uji tidak diubah**, karena dipakai di file hasil uji.
6. **Tanggal ditulis lengkap**, misalnya "3 Desember 2026", bukan "kemarin" atau "minggu lalu".

## Nama File Lama dan Penggantinya

Sebelum 3 Desember 2026, dokumen tersebar di 13 file dengan nama yang membingungkan. Semuanya sudah digabung dan ditulis ulang. Isi file lama tetap bisa dilihat lewat riwayat git, misalnya `git log -- docs/planning.md`.

| File lama | Sekarang di |
|---|---|
| `planning.md` | Tujuan, jadwal, cara kerja tim, skenario uji, dan risiko di `1-rencana.md`. Pekerjaan terbuka dan usulan Sprint 4 di `2-pekerjaan.md`. Bagian 10 (keputusan) di `3-keputusan.md`. Daftar pekerjaan Sprint 0 sampai 3 di `arsip/sprint-1-3.md` |
| `masukan-dosen.md` | `arsip/masukan-dosen.md`. Usulan revisi SRS (dulu bagian 7) di `1-rencana.md` bagian 6.2 |
| `iterasi-perbaikan-hasil-uji.md` | `arsip/perbaikan-hasil-uji.md`. PU-18 di `2-pekerjaan.md`. Keputusan D-01 sampai D-05 dan usulan revisi D-01 (dulu bagian 5.1) di `3-keputusan.md` |
| `rencana-iterasi-4.md` | Langkah 1 di `arsip/iterasi-4-langkah-1.md`: rancangan schema (dulu bagian 5) sekarang bagian 3, catatan pelaksanaan (dulu bagian 11) sekarang bagian 6. Langkah 2 sampai 6 di `2-pekerjaan.md`. Keputusan dan pertanyaan ke sekolah (dulu bagian 2 dan 3) di `3-keputusan.md`. Prinsip tampilan dan Definition of Done (dulu bagian 4 dan 9) di `1-rencana.md` bagian 3 |
| `riset-birokrasi-absensi.md` | `4-riset-sekolah.md`. Pertanyaan ke sekolah (dulu bagian 6) di `3-keputusan.md` bagian 2 |
| `analisis-perbedaan-sistem.md` | `4-riset-sekolah.md` bagian 5 |
| `analisis-database.md` | `5-database.md` bagian 3 |
| `database.md` | `5-database.md` |
| `testing/panduan-uji-semua-fitur.md` | `pengujian/panduan-uji.md` |
| `testing/testing-sprint-1.md`, `-2.md`, `-3.md` | `arsip/uji-sprint-1.md`, `-2.md`, `-3.md` |
| `testing/testing-masukan-dosen.md` | `arsip/uji-masukan-dosen.md` |
| `testing/hasil/2026-12-03/testing-1-login-keamanan.txt` | `pengujian/hasil/2026-12-03/1-login-keamanan.txt` |
| `testing/hasil/2026-12-03/TcAdminTu.txt` | `pengujian/hasil/2026-12-03/2-admin-tu.txt` |
| `testing/hasil/2026-12-03/Hasil Testing Guru.txt` | `pengujian/hasil/2026-12-03/3-guru.txt` |
| `testing/hasil/2026-12-03/testing siswa.txt` | `pengujian/hasil/2026-12-03/4-siswa.txt` |
