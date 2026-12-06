// Satu koneksi database untuk seluruh aplikasi (MG-04), pengganti src/lib/prisma.ts.
// Tidak mengimpor `$app/...`, supaya file ini juga bisa dipakai skrip di scripts/ yang dijalankan dengan tsx.
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { logger } from "./logger.js";
import { relations } from "./relations.js";

// Di development, Vite memuat ulang modul setiap kali file berubah. Kumpulan koneksi (pool) disimpan di
// globalThis supaya tidak membuka koneksi baru terus-menerus (sama dengan prisma.ts). Objek `db` sendiri
// dibuat ulang, jadi perubahan di schema.ts atau relations.ts langsung terpakai tanpa restart.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

function createPool() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  // Koneksi yang sedang menganggur bisa putus, misalnya saat container PostgreSQL di-restart.
  // Tanpa penangan ini, Node.js menghentikan seluruh aplikasi.
  pool.on("error", (error) => logger.error({ err: error }, "Koneksi database yang menganggur terputus"));
  return pool;
}

const pool = globalForDb.pgPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForDb.pgPool = pool;

export const db = drizzle({ client: pool, relations });
