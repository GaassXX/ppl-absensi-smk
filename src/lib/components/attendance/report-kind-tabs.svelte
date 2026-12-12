<script lang="ts">
  // D-28: pilihan rekap per pelajaran atau rekap harian (absen harian wali kelas). Berupa tautan, supaya kelas dan
  // periode yang sedang dibuka tetap terbawa di alamat.
  import { cn } from "#lib/utils.js";

  let { kind, query }: { kind: "KBM" | "HARIAN"; query: Record<string, string> } = $props();

  const href = (jenis: string | null) => `?${new URLSearchParams(jenis ? { ...query, jenis } : query)}`;
  const tabs = $derived([
    { label: "Per pelajaran", href: href(null), active: kind === "KBM" },
    { label: "Harian", href: href("harian"), active: kind === "HARIAN" },
  ]);
</script>

<nav class="mb-4 inline-flex rounded-lg border bg-card p-1" aria-label="Jenis rekap">
  {#each tabs as t (t.label)}
    <a
      href={t.href}
      aria-current={t.active ? "page" : undefined}
      class={cn(
        "rounded-md px-4 py-2 text-sm font-medium",
        t.active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {t.label}
    </a>
  {/each}
</nav>
