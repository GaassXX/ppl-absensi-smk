<script lang="ts" module>
  export type PickerClass = { id: number; name: string; grade: number };
</script>

<script lang="ts">
  // Pilihan kelas untuk libur/kegiatan (I4-08): centang per tingkat dengan tombol cepat.
  // Tidak mencentang kelas apa pun berarti berlaku untuk semua kelas.
  import { untrack } from "svelte";
  import { SvelteSet } from "svelte/reactivity";
  import { GRADES, gradeLabel } from "#lib/academic.js";
  import { FieldError } from "#lib/components/form/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import { cn } from "#lib/utils.js";

  let { yearName, classes, defaultSelected }: { yearName: string | null; classes: PickerClass[]; defaultSelected: number[] } =
    $props();

  // Nilai awal saja, seperti useState di versi React. SvelteSet: Set yang perubahannya (add/delete/clear)
  // diketahui Svelte, sehingga tidak perlu membuat Set baru setiap kali berubah.
  const selected = new SvelteSet(untrack(() => defaultSelected.filter((id) => classes.some((c) => c.id === id))));
  const grades = $derived(GRADES.filter((g) => classes.some((c) => c.grade === g)));
  const chosen = $derived(classes.filter((c) => selected.has(c.id)));

  function toggle(ids: number[], on: boolean) {
    for (const id of ids) {
      if (on) selected.add(id);
      else selected.delete(id);
    }
  }
</script>

{#if classes.length === 0}
  <fieldset class="flex flex-col gap-2">
    <legend class="mb-1 text-sm font-medium">Kelas yang terdampak</legend>
    <p class="text-sm text-muted-foreground">
      {yearName ? `Belum ada kelas di tahun ajaran ${yearName}.` : "Belum ada tahun ajaran untuk tanggal ini."} Entri ini berlaku untuk
      semua kelas.
    </p>
  </fieldset>
{:else}
  <fieldset class="flex flex-col gap-3">
    <legend class="mb-1 text-sm font-medium">Kelas yang terdampak{yearName ? ` (tahun ajaran ${yearName})` : ""}</legend>
    <p class="rounded-lg bg-muted p-3 text-base" aria-live="polite" data-testid="class-picker-summary">
      {#if chosen.length === 0}
        Berlaku untuk <strong>semua kelas</strong>. Centang kelas tertentu jika hanya sebagian kelas yang terdampak.
      {:else}
        Berlaku untuk <strong>{chosen.length} kelas</strong>: {chosen.map((c) => c.name).join(", ")}.
      {/if}
    </p>
    <div class="flex flex-wrap gap-2">
      <Button type="button" variant="outline" onclick={() => selected.clear()} aria-pressed={chosen.length === 0}>
        Semua kelas
      </Button>
      {#each grades as g (g)}
        {@const ids = classes.filter((c) => c.grade === g).map((c) => c.id)}
        {@const all = ids.every((id) => selected.has(id))}
        <Button type="button" variant="outline" onclick={() => toggle(ids, !all)} aria-pressed={all}>
          {all ? `Lepas kelas ${gradeLabel(g)}` : `Semua kelas ${gradeLabel(g)}`}
        </Button>
      {/each}
    </div>
    <div class="flex flex-col gap-3">
      {#each grades as g (g)}
        <div class="flex flex-col gap-1">
          <p class="text-sm font-semibold text-muted-foreground">Kelas {gradeLabel(g)}</p>
          <div class="grid grid-cols-2 gap-1 sm:grid-cols-3">
            {#each classes.filter((c) => c.grade === g) as c (c.id)}
              <label
                class={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-2 text-base hover:bg-muted md:min-h-9",
                  selected.has(c.id) && "font-medium",
                )}
              >
                <input
                  type="checkbox"
                  name="classIds"
                  value={c.id}
                  checked={selected.has(c.id)}
                  onchange={(e) => toggle([c.id], e.currentTarget.checked)}
                  class="size-5 shrink-0 accent-primary"
                />
                {c.name}
              </label>
            {/each}
          </div>
        </div>
      {/each}
    </div>
    <FieldError name="classIds" />
  </fieldset>
{/if}
