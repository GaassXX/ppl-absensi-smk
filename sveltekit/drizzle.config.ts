import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "drizzle-kit";

// Sama dengan vite.config.ts: memakai .env di folder utama tanpa menimpa environment yang sudah ada.
const rootEnv = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL belum diisi. Salin .env.example di folder utama menjadi .env.");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/server/schema.ts",
  // Sejak MG-17 struktur database diatur migrasi di folder ini.
  out: "./drizzle",
  dbCredentials: { url },
  // Catatan migrasi Prisma. Tetap ada di database lama yang ditandai dengan `npm run db:baseline`, sebagai riwayat.
  tablesFilter: ["!_prisma_migrations"],
  // Untuk `drizzle-kit pull`: nama properti camelCase seperti di Prisma.
  introspect: { casing: "camel" },
});
