# Dokumen Proyek Absensi SMK

Folder ini berisi semua dokumen proyek selain kode. Dokumen ditulis supaya bisa dibaca orang yang bukan programmer, misalnya dosen, guru, dan pihak sekolah. Bagian yang teknis selalu diberi tanda.

## Mulai dari Mana

| Saya ingin... | Buka |
|---|---|
| Tahu tujuan proyek, jadwal, status setiap tahap, fitur yang sudah jadi, dan cara kerja tim | [`1-rencana.md`](1-rencana.md) |
| Tahu apa yang belum selesai | [`2-pekerjaan.md`](2-pekerjaan.md) |
| Tahu apa yang sudah diputuskan, apa yang perlu dibahas tim, dan apa yang perlu ditanyakan ke sekolah | [`3-keputusan.md`](3-keputusan.md) |
| Tahu cara sekolah sungguhan mengurus absensi, dan bedanya dengan aplikasi kita | [`4-riset-sekolah.md`](4-riset-sekolah.md) |
| Tahu data apa yang disimpan aplikasi (untuk programmer: struktur database) | [`5-database.md`](5-database.md) |
| Tahu aturan kerja dan jebakan sebelum menulis kode (untuk programmer) | [`6-catatan-programmer.md`](6-catatan-programmer.md) |
| Tahu isi setiap folder di project dan harus membuka folder mana | [`7-struktur-folder.md`](7-struktur-folder.md) |
| Menguji aplikasi | [`pengujian/panduan-uji.md`](pengujian/panduan-uji.md) |
| Tahu menu apa saja di setiap peran dan apa yang bisa dilakukan di dalamnya, sebagai daftar centang saat uji di browser | [`pengujian/daftar-menu.md`](pengujian/daftar-menu.md) |
| Melihat pekerjaan yang sudah selesai, termasuk cerita pemindahan aplikasi ke SvelteKit | [`arsip/`](arsip/) |

```text
docs/
├── README.md               halaman ini
├── 1-rencana.md            tujuan, jadwal, cara kerja tim, risiko, kebutuhan SRS
├── 2-pekerjaan.md          pekerjaan yang belum selesai
├── 3-keputusan.md          keputusan: menunggu, pertanyaan ke sekolah, sudah berlaku
├── 4-riset-sekolah.md      riset cara sekolah mengurus absensi
├── 5-database.md           data yang disimpan aplikasi
├── 6-catatan-programmer.md aturan kerja dan jebakan untuk programmer
├── 7-struktur-folder.md    isi setiap folder di project
├── pengujian/
│   ├── panduan-uji.md      langkah uji semua fitur
│   ├── daftar-menu.md      daftar menu per peran dan isinya, untuk uji di browser (formulir kosong)
│   └── hasil/              hasil setiap putaran uji, satu folder per tanggal
│       ├── 2026-12-03/     putaran pertama oleh tim (1-login-keamanan, 2-admin-tu, 3-guru, 4-siswa)
│       └── 2026-12-07/     putaran kedua dengan daftar-menu.md di browser laptop
└── arsip/                  pekerjaan yang sudah selesai
    ├── sprint-1-3.md           Sprint 0 sampai 3
    ├── masukan-dosen.md        masukan dosen setelah pengujian
    ├── perbaikan-hasil-uji.md  perbaikan PU-01 sampai PU-17 dan PU-19
    ├── iterasi-4-langkah-1.md  data master (I4-01 sampai I4-12)
    ├── iterasi-4-langkah-2-6.md  I4-13 sampai I4-22: sebagian selesai, sisanya ditunda
    ├── migrasi-sveltekit.md    pemindahan aplikasi dari Next.js ke SvelteKit (MG-01 sampai MG-20)
    └── uji-*.md                panduan uji lama per sprint
```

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
| PU-01 sampai PU-19 | Perbaikan dari hasil uji tim | `arsip/perbaikan-hasil-uji.md` (PU-01 sampai PU-17, PU-19), `2-pekerjaan.md` (PU-18) |
| I4-01 sampai I4-22 | Pekerjaan iterasi 4 | `arsip/iterasi-4-langkah-1.md` (I4-01 sampai I4-12), `arsip/iterasi-4-langkah-2-6.md` (I4-13 sampai I4-22). Yang ditunda tercatat di `2-pekerjaan.md` bagian 4 |
| D-01 sampai D-28 | Keputusan tim | `3-keputusan.md` |
| MG-01 sampai MG-20 | Pekerjaan pemindahan aplikasi ke SvelteKit | `arsip/migrasi-sveltekit.md`, MG-19 di `2-pekerjaan.md` |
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
| Absen selesai | Siswa memindai QR yang sama menjelang akhir pelajaran (awalnya mulai 67% pelajaran, diatur Admin TU di Pengaturan), untuk menunjukkan ia masih di sekolah. Di SRS disebut absen pulang (D-23). Menggantikan pemantauan lokasi terus-menerus, yang tidak bisa dilakukan aplikasi web |
| Terlambat | Absen masuk lebih dari 5 menit setelah jam mulai pelajaran (D-24) |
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
| Absen harian | Absen sekali sehari per kelas yang dibuka wali kelas: absen pagi saat datang dan absen pulang sebelum pulang. Direkap terpisah dari rekap per pelajaran (D-28) |
| PKL | Praktik Kerja Lapangan, khas SMK. Siswa bekerja di perusahaan selama beberapa bulan. Admin TU mencatatnya di menu **PKL**; selama PKL siswa tidak dihitung hadir maupun alpa (D-27) |

**Tentang pembuatan aplikasi**

| Istilah | Artinya |
|---|---|
| SRS | Dokumen kebutuhan perangkat lunak yang disusun di awal kuliah. Tidak disimpan di folder ini |
| Sprint / iterasi | Putaran kerja pendek. Setiap putaran diakhiri dengan hasil yang bisa dicoba |
| PIC | Orang yang bertanggung jawab atas satu pekerjaan |
| Branch | Salinan kode untuk mengerjakan satu fitur tanpa mengganggu kode utama (`main`) |
| Pull Request (PR) | Permintaan agar perubahan di branch ditinjau lalu digabung ke `main` |
| Framework | Kerangka kode program. Aplikasi ini memakai SvelteKit untuk tampilan dan server, dan Drizzle untuk berbicara dengan database |
| Migrasi | File yang mengubah struktur database. Setiap anggota tim menjalankannya di laptop masing-masing. Kata ini juga dipakai untuk pemindahan aplikasi ke SvelteKit (`arsip/migrasi-sveltekit.md`) |
| Seed (data contoh) | Akun dan data palsu untuk mencoba aplikasi, sama untuk semua anggota tim |
| Tes otomatis | Program yang mencoba aplikasi seperti pengguna (tes E2E, di folder `e2e/`) atau memeriksa satu aturan hitungan (unit test) |
| Audit log | Catatan siapa melakukan apa dan kapan, misalnya siapa mencatat absen manual |
| HTTPS | Alamat web yang aman. Kamera dan GPS di browser hanya jalan lewat HTTPS |
| Hosting | Server di internet tempat aplikasi dipasang supaya bisa dibuka dari HP mana pun |

## Aturan Menulis Dokumen

1. **Tulis untuk orang yang bukan programmer.** Kalimat pendek, satu gagasan per kalimat. Istilah teknis dijelaskan saat pertama dipakai, atau ditambahkan ke kamus di atas.
2. **Satu hal, satu tempat.** Keputusan hanya ditulis di `3-keputusan.md`. Pekerjaan yang belum selesai hanya ditulis di `2-pekerjaan.md`. Dokumen lain cukup merujuk.
3. **Pekerjaan yang sudah selesai dipindah ke `arsip/`**, supaya dokumen aktif tetap pendek.
4. **Kode tidak diganti dan tidak dipakai ulang.** Keputusan baru mendapat kode berikutnya. Nomor terakhir tertulis di awal `3-keputusan.md`.
5. **Nomor butir panduan uji tidak diubah**, karena dipakai di file hasil uji.
6. **Tanggal ditulis lengkap**, misalnya "3 Desember 2026", bukan "kemarin" atau "minggu lalu".
7. **Status hanya ditulis di satu tempat.** Gambaran per tahap di `1-rencana.md` bagian 2, rincian per pekerjaan di `2-pekerjaan.md`. Dokumen lain cukup merujuk, tanpa menulis "status per tanggal" sendiri, karena tulisan seperti itu cepat usang.
8. **Formulir uji tidak diisi langsung.** Salin `pengujian/daftar-menu.md` ke `pengujian/hasil/<tanggal>/`, lalu isi salinannya. Formulir di `pengujian/` tetap kosong untuk penguji berikutnya.
9. **Sebelum mengarsipkan, pindahkan dulu yang masih berlaku.** Bug yang belum diperbaiki, keputusan yang belum diambil, dan aturan yang masih dipakai dipindah ke dokumen aktif. Baru sisanya masuk `arsip/`.
