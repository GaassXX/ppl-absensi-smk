import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";
import { E2E_DATABASE_URL, E2E_PORT } from "./e2e/env";

// Tes E2E memakai database terpisah (absensi_e2e) yang dikosongkan dan diisi seed
// setiap kali dijalankan, sehingga data development tidak tersentuh.

// Aplikasi yang dites (MG-08 di docs/6-migrasi-sveltekit.md):
// - "next" (bawaan): aplikasi Next.js di folder utama;
// - "svelte": aplikasi SvelteKit di sveltekit/.
// `npm run test:e2e:svelte` langsung memilih "svelte" tanpa mengisi E2E_TARGET (npm mengisi
// npm_lifecycle_event dengan nama skrip), supaya perintahnya sama di Windows dan Linux.
const target = process.env.E2E_TARGET ?? (process.env.npm_lifecycle_event === "test:e2e:svelte" ? "svelte" : "next");
if (target !== "next" && target !== "svelte") {
  throw new Error(`E2E_TARGET harus "next" atau "svelte", bukan "${target}"`);
}

// Keduanya memakai hasil build production agar perilakunya sama dengan saat deploy.
const webServer: { command: string; env: Record<string, string> } =
  target === "svelte"
    ? {
        command: "npm run build --prefix sveltekit && npm start --prefix sveltekit",
        // adapter-node membaca PORT, dan butuh ORIGIN untuk memeriksa asal kiriman form (CSRF).
        env: { DATABASE_URL: E2E_DATABASE_URL, PORT: String(E2E_PORT), ORIGIN: `http://localhost:${E2E_PORT}` },
      }
    : {
        command: `npm run build && npx next start -p ${E2E_PORT}`,
        env: { DATABASE_URL: E2E_DATABASE_URL },
      };

export default defineConfig({
  testDir: "./e2e",
  // Tes berbagi satu database, jadi dijalankan berurutan agar hasilnya bisa diprediksi.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL: `http://localhost:${E2E_PORT}`,
    locale: "id-ID",
    timezoneId: "Asia/Jakarta",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /mobile\.spec\.ts/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: {
    ...webServer,
    url: `http://localhost:${E2E_PORT}/login`,
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
