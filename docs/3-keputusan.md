# Keputusan

Semua keputusan proyek ada di sini, termasuk yang masih menunggu. Sebelumnya keputusan tersebar di lima dokumen.

**Cara membaca.** Bagian 1 berisi hal yang perlu dibahas di rapat tim berikutnya. Sejak 11 Desember 2026 isinya hanya hal yang mengubah lingkup, butuh biaya atau pihak luar (dosen, sekolah, hosting), atau berisiko. Hal teknis dan tampilan langsung diputuskan pembuat perubahannya, lalu dicatat di bagian 3 (D-22). Bagian 2 berisi pertanyaan untuk sekolah. Bagian 3 berisi keputusan yang sudah berlaku.

**Aturan.** Keputusan baru ditulis di sini dengan kode `D-` berikutnya (sekarang sampai D-28). Kode lama tidak diubah, karena dipakai di komentar kode program.

## 1. Menunggu Keputusan Tim

| Kode | Pertanyaan | Kondisi sekarang | Usulan | Harus diputuskan sebelum |
|---|---|---|---|---|
| D-10 | Bagaimana dengan siswa yang orang tuanya belum menyetujui pemakaian data (UU PDP)? | Belum ada fitur persetujuan | Absensi tetap berjalan agar siswa tidak dirugikan. Admin melihat daftar siswa yang belum disetujui orang tuanya. Koordinat GPS dihapus setelah masa simpan | I4-20, yang ditunda (D-21) |
| D-13 | Aplikasi di-hosting di mana untuk demo dan pemakaian? | Belum dipilih | Pilihan mudah: Vercel + database terkelola (Neon/Supabase). Pilihan mandiri: VPS dengan Docker. Wajib HTTPS, karena kamera dan GPS tidak jalan tanpanya. Lampiran izin disimpan di folder server (D-05), jadi hosting perlu penyimpanan permanen, atau modul lampiran diganti ke penyimpanan awan | T-04 |
| D-14 | Apakah tambahan struktur database dicatat sebagai revisi SRS? | Database sudah berbeda dari class diagram SRS (lihat `5-database.md` bagian 2) | Ya, bersama usulan revisi SRS di `1-rencana.md` bagian 6 | MD-11 |
| D-15 | Apakah aplikasi mobile (Sprint 4) dikerjakan? | Masih usulan, perlu persetujuan tim dan dosen karena mengubah lingkup (NFR-08: berbasis web) | Lihat 1.1 | Sprint 4 |

### 1.1 Usulan Sprint 4: aplikasi Android untuk siswa dan orang tua

Rinciannya ada di `2-pekerjaan.md` bagian 3. Jika disetujui, masih ada pertanyaan berikut:

1. Jika siswa keluar area sekolah saat pelajaran, apakah hanya dicatat sebagai keterangan, atau status kehadirannya berubah?
2. Berapa lama di luar area baru dicatat (misalnya lebih dari 5 menit), supaya GPS yang meleset di tepi radius tidak menghasilkan catatan palsu?
3. Apakah izin lokasi latar belakang wajib bagi siswa, atau sukarela?
4. Berapa lama data lokasi disimpan (misalnya 30 hari)?
5. Layanan notifikasi apa yang dipakai (misalnya Firebase Cloud Messaging)?

## 2. Menunggu Jawaban Sekolah

Halaman Aturan sekolah (I4-13) ditunda (D-21), jadi nilai yang di tabel ini tertulis "Aturan sekolah" tetap memakai nilai sementara sampai halaman itu dibuat.

Sebagian besar aturan absensi ditetapkan tata tertib masing-masing sekolah, bukan aturan nasional. Jadi jawaban dari SMK Putra Perdana Indonesia (wakasek kesiswaan, wali kelas, guru BK, TU) lebih kuat daripada hasil riset. Sampai ada jawaban, sistem memakai nilai sementara, dan sebagian besar nilainya bisa diubah Admin tanpa mengubah kode.

| No | Pertanyaan | Nilai sementara di sistem | Diubah di |
|---|---|---|---|
| 1 | Jam masuk dan batas terlambat resmi berapa? Ada toleransi? | Terlambat jika absen lebih dari 5 menit setelah jam mulai pelajaran (D-24). Wawancara guru 11 Desember 2026 juga menyebut 5 menit | Pengaturan → Aturan sekolah (I4-13). Sekarang masih di file environment `LATE_AFTER_MINUTES` |
| 2 | Berapa kali alpa atau terlambat sebelum siswa diserahkan ke BK atau orang tua dipanggil? Pakai sistem poin? | Alpa 3 kali atau terlambat 5 kali dalam 30 hari | Pengaturan (sudah ada) |
| 3 | Sakit berapa hari yang wajib surat dokter? Berapa lama surat izin boleh disusulkan? | Surat dokter wajib untuk sakit 5 hari sekolah atau lebih. Izin boleh diajukan sampai 7 hari setelah tanggalnya | Aturan sekolah (I4-16, I4-13) |
| 4 | Siapa yang menerima surat izin: wali kelas, guru piket, atau TU? Lewat WhatsApp? | Wali kelas, dengan Admin TU sebagai cadangan. Pilihan "izin dari siswa perlu dikonfirmasi orang tua" mati | Aturan sekolah (I4-18) |
| 5 | Siapa yang menerbitkan dan menandatangani surat dispensasi? Bolehkah guru pembina memberi dispensasi tanpa surat? Dispensasi dihitung hadir atau izin di rapor? | Wali kelas (untuk siswa kelasnya) dan Admin TU yang membuat (D-01). Dihitung hadir | Hak akses (I4-22). Hadir/izin di Aturan sekolah (I4-14) |
| 6 | Wali kelas menghitung ketidakhadiran di e-Rapor dari absen harian atau dari jurnal per jam pelajaran? | Hadir di minimal satu pelajaran = 1 hari hadir (lihat `4-riset-sekolah.md` bagian 5.3) | Aturan sekolah (I4-14) |
| 7 | Ada syarat kehadiran minimal untuk naik kelas? Berapa persen? | Kosong, tidak ada siswa yang ditandai. Angka 80–90% yang sering beredar bukan aturan nasional | Aturan sekolah (I4-14) |
| 8 | Apakah ada guru piket? Apa tugasnya terkait absensi? | Belum ada peran guru piket | Di luar lingkup iterasi 4 |
| 9 | Bagaimana absensi PKL dicatat sekarang? | Admin TU mencatat tanggal dan tempat PKL di menu PKL. Absen di tempat PKL tidak ada | D-27 |
| D-28 | **Absen harian wali kelas.** Setiap hari wali kelas membuka satu sesi untuk kelasnya dari Beranda: **absen pagi** (memakai absen masuk) dan **absen pulang** (memakai absen selesai). QR yang berganti, GPS, absen manual, dan daftar hadir sama dengan sesi pelajaran. **Jam masuk dan jam pulang diatur Admin TU di Pengaturan**, sama untuk semua kelas (awalnya 07:00 dan 15:30). Terlambat jika absen pagi lebih dari 5 menit setelah jam masuk (atau setelah sesi dibuka jika wali kelas terlambat membuka, seperti D-24). Absen pulang dibuka sekian menit sebelum jam pulang (awalnya 15) dan ditutup seperti absen selesai. **Admin TU bisa membuka absen harian sebagai cadangan** di menu Absen Harian dan menampilkan QR-nya; sesinya tetap tercatat milik wali kelas. **Rekap harian terpisah** dari rekap per pelajaran: tab Harian di Laporan, Kelas Saya, dan Rekap Kelas Guru BK, ikut di Excel, dan bagian tersendiri di riwayat siswa | Rekap per pelajaran tidak berubah, jadi angka rapor (I4-14) tetap dari pelajaran. Jam masuk dan jam pulang disalin ke sesi saat dibuka, supaya perubahan pengaturan tidak mengubah sesi yang sudah berjalan. Kelas tanpa wali kelas tidak bisa dibuka absen hariannya sampai wali kelas diatur. Pemeriksaan "hadir pagi tetapi tidak ada di pelajaran tertentu" belum dibuat (`2-pekerjaan.md` bagian 4) |
| 10 | Apakah sekolah sudah meminta persetujuan orang tua untuk pemakaian data siswa di aplikasi? | Belum ada | Persetujuan lewat akun Orang Tua, atau dicatat Admin jika lewat kertas (I4-20) |

## 3. Sudah Berlaku

### 3.1 Keputusan awal proyek (November 2026)

| Keputusan | Tanggal | Catatan |
|---|---|---|
| Aplikasi berbasis web untuk semua peran, tanpa aplikasi mobile | Awal proyek | Sesuai NFR-08. Aplikasi mobile diusulkan ulang di D-15 |
| Satu codebase Next.js (TypeScript) dengan PostgreSQL dan Prisma | Awal proyek | Diganti SvelteKit dan Drizzle (D-16). PostgreSQL tetap |
| **Absen selesai menggantikan pemantauan keluar area.** Siswa memindai QR yang sama mulai 2/3 durasi pelajaran sampai 10 menit setelah pelajaran berakhir, dengan validasi GPS. Yang tidak absen selesai tetap dihitung hadir, dengan tanda "Tidak absen selesai". Absen masuk ditutup saat pelajaran berakhir | 4 November 2026 | Aplikasi web tidak bisa membaca lokasi saat layar terkunci. Mengirim lokasi tiap menit juga boros baterai dan menghasilkan banyak tanda palsu. FR-10 di SRS sudah diganti mengikuti keputusan ini (D-23) |
| QR berlaku sampai 10 menit setelah pelajaran selesai. Guru bisa menutup sesi lebih awal | 4 November 2026 | |
| Akurasi GPS maksimal 50 meter | 4 November 2026 | Diatur lewat `MAX_GPS_ACCURACY_M` |

### 3.2 Dari masukan dosen (diterapkan dan di-merge lewat PR #11)

| Keputusan | Catatan |
|---|---|
| Izin dan sakit dikonfirmasi **wali kelas**, dengan Admin TU sebagai cadangan. Guru lain tidak bisa | Menggantikan keputusan 4 November 2026 ("Admin TU saja"). Izin berlaku per tanggal, jadi jika semua guru bisa mengonfirmasi, dua guru bisa memutuskan berbeda |
| Absen manual hanya bisa dicatat pada **hari yang sama** dengan sesinya | Wajib alasan, ditandai "Manual", dan tercatat di audit log |
| Guru BK adalah **peran tersendiri**, hanya melihat data dan menulis catatan tindak lanjut | |
| Siswa perlu perhatian: alpa 3 kali atau lebih, **atau** terlambat 5 kali atau lebih dalam 30 hari | Diubah Admin di menu Pengaturan |
| Kehadiran kegiatan sekolah (class meeting, upacara) **dicatat terpisah** dari rekap pelajaran | |
| Dispensasi dihitung **hadir** dalam persentase kehadiran. Izin dan sakit tidak | Belakangan didukung riset: tata tertib SMAN 37 Jakarta menghitung dispensasi sebagai hadir |
| PKL **di luar lingkup**. Siswa PKL cukup diberi dispensasi, paling lama 186 hari per dispensasi | Sejak 13 Desember 2026 PKL punya menu sendiri (D-27). Absen di tempat PKL tetap di luar lingkup |
| Pada hari **libur**, sesi pelajaran kelas yang terdampak ditolak. Pada hari **kegiatan**, guru hanya diberi keterangan | Supaya tidak ada sesi yang menghasilkan alpa palsu di hari libur |

### 3.3 Dari hasil uji dan iterasi 4 (3 Desember 2026)

| Kode | Keputusan | Catatan |
|---|---|---|
| D-01 | Dispensasi dibuat **wali kelas** untuk siswa kelasnya, dan **Admin TU** untuk siswa kelas mana pun. Wali kelas melihat semua dispensasi kelasnya beserta nama pembuatnya | Direvisi 6 Desember 2026 (lihat 3.6). Sebelumnya semua guru boleh, untuk siswa kelas mana pun |
| D-02 | Password awal siswa hasil impor = NIS, dan wajib diganti saat login pertama | Paling mudah untuk Admin. Diperiksa lagi 10 Desember 2026: wajib ganti tidak mencegah teman yang tahu NIS login lebih dulu, lalu mengganti password akun itu. Risiko ini **diterima**, dan perilakunya tetap. Usulan yang tidak dipilih: password awal acak yang dicetak per kelas, atau login pertama hanya saat wali kelas membuka waktu aktivasi |
| D-03 | Kelas menjadi tabel sendiri, dan semua data memakai kelas dari tabel itu (versi lengkap) | Menggantikan versi ringan dari masukan dosen. Data development boleh direset |
| D-04 | Izin dihitung **per pelajaran** untuk persentase kehadiran, dan **per hari** untuk bahan rapor, di kolom terpisah | |
| D-05 | Lampiran surat izin dan surat dokter disimpan di **folder server** (`uploads/`), bukan di database. Jenis file: foto JPG/PNG atau **PDF**, maksimal 2 MB. Lampiran disimpan sampai **akhir semester berikutnya** setelah semester tanggal izin, lalu filenya dihapus otomatis; data izinnya tetap ada | Diputuskan 7 Desember 2026. Masa simpan bisa diubah Admin di Pengaturan. Semua akses file lewat satu modul, jadi bisa dipindah ke penyimpanan awan (S3/R2) tanpa mengubah halaman jika hosting (D-13) tidak punya disk permanen. Rinciannya di I4-16 |
| D-06 | Iterasi 4 memakai satu migrasi baru. Setelah pull, setiap anggota tim mereset database lalu mengisi data contoh | Perintahnya `bun run db:reset`, lihat tabel "Perintah Penting" di `README.md` folder utama |
| D-07 | Jadwal terikat semester. Untuk jadwal yang sudah dipakai sesi, kelas dan mapel dikunci, sedangkan guru, hari, dan jam boleh diubah. Jadwal yang tidak dipakai lagi dinonaktifkan, tidak dihapus. Ada tombol salin jadwal dari semester lain | |
| D-08 | Kolom peninggalan pemantauan lokasi berkala dihapus | |
| | Form izin siswa hanya untuk **izin** (keperluan pribadi atau keluarga) dan **sakit**. Dispensasi punya alur sendiri | |
| | **Surat dokter:** isian lampiran selalu tampil dan opsional. Wajib jika sakit **5 hari sekolah atau lebih** (seminggu sekolah). Hari sekolah tidak menghitung Sabtu, Minggu, dan hari libur. Sakit yang diperpanjang dan bersambung ikut dihitung. Lampiran boleh disusulkan selama izin belum dikonfirmasi | Angka 5 bisa diubah Admin, misalnya menjadi 6 jika sekolah masuk 6 hari. Riset menemukan banyak sekolah memakai 2 hari. Rinciannya di I4-16 |
| | Jam jadwal dipilih dari dropdown per 5 menit, ditambah tombol durasi 1–4 jam pelajaran. Lama 1 jam pelajaran diatur di Pengaturan (awalnya 45 menit) | Dari PU-13 |

### 3.4 Migrasi ke SvelteKit dan Drizzle (disetujui 6 Desember 2026)

| Kode | Keputusan | Catatan |
|---|---|---|
| D-16 | Aplikasi dipindah dari Next.js + Prisma ke **SvelteKit + Drizzle**. Database PostgreSQL, alamat halaman, tampilan, dan aturan absensi tidak berubah | Alasan, rencana, dan hasilnya ada di `arsip/migrasi-sveltekit.md`. Aturan kerja dan jebakan yang masih berlaku ada di `6-catatan-programmer.md` |
| | Selama migrasi, aplikasi Next.js dibekukan. Isinya hanya perbaikan bug untuk demo. Fitur iterasi 4 langkah 2 sampai 6 (I4-13 sampai I4-22) dibangun langsung di aplikasi baru | Supaya fitur tidak dibuat dua kali |
| | Demo (pertemuan 14) memakai aplikasi Next.js, kecuali peralihan (MG-18) sudah selesai dan semua tes lulus sebelum demo | |

### 3.5 Dari uji "pengguna nakal" (diputuskan 11 Desember 2026)

Rincian temuannya ada di `arsip/perbaikan-hasil-uji.md` bagian 5 (PU-19).

| Kode | Keputusan | Catatan |
|---|---|---|
| D-17 | **Kunci login tidak berlaku untuk perangkat yang pernah berhasil login.** 5 kali salah password tetap mengunci akun selama 15 menit, tetapi hanya untuk perangkat lain. HP atau laptop pemilik akun tetap bisa masuk. Password salah dari perangkat pemilik dihitung terpisah | Sebelumnya siswa bisa sengaja mengunci akun gurunya tepat sebelum pelajaran. Usulan yang tidak dipilih: kunci untuk semua perangkat seperti dulu, atau jeda yang makin lama setiap kali salah |
| D-18 | **Keluar hanya mengeluarkan perangkat itu.** Ganti password mengeluarkan semua perangkat lain. Akun yang dinonaktifkan keluar dari semua perangkat | Sebelumnya token login yang disalin sebelum keluar masih berlaku sampai 8 jam. Usulan yang tidak dipilih: keluar di satu perangkat ikut mengeluarkan semua perangkat |
| D-19 | **Siswa yang izin/sakitnya sudah disetujui tetap bisa scan QR**, dan dihitung hadir di pelajaran itu (misalnya sudah sembuh dan datang siang). Di daftar hadir guru, barisnya diberi tanda "Sakit disetujui" | Aturan hitungannya tidak berubah: absen selalu menang atas izin. Yang baru hanya tandanya. Usulan yang tidak dipilih: scan ditolak dan guru mengisi absen manual |
| | Cara login yang sekarang dipindah apa adanya (JWT dengan `jose`, password `argon2`). Better Auth bisa dicoba setelah peralihan | Password semua akun tetap berlaku |
| | Drizzle versi `1.0.0-rc.6`, dikunci tanpa `^` | Versi RC. Naik versi hanya dengan sengaja, setelah membaca catatan rilisnya |
| | Aplikasi dijalankan dengan Node.js (`adapter-node`), di server sendiri atau Docker. Jika hosting yang dipilih di D-13 adalah Vercel, adapter-nya diganti | Sejak 19 Desember 2026 dijalankan dengan Bun (D-29). `adapter-node` tetap dipakai |

### 3.6 Revisi D-01: siapa yang membuat dispensasi (diputuskan 6 Desember 2026)

**Diputuskan 6 Desember 2026: pilihan (f).** Wali kelas membuat dispensasi untuk siswa kelasnya, Admin TU untuk siswa kelas mana pun. Alasannya, hasil uji 3 Desember (penguji guru dan penguji Admin TU) sama-sama meminta dispensasi hanya dari wali kelas. Isi di bawah ini adalah pembahasan sebelum keputusan.

**Kenapa dibuka lagi.** D-01 (semua guru boleh) disepakati dengan anggapan dispensasi biasanya dibuat guru pembina kegiatan. Riset tambahan tidak menemukan sumber untuk anggapan itu (`4-riset-sekolah.md` bagian 2.5). Di contoh nyata, surat dispensasi adalah surat resmi sekolah:

- SOP SMK Al-Had Nusantara (2018): surat dibuat **TU**, atau langsung oleh **bidang kesiswaan** untuk lomba atas nama sekolah. Ditandatangani **wakasek kesiswaan**, diketahui **kepala sekolah**.
- SMKN 1 Cipanas (2017): ditandatangani **wakasek kesiswaan** atas nama kepala sekolah.
- SMAN 37 Jakarta (2025/2026): lomba di luar sekolah dibuktikan **surat izin kepala sekolah**.

**Masalah aturan sekarang.** Satu guru bisa membuat dispensasi untuk siswa mana pun, sampai 186 hari, tanpa persetujuan orang lain. Selama itu siswa tidak dihitung alpa. Dua penguji juga menganggap aturan ini aneh.

**Pilihan:**

| Pilihan | Cara kerja | Catatan |
|---|---|---|
| (a) Semua guru | Seperti sekarang | Tidak sesuai contoh nyata |
| (d) Admin TU saja | TU menginput dispensasi dari surat yang sudah ditandatangani, dengan nomor surat. Guru dan wali kelas hanya melihat | Sama dengan alur kertas: TU memang mengetik dan mengarsipkan suratnya |
| (e) Guru mengusulkan, TU menyetujui | Dispensasi dari guru menunggu persetujuan TU | Menambah langkah, padahal persetujuan sudah terjadi lewat tanda tangan di surat |
| (f) Wali kelas dan Admin TU | Wali kelas untuk siswa kelasnya, Admin TU untuk siswa kelas mana pun | **Dipilih.** Wali kelas kenal siswanya. Lomba yang pesertanya dari banyak kelas dicatat Admin TU sekaligus, atau oleh tiap wali kelas |

**Usulan awal: (d).**
- Persetujuan sudah terjadi di atas kertas sebelum sampai ke sistem. Sistem cukup mencatat surat yang sudah sah.
- Menutup celah "satu guru bisa menghapus alpa siswa mana pun".
- Surat yang terlambat sampai ke TU tetap bisa dicatat, karena dispensasi boleh diinput sampai 7 hari setelah tanggal kegiatan.

**Akibatnya:**
- Sebelum TU menginput, siswa sementara tampil alpa di rekap.
- Pekerjaan TU bertambah sedikit. Form yang ada sudah bisa memilih banyak siswa sekaligus.
- Guru tidak lagi membuat dispensasi. Menu guru jadi lebih sederhana.

**Yang tidak berubah:** dispensasi tetap dihitung hadir, tetap menjadi kolom tersendiri di rekap, dan tetap tidak diajukan lewat form izin siswa.

### 3.7 Lingkup dan cara memutuskan (11 Desember 2026)

| Kode | Keputusan | Catatan |
|---|---|---|
| D-21 | **Lingkup dibekukan sampai demo.** Yang dikerjakan hanya pekerjaan di `2-pekerjaan.md` bagian 1: uji, hosting, data demo, revisi SRS, dan perbaikan bug. Sisa iterasi 4 (I4-13 sampai I4-15, I4-17 sampai I4-20) ditunda | Sebagian besar sisa iterasi 4 berasal dari riset cara sekolah sungguhan, bukan dari SRS, dan prioritasnya "sebaiknya". Rancangannya tetap disimpan di `arsip/iterasi-4-langkah-2-6.md`. Sprint 4 (D-15) tetap usulan |
| D-22 | **Keputusan teknis dan tampilan diambil langsung oleh pembuat perubahan**, lalu dicatat di bagian ini. Yang dibahas tim hanya hal yang mengubah lingkup, butuh biaya atau pihak luar, atau berisiko | Supaya pekerjaan tidak tertahan menunggu rapat untuk hal kecil. Keputusannya tetap bisa diubah jika tim tidak setuju |
| D-09 | Tahun ajaran dan semester yang berjalan ditentukan otomatis dari tanggal hari ini. Saat libur antarsemester, dipakai semester terakhir yang sudah dimulai | Sudah berjalan sejak iterasi 4. Admin tidak perlu "mengaktifkan" apa pun |
| D-11 | Izin siswa yang pindah kelas dikonfirmasi wali kelas dari kelas siswa hari ini | Sudah berjalan. Izin yang masih menunggu ikut pindah ke wali kelas baru, tidak tertahan di wali kelas lama |
| D-12 | "Buka sesi lagi" dan perubahan jadwal **tidak** menggeser batas terlambat. Batasnya tetap 5 menit setelah sesi pertama kali dibuka. Sejak 13 Desember 2026 patokannya jam mulai pelajaran (D-24); jam sesi pertama kali dibuka hanya dipakai jika guru membukanya setelah pelajaran dimulai | Sudah berjalan. Jika batasnya ikut bergeser, siswa yang datang terlambat bisa tercatat tepat waktu hanya karena guru menutup lalu membuka sesi lagi |
| D-20 | **Angka di dashboard Admin TU hanya menghitung sesi pelajaran**, sama dengan laporan. Sesi kegiatan tetap tampil di tabel sesi hari ini dengan tanda "Kegiatan", dan jumlahnya ditulis terpisah | Ditemukan di uji 7 Desember 2026: dashboard sempat menjumlahkan sesi kegiatan, sehingga angkanya berbeda dengan laporan. Diterapkan 11 Desember 2026 (`src/lib/server/attendance/dashboard.ts`) |

### 3.8 Pencocokan dengan SRS (13 Desember 2026)

| Kode | Keputusan | Catatan |
|---|---|---|
| D-23 | **FR-10 di SRS diganti menjadi absen masuk dan absen pulang.** Pemantauan keluar area terus-menerus tidak lagi menjadi kebutuhan. Absen pulang di SRS sama dengan *absen selesai* di aplikasi: siswa memindai QR lagi menjelang akhir setiap pelajaran (bagian 3.1) | Diganti sendiri oleh tim di dokumen SRS saat pencocokan T-05. Nama di aplikasi tetap "absen selesai", karena dilakukan per pelajaran, bukan sekali saat pulang sekolah |

### 3.9 Aturan absen dan izin (13 Desember 2026)

Dari permintaan pemilik repo setelah pengujian akhir. Absen harian wali kelas dari permintaan yang sama dikerjakan paling akhir (D-28).

| Kode | Keputusan | Catatan |
|---|---|---|
| D-24 | **Batas terlambat dihitung dari jam mulai pelajaran**, yaitu jam mulai + 5 menit. Jika guru baru membuka sesi setelah pelajaran dimulai, patokannya jam sesi pertama kali dibuka | Sebelumnya patokannya selalu jam sesi dibuka. Guru yang membuka sesi 15 menit lebih awal membuat siswa tercatat Terlambat sebelum pelajaran dimulai. Patokan jam sesi dibuka tetap dipakai saat guru terlambat membuka, karena siswa tidak bisa absen sebelum ada QR. Diterapkan di `lateBase` (`src/lib/attendance/rules.ts`) |
| D-25 | **Guru mapel bisa melihat alasan dan lampiran izin siswa yang diajarnya, dan menandai izin yang tidak jelas.** Wali kelas tetap yang menyetujui atau menolak, dengan catatan guru mapel sebagai bahan pertimbangan | Permintaannya: guru mapel atau wali kelas boleh tidak menerima izin yang tidak jelas. Guru mapel tidak diberi hak menolak sendiri, karena izin berlaku untuk seharian (semua pelajaran), dan dua guru bisa memutuskan berbeda. Catatan hanya bisa ditulis selama izin masih menunggu. Tabel `leave_concerns` |
| D-26 | **Waktu absen selesai diatur Admin TU di menu Pengaturan**: dibuka setelah sekian persen pelajaran (awalnya 67%), ditutup sekian menit setelah pelajaran selesai (awalnya 10) | Sebelumnya hanya bisa diubah di file pengaturan server. Hitungannya mengikuti panjang setiap pelajaran, jadi pelajaran 45 menit dan 90 menit otomatis berbeda. Angka berbeda per mapel tidak dibuat, karena hitungan persen sudah menyesuaikan panjang pelajaran |
| D-27 | **PKL dicatat Admin TU di menu PKL**, sebagai jenis tersendiri, terpisah dari dispensasi. Admin TU memilih kelas, mencentang siswa, lalu mengisi tanggal mulai, tanggal selesai, dan tempat PKL. Selama PKL, siswa berstatus **PKL** di daftar hadir, **tidak dihitung hadir maupun alpa**, dan tidak masuk persentase. Laporan punya kolom PKL | Sebelumnya siswa PKL diberi dispensasi, yang dihitung hadir. Akibatnya siswa yang PKL 6 bulan tampak hadir 100%. Dihitung alpa juga tidak adil, karena siswa sedang belajar di tempat kerja. Satu catatan PKL paling lama 366 hari, tanggal mulai paling lama 31 hari lalu dan paling jauh 186 hari ke depan. Tanggal selesai bisa diubah jika siswa ditarik lebih awal atau PKL diperpanjang. Absen dan jurnal di tempat PKL tetap di luar lingkup (PS-11) |

### 3.10 Bun dan Docker (diputuskan pemilik repo, 19 Desember 2026)

Tujuannya supaya aplikasi tetap lancar di laptop dan server berspek rendah, dan uji di HP tidak perlu disiapkan manual.

| Kode | Keputusan | Catatan |
|---|---|---|
| D-29 | **Bun dipakai untuk memasang paket, menjalankan skrip, unit test, dan menjalankan aplikasi production** (`bun build/index.js`). `adapter-node` tetap dipakai, dan API khusus Bun (`Bun.sql`, `Bun.password`) belum dipakai, jadi hasil build masih bisa dijalankan dengan Node.js. Playwright tetap berjalan di Node.js | Diukur 19 Desember 2026 dengan hasil build yang sama, server dijalankan langsung, 3 kali: RAM saat diam sekitar 74 MB (Node.js 113 MB), puncak saat 400 permintaan sekitar 204 MB (Node.js 250 MB). Kecepatannya sama. `package-lock.json` diganti `bun.lock`, dan `tsx` tidak dipakai lagi |
| D-30 | **Semua bagian dibungkus Docker Compose**: database, migrasi dan seed, aplikasi, dan Cloudflare **quick tunnel**, dengan satu perintah `docker compose up -d --build` | Quick tunnel tidak butuh akun, tetapi alamatnya acak dan berganti setiap kali tunnel menyala. Karena itu `ORIGIN` tidak diisi. Alamat dibaca dari header yang dikirim cloudflared (`PROTOCOL_HEADER`, `HOST_HEADER`), sehingga aplikasi di Docker hanya bisa dibuka lewat alamat tunnel. Tunnel tidak menyala sendiri setelah komputer restart, karena selama menyala aplikasi bisa dibuka dari internet. Usulan yang tidak dipilih: named tunnel (alamat tetap, tetapi butuh akun Cloudflare dan domain), yang bisa ditambahkan nanti jika dipakai untuk hosting (D-13) |

### 3.11 Tampilan riwayat (19 Desember 2026)

| Kode | Keputusan | Catatan |
|---|---|---|
| D-31 | **Riwayat kehadiran dibagi per halaman, terbaru di atas.** Riwayat per pelajaran dikelompokkan per hari (judul "Jumat, 18 Desember 2026"), 5 hari per halaman. Absen harian, kegiatan sekolah, dan daftar izin 10 baris per halaman. Riwayat Sesi guru 10 sesi per halaman. Tombolnya **Lebih baru** dan **Lebih lama**, dengan tulisan "Halaman 1 dari N". Halaman kembali ke 1 setiap kali periode diganti | Dari permintaan pemilik repo: sebelumnya semua riwayat satu periode tampil sekaligus, jadi halaman harus digulir jauh ke bawah, terutama di HP. Ringkasan di atas tetap menghitung seluruh periode. Usulan yang tidak dipilih: riwayat disembunyikan sampai pengguna memilih tanggal, karena orang tua dan siswa biasanya ingin langsung melihat hari-hari terakhir tanpa langkah tambahan. Lima hari dipilih karena sama dengan seminggu sekolah. Pembagian dilakukan di browser (`PagedList`), karena ringkasan tetap butuh semua data periode itu |
