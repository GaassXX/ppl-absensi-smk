## SvelteKit 3 dan Drizzle 1.0

Aplikasi ini memakai SvelteKit 3, Svelte 5 (runes), dan Drizzle ORM `1.0.0-rc.6`. Banyak contoh di internet dan di data latih masih untuk SvelteKit 2, Svelte 4, atau Drizzle 0.x, dan tidak jalan di sini.

- Baca jebakan yang sudah ditemui di `docs/6-migrasi-sveltekit.md` bagian 11 sebelum menulis kode.
- Ikuti pola yang sudah ada di `src/routes/` dan `src/lib/`. Catatan programmer ada di `README.md` bagian "Catatan untuk Programmer".
- Perubahan struktur database lewat `src/lib/server/schema.ts` lalu `npm run db:generate`. Jangan pakai `drizzle-kit push` tanpa `--explain`.
- Sebelum selesai, jalankan `npm run check`, `npm run lint`, dan `npm test`. Untuk perubahan halaman, juga `npm run test:e2e`.

## Aturan Kerja Agent

- Jangan menjalankan `git commit` atau `git push`. Setelah melakukan perubahan, biarkan perubahan di working tree; pemilik repo yang akan meninjau dan commit sendiri. Boleh menyarankan pesan commit.
