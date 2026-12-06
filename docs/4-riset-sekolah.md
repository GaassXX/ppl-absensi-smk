# Riset: Cara Sekolah Mengurus Absensi

Riset ini memeriksa dua hal: apakah alur di aplikasi kita sesuai dengan cara SMA/SMK di Indonesia mengurus absensi, dan apa yang belum tercakup. Sumbernya peraturan, dokumen sekolah, berita, dan jurnal (daftar di bagian akhir). Disusun 2 Desember 2026, lalu ditambah 3 Desember 2026 untuk izin, sakit, dan dispensasi.

**Seberapa pasti setiap temuan.** Setiap temuan diberi tanda:
- **[Regulasi]**: ada peraturan nasional yang sumbernya ditemukan.
- **[Praktik]**: kebiasaan yang umum di tata tertib sekolah, contoh dokumen, atau jurnal. Bisa berbeda di setiap sekolah.
- **[Belum pasti]**: belum ada sumber resmi. Perlu ditanyakan langsung ke sekolah.

## Ringkasan

1. **Tidak ada aturan absensi harian yang sama untuk seluruh Indonesia.** Peraturan pusat hanya mengatur garis besarnya: hari sekolah, kurikulum, penilaian, dan BK. Rincian seperti batas terlambat, batas alpa, sanksi, dan kapan wajib surat dokter ditetapkan oleh **tata tertib masing-masing sekolah**. Kalender pendidikan SMA/SMK ditetapkan **Dinas Pendidikan provinsi**.
2. **Rapor menghitung ketidakhadiran dalam hari**: Sakit, Izin, dan Tanpa Keterangan (alpa). Aplikasi kita mencatat **per pelajaran**. Perlu aturan untuk mengubah hitungan per pelajaran menjadi per hari (bagian 5.3).
3. **Izin di dunia nyata berasal dari orang tua**, bukan dari siswa. Surat izin ditandatangani orang tua dan ditujukan ke wali kelas. Sakit **lebih dari 2 hari** biasanya wajib surat dokter.
4. **Siswa yang sering alpa atau terlambat ditangani bertahap**: wali kelas, lalu BK, lalu panggilan orang tua dan surat peringatan. Banyak sekolah memakai **poin pelanggaran**.
5. **Ada peran yang belum ada di aplikasi: guru piket.** Di banyak sekolah, guru piket menangani siswa terlambat, izin keluar di tengah hari, dan surat izin yang datang pagi hari.
6. **UU Pelindungan Data Pribadi (UU 27/2022) Pasal 25** mewajibkan persetujuan orang tua untuk memproses data pribadi anak. Aplikasi kita menyimpan lokasi GPS siswa, yang umumnya di bawah 18 tahun. Jadi perlu cara meminta persetujuan orang tua.
7. **Dispensasi adalah surat resmi sekolah, bukan keputusan satu guru.** Di contoh yang ditemukan, surat dispensasi dibuat TU atau bagian kesiswaan, ditandatangani wakasek kesiswaan, dan diketahui kepala sekolah. Satu tata tertib (SMAN 37 Jakarta) dengan tegas menghitung siswa yang mendapat dispensasi sebagai **hadir**.

## 1. Siapa Mengatur Apa

| Tingkat | Yang diatur | Dasar | Kepastian |
|---|---|---|---|
| Undang-undang | Sejak 1 Januari 2017, SMA/SMK dikelola **provinsi**. Gugatan ke MK ditolak | UU 23/2014 tentang Pemerintahan Daerah | [Regulasi] |
| Undang-undang | Data pribadi anak harus diproses secara khusus, dan wajib dengan persetujuan orang tua atau wali | UU 27/2022 tentang Pelindungan Data Pribadi, Pasal 25 | [Regulasi] |
| Kementerian | Hari sekolah 8 jam sehari atau 40 jam selama 5 hari. Status berlakunya berubah setelah Perpres 87/2017 tentang Penguatan Pendidikan Karakter | Permendikbud 23/2017 | [Regulasi], status terkini perlu dicek |
| Kementerian | Layanan Bimbingan dan Konseling di sekolah | Permendikbud 111/2014 | [Regulasi] |
| Kementerian | Wali kelas adalah **tugas tambahan** guru (Pasal 6 ayat 1). Masih berlaku setelah diubah Permendikbudristek 25/2024 | Permendikbud 15/2018 | [Regulasi] |
| Kementerian | Kenaikan kelas ditentukan lewat asesmen dan laporan kemajuan belajar. Kriteria rincinya ditetapkan sekolah | Permendikbudristek 21/2022 (Standar Penilaian). Sebelumnya Permendikbud 23/2016 | [Regulasi] |
| Kementerian | PKL SMK wajib bekerja sama dengan dunia kerja. Di Kurikulum Merdeka, PKL bernilai 792 jam pelajaran untuk SMK 3 tahun | Permendikbud 50/2020, struktur Kurikulum Merdeka | [Regulasi] |
| Dinas provinsi | Kalender pendidikan SMA/SMK: awal dan akhir tahun ajaran, libur, jumlah hari efektif. Contoh: Jambi 2026/2027 = 234 hari efektif (124 + 110) | SK Kepala Dinas atau Keputusan Gubernur di setiap provinsi | [Regulasi] (daerah) |
| Sekolah | Jam masuk, batas terlambat, batas alpa, surat dokter, poin pelanggaran, sanksi, syarat kehadiran untuk naik kelas | Tata tertib sekolah, ditetapkan kepala sekolah atau rapat dewan guru | [Praktik] |

**Berita terbaru.** Detik melaporkan Kemendikdasmen berencana menghentikan "naik kelas otomatis" mulai tahun ajaran 2027/2028, dan sedang menyiapkan peraturan beserta petunjuk teknisnya. Jika terbit, kriteria kenaikan kelas (termasuk kehadiran) bisa menjadi lebih ketat. [Belum pasti]

## 2. Cara Sekolah Mengurus Absensi

### 2.1 Kehadiran harian dan per jam pelajaran

- Kode kehadiran yang hampir selalu dipakai: **H** (Hadir), **S** (Sakit), **I** (Izin), **A** (Alpa atau Tanpa Keterangan). Sebagian sekolah menambah **T** (Terlambat) dan **D** (Dispensasi). [Praktik]
- Ada dua lapis absensi: **absen harian** (pagi hari, oleh wali kelas, guru piket, atau mesin sidik jari) dan **absen per jam pelajaran** di jurnal kelas atau agenda guru mapel. Yang masuk ke rapor adalah **rekap harian**. [Praktik]
- Siswa yang hadir pagi tetapi tidak ada di pelajaran tertentu (bolos jam pelajaran) ketahuan dari selisih kedua lapis itu. [Praktik]

### 2.2 Terlambat

- Gerbang ditutup pada jam tertentu. Siswa terlambat dicatat oleh **guru piket** atau tim tata tertib, kadang diberi surat izin masuk kelas. [Praktik]
- Terlambat berulang berujung sanksi. Contoh dari satu tata tertib: terlambat **3 kali atau lebih dalam satu semester** mendapat sanksi khusus, dan orang tua diberi tahu lewat surat resmi. [Praktik]

### 2.3 Izin dan sakit

- Surat izin dibuat atau ditandatangani **orang tua atau wali**, ditujukan ke **wali kelas**. Isinya: tanggal, identitas siswa, alasan, lama izin, dan tanda tangan orang tua. Di SMA, siswa boleh menulis suratnya sendiri, tetapi banyak sekolah tetap mewajibkan tanda tangan orang tua. Contoh: Peraturan Akademik SMAN 37 Jakarta 2025/2026 menulis izin "didahului dengan permohonan orang tua". [Praktik]
- Izin (keperluan pribadi atau keluarga) dan sakit berbeda dari dispensasi. Izin dan sakit berasal dari orang tua. Dispensasi berasal dari tugas sekolah (bagian 2.5). [Praktik]
- **Kapan wajib surat dokter** berbeda di setiap sekolah, tetapi angka **2 hari** paling sering muncul. Surat dokter juga biasanya diminta jika sakit bertepatan dengan ujian. [Praktik]
  - SMAN 37 Jakarta: sakit 1–2 hari cukup surat dokter atau pemberitahuan langsung dari orang tua. Lebih dari 2 hari atau rawat inap wajib surat keterangan dokter atau rawat inap.
  - SMK Negeri Tugumulyo: "Siswa yang sakit lebih dari 2 (dua) hari harus ada surat keterangan dari dokter."
  - SOP SMK Al-Had Nusantara (2018): siswa yang sakit wajib membawa surat keterangan dokter atau surat dari orang tua.
- Surat yang terlambat **masih bisa disusulkan** saat siswa masuk kembali, termasuk surat dokter. Jadi status hari itu bisa berubah dari A menjadi S atau I setelah kejadian. [Praktik]
- Sekarang banyak sekolah menerima izin lewat **WhatsApp wali kelas**, lalu surat kertasnya menyusul. [Praktik]
- **Izin keluar atau pulang lebih awal** di tengah hari (sakit di sekolah, urusan keluarga) diurus guru piket dan dicatat di buku piket. [Praktik]
  - SMK Negeri Tugumulyo: siswa yang meninggalkan sekolah sebelum pelajaran habis harus mendapat izin guru piket.
  - SOP SMK Al-Had Nusantara: izin pulang karena sakit atau permintaan orang tua butuh izin guru piket dan guru mata pelajaran. Surat izin meninggalkan sekolah diserahkan kembali ke wali kelas keesokan harinya.

### 2.4 Alpa dan tahapan penanganan

- Siswa yang tidak hadir **tanpa surat** dianggap alpa. Contoh dari satu tata tertib: siswa yang berangkat dari rumah tetapi tidak sampai sekolah dipanggil bersama orang tuanya dan dibina wali kelas. [Praktik]
- Tahapan penanganan yang paling sering muncul: [Praktik]
  1. Wali kelas menegur dan menghubungi orang tua.
  2. Siswa diserahkan ke **Guru BK** untuk konseling, kadang dengan kunjungan ke rumah.
  3. **Panggilan orang tua** dan **surat peringatan** (SP1, SP2, SP3).
  4. Sanksi berat (skors, dikembalikan ke orang tua) jika poin melewati batas.
- **Poin pelanggaran:** setiap pelanggaran, termasuk alpa dan terlambat, diberi poin. Jumlah poin menentukan sanksi, sampai dikeluarkan jika melewati batas. [Praktik]
- Contoh tanpa poin, SMK Negeri Tugumulyo: siswa yang tidak hadir mendapat surat panggilan dan membuat surat perjanjian. Perjanjian ke-1 dan ke-2 berupa peringatan dengan panggilan orang tua. Ke-3 perjanjian bermaterai bersama orang tua. Ke-4 siswa dikembalikan kepada orang tua. [Praktik]
- Angka yang sering beredar (alpa 3 hari, kehadiran minimal 80–90% untuk naik kelas, alpa maksimal 15% hari efektif) **bukan dari peraturan nasional**, melainkan kebijakan sekolah. Contoh nyata: SMAN 37 Jakarta mensyaratkan kehadiran minimal **90% dalam satu tahun** untuk naik kelas dan lulus. [Praktik]
- Kasus nyata: siswi SMAN 8 Medan tidak naik kelas karena absensi, dan Dinas Pendidikan Sumatera Utara memerintahkan kepala sekolah meninjau ulang. Artinya **keputusan berdasarkan absensi bisa dipersoalkan**, jadi datanya harus akurat dan bisa ditelusuri. [Praktik]

### 2.5 Dispensasi (lomba, OSIS, paskibra)

- Siswa yang mewakili sekolah membawa **surat tugas atau surat dispensasi** dari sekolah atau penyelenggara, misalnya surat panggilan peserta FLS2N, O2SN, atau LKS dari Puspresnas. [Praktik]
- Surat dispensasi adalah **surat resmi sekolah**: memakai kop, nomor, dan perihal "Dispensasi". Surat ini ditujukan ke guru mata pelajaran agar siswa tidak dianggap membolos. [Praktik]
- **Yang menerbitkan bukan guru perorangan.** Contoh yang ditemukan: [Praktik]
  - SOP Kesiswaan SMK Al-Had Nusantara, Serang (2018): siswa mengajukan permohonan dengan melampirkan surat permohonan orang tua, surat dari lembaga terkait, dan undangan atau proposal kegiatan. Surat dispensasi dibuat **TU**. Untuk lomba atau kegiatan atas nama sekolah, surat diterbitkan langsung oleh **bagian kesiswaan**. SOP ini ditandatangani **wakasek kesiswaan** dan diketahui **kepala sekolah**.
  - SMKN 1 Cipanas (2017): surat dispensasi untuk siswa yang ikut seminar ditandatangani **wakasek kesiswaan** atas nama kepala sekolah.
  - SMAN 37 Jakarta (2025/2026): lomba seni atau olahraga dari lembaga resmi dibuktikan dengan surat klub dan **surat izin kepala sekolah**.
- Guru pembina ekstrakurikuler membantu wakasek kesiswaan, tetapi tidak ditemukan sumber yang menyatakan guru pembina boleh menerbitkan dispensasi sendiri. Wali kelas juga tidak disebut dalam alur ini. Kemungkinan guru pembina yang mengusulkan daftar siswa, tetapi belum ada sumbernya. [Belum pasti]
- Di dalam sekolah, siswa yang keluar kelas untuk tugas lain harus membawa surat tugas atau surat dispensasi, atau izin petugas piket (tata tertib SMK PGRI 1 Jakarta). [Praktik]
- **Dihitung hadir atau izin?** Tidak ada aturan nasional. Yang ditemukan:
  - SMAN 37 Jakarta: siswa "dihitung masuk dalam kegiatan belajar mengajar apabila mendapat dispensasi", yaitu untuk lomba mewakili sekolah, rapat OSIS, upacara atau kegiatan yang ditugaskan OSIS atau sekolah, dan pekerjaan untuk program sekolah. Sekolah yang sama mensyaratkan kehadiran 90% untuk naik kelas, jadi aturan ini melindungi siswa yang sering mewakili sekolah. [Praktik]
  - SMK Puspita Husada: ketidakhadiran karena sakit dan dispensasi khusus tidak dihitung dalam syarat kehadiran minimal. Halamannya tidak bisa dibuka, jadi ini dikutip dari cuplikan hasil pencarian. [Belum pasti]
  - Tidak ditemukan tata tertib yang dengan tegas mencatat dispensasi sebagai izin. [Belum pasti]
  - Rapor hanya punya kolom Sakit, Izin, dan Tanpa Keterangan. Jika dispensasi dihitung hadir, dispensasi tidak muncul di bagian ketidakhadiran rapor.

### 2.6 PKL (khusus SMK)

- PKL berlangsung berbulan-bulan (contoh: 6 bulan di SMKN 1 Kediri) di tempat kerja yang berbeda-beda. [Praktik]
- Kehadiran dicatat di **jurnal harian** yang **ditandatangani pembimbing dari tempat kerja**, lalu diperiksa **guru pembimbing sekolah**, yang memantau kira-kira setiap 3–4 minggu. [Praktik]
- Masalah yang sering disebut: jurnal diisi sendiri oleh siswa, sehingga rawan tidak jujur. Beberapa sekolah beralih ke absensi berbasis web dan lokasi. [Praktik]

### 2.7 Akhir semester dan rapor

- Rapor Kurikulum Merdeka memuat bagian **Ketidakhadiran: Sakit, Izin, Tanpa Keterangan (dalam hari)** dan **Catatan Wali Kelas**. Yang mengisi adalah wali kelas. [Praktik, sama di semua contoh rapor]
- Format rekap yang umum: **NISN, Nama, Kelas, Jumlah Hari Efektif, Hadir, Sakit, Izin, Alpa**, dan persentase. [Praktik]
- Tidak ditemukan panduan resmi bahwa Dapodik menerima absensi harian. Yang pasti, rekap per semester diisi ke **e-Rapor**. [Belum pasti]

## 3. Siapa Mengerjakan Apa

| Peran | Tugas terkait absensi | Ada di aplikasi? |
|---|---|---|
| Kepala sekolah | Menetapkan tata tertib, memutuskan sanksi berat dan kenaikan kelas (bersama rapat dewan guru) | Tidak (cukup lewat Admin) |
| Wakasek kesiswaan | Penanggung jawab tata tertib dan poin pelanggaran, menandatangani surat peringatan dan surat dispensasi | Tidak |
| Wali kelas | Menerima surat izin, merekap kelas, menghubungi orang tua, mengisi ketidakhadiran di rapor | **Ya** (Kelas Saya, konfirmasi izin) |
| Guru mapel | Absen per jam pelajaran, jurnal kelas | **Ya** (sesi QR, absen manual) |
| **Guru piket** | Mencatat terlambat, izin keluar atau pulang lebih awal, menerima surat izin pagi hari, mengisi kelas kosong | **Tidak** |
| Guru BK | Membina siswa bermasalah, kunjungan ke rumah, panggilan orang tua | **Ya** (hanya melihat, daftar siswa perlu perhatian, catatan tindak lanjut) |
| Tata Usaha (TU) | Mengurus data siswa, membuat dan mengarsipkan surat (termasuk surat dispensasi), operator Dapodik dan e-Rapor | **Ya** (Admin) |
| Orang tua | Membuat atau menandatangani surat izin, menerima panggilan | **Sebagian** (hanya melihat riwayat) |
| Pembimbing dari tempat PKL | Menandatangani jurnal PKL | Tidak (PKL di luar lingkup) |

## 4. Masalah Nyata di Lapangan

- **Absen di kertas rawan titip absen dan lambat direkap**, misalnya di SMKN 1 Nanga Pinoh. Ini alasan utama sekolah beralih ke absensi digital.
- **Mesin sidik jari gagal membaca.** Ini latar belakang proyek kita.
- **Lokasi palsu (fake GPS).** Sudah dilaporkan terjadi di sekolah (SMK Kristen Imanuel Laikit). Skala besarnya terlihat pada ASN: **1.233 ASN Kabupaten Lebong** memalsukan absensi dengan fake GPS (2025), dan dikenai sanksi tidak menerima tunjangan selama 3 bulan. Jurnal menyarankan pemeriksaan berlapis, misalnya **QR yang berganti-ganti** ditambah lokasi dan swafoto.
- **Absensi daring yang hanya memeriksa lokasi** masih memungkinkan absen dari luar sekolah.
- **Keputusan berdasarkan absensi bisa digugat** (kasus SMAN 8 Medan), jadi catatan siapa mengubah apa (audit log) penting.

## 5. Perbandingan dengan Aplikasi Kita

### 5.1 Yang sudah sesuai

| Di sekolah | Di aplikasi kita |
|---|---|
| Absen di kertas rawan titip absen, mesin sidik jari sering gagal | Pindai QR, ditambah pemeriksaan lokasi (radius dan akurasi GPS) |
| Kode H, S, I, A, ditambah T dan D di sebagian sekolah | Hadir, Terlambat, Izin, Sakit, Alpa, Dispensasi |
| Surat izin ditujukan ke wali kelas | Wali kelas mengonfirmasi izin dan sakit, Admin TU sebagai cadangan |
| Surat izin sering disusulkan saat siswa masuk kembali | Izin bisa diajukan sampai 7 hari setelah tanggalnya |
| Siswa bermasalah diserahkan ke Guru BK | Guru BK hanya melihat data, punya daftar siswa perlu perhatian dan catatan tindak lanjut |
| Dispensasi berasal dari tugas sekolah, dan di SMAN 37 Jakarta dihitung hadir | Dispensasi tidak diajukan lewat form izin siswa, dan dihitung hadir. Siapa pembuatnya belum sesuai (PS-12) |
| Kalender pendidikan provinsi dan agenda sekolah | Kalender sekolah (libur dan kegiatan). Sesi pelajaran tidak bisa dibuka di hari libur |
| Keputusan berdasarkan absensi bisa dipersoalkan | Absen manual wajib alasan, ditandai "Manual", dan tercatat di audit log |

### 5.2 Perbedaan

Kode memakai awalan `PS` (perbedaan sistem). Kode `DB` di kolom terakhir merujuk ke `5-database.md` bagian 3.

| Kode | Di sekolah | Di aplikasi kita | Usulan | Prioritas | Status | Database |
|---|---|---|---|---|---|---|
| PS-01 | **Rapor menghitung ketidakhadiran dalam hari** per semester. Wali kelas mengisinya di e-Rapor | Dihitung **per pelajaran**. Wali kelas masih menghitung sendiri untuk rapor | Aturan mengubah hitungan per pelajaran menjadi per hari (5.3), dan rekap per semester siap disalin ke e-Rapor | M | Sebagian. Kolom Hari izin dan Hari sakit sudah ada (PU-11). Rekap lengkap di I4-14 | DB-01, DB-03, DB-07 |
| PS-02 | **Semua rekap per tahun ajaran dan semester**, dengan tanggal dari kalender provinsi | Belum ada semester. Rekap hanya memakai rentang tanggal | Tahun ajaran dan semester | M | Selesai (I4-02) | DB-07 |
| PS-03 | **Data pribadi anak butuh persetujuan orang tua** (UU 27/2022 Pasal 25) | Koordinat GPS siswa disimpan tanpa persetujuan orang tua dan tanpa batas waktu | Persetujuan lewat akun Orang Tua, kebijakan privasi singkat, dan masa simpan koordinat | M | Belum (I4-20, menunggu D-10) | DB-19 |
| PS-04 | **Izin berasal dari orang tua.** Surat ditandatangani orang tua dan ditujukan ke wali kelas | Izin **diajukan siswa**. Akun orang tua hanya bisa melihat | Orang tua bisa mengajukan izin, atau izin dari siswa dikonfirmasi orang tua dulu | S | Belum (I4-18) | DB-11, DB-14 |
| PS-05 | **Sakit lebih dari 1–2 hari biasanya wajib surat dokter** | Belum bisa melampirkan surat | Isian lampiran selalu tampil dan opsional. Wajib untuk sakit 5 hari sekolah atau lebih (keputusan 3 Desember 2026, bisa diubah Admin). Lampiran boleh disusulkan | S | Sudah dibuat, menunggu ditinjau (I4-16). Lampiran foto atau PDF, wajib untuk sakit 5 hari sekolah atau lebih, dan bisa disusulkan | DB-16 |
| PS-06 | **Orang tua dikabari** saat anaknya alpa atau terlambat, umumnya lewat WhatsApp wali kelas | Belum ada pemberitahuan. Orang tua baru tahu jika membuka aplikasi | Ringkasan alpa dan terlambat di beranda orang tua. Notifikasi WhatsApp menyusul | S | Belum (I4-19) | DB-11 |
| PS-07 | **Guru piket** mencatat siswa terlambat di gerbang, izin keluar, dan pulang lebih awal | Peran ini belum ada. Izin keluar di tengah hari juga belum ada | Fitur izin keluar dan pulang lebih awal yang dicatat guru atau Admin | C | Di luar lingkup | DB-17 |
| PS-08 | **Penanganan bertahap**: teguran, panggilan orang tua, SP1, SP2, SP3. Banyak sekolah memakai poin | Catatan BK hanya punya status Diproses dan Selesai | Jenis tindak lanjut (Teguran, Panggilan Orang Tua, SP1–SP3) dan cetak surat panggilan | C | Di luar lingkup | |
| PS-09 | Rekap dan rapor memakai **NISN** | Hanya ada **NIS** (nomor lokal sekolah) | Tambah NISN | S | Selesai (I4-05) | DB-13 |
| PS-10 | Jurnal menyarankan **QR yang berganti-ganti**, karena foto QR bisa dikirim ke teman | QR dibuat sekali per sesi dan tidak berganti. Lokasi GPS tetap menjadi penghalang kedua | QR berganti setiap 30 detik | S | Belum (I4-21) | |
| PS-11 | **PKL** dicatat lewat jurnal harian yang ditandatangani pembimbing dari tempat kerja | Paling jauh, siswa PKL diberi dispensasi | Tetap di luar lingkup, disebut sebagai pengembangan lanjutan | C | Di luar lingkup | |
| PS-12 | **Surat dispensasi dibuat TU atau bagian kesiswaan**, ditandatangani wakasek kesiswaan atau kepala sekolah (bagian 2.5) | Semua guru bisa membuat dispensasi untuk siswa mana pun, langsung berlaku. Dua penguji juga menganggapnya aneh | Admin TU menginput dispensasi dari surat yang sudah ditandatangani, dengan nomor surat. Guru dan wali kelas cukup melihat | S | Diusulkan (revisi D-01 di `3-keputusan.md` bagian 1.1, pekerjaan I4-22) | |

### 5.3 Cara mengubah hitungan per pelajaran menjadi per hari (PS-01)

Rapor butuh angka per hari, sedangkan aplikasi mencatat per pelajaran. Usulan aturannya (perlu dikonfirmasi ke sekolah, pertanyaan nomor 6):

| Keadaan siswa pada satu tanggal | Dihitung sebagai |
|---|---|
| Punya izin, sakit, atau dispensasi yang disetujui | 1 hari Izin, Sakit, atau Dispensasi, sesuai jenisnya |
| Hadir atau terlambat di minimal satu pelajaran | 1 hari Hadir |
| Tidak hadir di semua pelajaran yang dibuka, tanpa izin | 1 hari Alpa (Tanpa Keterangan) |
| Bukan hari sekolah untuk kelasnya | Tidak dihitung |

Catatan:
- **Bolos jam pelajaran tetap terlihat.** Siswa yang hadir pagi tetapi tidak ada di pelajaran siang dihitung 1 hari Hadir untuk rapor. Namun pelajaran siang tetap tercatat alpa di rekap per pelajaran, jadi tetap terlihat oleh wali kelas dan Guru BK.
- **Hari sekolah** saat ini dihitung dari hari yang ada jadwal pelajaran kelas itu, dikurangi hari libur di kalender, ditambah hari yang memang ada sesi pelajaran kelas itu dibuka (diterapkan di PU-11). Hitungannya hanya sampai hari ini.
- Dispensasi tidak dihitung sebagai hari ketidakhadiran, karena dihitung hadir.

## 6. Pertanyaan untuk Sekolah

Daftar pertanyaan untuk SMK Putra Perdana Indonesia, beserta nilai sementara yang dipakai aplikasi sampai ada jawaban, ada di `3-keputusan.md` bagian 2.

## Sumber

**Peraturan**
- [UU 27/2022 tentang Pelindungan Data Pribadi (JDIH Komdigi)](https://jdih.komdigi.go.id/produk_hukum/view/id/832/t/undangundang%2Bnomor%2B27%2Btahun%2B2022?medium=mob)
- [Permendikbud 23/2017 tentang Hari Sekolah](https://sma.kemdikbud.go.id/data/files/Permendikbud%20Nomor%2023%20Tahun%202017%20Tentang%20Hari%20Sekolah.pdf)
- [Permendikbud 111/2014 tentang Bimbingan dan Konseling](https://sma.kemdikbud.go.id/data/files/Permendiknas%20Nomor%20111%20Tahun%202014%20Tentang%20Bimbingan%20Dan%20Konseling.pdf)
- [Permendikbud 15/2018 (beban kerja guru, tugas tambahan wali kelas)](https://peraturan.bpk.go.id/Download/129374/Permendikbud%20No%2015%20Tahun%202018.pdf)
- [Permendikbudristek 25/2024 (perubahan Permendikbud 15/2018)](https://peraturan.bpk.go.id/Download/353882/permendikbudristek-no-25-tahun-2024.pdf)
- [Permendikbudristek 21/2022 tentang Standar Penilaian Pendidikan](https://disdikbud.batangkab.go.id/lamp/info/20230306074603-14-0-Permendikbudristek_no_212022_Standar_Penilaian_Pendidikan.pdf)
- [Permendikbud 50/2020 tentang PKL](https://peraturan.go.id/files/bn1793-2020.pdf)
- [Setkab: Presiden, tidak ada keharusan sekolah 5 hari](https://setkab.go.id/presiden-jokowi-tidak-ada-keharusan-sekolah-terapkan-full-day-school/)
- [Detik: MK tolak wali kota kembali kelola SMA/SMK](https://news.detik.com/berita/d-3565509/mk-tolak-wali-kota-kembali-kelola-smasmk)

**Kalender pendidikan**
- [Kalender Pendidikan DKI Jakarta 2026/2027](https://www.komunitasbelajar.id/2026/06/kalender-pendidikan-dki-jakarta-tahun.html)
- [Kalender Pendidikan Provinsi Jambi 2026/2027](https://www.komunitasbelajar.id/2026/07/kalender-pendidikan-provinsi-jambi-2026-2027.html)
- [Kalender Pendidikan Sumatera Utara 2026/2027](https://www.komunitasbelajar.id/2026/06/kalender-pendidikan-provinsi-sumatera.html)

**Kenaikan kelas dan rapor**
- [Tirto: di balik wacana siswa tidak otomatis naik kelas](https://tirto.id/di-balik-wacana-siswa-tidak-otomatis-naik-kelas-hDFl)
- [Detik: mulai 2027 siswa tak otomatis naik kelas lagi](https://www.detik.com/bali/berita/d-8712091/mulai-2027-siswa-tak-otomatis-naik-kelas-lagi)
- [iNews: siswi SMAN 8 Medan tak naik kelas](https://www.inews.id/regional/sumut/disdik-ungkap-kejanggalan-siswi-sman-8-tak-naik-kelas-ada-veto-kepsek)
- [Quipper: kriteria kenaikan kelas](https://www.quipper.com/id/blog/info-guru/kriteria-kenaikan-kela/)
- [Tirto: catatan wali kelas untuk murid yang jarang hadir](https://tirto.id/catatan-wali-kelas-untuk-murid-yang-jarang-hadir-hnxk)
- [Kiakrikil: rekap absen siswa format Dapodik](https://kiakrikil.com/cara-membuat-rekap-absen-siswa-otomatis/) (sumber tidak langsung)

**Tata tertib, izin, dispensasi**
- [Tata Tertib SMA Negeri 10 Samarinda TA 2026/2027](https://sman10samarinda.sch.id/html/wp-content/uploads/2026/09/20260908204532Revisi-Tata-Tertib-SMA-Negeri-10-Samarinda-TA-2026-2027.pdf)
- [Detik: contoh surat izin tidak masuk sekolah](https://www.detik.com/edu/detikpedia/d-8009292/contoh-surat-izin-tidak-masuk-sekolah-perhatikan-formatnya-ya)
- [Liputan6: cara membuat surat izin sekolah SMA](https://www.liputan6.com/feeds/read/5963887/cara-membuat-surat-izin-sekolah-sma-yang-baik-dan-benar)
- [Puspresnas: surat pemanggilan peserta O2SN SMK](https://pusatprestasinasional.kemdikbud.go.id/uploads/lampiran_pengumuman/SURAT%20PEMANGGILAN_PESERTA%20O2SN%20SMK%20TINGKAT%20NASIONAL.pdf)
- [SOP Kesiswaan SMK Al-Had Nusantara, Serang (2018)](https://pdfcoffee.com/sop-kesiswaan-pdf-free.html): prosedur dispensasi, izin pulang, sakit
- [Surat dispensasi SMKN 1 Cipanas (2017)](https://www.scribd.com/document/541964759/Surat-Dispensasi-Siswa-Docx) (hanya keterangan halamannya yang terbaca)
- [Peraturan Akademik SMAN 37 Jakarta TA 2025/2026](https://sman37.sch.id/?page_id=747): dispensasi dihitung masuk, aturan sakit, kehadiran minimal 90%
- [Peraturan Akademik SMK Puspita Husada](https://www.smkpuspitahusada.sch.id/peraturan-akademik) (halaman tidak bisa dibuka, isi diambil dari cuplikan hasil pencarian)
- [Tata Tertib SMK Negeri Tugumulyo](https://ppdb.smkn-tgm.sch.id/daftar_ulang/Tata%20Tertib%20SMK%20Negeri%20Tugumulyo.pdf): surat dokter lebih dari 2 hari, izin guru piket, surat perjanjian
- [Tata Tertib SMK PGRI 1 Jakarta](https://smkpgri1jkt.sch.id/news/t-a-t-a-t-e-r-t-i-b-s-e-k-o-l-a-h--s-m-k-p-g-r-i1-j-a-k-a-r-t-a-20230112)
- [Mamikos: contoh surat dispensasi](https://mamikos.com/info/contoh-surat-dispensasi/?halaman=all) (sumber tidak langsung)

**PKL**
- [Unpas: sistem informasi monitoring PKL, SMK Putra Nasional Cibodas](https://repository.unpas.ac.id/85446/1/223040112_Laporan%20TA_PERANCANGAN%20SISTEM%20INFORMASI%20MONITORING%20PRAKTIK%20KERJA%20LAPANGAN%20%28PKL%29%20BERBASIS%20WEB%20%20%28Studi%20Kasus%20SMK%20PUTRA%20NASIONAL%20CIBODAS%20KABUPATEN%20BANDUNG%20BARAT%29.pdf)
- [Detik: TKA SMK jika murid sedang PKL](https://www.detik.com/edu/sekolah/d-8085953/tka-smk-digelar-3-6-november-ini-ketentuannya-jika-murid-sedang-pkl/amp)

**Masalah lapangan dan keamanan**
- [Kompas: ribuan ASN Lebong manipulasi absensi elektronik](https://regional.kompas.com/read/2025/05/28/081454578/ribuan-asn-pemkab-lebong-manipulasi-absensi-elektronik-ada-dokter-dan)
- [Kompas: absensi pakai fake GPS, ASN Lebong disanksi](https://regional.kompas.com/read/2025/06/03/094820578/absensi-pakai-fake-gps-ribuan-asn-lebong-disanksi-tak-terima-tpp-3-bulan)
- [Unesa JINACS: geofencing berlapis untuk mitigasi GPS spoofing](https://ejournal.unesa.ac.id/index.php/jinacs/article/view/83003)
- [Hukumonline: risiko hukum AI di pendidikan (data anak)](https://www.hukumonline.com/berita/a/menakar-risiko-hukum-dalam-integrasi-ai-di-bidang-pendidikan-lt68fb3ac7c2b0b/?page=all)
- [Antara: melindungi data, menjamin hak anak](https://m.antaranews.com/amp/berita/5707449/melindungi-data-menjamin-hak-anak)
