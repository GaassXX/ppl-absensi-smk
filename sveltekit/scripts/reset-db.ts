// `npm run db:reset` (MG-17): membuat ulang database di DATABASE_URL dari nol, lalu menjalankan semua migrasi
// dan seed. Pengganti `npx prisma migrate reset` + `npx prisma db seed`. SEMUA DATA DI DATABASE ITU HILANG.
// Caranya sama dengan e2e/global-setup.ts: DROP DATABASE lalu CREATE DATABASE lewat database `postgres`.
// Tanpa pertanyaan: `npm run db:reset -- --force`.
import { execSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { Client } from "pg";

/** Hentikan skrip dengan pesan, tanpa mengubah database. */
function stop(message: string): never {
  console.error(`${message}\nDatabase tidak diubah.`);
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) stop("DATABASE_URL belum diisi. Salin .env.example di folder utama menjadi .env.");
if (process.env.NODE_ENV === "production") stop("Menolak mereset database saat NODE_ENV=production.");

const target = new URL(url);
const name = decodeURIComponent(target.pathname.slice(1));
if (!/^[a-z0-9_]+$/.test(name)) stop(`Nama database "${name}" tidak didukung skrip ini.`);

if (!process.argv.includes("--force")) {
  if (!process.stdin.isTTY) stop("Tidak bisa bertanya di sini. Tambahkan --force: npm run db:reset -- --force");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(
    `Semua data di database "${name}" (${target.host}) akan hilang. Ketik "ya" untuk melanjutkan: `,
  );
  rl.close();
  if (answer.trim().toLowerCase() !== "ya") stop("Dibatalkan.");
}

const admin = new URL(url);
admin.pathname = "/postgres";
const client = new Client({ connectionString: admin.toString() });
await client.connect();
try {
  // WITH (FORCE) memutus koneksi lain ke database itu, misalnya dari dev server yang sedang berjalan.
  await client.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await client.query(`CREATE DATABASE ${name}`);
} finally {
  await client.end();
}
console.log(`Database "${name}" dibuat ulang dalam keadaan kosong.`);

// Lalu struktur dan data contoh, sama dengan langkah tes E2E.
execSync("npm run db:migrate", { stdio: "inherit" });
execSync("npm run db:seed", { stdio: "inherit" });
