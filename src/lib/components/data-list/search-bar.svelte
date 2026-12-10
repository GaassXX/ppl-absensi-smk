<script lang="ts" module>
  export type SearchFilter = {
    name: string;
    value?: string;
    label: string;
    options: (string | { value: string; label: string })[];
    /** Teks pilihan kosong; default "<label>: semua". `null` jika filter selalu terisi. */
    allLabel?: string | null;
  };
</script>

<script lang="ts">
  // Form pencarian memakai GET, sehingga hasil pencarian bisa di-bookmark dan dibagikan.
  import Search from "@lucide/svelte/icons/search";
  import { buttonVariants } from "#lib/components/ui/button/index.js";
  import { Input } from "#lib/components/ui/input/index.js";
  import { selectClassName } from "#lib/styles.js";
  import { cn } from "#lib/utils.js";

  let {
    q,
    placeholder,
    filter,
    filters = filter ? [filter] : [],
    hidden,
  }: {
    q?: string;
    placeholder: string;
    filter?: SearchFilter;
    filters?: SearchFilter[];
    /** Parameter lain yang ikut dikirim, misalnya tahun ajaran yang sedang dibuka. */
    hidden?: Record<string, string>;
  } = $props();

  const optionOf = (o: SearchFilter["options"][number]) => (typeof o === "string" ? { value: o, label: o } : o);
</script>

<!-- Layar lebar: kotak cari, filter, dan tombol Cari dalam satu baris. Di HP kotak cari mengisi satu baris,
     filter dan tombol Cari berbagi baris di bawahnya. -->
<form method="get" class="mb-4 flex flex-wrap gap-2" role="search">
  {#each Object.entries(hidden ?? {}) as [name, value] (name)}
    <input type="hidden" {name} {value} />
  {/each}
  <div class="relative min-w-48 flex-[1_1_100%] sm:flex-1">
    <Search
      class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      aria-hidden="true"
    />
    <Input name="q" value={q ?? ""} {placeholder} aria-label={placeholder} class="pl-9" />
  </div>
  {#each filters as f (f.name)}
    <select name={f.name} value={f.value ?? ""} aria-label={f.label} class={cn(selectClassName, "w-auto flex-1 sm:flex-none")}>
      {#if f.allLabel !== null}
        <option value="">{f.allLabel ?? `${f.label}: semua`}</option>
      {/if}
      {#each f.options.map(optionOf) as o (o.value)}
        <option value={o.value}>{o.label}</option>
      {/each}
    </select>
  {/each}
  <button type="submit" class={buttonVariants({ variant: "outline" })}>Cari</button>
</form>
