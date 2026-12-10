<script lang="ts">
  // Form filter periode (GET) untuk laporan, wali kelas, Guru BK, dan halaman orang tua (period-filter.tsx).
  import { buttonVariants } from "#lib/components/ui/button/index.js";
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

<!-- Di HP kedua tanggal berdampingan dan tombol Tampilkan selebar layar, supaya susunannya rapi dan tombol mudah
     disentuh. -->
<form method="get" class="mb-4 grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
  {#each Object.entries(hidden ?? {}) as [name, value] (name)}
    <input type="hidden" {name} {value} />
  {/each}
  {#if select}
    <label class="col-span-2 flex flex-col gap-1 text-sm font-medium">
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
  <button type="submit" class="{buttonVariants({ variant: 'outline' })} col-span-2">Tampilkan</button>
</form>
