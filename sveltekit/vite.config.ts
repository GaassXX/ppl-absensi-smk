import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Aplikasi ini memakai file .env yang sama dengan aplikasi Next.js di folder utama (satu database,
// satu AUTH_SECRET). Nilai yang sudah ada di environment tidak ditimpa, jadi tes E2E tetap bisa
// mengarahkan DATABASE_URL ke database tes. Saat production (`npm start`), file yang sama dibaca
// lewat `node --env-file-if-exists=../.env`.
const rootEnv = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter: adapter(),
      compilerOptions: {
        // Paksa mode runes untuk semua komponen proyek, kecuali library. Bisa dihapus di Svelte 6.
        runes: ({ filename }) => (filename.split(/[/\\]/).includes("node_modules") ? undefined : true),
      },
    }),
  ],
  server: {
    // Uji di HP lewat tunnel HTTPS saat `npm run dev` (kamera dan GPS butuh HTTPS).
    // Pengganti `allowedDevOrigins` di next.config.ts. Titik di depan berarti semua subdomain.
    allowedHosts: [".trycloudflare.com", ".ngrok-free.app", ".ngrok-free.dev"],
  },
});
