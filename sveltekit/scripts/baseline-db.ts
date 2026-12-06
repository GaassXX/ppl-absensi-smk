// `npm run db:baseline` (MG-17): untuk database yang dibuat migrasi Prisma dan isinya tidak boleh hilang,
// misalnya database di hosting. Menandai migrasi Drizzle yang setara dengan seluruh migrasi Prisma sebagai
// sudah dijalankan, tanpa mengubah struktur maupun isi tabel. Sesudahnya `npm run db:migrate` hanya menjalankan
// migrasi Drizzle yang dibuat setelah peralihan.
//
// Kedua migrasi di BASELINE menghasilkan struktur yang sama persis dengan keempat migrasi Prisma (dibuktikan
// dengan pg_dump --schema-only di MG-17). Database yang belum menjalankan keempatnya, atau yang sudah punya
// catatan migrasi Drizzle, ditolak. Tabel `_prisma_migrations` dibiarkan sebagai riwayat.
//
// Backup dulu sebelum menjalankan ini: `npm run db:backup` di folder utama.
import { fileURLToPath } from "node:url";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { Client } from "pg";

const PRISMA_MIGRATIONS = [
  "20261104014641_init",
  "20261130001835_masukan_dosen",
  "20261202223921_hasil_uji_iterasi_3",
  "20261203070000_iterasi_4_data_master",
];
const BASELINE = ["20261205222514_init", "20261205222515_aturan_manual"];

/** Hentikan skrip dengan pesan, tanpa mengubah database. */
function refuse(message: string): never {
  console.error(`${message}\nDatabase tidak diubah.`);
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) refuse("DATABASE_URL belum diisi. Salin .env.example di folder utama menjadi .env.");

const client = new Client({ connectionString: url });
await client.connect();
try {
  const exists = async (table: string) =>
    (await client.query("select to_regclass($1) is not null as found", [table])).rows[0].found as boolean;

  if (await exists("drizzle.__drizzle_migrations")) {
    const { rows } = await client.query("select count(*)::int as n from drizzle.__drizzle_migrations");
    if (rows[0].n > 0) refuse("Database ini sudah memakai migrasi Drizzle. Jalankan `npm run db:migrate` saja.");
  }

  if (!(await exists("public._prisma_migrations"))) {
    refuse("Database ini tidak dibuat dengan migrasi Prisma. Untuk database baru, jalankan `npm run db:migrate`.");
  }
  const { rows: applied } = await client.query<{ migration_name: string }>(
    "select migration_name from _prisma_migrations where finished_at is not null and rolled_back_at is null",
  );
  const names = new Set(applied.map((row) => row.migration_name));
  const missing = PRISMA_MIGRATIONS.filter((name) => !names.has(name));
  const unknown = [...names].filter((name) => !PRISMA_MIGRATIONS.includes(name));
  if (missing.length > 0) refuse(`Migrasi Prisma belum lengkap. Yang belum dijalankan: ${missing.join(", ")}.`);
  if (unknown.length > 0) refuse(`Ada migrasi Prisma yang tidak dikenal: ${unknown.join(", ")}.`);

  const local = readMigrationFiles({ migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
  const baseline = local.filter((migration) => migration.name !== undefined && BASELINE.includes(migration.name));
  if (baseline.length !== BASELINE.length) refuse(`Folder drizzle/ tidak memuat ${BASELINE.join(" dan ")}.`);

  // Tabel catatan migrasi dibuat sama persis dengan buatan migrator Drizzle (drizzle-orm/up-migrations/pg-program.js).
  await client.query("begin");
  await client.query("create schema if not exists drizzle");
  await client.query(`create table if not exists drizzle.__drizzle_migrations (
    id serial primary key,
    hash text not null,
    created_at bigint,
    name text,
    applied_at timestamp with time zone default now()
  )`);
  for (const migration of baseline) {
    await client.query("insert into drizzle.__drizzle_migrations (hash, created_at, name) values ($1, $2, $3)", [
      migration.hash,
      migration.folderMillis,
      migration.name,
    ]);
  }
  await client.query("commit");
  console.log(`Ditandai sudah dijalankan: ${BASELINE.join(", ")}.`);
  console.log("Berikutnya jalankan `npm run db:migrate` untuk migrasi Drizzle yang lebih baru, jika ada.");
} catch (error) {
  await client.query("rollback").catch(() => {});
  throw error;
} finally {
  await client.end();
}
