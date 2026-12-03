# Analisis Perbedaan Sistem dengan Praktik Sekolah Nyata

> **Status: usulan, dijadwalkan di iterasi 4** (`docs/rencana-iterasi-4.md`). PS-07, PS-08, dan PS-11 tetap di luar lingkup. Disusun 2 Desember 2026. Dokumen ini membandingkan alur absensi di sistem dengan praktik di SMA/SMK di Indonesia. Dasar dan sumbernya ada di `docs/riset-birokrasi-absensi.md`. Kekurangan yang bersifat struktur tabel dibahas di `docs/analisis-database.md` (ID `DB-xx`).

ID memakai awalan `PS` (perbedaan sistem). Prioritas: **M** Must, **S** Should, **C** Could.

**Catatan penting.** Sebagian besar aturan absensi (batas terlambat, batas alpa, kapan wajib surat dokter, sanksi) ditetapkan oleh tata tertib masing-masing sekolah, bukan regulasi nasional. Angka-angka di sistem sebaiknya dicek dulu ke SMK Putra Perdana Indonesia. Daftar pertanyaannya ada di `docs/riset-birokrasi-absensi.md` bagian 6.

## 1. Yang Sudah Sesuai dengan Praktik Nyata

| Praktik di sekolah | Di sistem |
|---|---|
| Absen manual rawan titip absen, fingerprint sering gagal | Scan QR dan validasi GPS (radius dan akurasi) |
| Kode H, S, I, A, ditambah T dan D di sebagian sekolah | Hadir, Terlambat, Izin, Sakit, Alpa, Dispensasi |
| Surat izin ditujukan ke wali kelas | Wali kelas mengonfirmasi izin/sakit, Admin TU sebagai cadangan |
| Siswa bermasalah diserahkan ke Guru BK | Peran BK read-only, daftar siswa perlu perhatian, catatan tindak lanjut |
| Siswa yang mewakili sekolah memakai surat tugas | Dispensasi dibuat guru/wali/Admin, langsung disetujui |
| Surat izin sering disusulkan saat siswa masuk kembali | Izin bisa diajukan paling lambat 7 hari setelah tanggalnya (`LEAVE_MAX_BACKDATE_DAYS`) |
| Kalender pendidikan provinsi dan agenda sekolah | Kalender sekolah (libur dan kegiatan), sesi pelajaran tidak bisa dibuka di hari libur |
| Keputusan berbasis absensi bisa dipersoalkan (kasus SMAN 8 Medan) | Absen manual wajib alasan, ditandai "Manual", dan tercatat di audit log |

## 2. Perbedaan

### 2.1 Rekap dan rapor

| ID | Di sekolah nyata | Di sistem | Usulan | Prioritas |
|---|---|---|---|---|
| PS-01 | **Rapor menghitung ketidakhadiran dalam hari**: Sakit, Izin, Tanpa Keterangan per semester. Wali kelas mengisinya di e-Rapor | Kehadiran dihitung **per sesi pelajaran**. Belum ada aturan kapan siswa dihitung "1 hari alpa", jadi wali kelas masih menghitung manual | Aturan konversi sesi ke hari (lihat bagian 3), dan rekap per semester berisi NISN, Nama, Hari Efektif, H, S, I, A, siap disalin ke e-Rapor | M |
| PS-02 | **Semua rekap per tahun ajaran dan semester**, dengan tanggal dari kalender pendidikan provinsi | Belum ada konsep semester. Rekap hanya memakai filter rentang tanggal | Tahun ajaran dan semester (DB-07) | M |

### 2.2 Privasi

| ID | Di sekolah nyata | Di sistem | Usulan | Prioritas |
|---|---|---|---|---|
| PS-03 | **Data pribadi anak butuh persetujuan orang tua/wali** (UU 27/2022 tentang PDP, Pasal 25) | Koordinat GPS siswa disimpan tanpa persetujuan orang tua dan tanpa batas masa simpan | Persetujuan orang tua di akun Orang Tua, kebijakan privasi singkat, dan aturan masa simpan koordinat (DB-19). Minimal dicatat sebagai batasan di laporan | M |

### 2.3 Alur izin

| ID | Di sekolah nyata | Di sistem | Usulan | Prioritas |
|---|---|---|---|---|
| PS-04 | **Izin berasal dari orang tua.** Surat ditandatangani orang tua dan ditujukan ke wali kelas | Izin **diajukan siswa**. Akun orang tua hanya bisa melihat riwayat | Orang tua bisa mengajukan izin untuk anaknya, atau izin dari siswa harus dikonfirmasi orang tua sebelum sampai ke wali kelas | S |
| PS-05 | **Sakit lebih dari 1–2 hari biasanya wajib surat dokter** | Belum bisa melampirkan surat | Unggah foto surat (DB-16). Wajib jika sakit lebih dari N hari, dengan N diatur Admin | S |
| PS-06 | **Orang tua dikabari** saat anaknya alpa atau terlambat, umumnya lewat WhatsApp wali kelas | Belum ada notifikasi. Orang tua baru tahu jika membuka aplikasi | Minimal ringkasan alpa/terlambat di dashboard Orang Tua. Notifikasi WhatsApp atau email sebagai pengembangan lanjutan (butuh nomor HP orang tua, DB-11) | S |

### 2.4 Peran dan eskalasi

| ID | Di sekolah nyata | Di sistem | Usulan | Prioritas |
|---|---|---|---|---|
| PS-07 | **Guru piket** mencatat siswa terlambat di gerbang, izin keluar, dan pulang lebih awal | Peran ini belum ada. Izin keluar di tengah hari juga belum ada | Fitur izin keluar/pulang awal yang bisa dicatat guru atau Admin (DB-17). Peran guru piket bisa dirangkap guru biasa per hari | C |
| PS-08 | **Eskalasi formal**: teguran, panggilan orang tua, lalu SP1, SP2, SP3. Banyak sekolah memakai poin pelanggaran | Catatan BK hanya punya status *Diproses* dan *Selesai* | Tambah jenis tindak lanjut (Teguran, Panggilan Orang Tua, SP1, SP2, SP3) dan cetak surat panggilan. Sistem poin di luar lingkup absensi | C |

### 2.5 Teknis

| ID | Di sekolah nyata | Di sistem | Usulan | Prioritas |
|---|---|---|---|---|
| PS-09 | Rekap dan rapor memakai **NISN** | Hanya ada **NIS** (nomor lokal sekolah) | Tambah NISN (DB-13) | S |
| PS-10 | Jurnal menyarankan **QR yang berganti berkala**, karena QR statis bisa difoto lalu dikirim ke teman. Kasus fake GPS sudah dilaporkan di sekolah | Token QR dibuat sekali per sesi (`randomBytes(32)` di `src/app/guru/actions.ts`) dan tidak berganti selama sesi. GPS tetap menjadi penghalang kedua | Token berganti tiap 30–60 detik, dengan token sebelumnya masih diterima beberapa detik untuk menutupi jeda scan | S |
| PS-11 | **PKL** (khas SMK) dicatat lewat jurnal harian yang ditandatangani pembimbing industri dan diperiksa guru pembimbing sekolah | Di luar lingkup. Paling jauh, siswa yang PKL diberi dispensasi | Tetap di luar lingkup. Sebutkan di laporan sebagai pengembangan lanjutan | C |

## 3. Usulan Aturan Konversi Sesi ke Hari (PS-01)

Rapor butuh angka per hari, sedangkan sistem mencatat per sesi. Usulan aturan, yang perlu dikonfirmasi ke sekolah:

| Kondisi pada satu tanggal | Dihitung sebagai |
|---|---|
| Ada izin/sakit/dispensasi yang disetujui | 1 hari Izin / Sakit / Dispensasi (sesuai jenisnya) |
| Hadir atau terlambat di minimal satu sesi pelajaran | 1 hari Hadir |
| Tidak hadir di semua sesi yang dibuka, tanpa izin | 1 hari Alpa |
| Tidak ada sesi yang dibuka untuk kelasnya | Tidak dihitung (bukan hari efektif) |

Kasus yang perlu diputuskan:
- Siswa hadir di sesi pagi tetapi tidak ada di sesi siang. Dalam aturan di atas dihitung Hadir, tetapi sesi siang tetap tercatat alpa per jam pelajaran, sehingga **bolos jam pelajaran** tetap terlihat di rekap per sesi dan oleh Guru BK.
- Hari efektif sebaiknya diambil dari hari yang punya minimal satu sesi untuk kelas itu, bukan dari kalender. Jika guru lupa membuka sesi, hari itu tidak terhitung, sama dengan aturan alpa di MD-02.

## 4. Saran Urutan

1. **PS-01 + PS-02**: rekap harian per semester untuk rapor. Butuh tahun ajaran dan semester, jadi sebaiknya dikerjakan bersama paket 2 di `docs/analisis-database.md`.
2. **PS-03**: persetujuan orang tua untuk data lokasi. Jika belum sempat dibuat, minimal dicatat sebagai batasan sistem di laporan.
3. **PS-09** (NISN): paling cepat, masuk paket 1 di `docs/analisis-database.md`.
4. **PS-04, PS-05, PS-06, PS-10**: penyempurnaan alur izin dan keamanan QR.
5. **PS-07, PS-08, PS-11**: pengembangan lanjutan.

## 5. Keterkaitan dengan Analisis Database

| Perbedaan | Butuh perubahan database |
|---|---|
| PS-01 Rekap harian untuk rapor | DB-01 (riwayat kelas), DB-03 (kunci rekap semester), DB-07 |
| PS-02 Tahun ajaran dan semester | DB-07 |
| PS-03 Persetujuan orang tua | DB-19 |
| PS-04 Izin dari orang tua | DB-11 (banyak orang tua per siswa), DB-14 (`created_by`) |
| PS-05 Lampiran surat | DB-16 |
| PS-06 Notifikasi orang tua | DB-11 (nomor HP orang tua) |
| PS-07 Izin keluar | DB-17 |
| PS-09 NISN | DB-13 |
| PS-08, PS-10, PS-11 | Tidak wajib, cukup kolom atau tabel kecil saat dikerjakan |
