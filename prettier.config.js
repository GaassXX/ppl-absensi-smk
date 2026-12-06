// Gaya penulisan disamakan dengan aplikasi Next.js lama (dua spasi, tanda kutip ganda, baris panjang),
// supaya file yang disalin dari sana saat migrasi tidak berubah hanya karena format.
/** @type {import("prettier").Config} */
const config = {
  useTabs: false,
  tabWidth: 2,
  singleQuote: false,
  trailingComma: "all",
  printWidth: 130,
  plugins: ["prettier-plugin-svelte"],
  overrides: [{ files: "*.svelte", options: { parser: "svelte" } }],
};

export default config;
