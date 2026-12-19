## SvelteKit 3 dan Drizzle 1.0

Aplikasi ini memakai SvelteKit 3, Svelte 5 (runes), dan Drizzle ORM `1.0.0-rc.6`. Banyak contoh di internet dan di data latih masih untuk SvelteKit 2, Svelte 4, atau Drizzle 0.x, dan tidak jalan di sini.

- Baca jebakan yang sudah ditemui di `docs/6-catatan-programmer.md` sebelum menulis kode, terutama aturan kerja (bagian 1) dan jebakan (bagian 2).
- Ikuti pola yang sudah ada di `src/routes/` dan `src/lib/`. Letak file dijelaskan di `docs/7-struktur-folder.md`.
- Perubahan struktur database lewat `src/lib/server/schema.ts` lalu `bun run db:generate`. Jangan pakai `drizzle-kit push` tanpa `--explain`.
- Sebelum selesai, jalankan `bun run check`, `bun run lint`, dan `bun run test`. Untuk perubahan halaman, juga `bun run test:e2e`.

## Aturan Kerja Agent

- Jangan menjalankan `git commit` atau `git push`. Setelah melakukan perubahan, biarkan perubahan di working tree; pemilik repo yang akan meninjau dan commit sendiri. Boleh menyarankan pesan commit.

## Uji Langsung Setelah Mengerjakan Fitur

Setiap selesai mengerjakan satu fitur atau perbaikan yang mengubah halaman, langsung uji di browser tanpa menunggu diminta. Kirim screenshot dan penjelasan singkat hasilnya bersama laporan selesai.

1. Jalankan pemeriksaan biasa dulu: `bun run check`, `bun run lint`, `bun run test`, dan `bun run test:e2e`.
2. Buat tes Playwright sementara, misalnya `e2e/zz-demo-<fitur>.spec.ts`. Tes ini mengisi data yang masuk akal lewat helper di `e2e/helpers.ts` (pakai kelas dan akun seed, misalnya XI RPL 1, `guru1`, `bk1`, `admin`), lalu menjalankan alur fitur dari sudut pengguna sungguhan. Sertakan tampilan HP (lebar sekitar 412 px) jika halamannya dipakai di HP.
3. Ambil screenshot tiap langkah penting, termasuk pesan salah dan validasi. Simpan di folder sementara di luar repo, yang dikirim lewat variabel `SHOT_DIR`, dengan nama bernomor (`01-...png`). Buat `index.html` di folder itu yang menampilkan semua gambar beserta keterangan singkatnya.
4. Jalankan dengan `SHOT_DIR=<folder> bunx playwright test zz-demo-<fitur> --project=desktop`. Tes ini memakai database uji `absensi_e2e` dan hasil build production, jadi data development tidak tersentuh.
5. Lihat sendiri setiap screenshot sebelum melapor. Ulangi pengambilan gambar yang tidak jelas atau terpotong.
6. **Hapus tes sementara** setelah selesai. Screenshot tidak ikut di-commit.
7. Laporkan dalam bahasa sederhana:
   - cara uji dan data yang dipakai;
   - letak `index.html` screenshot;
   - tabel singkat per langkah: apa yang dicoba dan hasilnya;
   - temuan (bug atau tampilan yang mengganggu), dipisahkan dari hal yang bukan masalah aplikasi (misalnya format tanggal browser uji, atau jam yang aneh karena waktu disimulasikan).
8. Temuan **dilaporkan dulu, jangan langsung diperbaiki**. Perbaiki setelah pemilik repo setuju. Setelah perbaikan, tambahkan pengecekannya ke tes e2e yang tetap, lalu ambil ulang screenshot yang terkait.
