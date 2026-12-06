<script lang="ts">
  // Layout paling luar (pengganti src/app/layout.tsx). Font dari @fontsource, pengganti next/font/google.
  import "@fontsource-variable/plus-jakarta-sans";
  import "@fontsource-variable/geist-mono";
  import "../app.css";
  import { page } from "$app/state";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();

  const APP_TITLE = "Absensi SMK Putra Perdana";
  // Judul ditulis di satu tempat saja. Jika setiap halaman menulis <title> sendiri, judul halaman
  // sebelumnya tertinggal setelah pindah ke halaman tanpa judul (misalnya "Masuk" setelah login).
  const title = $derived(page.data.title ? `${page.data.title} | ${APP_TITLE}` : APP_TITLE);
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

{@render children()}
