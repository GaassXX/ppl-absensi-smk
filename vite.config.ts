import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Vite hanya memuat variabel berawalan VITE_ dari .env, jadi .env dibaca sendiri di sini. Nilai yang sudah ada di
// environment tidak ditimpa, sehingga tes E2E tetap bisa mengarahkan DATABASE_URL ke database tes. Saat production
// (`npm start`), file yang sama dibaca lewat `node --env-file-if-exists=.env`.
const envFile = fileURLToPath(new URL(".env", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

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
    // Titik di depan berarti semua subdomain.
    allowedHosts: [".trycloudflare.com", ".ngrok-free.app", ".ngrok-free.dev"],
  },
});
