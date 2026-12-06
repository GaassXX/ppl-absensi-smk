import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "drizzle-kit";

// Sama dengan vite.config.ts: membaca .env tanpa menimpa environment yang sudah ada.
const envFile = fileURLToPath(new URL(".env", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL belum diisi. Salin .env.example menjadi .env.");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/server/schema.ts",
  // Struktur database diatur migrasi di folder ini (npm run db:generate, lalu npm run db:migrate).
  out: "./drizzle",
  dbCredentials: { url },
  // Catatan migrasi Prisma. Tetap ada di database lama yang ditandai dengan `npm run db:baseline`, sebagai riwayat.
  tablesFilter: ["!_prisma_migrations"],
  // Untuk `drizzle-kit pull`: nama properti camelCase seperti di Prisma.
  introspect: { casing: "camel" },
});
