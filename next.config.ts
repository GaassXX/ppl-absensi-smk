import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Hanya untuk `npm run dev`: izinkan membuka dev server lewat tunnel HTTPS saat uji di HP
  // (kamera dan GPS butuh HTTPS). Tidak berpengaruh pada build production.
  allowedDevOrigins: ["*.trycloudflare.com", "*.ngrok-free.app", "*.ngrok-free.dev"],
  partialPrefetching: true,
  experimental: {
    // Hanya berpengaruh di `npm run dev`. Secara bawaan Next.js memeriksa apakah setiap navigasi
    // bisa tampil instan, dan memunculkan overlay "Instant" untuk semua halaman aplikasi ini,
    // karena setiap halaman membaca sesi login dan database (PU-02). Pemeriksaan hanya dijalankan
    // untuk halaman yang memakai `export const instant` secara eksplisit.
    instantInsights: { validationLevel: "manual-warning" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
