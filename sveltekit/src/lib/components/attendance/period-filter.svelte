<script lang="ts">
  // Form filter periode (GET) untuk laporan, wali kelas, Guru BK, dan halaman orang tua (period-filter.tsx).
  import { legacyButtonVariants } from "#lib/components/legacy-button-variants.js";
  import { Input } from "#lib/components/ui/input/index.js";
  import { selectClassName } from "#lib/styles.js";

  let {
    from,
    to,
    select,
    hidden,
  }: {
    from: string;
    to: string;
    select?: { name: string; label: string; value: string; options: { value: string; label: string }[] };
    hidden?: Record<string, string>;
  } = $props();
</script>

<form method="get" class="mb-4 flex flex-wrap items-end gap-3">
  {#each Object.entries(hidden ?? {}) as [name, value] (name)}
    <input type="hidden" {name} {value} />
  {/each}
  {#if select}
    <label class="flex flex-col gap-1 text-sm font-medium">
      {select.label}
      <select name={select.name} value={select.value} class="{selectClassName} min-w-40">
        {#each select.options as o (o.value)}
          <option value={o.value}>{o.label}</option>
        {/each}
      </select>
    </label>
  {/if}
  <label class="flex flex-col gap-1 text-sm font-medium">
    Dari tanggal
    <Input type="date" name="dari" value={from} />
  </label>
  <label class="flex flex-col gap-1 text-sm font-medium">
    Sampai tanggal
    <Input type="date" name="sampai" value={to} />
  </label>
  <button type="submit" class={legacyButtonVariants({ variant: "outline" })}>Tampilkan</button>
</form>
