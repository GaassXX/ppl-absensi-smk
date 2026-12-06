import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import { Client } from "pg";
import { E2E_DATABASE_URL, E2E_UPLOAD_DIR } from "./env";

// Membuat ulang database absensi_e2e dari nol: migrasi (drizzle/) lalu seed (scripts/seed.ts).
export default async function globalSetup() {
  const target = new URL(E2E_DATABASE_URL);
  const dbName = target.pathname.slice(1);
  if (dbName !== "absensi_e2e") throw new Error(`Menolak mereset database "${dbName}"`);

  const admin = new URL(E2E_DATABASE_URL);
  admin.pathname = "/postgres";
  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`);
  await client.query(`CREATE DATABASE ${dbName}`);
  await client.end();

  const env = { ...process.env, DATABASE_URL: E2E_DATABASE_URL };
  execSync("npm run db:migrate", { env, stdio: "ignore" });
  execSync("npm run db:seed", { env, stdio: "ignore" });
  // Lampiran dari tes sebelumnya tidak punya data lagi setelah database dibuat ulang.
  rmSync(E2E_UPLOAD_DIR, { recursive: true, force: true });
}
