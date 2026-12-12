# Pekerjaan yang Belum Selesai

Semua pekerjaan yang belum selesai ada di sini. Pekerjaan yang sudah selesai dipindah ke folder `arsip/`. Kode mana ada di file mana tercatat di kamus kode, `README.md` di folder ini. Gambaran per tahap ada di `1-rencana.md` bagian 2.

Tanda status: `[ ]` belum dikerjakan, `[~]` sedang dikerjakan, `[x]` selesai dan sudah digabung ke `main`. Prioritas: **M** wajib, **S** sebaiknya, **C** boleh dilewati. Arti kode ada di `README.md` di folder ini.

## 1. Daftar Pekerjaan

| Kode | Pekerjaan | Bergantung pada | Prioritas | PIC | Status |
|---|---|---|---|---|---|
| **Sebelum demo** | | | | | |
| PU-18 | Jalankan butir uji yang belum diuji (rincian 2.1) | | M | | [x] |
| T-01 | Uji menyeluruh setiap peran dengan 19 skenario di `1-rencana.md` bagian 5 | | M | | [x] |
| T-02 | Uji di beberapa HP (Android dan iPhone) dan browser | | M | | [x] |
| T-03 | Perbaiki bug prioritas tinggi dari hasil uji | T-01, T-02 | M | | [x] |
| T-04 | Pasang aplikasi di hosting dengan HTTPS dan database produksi | D-13 | M | | [ ] |
| T-05 | Cocokkan ulang daftar kebutuhan di SRS (lampiran) dengan fitur yang sudah jadi | | M | | [x] |
| T-06 | Siapkan akun dan data demo untuk presentasi | T-04 | M | | [ ] |
| MD-11 | Perbarui dokumen SRS. Usulan revisinya ada di `1-rencana.md` bagian 6 | D-14 | M | | [~] |
| S0-07 | Pastikan semua anggota tim bisa menjalankan project dari nol. Database lokal yang dibuat sebelum 6 Desember 2026 harus direset dulu dengan `npm run db:reset`, karena sejak itu struktur database diatur Drizzle | | M | | [ ] |
| **Sisa iterasi 4 langkah 1** | | | | | |
| I4-11 | Cek tampilan di HP Android sungguhan dengan ukuran huruf sistem besar (panduan uji butir 7.9) | | S | | [x] |
| I4-12 | Panduan uji yang baru dijalankan oleh orang selain pembuatnya | | M | | [~] |
| **Sisa migrasi SvelteKit** | | | | | |
| MG-19 | Ukur RAM dan kecepatan aplikasi lama (MG-01, dari commit `ba8ba77`) dan aplikasi sekarang dengan `scripts/ukur.ts`, lalu isi tabel di `arsip/migrasi-sveltekit.md` bagian 12. Membuktikan alasan pindah (D-16) | | C | | [ ] |

**Presentasi (pertemuan 14):**
- [ ] Skenario demo disusun dan dilatih
- [ ] Slide presentasi selesai
- [ ] Cadangan jika koneksi bermasalah (rekaman layar demo)

**PIC** belum dibagi. Isi kolom PIC saat rapat perencanaan.

## 2. Rincian: Sebelum Demo

### 2.1 PU-18 Butir uji yang belum dijalankan

Sudah ada dua putaran uji yang hasilnya dicatat: 3 Desember 2026 oleh tim (`pengujian/hasil/2026-12-03/`), dan 7 Desember 2026 di browser laptop dengan daftar menu (`pengujian/hasil/2026-12-07/`). Nomor butir mengikuti `pengujian/panduan-uji.md`.

**Selesai 13 Desember 2026.** Semua butir di bawah sudah diuji tim, termasuk di HP sungguhan, dan tidak ada bug baru. Hasilnya tidak dicatat dalam formulir, jadi tidak ada folder hasil untuk putaran ini.

**Masih perlu diuji orang.** Butir ini tidak bisa diwakili tes otomatis, karena butuh HP sungguhan, mata manusia, atau perbandingan angka antarhalaman.

| Butir | Isi | Kapan dikerjakan | PIC | Status |
|---|---|---|---|---|
| 7.1 sampai 7.9 | HP sungguhan (Android dan iPhone): kamera, GPS asli, ukuran huruf besar | Bersama T-02 | | [x] |
| 2.16.3 | Browser diperbesar 200%: tidak ada teks terpotong atau tombol tertutup | Bersama T-02 | | [x] |
| 2.16.4 | Mengisi form hanya dengan keyboard | Bersama T-02 | | [x] |
| 8.1 sampai 8.11 | Angka di dashboard cocok dengan data, dengan skenario persis bagian 8 | Bersama T-01 | | [x] |
| 2.10 | Admin membuka lampiran PDF di menu Izin & Sakit (terbuka di tab baru) | Bersama T-01 | | [x] |

**Sudah dicek tes otomatis.** Butir berikut tidak perlu diuji manual lagi, karena tesnya berjalan setiap kali `npm run test:e2e`. Nama tes tertulis di kolom kanan.

| Butir | Isi | Tes otomatis |
|---|---|---|
| 2.11.6 | Kolom Menunggu di laporan bertambah selama izin belum dikonfirmasi, Alpa tidak | PU-10 di `e2e/17-hasil-uji-iterasi-2.spec.ts` |
| 2.11.7 | Sakit beberapa hari, tetapi sesi hanya dibuka di sebagian hari: Sakit dihitung per sesi, Hari sakit per hari | PU-11 di `e2e/17-hasil-uji-iterasi-2.spec.ts` |
| 3.1.3 | Kartu jadwal yang jamnya sudah lewat menulis "Jam pelajaran sudah selesai." | G-02 di `e2e/11-attendance.spec.ts` |
| 3.1.6 | Guru bukan wali kelas melihat siapa yang mengonfirmasi izin | PU-07 di `e2e/17-hasil-uji-iterasi-2.spec.ts` |
| 3.2.7 | Daftar hadir sesi kemarin tidak punya tombol Absen manual | M-03 di `e2e/15-masukan-dosen.spec.ts` |
| 4.2.11 | Internet putus tepat saat absen dikirim: pesan jelas, lalu bisa dicoba lagi | S-07 di `e2e/11-attendance.spec.ts` |
| 4.2.13 | Terlambat absen selesai ditolak, dan guru melihat tanda Tidak absen selesai | C-04 dan C-05 di `e2e/13-checkout.spec.ts` |
| 4.3.11, 4.3.12 | Sakit 5 hari sekolah atau lebih wajib surat dokter, termasuk perpanjangan | L-05 di `e2e/20-lampiran-izin.spec.ts` |

### 2.2 Pertanyaan untuk penguji

Tanyakan ke penguji yang menulis catatannya:

1. **`2-admin-tu.txt` butir 2.6.1** menulis "jam jadwal pelajaran tidak bisa bentrok berlaku ke semua guru". Ini hanya keterangan bahwa uji lolos, atau ada perilaku yang dianggap salah?
2. **`3-guru.txt` butir 3.4.4** menulis "masih membingungkan untuk tampilannya". Bagian layar mana yang membingungkan? Dugaan sementara: guru mapel tidak melihat izin siswa di beranda. Ini sudah diperbaiki di PU-07.
3. **`1-login-keamanan.txt` butir 1.4 (PU-02):** apa langkah persisnya saat tombol Masuk macet di "Memproses..."? Apakah logout dulu, atau langsung membuka `/login` saat masih login? Akun apa saja, dan berapa tab? Masalah ini belum bisa diulang oleh tim. Berganti akun belasan kali di mode dev dan mode production selalu berhasil. Dugaan sementara: halaman yang pertama kali dibuka di mode dev memang lambat.

## 3. Usulan Sprint 4: Aplikasi Android untuk Siswa dan Orang Tua

> **Masih usulan** (D-15). Perlu disetujui tim dan dosen, karena SRS menyebut aplikasi berbasis web (NFR-08).

**Masalah yang mau diselesaikan.** Aplikasi web tidak bisa membaca lokasi saat HP terkunci. Karena itu, pemantauan keluar area diganti dengan absen selesai. Kelemahannya, siswa yang pergi sebentar di antara absen masuk dan absen selesai tidak ketahuan. Aplikasi Android bisa memakai **geofencing** bawaan HP: HP sendiri yang memberi tahu aplikasi saat siswa keluar atau masuk area sekolah. Lokasi tidak perlu dikirim tiap menit, jadi hemat baterai.

**Tujuan sprint:** siswa memakai aplikasi Android untuk absen, dan sistem mencatat jika siswa keluar area sekolah selama pelajaran. Orang tua menerima notifikasi kehadiran anak.

**Usulan cara:**
- **Hanya untuk Siswa dan Orang Tua.** Guru dan Admin TU tetap memakai web.
- **Capacitor** membungkus aplikasi web yang sudah ada, jadi tampilan dan server tidak dibuat dua kali.
- **Android saja.** Aplikasi iPhone butuh Mac dan akun Apple Developer berbayar.
- **Absen selesai tetap ada.** Geofencing hanya tambahan. Siswa yang menolak izin lokasi, atau yang memakai web, tetap memakai alur sekarang.
- Pemantauan lokasi hanya aktif **selama pelajaran yang sedang diikuti**, tidak di luar jam sekolah.

| Kode | Pekerjaan | Kebutuhan SRS | Prioritas | Status |
|---|---|---|---|---|
| S4-01 | Percobaan awal: uji geofencing di HP Android nyata (keluar dan masuk area saat layar terkunci, pengaruh penghemat baterai) | FR-10 | M | [ ] |
| S4-02 | Siapkan project Capacitor (Android) yang memuat aplikasi yang sudah dipasang di hosting | NFR-08 | M | [ ] |
| S4-03 | Login di aplikasi, dan token perangkat untuk kiriman data dari latar belakang | FR-01, NFR-02 | M | [ ] |
| S4-04 | Kamera dan GPS bawaan HP untuk absen masuk dan absen selesai | FR-05, FR-09 | M | [ ] |
| S4-05 | Alur meminta izin lokasi: penjelasan ke siswa, izin "Selalu", dan tetap berjalan jika ditolak | FR-10 | M | [ ] |
| S4-06 | Pasang geofence saat absen masuk, lepas saat absen selesai atau pelajaran berakhir | FR-10 | M | [ ] |
| S4-07 | Server menerima kejadian keluar dan masuk area, dicocokkan dengan sesi aktif dan jam server | FR-10, NFR-03 | M | [ ] |
| S4-08 | Tanda "Keluar area" (beserta lamanya) di daftar hadir guru, dashboard, laporan, Excel, dan halaman orang tua | FR-10, FR-13, FR-16 | M | [ ] |
| S4-09 | Notifikasi untuk orang tua: anak hadir, terlambat, keluar area, tidak absen selesai | FR-14 | S | [ ] |
| S4-10 | Pengingat absen selesai untuk siswa | FR-09 | S | [ ] |
| S4-11 | Hapus koordinat lama secara berkala. Status kehadiran tetap disimpan | NFR-07 | M | [ ] |
| S4-12 | Buat file APK resmi dan panduan memasangnya untuk siswa dan orang tua | | M | [ ] |
| S4-13 | Uji di beberapa HP Android, termasuk merek dengan penghemat baterai ketat (Xiaomi, Oppo, Vivo) | EI-02, EI-03 | M | [ ] |

**Selesai jika:** APK terpasang di HP siswa, absen masuk dan absen selesai berjalan dari aplikasi, keluar area saat layar terkunci tercatat di server dan tampil di daftar hadir guru, dan siswa yang memakai web tetap bisa absen seperti biasa.

**Hasil S4-01 menentukan kelanjutannya.** Jika geofencing tidak andal di HP uji (terlambat lebih dari beberapa menit, atau mati karena penghemat baterai), S4-06 sampai S4-08 dibatalkan. Aplikasi cukup memberi kamera dan GPS bawaan HP, pengingat, dan notifikasi.

## 4. Ditunda atau di Luar Lingkup

**Lingkup dibekukan 11 Desember 2026** (D-21 di `3-keputusan.md`). Sampai demo, yang dikerjakan hanya pekerjaan di bagian 1. Pekerjaan berikut ditunda. Rancangan lengkapnya ada di `arsip/iterasi-4-langkah-2-6.md`.

| Kode | Pekerjaan | Prioritas awal |
|---|---|---|
| I4-14 | Rekap rapor per semester, dengan nama kolom sama dengan e-Rapor. Jika ada waktu setelah semua pekerjaan wajib, dikerjakan paling dulu | M |
| I4-13 | Halaman Aturan sekolah (batas terlambat, batas menyusulkan izin) | S |
| I4-15 | Kunci rekap semester | S |
| I4-17 | Satu siswa bisa punya lebih dari satu orang tua | S |
| I4-18 | Orang tua bisa mengajukan izin | S |
| I4-19 | Ringkasan alpa dan terlambat untuk orang tua | S |
| I4-20 | Persetujuan orang tua dan masa simpan GPS (bersama D-10) | S |
| | Sisa I4-16: orang tua menyusulkan lampiran (setelah I4-18) | C |
| | Sisa I4-21: mode layar penuh untuk proyektor, dan guru bisa membatalkan absen QR yang ternyata palsu | C |
| | Sisa I4-22: isian Nomor surat di form dispensasi Admin | C |

**Ide yang belum dijadwalkan** (boleh dikerjakan jika waktu cukup):
- Absen harian oleh wali kelas: absen pagi sebelum pelajaran pertama dan absen sebelum pulang (permintaan 13 Desember 2026). Perlu diputuskan dulu apakah absen harian ini ikut dihitung di rekap.
- Catatan PKL per siswa: Admin TU mengisi tanggal mulai dan selesai PKL, sehingga siswa tidak dihitung alpa dan tercatat terpisah dari dispensasi di rekap (permintaan 13 Desember 2026, PS-11). Sementara ini memakai dispensasi berketerangan "PKL", paling lama 186 hari.
- S3-10: grafik ringkasan di dashboard.
- S3-11: dashboard diperbarui langsung tanpa menunggu 5–10 detik (Server-Sent Events).
- Pilihan jam pelajaran ke-1, ke-2, dan seterusnya di form jadwal, lengkap dengan jam istirahat (sisa PU-13).
- Tampilan jadwal per kelas berbentuk tabel hari × jam, seperti jadwal di papan kelas (sisa I4-07).
- Notifikasi WhatsApp otomatis untuk orang tua (sisa I4-19).

**Di luar lingkup iterasi 4:**
- guru piket dan izin keluar saat jam pelajaran (PS-07, DB-17);
- surat peringatan dan sistem poin pelanggaran (PS-08);
- absensi PKL (PS-11);
- satu akun dengan banyak peran (DB-12);
- pengelompokan dispensasi per kegiatan (DB-15).
