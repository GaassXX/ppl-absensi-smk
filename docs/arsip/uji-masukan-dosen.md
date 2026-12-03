# Arsip: Uji Masukan Dosen

> **Arsip.** Panduan ini dipakai untuk menguji pengerjaan masukan dosen (akhir November 2026). Sejak itu aturan dan tampilan aplikasi sudah berubah, jadi untuk menguji aplikasi sekarang pakai `../pengujian/panduan-uji.md`. File ini disimpan karena nomor ujinya (misalnya `L-01`) dipakai di nama tes otomatis di folder `e2e/`. Kode seperti `D-01` di sini adalah nomor uji, bukan kode keputusan di `../3-keputusan.md`.

Pengujian hasil pengerjaan masukan dosen penguji (`masukan-dosen.md` di folder ini): absen manual, wali kelas, konfirmasi izin oleh wali kelas, dispensasi, kalender sekolah, sesi kegiatan, dan Guru BK.

**Hasil pengujian otomatis (30 November 2026):**
- `npm test`: 76 unit test lulus.
- `npm run test:e2e`: 108 tes E2E lulus (90 tes lama + 18 tes baru). Skenario yang bertanda [x] di bawah sudah lulus otomatis; sisanya perlu diuji manual.

Tes otomatis untuk fitur ini ada di `e2e/15-masukan-dosen.spec.ts` (nomor uji sama dengan tabel di bawah), dan unit test di `src/lib/attendance/report-rules.test.ts`, `source.test.ts`, `rules.test.ts`, dan `src/lib/validation/calendar.test.ts`.

## 1. Persiapan

1. Terapkan migrasi dan seed terbaru:
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```
2. Akun tambahan dari seed (password `password123`):

| Akun | Peran | Keterangan |
|---|---|---|
| `guru1` | Guru | Wali kelas XI RPL 1 |
| `guru2` | Guru | Wali kelas XI RPL 2 |
| `bk1` | Guru BK | Rina Marlina |

3. Untuk uji sesi yang sedang berlangsung, buat jadwal hari ini di **Admin → Jadwal** dengan jam yang sedang berjalan.

## 2. Aturan yang Dipakai

| Aturan | Nilai | Keterangan |
|---|---|---|
| Absen manual | Guru pemilik sesi atau Admin TU, **hari yang sama** dengan sesi | Wajib alasan 5-200 karakter. Bisa dibatalkan pada hari yang sama |
| Alpa | Tidak absen di sesi pelajaran yang **sudah berakhir**, tanpa izin/sakit/dispensasi yang disetujui | Dihitung saat laporan dibuka, tidak disimpan |
| Kehadiran (%) | (Hadir + Terlambat + Dispensasi) / jumlah sesi berakhir | Izin, sakit, dan alpa tidak dihitung hadir |
| Konfirmasi izin | Wali kelas siswa, Admin TU sebagai cadangan | Guru lain tidak bisa |
| Dispensasi | Dibuat guru/Admin TU, langsung disetujui | Mundur maks. 7 hari, maju maks. 60 hari, panjang maks. 186 hari |
| Hari libur | Sesi pelajaran kelas yang terdampak tidak bisa dibuka | Kelas lain tetap bisa |
| Sesi kegiatan | Dibuka guru penanggung jawab pada hari kegiatan | Tidak masuk rekap pelajaran |
| Siswa perlu perhatian | Alpa ≥ 3 **atau** terlambat ≥ 5 dalam 30 hari terakhir | Diubah di **Admin → Pengaturan** |

## 3. Skenario Uji

### 3.1 Absen manual (MD-01)

| No | Langkah | Hasil yang diharapkan | Lulus |
|---|---|---|---|
| M-01 | Guru membuka daftar hadir sesi aktif, klik **Absen manual** pada siswa yang belum absen, pilih status, isi alasan, **Simpan** | Siswa tercatat dengan status yang dipilih, badge **Manual**, dan alasannya. Ringkasan menampilkan "Manual: 1". Tanpa alasan ditolak. Di database `method = MANUAL`, tidak ada `attendance_events`, dan ada audit log `ATTENDANCE_MANUAL` | [x] |
| M-02 | Klik **Batalkan manual** pada absen manual tadi | Siswa kembali "Belum absen", tercatat di audit log `ATTENDANCE_MANUAL_CANCEL` | [x] |
| M-03 | Buka daftar hadir sesi kemarin | Tidak ada tombol **Absen manual** | [x] |
| M-04 | Guru lain membuka alamat sesi tersebut | Halaman tidak ditemukan | [x] |
| M-05 | Admin → **Laporan** kelas tersebut, lalu buka detail siswa | Kolom **Manual** terisi, detail siswa menampilkan "Absen manual: (alasan)". Excel juga punya kolom **Absen manual** | [x] |
| M-06 | Admin membuka daftar hadir sesi dari dashboard | Admin juga bisa mengisi absen manual (cadangan) | [ ] |
| M-07 | Siswa yang diabsen manual membuka beranda | Kartu pelajaran menampilkan "dicatat manual oleh guru", tanpa tanda "Tidak absen selesai" | [ ] |

### 3.2 Wali kelas dan konfirmasi izin (MD-03 sampai MD-05)

| No | Langkah | Hasil yang diharapkan | Lulus |
|---|---|---|---|
| W-01 | Admin → **Wali Kelas**, pilih guru untuk sebuah kelas, **Simpan** | Pesan "Wali kelas ... disimpan", tercatat di audit log `HOMEROOM_SET` | [x] |
| W-02 | Siswa kelas tersebut mengajukan izin | Halaman izin menyebut nama wali kelas; pesan "menunggu konfirmasi wali kelas (nama)". Wali kelas membuka menu **Izin** dan menyetujui; guru lain tidak melihat pengajuan itu. `reviewed_by` = akun wali kelas | [x] |
| W-03 | Wali kelas membuka **Kelas Saya** | Rekap per siswa (Hadir, Terlambat, Izin, Sakit, Dispensasi, Alpa, Tidak selesai, Manual, Kehadiran) dengan filter periode; klik nama membuka riwayat siswa. Siswa kelas lain tidak bisa dibuka | [x] |
| W-04 | Guru yang bukan wali kelas login | Menu **Kelas Saya** dan **Izin** tidak muncul | [x] |
| W-05 | Admin → **Izin & Sakit** | Kolom **Wali kelas** tampil; Admin tetap bisa menyetujui/menolak sebagai cadangan | [ ] |
| W-06 | Kelas tanpa wali kelas, siswanya mengajukan izin | Pesan "menunggu konfirmasi Admin TU" | [ ] |

### 3.3 Dispensasi (MD-06)

| No | Langkah | Hasil yang diharapkan | Lulus |
|---|---|---|---|
| D-01 | Guru → **Dispensasi**, pilih kelas, centang beberapa siswa, isi tanggal dan kegiatan, **Simpan dispensasi** | "Dispensasi dibuat untuk N siswa". Siswa yang sudah punya izin/sakit/dispensasi pada tanggal itu dilewati dan disebutkan namanya. Daftar hadir sesi menampilkan **Dispensasi** | [x] |
| D-02 | Admin → **Izin & Sakit** dan **Dispensasi** | Dispensasi tidak masuk antrean konfirmasi izin; terlihat di menu Dispensasi beserta pembuatnya | [x] |
| D-03 | Siswa membuka menu **Izin** | Dispensasi tampil berstatus Disetujui dan tidak bisa dibatalkan siswa | [x] |
| D-04 | Laporan kelas pada tanggal dispensasi | Kolom **Dispensasi** terisi, siswa tidak alpa, persentase kehadiran tetap penuh | [ ] |
| D-05 | Pembuat dispensasi klik **Batalkan** | Dispensasi terhapus, tercatat di audit log `DISPENSATION_CANCEL` | [ ] |

### 3.4 Kalender sekolah dan sesi kegiatan (MD-07, MD-09)

| No | Langkah | Hasil yang diharapkan | Lulus |
|---|---|---|---|
| K-01 | Admin → **Kalender** → **Tambah**, jenis Libur hari ini untuk satu kelas | Beranda guru menampilkan "Libur: ..."; kartu jadwal kelas itu tidak punya tombol **Buka sesi**; kelas lain tetap bisa. Beranda siswa kelas itu menampilkan keterangan libur | [x] |
| K-02 | Tambah Kegiatan hari ini dengan guru penanggung jawab dan jam yang sedang berjalan | Beranda penanggung jawab menampilkan kegiatan dengan tombol **Buka sesi kegiatan**; QR tampil; siswa peserta bisa absen. Laporan pelajaran tidak bertambah sesi; detail siswa menampilkan bagian **Kehadiran kegiatan sekolah**. Halaman kegiatan di Admin menampilkan daftar sesi dan tidak bisa dihapus | [x] |
| K-03 | Kegiatan dengan lokasi sendiri (latitude, longitude, radius), siswa scan di lokasi sekolah yang jauh dari lokasi kegiatan | Ditolak "di luar area kegiatan"; di lokasi kegiatan berhasil | [ ] |
| K-04 | Riwayat siswa dan halaman orang tua pada periode yang berisi hari libur | Bagian **Hari libur dan kegiatan sekolah** menampilkan entri kalender | [ ] |
| K-05 | Isian tidak valid: jam selesai sebelum jam mulai, lokasi tidak lengkap, rentang lebih dari 62 hari | Ditolak dengan pesan di field terkait | [ ] |

### 3.5 Guru BK (MD-08, MD-10)

| No | Langkah | Hasil yang diharapkan | Lulus |
|---|---|---|---|
| B-01 | Login `bk1` | Halaman **Perlu Perhatian** berisi siswa yang alpa ≥ 3 atau terlambat ≥ 5 dalam 30 hari terakhir, bisa difilter per kelas. Buka siswa, tulis catatan, **Simpan catatan**, lalu **Tandai selesai** | [x] |
| B-02 | Wali kelas siswa tersebut membuka riwayat siswa dari **Kelas Saya** | Catatan BK terlihat (hanya baca) dan siswa bertanda **Perlu perhatian**. Guru lain tidak bisa membuka siswa itu | [x] |
| B-03 | Admin → **Pengaturan**, ubah batas alpa menjadi 4 | Siswa dengan alpa 3 tidak lagi muncul di halaman BK | [x] |
| B-04 | `bk1` membuka `/admin`, `/guru`, `/siswa`, `/orang-tua`; guru membuka `/bk` | Selalu diarahkan kembali ke halamannya sendiri | [x] |
| B-05 | Admin → **Konselor BK** → **Tambah Guru BK** | Akun baru bisa login ke `/bk`; bisa dinonaktifkan seperti akun lain | [x] |
| B-06 | `bk1` membuka **Rekap Kelas** | Rekap semua kelas bisa dilihat, tanpa tombol ubah data | [ ] |

## 4. Catatan untuk Presentasi

- Absen manual menutup kasus HP mati, kamera rusak, GPS meleset, atau sinyal hilang, tanpa membuka celah penyalahgunaan: dibatasi hari yang sama, wajib alasan, ditandai di laporan, dan tercatat di audit log.
- Alpa tidak disimpan sebagai data, tetapi dihitung dari sesi yang benar-benar dibuka. Akibatnya hari libur tidak menghasilkan alpa, tetapi jika guru lupa membuka sesi, pelajaran itu juga tidak menghasilkan alpa.
- PKL/Prakerin masih di luar lingkup. Siswa yang sedang PKL cukup diberi dispensasi untuk periode PKL.
