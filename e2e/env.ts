// Konfigurasi bersama untuk tes E2E.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// .env dibaca di sini, karena file ini diimpor paling awal oleh playwright.config.ts. Nilai yang sudah ada di
// environment tidak ditimpa.
const envFile = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

export const E2E_PORT = 3200;

/** Folder lampiran izin untuk tes E2E (I4-16), dikosongkan di global-setup. */
export const E2E_UPLOAD_DIR = fileURLToPath(new URL("../.e2e-uploads", import.meta.url));

function e2eDatabaseUrl() {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("DATABASE_URL belum diisi di .env");
  const url = new URL(base);
  url.pathname = "/absensi_e2e";
  return url.toString();
}

export const E2E_DATABASE_URL = e2eDatabaseUrl();
export const PASSWORD = "password123"; // password akun seed
