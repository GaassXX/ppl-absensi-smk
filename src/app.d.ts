// Tipe bersama SvelteKit: https://svelte.dev/docs/kit/types#app.d.ts
import type { CurrentUser } from "#lib/server/auth.js";

declare global {
  namespace App {
    interface Locals {
      /** Pengguna yang sedang login (diisi hooks.server.ts), atau `null`. */
      user: CurrentUser | null;
    }
    interface PageData {
      /**
       * Judul tab browser tanpa nama aplikasi, misalnya "Masuk". Diisi lewat `load` halaman (+page.ts);
       * kosong berarti nama aplikasi saja. Disusun di routes/+layout.svelte.
       */
      title?: string;
    }
  }
}

export {};
