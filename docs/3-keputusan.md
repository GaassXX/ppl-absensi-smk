# Keputusan

Semua keputusan proyek ada di sini, termasuk yang masih menunggu. Sebelumnya keputusan tersebar di lima dokumen.

**Cara membaca.** Bagian 1 berisi hal yang perlu dibahas di rapat tim berikutnya. Bagian 2 berisi pertanyaan untuk sekolah. Bagian 3 berisi keputusan yang sudah berlaku.

**Aturan.** Keputusan baru ditulis di sini dengan kode `D-` berikutnya (sekarang sampai D-16). Kode lama tidak diubah, karena dipakai di komentar kode program.

## 1. Menunggu Keputusan Tim

| Kode | Pertanyaan | Kondisi sekarang | Usulan | Harus diputuskan sebelum |
|---|---|---|---|---|
<<<<<<< HEAD
| D-01 (revisi) | Siapa yang boleh membuat dispensasi? | Semua guru, untuk siswa kelas mana pun, langsung berlaku | Hanya Admin TU, dari surat dispensasi yang sudah ditandatangani. Lihat 1.1 | I4-22 |
=======
| D-05 | Di mana file lampiran (foto surat dokter) disimpan? | Belum ada fitur lampiran | Kode menyimpan file lewat satu modul. Awalnya folder di server. Jika hosting tidak punya penyimpanan permanen, modul itu diganti ke penyimpanan awan (S3/R2) tanpa mengubah halaman. Bergantung pada D-13 | I4-16 |
>>>>>>> main
| D-09 | Bagaimana menentukan tahun ajaran dan semester yang sedang berjalan? | **Sudah diterapkan:** otomatis dari tanggal hari ini. Saat libur antarsemester, dipakai semester terakhir yang sudah dimulai. Admin tidak perlu "mengaktifkan" apa pun | Pertahankan | Tinggal dinyatakan setuju |
| D-10 | Bagaimana dengan siswa yang orang tuanya belum menyetujui pemakaian data (UU PDP)? | Belum ada fitur persetujuan | Absensi tetap berjalan agar siswa tidak dirugikan. Admin melihat daftar siswa yang belum disetujui orang tuanya. Koordinat GPS dihapus setelah masa simpan | I4-20 |
| D-11 | Jika siswa pindah kelas, wali kelas mana yang mengonfirmasi izinnya? | **Sudah diterapkan:** wali kelas dari kelas siswa hari ini. Rencana awalnya wali kelas saat izin diajukan | Pertahankan, supaya izin yang masih menunggu ikut pindah ke wali kelas baru dan tidak tertahan | Tinggal dinyatakan setuju |
| D-12 | Apakah "Buka sesi lagi" atau mengubah jadwal ikut menggeser batas terlambat? | Batas terlambat = 5 menit setelah sesi **pertama kali** dibuka. Membuka lagi atau mengubah jadwal tidak menggesernya. Ini menjelaskan temuan uji 3.1.3 (siswa dicatat Terlambat walau absen sebelum jam selesai) | Belum ada usulan. Jika jawabannya "ya", itu perubahan aturan dan butuh tiket baru | Sebelum demo |
| D-13 | Aplikasi di-hosting di mana untuk demo dan pemakaian? | Belum dipilih | Pilihan mudah: Vercel + database terkelola (Neon/Supabase). Pilihan mandiri: VPS dengan Docker. Wajib HTTPS, karena kamera dan GPS tidak jalan tanpanya. Lampiran izin disimpan di folder server (D-05), jadi hosting perlu penyimpanan permanen, atau modul lampiran diganti ke penyimpanan awan | T-04 |
| D-14 | Apakah tambahan struktur database dicatat sebagai revisi SRS? | Database sudah berbeda dari class diagram SRS (lihat `5-database.md` bagian 2) | Ya, bersama usulan revisi SRS di `1-rencana.md` bagian 6 | MD-11 |
| D-15 | Apakah aplikasi mobile (Sprint 4) dikerjakan? | Masih usulan, perlu persetujuan tim dan dosen karena mengubah lingkup (NFR-08: berbasis web) | Lihat 1.2 | Sprint 4 |

Keputusan yang **sudah berjalan** tetapi masih perlu **dikonfirmasi ke dosen**: absen selesai menggantikan pemantauan keluar area (bagian 3, keputusan 4 November 2026). Ini mengubah cara memenuhi FR-10 di SRS.

### 1.1 Revisi D-01: siapa yang membuat dispensasi (sudah diputuskan)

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

### 1.2 Usulan Sprint 4: aplikasi Android untuk siswa dan orang tua

Rinciannya ada di `2-pekerjaan.md` bagian 4. Jika disetujui, masih ada pertanyaan berikut:

1. Jika siswa keluar area sekolah saat pelajaran, apakah hanya dicatat sebagai keterangan, atau status kehadirannya berubah?
2. Berapa lama di luar area baru dicatat (misalnya lebih dari 5 menit), supaya GPS yang meleset di tepi radius tidak menghasilkan catatan palsu?
3. Apakah izin lokasi latar belakang wajib bagi siswa, atau sukarela?
4. Berapa lama data lokasi disimpan (misalnya 30 hari)?
5. Layanan notifikasi apa yang dipakai (misalnya Firebase Cloud Messaging)?

## 2. Menunggu Jawaban Sekolah

Sebagian besar aturan absensi ditetapkan tata tertib masing-masing sekolah, bukan aturan nasional. Jadi jawaban dari SMK Putra Perdana Indonesia (wakasek kesiswaan, wali kelas, guru BK, TU) lebih kuat daripada hasil riset. Sampai ada jawaban, sistem memakai nilai sementara, dan sebagian besar nilainya bisa diubah Admin tanpa mengubah kode.

| No | Pertanyaan | Nilai sementara di sistem | Diubah di |
|---|---|---|---|
| 1 | Jam masuk dan batas terlambat resmi berapa? Ada toleransi? | Terlambat jika absen lebih dari 5 menit setelah sesi dibuka | Pengaturan → Aturan sekolah (I4-13). Sekarang masih di file environment `LATE_AFTER_MINUTES` |
| 2 | Berapa kali alpa atau terlambat sebelum siswa diserahkan ke BK atau orang tua dipanggil? Pakai sistem poin? | Alpa 3 kali atau terlambat 5 kali dalam 30 hari | Pengaturan (sudah ada) |
| 3 | Sakit berapa hari yang wajib surat dokter? Berapa lama surat izin boleh disusulkan? | Surat dokter wajib untuk sakit 5 hari sekolah atau lebih. Izin boleh diajukan sampai 7 hari setelah tanggalnya | Aturan sekolah (I4-16, I4-13) |
| 4 | Siapa yang menerima surat izin: wali kelas, guru piket, atau TU? Lewat WhatsApp? | Wali kelas, dengan Admin TU sebagai cadangan. Pilihan "izin dari siswa perlu dikonfirmasi orang tua" mati | Aturan sekolah (I4-18) |
| 5 | Siapa yang menerbitkan dan menandatangani surat dispensasi? Bolehkah guru pembina memberi dispensasi tanpa surat? Dispensasi dihitung hadir atau izin di rapor? | Wali kelas (untuk siswa kelasnya) dan Admin TU yang membuat (D-01). Dihitung hadir | Hak akses (I4-22). Hadir/izin di Aturan sekolah (I4-14) |
| 6 | Wali kelas menghitung ketidakhadiran di e-Rapor dari absen harian atau dari jurnal per jam pelajaran? | Hadir di minimal satu pelajaran = 1 hari hadir (lihat `4-riset-sekolah.md` bagian 5.3) | Aturan sekolah (I4-14) |
| 7 | Ada syarat kehadiran minimal untuk naik kelas? Berapa persen? | Kosong, tidak ada siswa yang ditandai. Angka 80–90% yang sering beredar bukan aturan nasional | Aturan sekolah (I4-14) |
| 8 | Apakah ada guru piket? Apa tugasnya terkait absensi? | Belum ada peran guru piket | Di luar lingkup iterasi 4 |
| 9 | Bagaimana absensi PKL dicatat sekarang? | Siswa PKL cukup diberi dispensasi | Di luar lingkup |
| 10 | Apakah sekolah sudah meminta persetujuan orang tua untuk pemakaian data siswa di aplikasi? | Belum ada | Persetujuan lewat akun Orang Tua, atau dicatat Admin jika lewat kertas (I4-20) |

## 3. Sudah Berlaku

### 3.1 Keputusan awal proyek (November 2026)

| Keputusan | Tanggal | Catatan |
|---|---|---|
| Aplikasi berbasis web untuk semua peran, tanpa aplikasi mobile | Awal proyek | Sesuai NFR-08. Aplikasi mobile diusulkan ulang di D-15 |
| Satu codebase Next.js (TypeScript) dengan PostgreSQL dan Prisma | Awal proyek | Diganti SvelteKit dan Drizzle (D-16). PostgreSQL tetap |
| **Absen selesai menggantikan pemantauan keluar area.** Siswa memindai QR yang sama mulai 2/3 durasi pelajaran sampai 10 menit setelah pelajaran berakhir, dengan validasi GPS. Yang tidak absen selesai tetap dihitung hadir, dengan tanda "Tidak absen selesai". Absen masuk ditutup saat pelajaran berakhir | 4 November 2026 | Aplikasi web tidak bisa membaca lokasi saat layar terkunci. Mengirim lokasi tiap menit juga boros baterai dan menghasilkan banyak tanda palsu. **Perlu dikonfirmasi ke dosen**, karena mengubah cara memenuhi FR-10 |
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
| PKL **di luar lingkup**. Siswa PKL cukup diberi dispensasi, paling lama 186 hari per dispensasi | |
| Pada hari **libur**, sesi pelajaran kelas yang terdampak ditolak. Pada hari **kegiatan**, guru hanya diberi keterangan | Supaya tidak ada sesi yang menghasilkan alpa palsu di hari libur |

### 3.3 Dari hasil uji dan iterasi 4 (3 Desember 2026)

| Kode | Keputusan | Catatan |
|---|---|---|
| D-01 | Dispensasi dibuat **wali kelas** untuk siswa kelasnya, dan **Admin TU** untuk siswa kelas mana pun. Wali kelas melihat semua dispensasi kelasnya beserta nama pembuatnya | Direvisi 6 Desember 2026 (lihat 1.1). Sebelumnya semua guru boleh, untuk siswa kelas mana pun |
| D-02 | Password awal siswa hasil impor = NIS, dan wajib diganti saat login pertama | Paling mudah untuk Admin. Risikonya ditutup dengan wajib ganti |
| D-03 | Kelas menjadi tabel sendiri, dan semua data memakai kelas dari tabel itu (versi lengkap) | Menggantikan versi ringan dari masukan dosen. Data development boleh direset |
| D-04 | Izin dihitung **per pelajaran** untuk persentase kehadiran, dan **per hari** untuk bahan rapor, di kolom terpisah | |
| D-05 | Lampiran surat izin dan surat dokter disimpan di **folder server** (`uploads/`), bukan di database. Jenis file: foto JPG/PNG atau **PDF**, maksimal 2 MB. Lampiran disimpan sampai **akhir semester berikutnya** setelah semester tanggal izin, lalu filenya dihapus otomatis; data izinnya tetap ada | Diputuskan 7 Desember 2026. Masa simpan bisa diubah Admin di Pengaturan. Semua akses file lewat satu modul, jadi bisa dipindah ke penyimpanan awan (S3/R2) tanpa mengubah halaman jika hosting (D-13) tidak punya disk permanen. Rinciannya di I4-16 |
| D-06 | Iterasi 4 memakai satu migrasi baru. Setelah pull, setiap anggota tim mereset database lalu mengisi data contoh | Perintahnya ada di `2-pekerjaan.md` bagian 3 |
| D-07 | Jadwal terikat semester. Untuk jadwal yang sudah dipakai sesi, kelas dan mapel dikunci, sedangkan guru, hari, dan jam boleh diubah. Jadwal yang tidak dipakai lagi dinonaktifkan, tidak dihapus. Ada tombol salin jadwal dari semester lain | |
| D-08 | Kolom peninggalan pemantauan lokasi berkala dihapus | |
| | Form izin siswa hanya untuk **izin** (keperluan pribadi atau keluarga) dan **sakit**. Dispensasi punya alur sendiri | |
| | **Surat dokter:** isian lampiran selalu tampil dan opsional. Wajib jika sakit **5 hari sekolah atau lebih** (seminggu sekolah). Hari sekolah tidak menghitung Sabtu, Minggu, dan hari libur. Sakit yang diperpanjang dan bersambung ikut dihitung. Lampiran boleh disusulkan selama izin belum dikonfirmasi | Angka 5 bisa diubah Admin, misalnya menjadi 6 jika sekolah masuk 6 hari. Riset menemukan banyak sekolah memakai 2 hari. Rinciannya di I4-16 |
| | Jam jadwal dipilih dari dropdown per 5 menit, ditambah tombol durasi 1–4 jam pelajaran. Lama 1 jam pelajaran diatur di Pengaturan (awalnya 45 menit) | Dari PU-13 |

### 3.4 Migrasi ke SvelteKit dan Drizzle (disetujui 6 Desember 2026)

| Kode | Keputusan | Catatan |
|---|---|---|
| D-16 | Aplikasi dipindah dari Next.js + Prisma ke **SvelteKit + Drizzle**. Database PostgreSQL, alamat halaman, tampilan, dan aturan absensi tidak berubah | Alasan, rencana, dan hasilnya ada di `6-migrasi-sveltekit.md` |
| | Selama migrasi, aplikasi Next.js dibekukan. Isinya hanya perbaikan bug untuk demo. Fitur iterasi 4 langkah 2 sampai 6 (I4-13 sampai I4-22) dibangun langsung di aplikasi baru | Supaya fitur tidak dibuat dua kali |
| | Demo (pertemuan 14) memakai aplikasi Next.js, kecuali peralihan (MG-18) sudah selesai dan semua tes lulus sebelum demo | |
| | Cara login yang sekarang dipindah apa adanya (JWT dengan `jose`, password `argon2`). Better Auth bisa dicoba setelah peralihan | Password semua akun tetap berlaku |
| | Drizzle versi `1.0.0-rc.6`, dikunci tanpa `^` | Versi RC. Naik versi hanya dengan sengaja, setelah membaca catatan rilisnya |
| | Aplikasi dijalankan dengan Node.js (`adapter-node`), di server sendiri atau Docker. Jika hosting yang dipilih di D-13 adalah Vercel, adapter-nya diganti | |
