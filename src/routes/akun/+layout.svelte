<script lang="ts">
  import AdminShell from "#lib/components/layout/admin-shell.svelte";
  import MobileShell from "#lib/components/layout/mobile-shell.svelte";
  import type { LayoutProps } from "./$types";

  let { data, children }: LayoutProps = $props();
</script>

{#if data.user.mustChangePassword}
  <!-- Selama password awal belum diganti, menu disembunyikan karena halaman lain belum bisa dibuka. -->
  <MobileShell user={data.user} showNav={false}>{@render children()}</MobileShell>
{:else if data.user.role === "ADMIN" || data.user.role === "COUNSELOR"}
  <AdminShell user={data.user}>{@render children()}</AdminShell>
{:else}
  <!-- Lebar layout guru disamakan dengan halaman guru lain, supaya menu di header tidak bergeser. -->
  <MobileShell user={data.user} features={data.features} wide={data.user.role === "TEACHER"}>{@render children()}</MobileShell>
{/if}
