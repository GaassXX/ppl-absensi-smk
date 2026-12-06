import path from "node:path";
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import svelte from "eslint-plugin-svelte";
import { defineConfig, includeIgnoreFile } from "eslint/config";
import globals from "globals";
import ts from "typescript-eslint";

const gitignorePath = path.resolve(import.meta.dirname, ".gitignore");

export default defineConfig(
  includeIgnoreFile(gitignorePath),
  js.configs.recommended,
  // Aturan TypeScript tanpa pemeriksaan tipe, sama dengan aplikasi Next.js lama. Versi `recommendedTypeChecked`
  // lebih teliti, tetapi menjalankan TypeScript lagi di dalam ESLint, jadi lebih lambat dan memakan RAM.
  ts.configs.recommended,
  svelte.configs.recommended,
  prettier,
  svelte.configs.prettier,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      // Saran typescript-eslint: TypeScript sudah memeriksa nama yang tidak dikenal.
      // https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
      "no-undef": "off",
      // Aturan ini meminta setiap link ditulis lewat `resolve()` dari $app/paths, supaya tetap benar jika
      // aplikasi dipasang di sub-alamat (`paths.base`). Aplikasi ini selalu di alamat utama, dan alamatnya
      // sama dengan aplikasi Next.js lama. Untuk link yang dikirim lewat props (Button, NavLinks, ...),
      // aturan ini butuh pemeriksaan tipe yang sengaja dimatikan di atas. Jadi hanya link yang dilewati;
      // goto(), pushState(), dan replaceState() tetap diperiksa.
      "svelte/no-navigation-without-resolve": ["error", { ignoreLinks: true }],
    },
  },
  {
    files: ["**/*.svelte", "**/*.svelte.ts", "**/*.svelte.js"],
    languageOptions: {
      parserOptions: {
        extraFileExtensions: [".svelte"],
        parser: ts.parser,
      },
    },
  },
);
